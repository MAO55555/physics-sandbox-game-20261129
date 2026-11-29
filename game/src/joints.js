// Joint constraints: Revolute (pin), Weld (fixed), Spring / Rope, and Motorized drives
import { Vec2, dotVec, crossVec } from './vec2.js';
import { PHYSICS } from './config.js';

let nextJointId = 1;

export class Joint {
  /**
   * @param {import('./rigidbody.js').RigidBody} bodyA
   * @param {import('./rigidbody.js').RigidBody} bodyB
   * @param {Object} [options]
   */
  constructor(bodyA, bodyB, options = {}) {
    this.id = nextJointId++;
    this.bodyA = bodyA;
    this.bodyB = bodyB;
    this.breakForce = options.breakForce ?? 4000;
    this.isBroken = false;
    this.stress = 0; // Normalized 0.0 to 1.0 (for stress coloring)
    this.type = 'joint';
  }

  isAttachedTo(body) {
    return this.bodyA === body || this.bodyB === body;
  }
}

/** Revolute (Pin) Joint allowing relative rotation at a common anchor */
export class RevoluteJoint extends Joint {
  /**
   * @param {import('./rigidbody.js').RigidBody} bodyA
   * @param {import('./rigidbody.js').RigidBody} bodyB
   * @param {Vec2} anchorWorld World coordinate anchor point
   * @param {Object} [options]
   */
  constructor(bodyA, bodyB, anchorWorld, options = {}) {
    super(bodyA, bodyB, options);
    this.type = 'revolute';
    this.localAnchorA = bodyA.worldToLocal(anchorWorld);
    this.localAnchorB = bodyB.worldToLocal(anchorWorld);

    this.accumulatedImpulse = new Vec2();
    this.motorSpeed = options.motorSpeed || 0;
    this.maxMotorTorque = options.maxMotorTorque || 0;
    this.isMotorEnabled = options.isMotorEnabled || false;
    this.accumulatedMotorImpulse = 0;

    // Mass matrix
    this.m00 = 0; this.m01 = 0;
    this.m10 = 0; this.m11 = 0;
    this.motorMass = 0;
    this.bias = new Vec2();
  }

  getAnchorA() {
    return this.bodyA.localToWorld(this.localAnchorA);
  }

  getAnchorB() {
    return this.bodyB.localToWorld(this.localAnchorB);
  }

  preStep(dt) {
    if (this.isBroken) return;
    this.accumulatedImpulse.set(0, 0);
    this.accumulatedMotorImpulse = 0;
    const invDt = dt > 0 ? 1 / dt : 0;

    const rA = this.getAnchorA().sub(this.bodyA.pos);
    const rB = this.getAnchorB().sub(this.bodyB.pos);
    this.rA = rA;
    this.rB = rB;

    const mA = this.bodyA.invMass;
    const mB = this.bodyB.invMass;
    const iA = this.bodyA.invInertia;
    const iB = this.bodyB.invInertia;

    // Effective mass matrix for point constraint:
    // K = [mA + mB + rA.y^2*iA + rB.y^2*iB,  -rA.x*rA.y*iA - rB.x*rB.y*iB]
    //     [-rA.x*rA.y*iA - rB.x*rB.y*iB,      mA + mB + rA.x^2*iA + rB.x^2*iB]
    const k00 = mA + mB + rA.y * rA.y * iA + rB.y * rB.y * iB;
    const k01 = -rA.x * rA.y * iA - rB.x * rB.y * iB;
    const k10 = k01;
    const k11 = mA + mB + rA.x * rA.x * iA + rB.x * rB.x * iB;

    const det = k00 * k11 - k01 * k10;
    if (Math.abs(det) > 1e-8) {
      const invDet = 1 / det;
      this.m00 = k11 * invDet;
      this.m01 = -k01 * invDet;
      this.m10 = -k10 * invDet;
      this.m11 = k00 * invDet;
    } else {
      this.m00 = this.m01 = this.m10 = this.m11 = 0;
    }

    // Motor effective inertia
    const kMotor = iA + iB;
    this.motorMass = kMotor > 1e-8 ? 1 / kMotor : 0;

    // Position error bias
    const anchorA = this.getAnchorA();
    const anchorB = this.getAnchorB();
    const posError = new Vec2(anchorB.x - anchorA.x, anchorB.y - anchorA.y);
    this.bias = new Vec2(posError.x * -PHYSICS.baumgarte * invDt, posError.y * -PHYSICS.baumgarte * invDt);

    // Warm-start
    if (!this.bodyA.isStatic()) {
      this.bodyA.vel.x -= this.accumulatedImpulse.x * mA;
      this.bodyA.vel.y -= this.accumulatedImpulse.y * mA;
      this.bodyA.omega -= crossVec(rA, this.accumulatedImpulse) * iA;
    }
    if (!this.bodyB.isStatic()) {
      this.bodyB.vel.x += this.accumulatedImpulse.x * mB;
      this.bodyB.vel.y += this.accumulatedImpulse.y * mB;
      this.bodyB.omega += crossVec(rB, this.accumulatedImpulse) * iB;
    }

    if (this.isMotorEnabled) {
      if (!this.bodyA.isStatic()) this.bodyA.omega -= this.accumulatedMotorImpulse * iA;
      if (!this.bodyB.isStatic()) this.bodyB.omega += this.accumulatedMotorImpulse * iB;
    }
  }

