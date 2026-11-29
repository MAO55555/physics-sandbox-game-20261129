// Sequential Impulse Contact Solver with friction, restitution, and warm-starting
import { Vec2, dotVec, crossVec, crossSV, crossVS } from './vec2.js';
import { combineFriction, combineRestitution } from './materials.js';
import { PHYSICS } from './config.js';

export class ContactSolver {
  constructor() {
    /** @type {Map<string, { normalImpulse: number, tangentImpulse: number }>} */
    this.cachedImpulses = new Map();
  }

  /**
   * Pre-step: compute contact Jacobian, effective masses, restitution bias, and warm-start
   * @param {import('./collision.js').ContactManifold[]} manifolds
   * @param {number} dt
   */
  preStep(manifolds, dt) {
    const invDt = dt > 0 ? 1 / dt : 0;

    for (let m = 0; m < manifolds.length; m += 1) {
      const manifold = manifolds[m];
      const { bodyA, bodyB, points } = manifold;
      const friction = combineFriction(bodyA.friction, bodyB.friction);
      const restitution = combineRestitution(bodyA.restitution, bodyB.restitution);

      for (let p = 0; p < points.length; p += 1) {
        const cp = points[p];

        // Lever arms from center of mass to contact point
        const rA = new Vec2(cp.point.x - bodyA.pos.x, cp.point.y - bodyA.pos.y);
        const rB = new Vec2(cp.point.x - bodyB.pos.x, cp.point.y - bodyB.pos.y);
        cp.rA = rA;
        cp.rB = rB;

        // Tangent vector perpendicular to normal (normal rotated 90 deg)
        const tangent = new Vec2(-cp.normal.y, cp.normal.x);
        cp.tangent = tangent;

        // Effective mass in normal direction: K = invMassA + invMassB + (rA x n)^2 * invI_A + (rB x n)^2 * invI_B
        const rnA = crossVec(rA, cp.normal);
        const rnB = crossVec(rB, cp.normal);
        let kNormal = bodyA.invMass + bodyB.invMass + rnA * rnA * bodyA.invInertia + rnB * rnB * bodyB.invInertia;
        cp.normalMass = kNormal > 1e-8 ? 1 / kNormal : 0;

        // Effective mass in tangent direction
        const rtA = crossVec(rA, tangent);
        const rtB = crossVec(rB, tangent);
        let kTangent = bodyA.invMass + bodyB.invMass + rtA * rtA * bodyA.invInertia + rtB * rtB * bodyB.invInertia;
        cp.tangentMass = kTangent > 1e-8 ? 1 / kTangent : 0;

        // Velocity bias for Baumgarte position correction and restitution
        const vA = bodyA.getVelocityAtWorldPoint(cp.point);
        const vB = bodyB.getVelocityAtWorldPoint(cp.point);
        const vRel = new Vec2(vB.x - vA.x, vB.y - vA.y);
        const vNormal = dotVec(vRel, cp.normal);

        let bias = 0;
        // Baumgarte position penetration bias (positive separation speed along normal)
        const penetration = Math.max(0, cp.penetration - PHYSICS.penetrationSlop);
        bias += PHYSICS.baumgarte * invDt * penetration;

        // Restitution bias (only if approaching velocity is significant)
        if (vNormal < -20) {
          bias += -restitution * vNormal;
        }
        cp.bias = bias;
        cp.friction = friction;

        // Warm-start: apply accumulated impulses from previous frame
        const pNormal = new Vec2(cp.normal.x * cp.normalImpulse, cp.normal.y * cp.normalImpulse);
        const pTangent = new Vec2(tangent.x * cp.tangentImpulse, tangent.y * cp.tangentImpulse);
        const pTotal = new Vec2(pNormal.x + pTangent.x, pNormal.y + pTangent.y);

        if (!bodyA.isStatic()) {
          bodyA.vel.x -= pTotal.x * bodyA.invMass;
          bodyA.vel.y -= pTotal.y * bodyA.invMass;
          bodyA.omega -= crossVec(rA, pTotal) * bodyA.invInertia;
        }
        if (!bodyB.isStatic()) {
          bodyB.vel.x += pTotal.x * bodyB.invMass;
          bodyB.vel.y += pTotal.y * bodyB.invMass;
          bodyB.omega += crossVec(rB, pTotal) * bodyB.invInertia;
        }
      }
    }
  }

