// 2D Rigid Body dynamics representation, state integration, and energy dissipation
import { Vec2 } from './vec2.js';
import { MATERIALS } from './materials.js';

let nextBodyId = 1;

export class RigidBody {
  /**
   * @param {Object} options
   * @param {Vec2} [options.pos]
   * @param {number} [options.angle]
   * @param {Object} options.shape
   * @param {Object} [options.material]
   * @param {string} [options.type] 'dynamic' | 'static' | 'kinematic'
   * @param {string} [options.name]
   */
  constructor(options = {}) {
    this.id = nextBodyId++;
    this.name = options.name || `body_${this.id}`;
    this.type = options.type || 'dynamic';
    this.shape = options.shape;
    this.material = options.material || MATERIALS.WOOD;

    this.pos = options.pos ? options.pos.clone() : new Vec2();
    this.vel = options.vel ? options.vel.clone() : new Vec2();
    this.force = new Vec2();

    this.angle = options.angle || 0;
    this.omega = options.omega || 0;
    this.torque = 0;

    this.linearDamping = options.linearDamping ?? 0.04;
    this.angularDamping = options.angularDamping ?? 0.08;

    this.friction = options.friction ?? this.material.friction;
    this.restitution = options.restitution ?? this.material.restitution;

    this.mass = 0;
    this.invMass = 0;
    this.inertia = 0;
    this.invInertia = 0;

    this.isAwake = true;
    this.sleepTimer = 0;
    this.destroyed = false;
    this.shattered = false;
    this.exploded = false;
    this.partTag = options.partTag || null;
    this.partId = options.partId || null;
    this.color = options.color || this.material.color;

    this.recomputeMassData();
  }

  recomputeMassData() {
    if (this.type === 'static') {
      this.mass = 0;
      this.invMass = 0;
      this.inertia = 0;
      this.invInertia = 0;
      return;
    }
    const md = this.shape.computeMass(this.material.density);
    this.mass = md.mass;
    this.invMass = md.mass > 0 ? 1 / md.mass : 0;
    this.inertia = md.inertia;
    this.invInertia = md.inertia > 0 ? 1 / md.inertia : 0;
  }

  isStatic() {
    return this.type === 'static' || this.invMass === 0;
  }

  wakeUp() {
    this.isAwake = true;
    this.sleepTimer = 0;
  }

  sleep() {
    if (this.isStatic()) return;
    this.isAwake = false;
    this.vel.set(0, 0);
    this.omega = 0;
    this.force.set(0, 0);
    this.torque = 0;
  }

  applyForce(f, worldPoint) {
    if (this.isStatic()) return;
    this.wakeUp();
    this.force.add(f);
    if (worldPoint) {
      const rx = worldPoint.x - this.pos.x;
      const ry = worldPoint.y - this.pos.y;
      this.torque += rx * f.y - ry * f.x;
    }
  }

  applyTorque(t) {
    if (this.isStatic()) return;
    this.wakeUp();
    this.torque += t;
  }

  applyImpulse(j, worldPoint) {
    if (this.isStatic()) return;
    this.wakeUp();
    this.vel.x += j.x * this.invMass;
    this.vel.y += j.y * this.invMass;
    if (worldPoint) {
      const rx = worldPoint.x - this.pos.x;
      const ry = worldPoint.y - this.pos.y;
      this.omega += (rx * j.y - ry * j.x) * this.invInertia;
    }
  }

  localToWorld(localPoint) {
    const c = Math.cos(this.angle);
    const s = Math.sin(this.angle);
    return new Vec2(
      this.pos.x + localPoint.x * c - localPoint.y * s,
      this.pos.y + localPoint.x * s + localPoint.y * c
    );
  }

  worldToLocal(worldPoint) {
    const dx = worldPoint.x - this.pos.x;
    const dy = worldPoint.y - this.pos.y;
    const c = Math.cos(-this.angle);
    const s = Math.sin(-this.angle);
    return new Vec2(dx * c - dy * s, dx * s + dy * c);
  }

  getVelocityAtWorldPoint(worldPoint) {
    const rx = worldPoint.x - this.pos.x;
    const ry = worldPoint.y - this.pos.y;
    return new Vec2(this.vel.x - this.omega * ry, this.vel.y + this.omega * rx);
  }

  computeAABB() {
    return this.shape.computeAABB(this.pos, this.angle);
  }

  integrateForces(dt, gravity) {
    if (this.isStatic() || !this.isAwake) return;
    this.vel.x += (gravity.x + this.force.x * this.invMass) * dt;
    this.vel.y += (gravity.y + this.force.y * this.invMass) * dt;
    this.omega += (this.torque * this.invInertia) * dt;

    // Apply damping
    const linDamp = Math.max(0, 1 - this.linearDamping * dt);
    const angDamp = Math.max(0, 1 - this.angularDamping * dt);
    this.vel.scale(linDamp);
    this.omega *= angDamp;

    // Reset accumulated external forces for this step
    this.force.set(0, 0);
    this.torque = 0;
  }

  integrateVelocities(dt) {
    if (this.isStatic() || !this.isAwake) return;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.angle += this.omega * dt;
  }
}

/** Reset global body counter (useful for deterministic tests) */
export function resetBodyIdCounter() {
  nextBodyId = 1;
}