  solveVelocity(dt) {
    if (this.isBroken) return;

    // 1. Solve Motor Constraint
    if (this.isMotorEnabled) {
      const wRel = this.bodyB.omega - this.bodyA.omega - this.motorSpeed;
      let deltaMotorImpulse = -wRel * this.motorMass;
      const maxImpulse = this.maxMotorTorque * dt;
      const oldMotorImpulse = this.accumulatedMotorImpulse;
      this.accumulatedMotorImpulse = Math.max(-maxImpulse, Math.min(maxImpulse, oldMotorImpulse + deltaMotorImpulse));
      deltaMotorImpulse = this.accumulatedMotorImpulse - oldMotorImpulse;

      if (!this.bodyA.isStatic()) this.bodyA.omega -= deltaMotorImpulse * this.bodyA.invInertia;
      if (!this.bodyB.isStatic()) this.bodyB.omega += deltaMotorImpulse * this.bodyB.invInertia;
    }

    // 2. Solve Point-to-Point Constraint
    const vA = this.bodyA.getVelocityAtWorldPoint(this.getAnchorA());
    const vB = this.bodyB.getVelocityAtWorldPoint(this.getAnchorB());
    const vRel = new Vec2(vB.x - vA.x, vB.y - vA.y);

    const cDot = new Vec2(vRel.x - this.bias.x, vRel.y - this.bias.y);
    const impulse = new Vec2(
      -(this.m00 * cDot.x + this.m01 * cDot.y),
      -(this.m10 * cDot.x + this.m11 * cDot.y)
    );

    this.accumulatedImpulse.x += impulse.x;
    this.accumulatedImpulse.y += impulse.y;

    if (!this.bodyA.isStatic()) {
      this.bodyA.vel.x -= impulse.x * this.bodyA.invMass;
      this.bodyA.vel.y -= impulse.y * this.bodyA.invMass;
      this.bodyA.omega -= crossVec(this.rA, impulse) * this.bodyA.invInertia;
    }
    if (!this.bodyB.isStatic()) {
      this.bodyB.vel.x += impulse.x * this.bodyB.invMass;
      this.bodyB.vel.y += impulse.y * this.bodyB.invMass;
      this.bodyB.omega += crossVec(this.rB, impulse) * this.bodyB.invInertia;
    }

    // Update stress
    const currentForce = this.accumulatedImpulse.len() / (dt || 1);
    this.stress = Math.min(1.0, currentForce / this.breakForce);
    if (currentForce > this.breakForce) {
      this.isBroken = true;
    }
  }
}