  /**
   * Solve velocity constraints sequentially
   * @param {import('./collision.js').ContactManifold[]} manifolds
   * @param {(event: { type: string, body: any, impulse: number, point: Vec2 }) => void} onImpact
   */
  solveVelocityConstraints(manifolds, onImpact) {
    for (let m = 0; m < manifolds.length; m += 1) {
      const { bodyA, bodyB, points } = manifolds[m];

      for (let p = 0; p < points.length; p += 1) {
        const cp = points[p];

        // 1. Solve Tangent (Friction) Constraint first
        const vA = bodyA.getVelocityAtWorldPoint(cp.point);
        const vB = bodyB.getVelocityAtWorldPoint(cp.point);
        const vRel = new Vec2(vB.x - vA.x, vB.y - vA.y);
        const vTangent = dotVec(vRel, cp.tangent);

        let deltaTangentImpulse = -vTangent * cp.tangentMass;
        // Coulomb friction law: |tangentImpulse| <= friction * normalImpulse
        const maxFriction = cp.friction * cp.normalImpulse;
        const oldTangentImpulse = cp.tangentImpulse;
        cp.tangentImpulse = Math.max(-maxFriction, Math.min(maxFriction, oldTangentImpulse + deltaTangentImpulse));
        deltaTangentImpulse = cp.tangentImpulse - oldTangentImpulse;

        const pFriction = new Vec2(cp.tangent.x * deltaTangentImpulse, cp.tangent.y * deltaTangentImpulse);
        if (!bodyA.isStatic()) {
          bodyA.vel.x -= pFriction.x * bodyA.invMass;
          bodyA.vel.y -= pFriction.y * bodyA.invMass;
          bodyA.omega -= crossVec(cp.rA, pFriction) * bodyA.invInertia;
        }
        if (!bodyB.isStatic()) {
          bodyB.vel.x += pFriction.x * bodyB.invMass;
          bodyB.vel.y += pFriction.y * bodyB.invMass;
          bodyB.omega += crossVec(cp.rB, pFriction) * bodyB.invInertia;
        }

        // 2. Solve Normal Constraint
        const vA2 = bodyA.getVelocityAtWorldPoint(cp.point);
        const vB2 = bodyB.getVelocityAtWorldPoint(cp.point);
        const vRel2 = new Vec2(vB2.x - vA2.x, vB2.y - vA2.y);
        const vNormal = dotVec(vRel2, cp.normal);

        let deltaNormalImpulse = (-vNormal + cp.bias) * cp.normalMass;
        const oldNormalImpulse = cp.normalImpulse;
        cp.normalImpulse = Math.max(0, oldNormalImpulse + deltaNormalImpulse);
        deltaNormalImpulse = cp.normalImpulse - oldNormalImpulse;

        const pNormal = new Vec2(cp.normal.x * deltaNormalImpulse, cp.normal.y * deltaNormalImpulse);
        if (!bodyA.isStatic()) {
          bodyA.vel.x -= pNormal.x * bodyA.invMass;
          bodyA.vel.y -= pNormal.y * bodyA.invMass;
          bodyA.omega -= crossVec(cp.rA, pNormal) * bodyA.invInertia;
        }
        if (!bodyB.isStatic()) {
          bodyB.vel.x += pNormal.x * bodyB.invMass;
          bodyB.vel.y += pNormal.y * bodyB.invMass;
          bodyB.omega += crossVec(cp.rB, pNormal) * bodyB.invInertia;
        }

        // Check if impact should trigger glass shattering, TNT detonation, sparks/dust
        if (deltaNormalImpulse > 25 && onImpact) {
          onImpact({
            type: 'impact',
            bodyA,
            bodyB,
            impulse: deltaNormalImpulse,
            point: cp.point,
            normal: cp.normal,
          });
        }
      }
    }
  }
}
