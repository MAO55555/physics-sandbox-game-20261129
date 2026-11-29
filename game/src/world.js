// Physics World simulation coordinator with substeps, sleeping, and event dispatch
import { Vec2 } from './vec2.js';
import { PHYSICS } from './config.js';
import { detectCollision } from './collision.js';
import { ContactSolver } from './solver.js';

export class PhysicsWorld {
  /** @param {Object} [options] */
  constructor(options = {}) {
    /** @type {import('./rigidbody.js').RigidBody[]} */
    this.bodies = [];
    /** @type {import('./joints.js').Joint[]} */
    this.joints = [];
    this.gravity = options.gravity ? new Vec2(options.gravity.x, options.gravity.y) : new Vec2(PHYSICS.gravity.x, PHYSICS.gravity.y);
    this.contactSolver = new ContactSolver();
    this.time = 0;
    this.listeners = {
      impact: [],
      jointBreak: [],
      explosion: [],
      shatter: [],
    };
  }

  on(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback);
    }
  }

  emit(event, data) {
    const cbs = this.listeners[event];
    if (cbs) {
      for (let i = 0; i < cbs.length; i += 1) {
        cbs[i](data);
      }
    }
  }

  addBody(body) {
    if (!this.bodies.includes(body)) {
      this.bodies.push(body);
    }
    return body;
  }

  removeBody(body) {
    const idx = this.bodies.indexOf(body);
    if (idx !== -1) {
      this.bodies.splice(idx, 1);
    }
    // Remove attached joints
    for (let i = this.joints.length - 1; i >= 0; i -= 1) {
      if (this.joints[i].isAttachedTo(body)) {
        this.joints.splice(i, 1);
      }
    }
  }

  addJoint(joint) {
    if (!this.joints.includes(joint)) {
      this.joints.push(joint);
    }
    return joint;
  }

  removeJoint(joint) {
    const idx = this.joints.indexOf(joint);
    if (idx !== -1) {
      this.joints.splice(idx, 1);
    }
  }

  clear() {
    this.bodies = [];
    this.joints = [];
    this.time = 0;
  }

  /**
   * Find body at world point
   * @param {Vec2} pt
   * @returns {import('./rigidbody.js').RigidBody | null}
   */
  queryPoint(pt) {
    for (let i = this.bodies.length - 1; i >= 0; i -= 1) {
      const b = this.bodies[i];
      const aabb = b.computeAABB();
      if (pt.x < aabb.minX || pt.x > aabb.maxX || pt.y < aabb.minY || pt.y > aabb.maxY) continue;

      if (b.shape.type === 1) { // Circle
        const cWorld = b.localToWorld(b.shape.offset);
        if (cWorld.distSq(pt) <= b.shape.radius * b.shape.radius) return b;
      } else if (b.shape.type === 2) { // Box
        const local = b.worldToLocal(pt);
        if (
          Math.abs(local.x) <= b.shape.halfWidth &&
          Math.abs(local.y) <= b.shape.halfHeight
        ) return b;
      }
    }
    return null;
  }

  /**
   * Radial blast wave explosion
   * @param {Vec2} center
   * @param {number} radius
   * @param {number} power
   */
  explode(center, radius, power) {
    this.emit('explosion', { center, radius, power });

    const rSq = radius * radius;
    for (let i = 0; i < this.bodies.length; i += 1) {
      const b = this.bodies[i];
      if (b.isStatic() || b.destroyed) continue;

      const d = new Vec2(b.pos.x - center.x, b.pos.y - center.y);
      const distSq = d.lenSq();
      if (distSq > rSq) continue;

      const dist = Math.max(12, Math.sqrt(distSq));
      const falloff = 1 - (dist / radius);
      const impulseMag = power * falloff * (1 / (dist * 0.05 + 1));

      d.norm().scale(impulseMag);
      b.wakeUp();
      b.applyImpulse(d, b.pos);

      // Glass and TNT triggers
      if (b.material.shatters && impulseMag > 150) {
        this.shatterBody(b);
      } else if (b.material.explosive && !b.exploded && impulseMag > 250) {
        b.exploded = true;
        this.explode(b.pos, b.material.blastRadius, b.material.blastPower);
      }
    }

    // Break joints near blast
    for (let j = this.joints.length - 1; j >= 0; j -= 1) {
      const joint = this.joints[j];
      const anchor = joint.getAnchorA ? joint.getAnchorA() : joint.bodyA.pos;
      if (anchor.distSq(center) < rSq * 0.75) {
        joint.isBroken = true;
        this.emit('jointBreak', { joint, point: anchor });
      }
    }
  }

  shatterBody(body) {
    if (body.shattered || body.destroyed) return;
    body.shattered = true;
    body.destroyed = true;
    this.emit('shatter', { body, point: body.pos.clone() });
  }

  /** Step simulation forward by dt */
  step(dt = PHYSICS.fixedDelta) {
    const substeps = PHYSICS.substeps;
    const subDt = dt / substeps;

    for (let step = 0; step < substeps; step += 1) {
      this.substep(subDt);
    }
    this.time += dt;
  }

  /** Inner simulation substep */
  substep(dt) {
    // 1. Broadphase & Pair filtering
    const manifolds = [];
    const numBodies = this.bodies.length;

    for (let i = 0; i < numBodies; i += 1) {
      const bodyA = this.bodies[i];
      if (bodyA.destroyed) continue;

      for (let j = i + 1; j < numBodies; j += 1) {
        const bodyB = this.bodies[j];
        if (bodyB.destroyed) continue;

        // Skip static-static collisions
        if (bodyA.isStatic() && bodyB.isStatic()) continue;

        // Skip sleeping-sleeping pairs
        if (!bodyA.isAwake && !bodyB.isAwake) continue;

        // Skip collisions between bodies connected by an unbroken joint
        let skipCollision = false;
        for (let k = 0; k < this.joints.length; k += 1) {
          const joint = this.joints[k];
          if (!joint.isBroken && joint.isAttachedTo(bodyA) && joint.isAttachedTo(bodyB)) {
            skipCollision = true;
            break;
          }
        }
        if (skipCollision) continue;

        const manifold = detectCollision(bodyA, bodyB);
        if (manifold && manifold.points.length > 0) {
          // Wake up sleeping body only if the other body is awake and active
          const activeA = bodyA.isAwake && !bodyA.isStatic() && (bodyA.vel.lenSq() > 1.0 || Math.abs(bodyA.omega) > 0.1);
          const activeB = bodyB.isAwake && !bodyB.isStatic() && (bodyB.vel.lenSq() > 1.0 || Math.abs(bodyB.omega) > 0.1);
          if (activeA && !bodyB.isAwake) bodyB.wakeUp();
          if (activeB && !bodyA.isAwake) bodyA.wakeUp();
          manifolds.push(manifold);
        }
      }
    }

    // 2. Spring joint forces
    for (let i = 0; i < this.joints.length; i += 1) {
      const joint = this.joints[i];
      if (!joint.isBroken && joint.type === 'spring') {
        joint.applyForces();
      }
    }

    // 3. Integrate external forces
    for (let i = 0; i < numBodies; i += 1) {
      this.bodies[i].integrateForces(dt, this.gravity);
    }

    // 4. Joints pre-step
    for (let i = 0; i < this.joints.length; i += 1) {
      if (!this.joints[i].isBroken) {
        this.joints[i].preStep(dt);
      }
    }

    // 5. Contact solver pre-step
    this.contactSolver.preStep(manifolds, dt);

    // 6. Velocity solve iterations
    const velIters = PHYSICS.velocityIterations;
    for (let it = 0; it < velIters; it += 1) {
      // Solve joints
      for (let j = 0; j < this.joints.length; j += 1) {
        const joint = this.joints[j];
        if (!joint.isBroken) {
          joint.solveVelocity(dt);
          if (joint.isBroken) {
            this.emit('jointBreak', { joint, point: joint.getAnchorA ? joint.getAnchorA() : joint.bodyA.pos });
          }
        }
      }

      // Solve contacts
      this.contactSolver.solveVelocityConstraints(manifolds, (impact) => {
        this.handleImpact(impact);
      });
    }

    // 7. Integrate velocities to positions
    for (let i = 0; i < numBodies; i += 1) {
      this.bodies[i].integrateVelocities(dt);
    }

    // 8. Sleeping checks
    for (let i = 0; i < numBodies; i += 1) {
      const b = this.bodies[i];
      if (b.isStatic()) continue;

      const vSq = b.vel.lenSq();
      const wSq = b.omega * b.omega;

      if (vSq < PHYSICS.sleepLinearSq && wSq < PHYSICS.sleepAngularSq) {
        b.sleepTimer += dt;
        if (b.sleepTimer >= PHYSICS.timeToSleep) {
          b.sleep();
        }
      } else {
        b.sleepTimer = 0;
      }
    }

    // 9. Remove destroyed bodies & broken joints
    for (let i = this.bodies.length - 1; i >= 0; i -= 1) {
      if (this.bodies[i].destroyed) {
        this.removeBody(this.bodies[i]);
      }
    }
  }

  handleImpact(impact) {
    this.emit('impact', impact);

    // Check Glass breakage
    if (impact.bodyA.material.shatters && impact.impulse > impact.bodyA.material.breakForce * 0.3) {
      this.shatterBody(impact.bodyA);
    }
    if (impact.bodyB.material.shatters && impact.impulse > impact.bodyB.material.breakForce * 0.3) {
      this.shatterBody(impact.bodyB);
    }

    // Check TNT detonation
    if (impact.bodyA.material.explosive && !impact.bodyA.exploded && impact.impulse > impact.bodyA.material.breakForce * 0.4) {
      impact.bodyA.exploded = true;
      impact.bodyA.destroyed = true;
      this.explode(impact.bodyA.pos, impact.bodyA.material.blastRadius, impact.bodyA.material.blastPower);
    }
    if (impact.bodyB.material.explosive && !impact.bodyB.exploded && impact.impulse > impact.bodyB.material.breakForce * 0.4) {
      impact.bodyB.exploded = true;
      impact.bodyB.destroyed = true;
      this.explode(impact.bodyB.pos, impact.bodyB.material.blastRadius, impact.bodyB.material.blastPower);
    }
  }
}