/** Weld Joint fixing both position and relative angle between two bodies */
export class WeldJoint extends Joint {
  /**
   * @param {import('./rigidbody.js').RigidBody} bodyA
   * @param {import('./rigidbody.js').RigidBody} bodyB
   * @param {Vec2} anchorWorld
   * @param {Object} [options]
   */
  constructor(bodyA, bodyB, anchorWorld, options = {}) {
    super(bodyA, bodyB, options);
    this.type = 'weld';
    this.localAnchorA = bodyA.worldToLocal(anchorWorld);
    this.localAnchorB = bodyB.worldToLocal(anchorWorld);
    this.initialAngleDiff = bodyB.angle - bodyA.angle;

    this.accumulatedLinearImpulse = new Vec2();
    this.accumulatedAngularImpulse = 0;
    this.breakTorque = options.breakTorque ?? (this.breakForce * 20);
    this.bias = new Vec2();
    this.angleBias = 0;
  }

  getAnchorA() {
    return this.bodyA.localToWorld(this.localAnchorA);
  }

  getAnchorB() {
    return this.bodyB.localToWorld(this.localAnchorB);
  }

  preStep(dt) {
    if (this.isBroken) return;
    this.accumulatedLinearImpulse.set(0, 0);
    this.accumulatedAngularImpulse = 0;
    const invDt = dt > 0 ? 1 / dt : 0;

    const rA = this.getAnchorA().sub(this.bodyA.pos);
    const rB = this.getAnchorB().sub(this.bodyB.pos);
    this.rA = rA;
    this.rB = rB;

    const mA = this.bodyA.invMass;
    const mB = this.bodyB.invMass;
    const iA = this.bodyA.invInertia;
    const iB = this.bodyB.invInertia;

    const k00 = mA + mB + rA.y * rA.y * iA + rB.y * rB.y * iB;
    const k01 = -rA.x * rA.y * iA - rB.x * rB.y * iB;
    const k10 = k01;
    const k11 = mA + mB + rA.x * rA.x * iA + rB.x * rB.x * iB;

    const det = k00 * k11 - k01 * k10;
    if (Math.abs(det) > 1e-8) {
      const invDet = 1 / det;
      this.m00 = k11 * invDet;
      this.m01 = -k01 * invDet;
      this.m10 = -k10 * invDet;
      this.m11 = k00 * invDet;
    } else {
      this.m00 = this.m01 = this.m10 = this.m11 = 0;
    }

    const kAngular = iA + iB;
    this.angularMass = kAngular > 1e-8 ? 1 / kAngular : 0;

    const anchorA = this.getAnchorA();
    const anchorB = this.getAnchorB();
    const posError = new Vec2(anchorB.x - anchorA.x, anchorB.y - anchorA.y);
    this.bias = new Vec2(posError.x * -PHYSICS.baumgarte * invDt, posError.y * -PHYSICS.baumgarte * invDt);

    let angleError = (this.bodyB.angle - this.bodyA.angle) - this.initialAngleDiff;
    while (angleError > Math.PI) angleError -= Math.PI * 2;
    while (angleError < -Math.PI) angleError += Math.PI * 2;
    this.angleBias = -PHYSICS.baumgarte * invDt * angleError;

    // Warm-start
    if (!this.bodyA.isStatic()) {
      this.bodyA.vel.x -= this.accumulatedLinearImpulse.x * mA;
      this.bodyA.vel.y -= this.accumulatedLinearImpulse.y * mA;
      this.bodyA.omega -= (crossVec(rA, this.accumulatedLinearImpulse) + this.accumulatedAngularImpulse) * iA;
    }
    if (!this.bodyB.isStatic()) {
      this.bodyB.vel.x += this.accumulatedLinearImpulse.x * mB;
      this.bodyB.vel.y += this.accumulatedLinearImpulse.y * mB;
      this.bodyB.omega += (crossVec(rB, this.accumulatedLinearImpulse) + this.accumulatedAngularImpulse) * iB;
    }
  }

  solveVelocity(dt) {
    if (this.isBroken) return;

    // Angular solve
    const wRel = this.bodyB.omega - this.bodyA.omega;
    const angImpulse = -(wRel - this.angleBias) * this.angularMass;
    this.accumulatedAngularImpulse += angImpulse;

    if (!this.bodyA.isStatic()) this.bodyA.omega -= angImpulse * this.bodyA.invInertia;
    if (!this.bodyB.isStatic()) this.bodyB.omega += angImpulse * this.bodyB.invInertia;

    // Linear solve
    const vA = this.bodyA.getVelocityAtWorldPoint(this.getAnchorA());
    const vB = this.bodyB.getVelocityAtWorldPoint(this.getAnchorB());
    const vRel = new Vec2(vB.x - vA.x, vB.y - vA.y);

    const cDot = new Vec2(vRel.x - this.bias.x, vRel.y - this.bias.y);
    const linImpulse = new Vec2(
      -(this.m00 * cDot.x + this.m01 * cDot.y),
      -(this.m10 * cDot.x + this.m11 * cDot.y)
    );

    this.accumulatedLinearImpulse.x += linImpulse.x;
    this.accumulatedLinearImpulse.y += linImpulse.y;

    if (!this.bodyA.isStatic()) {
      this.bodyA.vel.x -= linImpulse.x * this.bodyA.invMass;
      this.bodyA.vel.y -= linImpulse.y * this.bodyA.invMass;
      this.bodyA.omega -= crossVec(this.rA, linImpulse) * this.bodyA.invInertia;
    }
    if (!this.bodyB.isStatic()) {
      this.bodyB.vel.x += linImpulse.x * this.bodyB.invMass;
      this.bodyB.vel.y += linImpulse.y * this.bodyB.invMass;
      this.bodyB.omega += crossVec(this.rB, linImpulse) * this.bodyB.invInertia;
    }

    const currentForce = this.accumulatedLinearImpulse.len() / (dt || 1);
    const currentTorque = Math.abs(this.accumulatedAngularImpulse) / (dt || 1);
    this.stress = Math.min(1.0, Math.max(currentForce / this.breakForce, currentTorque / this.breakTorque));

    if (currentForce > this.breakForce || currentTorque > this.breakTorque) {
      this.isBroken = true;
    }
  }
}

/** Spring or Cable Joint maintaining target distance with stiffness and damping */
export class SpringJoint extends Joint {
  /**
   * @param {import('./rigidbody.js').RigidBody} bodyA
   * @param {import('./rigidbody.js').RigidBody} bodyB
   * @param {Vec2} anchorAWorld
   * @param {Vec2} anchorBWorld
   * @param {Object} [options]
   */
  constructor(bodyA, bodyB, anchorAWorld, anchorBWorld, options = {}) {
    super(bodyA, bodyB, options);
    this.type = 'spring';
    this.localAnchorA = bodyA.worldToLocal(anchorAWorld);
    this.localAnchorB = bodyB.worldToLocal(anchorBWorld);
    this.targetLength = options.length ?? anchorAWorld.dist(anchorBWorld);
    this.stiffness = options.stiffness ?? 800;
    this.damping = options.damping ?? 35;
    this.isRope = options.isRope || false; // If true, only resists stretching
  }

  getAnchorA() {
    return this.bodyA.localToWorld(this.localAnchorA);
  }

  getAnchorB() {
    return this.bodyB.localToWorld(this.localAnchorB);
  }

  applyForces() {
    if (this.isBroken) return;
    const aA = this.getAnchorA();
    const aB = this.getAnchorB();
    const d = new Vec2(aB.x - aA.x, aB.y - aA.y);
    const currentLen = d.len();

    if (currentLen < 1e-4) return;
    const delta = currentLen - this.targetLength;

    if (this.isRope && delta <= 0) {
      this.stress = 0;
      return;
    }

    const u = new Vec2(d.x / currentLen, d.y / currentLen);
    const vA = this.bodyA.getVelocityAtWorldPoint(aA);
    const vB = this.bodyB.getVelocityAtWorldPoint(aB);
    const vRel = new Vec2(vB.x - vA.x, vB.y - vA.y);
    const vDamp = dotVec(vRel, u);

    const springMag = -this.stiffness * delta - this.damping * vDamp;
    const fA = new Vec2(-u.x * springMag, -u.y * springMag);
    const fB = new Vec2(u.x * springMag, u.y * springMag);

    this.bodyA.applyForce(fA, aA);
    this.bodyB.applyForce(fB, aB);

    this.stress = Math.min(1.0, Math.abs(springMag) / this.breakForce);
    if (Math.abs(springMag) > this.breakForce) {
      this.isBroken = true;
    }
  }

  preStep() {}
  solveVelocity() {}
}
