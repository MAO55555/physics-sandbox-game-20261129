// Geometric shape definitions and inertia / AABB calculations
import { Vec2 } from './vec2.js';

export const SHAPE_CIRCLE = 1;
export const SHAPE_BOX = 2;
export const SHAPE_POLYGON = 3;

/** Circle geometry shape */
export class CircleShape {
  /** @param {number} radius @param {Vec2} [offset] */
  constructor(radius, offset = new Vec2(0, 0)) {
    this.type = SHAPE_CIRCLE;
    this.radius = radius;
    this.offset = offset;
  }

  computeMass(density) {
    if (density <= 0) return { mass: 0, inertia: 0 };
    const area = Math.PI * this.radius * this.radius;
    const mass = density * area * 0.001; // calibrated for screen-pixel units and realistic breaking forces
    const inertia = 0.5 * mass * this.radius * this.radius;
    return { mass, inertia };
  }

  computeAABB(pos, angle) {
    let center = pos;
    if (this.offset.x !== 0 || this.offset.y !== 0) {
      const off = this.offset.clone().rot(angle);
      center = new Vec2(pos.x + off.x, pos.y + off.y);
    }
    return {
      minX: center.x - this.radius,
      minY: center.y - this.radius,
      maxX: center.x + this.radius,
      maxY: center.y + this.radius,
    };
  }
}

/** Oriented Bounding Box geometry shape */
export class BoxShape {
  /** @param {number} width @param {number} height @param {Vec2} [offset] */
  constructor(width, height, offset = new Vec2(0, 0)) {
    this.type = SHAPE_BOX;
    this.width = width;
    this.height = height;
    this.halfWidth = width * 0.5;
    this.halfHeight = height * 0.5;
    this.offset = offset;
  }

  computeMass(density) {
    if (density <= 0) return { mass: 0, inertia: 0 };
    const area = this.width * this.height;
    const mass = density * area * 0.001; // calibrated for screen-pixel units and realistic breaking forces
    const inertia = (mass * (this.width * this.width + this.height * this.height)) / 12;
    return { mass, inertia };
  }

  getVertices(pos, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const hw = this.halfWidth;
    const hh = this.halfHeight;
    const ox = this.offset.x * c - this.offset.y * s;
    const oy = this.offset.x * s + this.offset.y * c;
    const cx = pos.x + ox;
    const cy = pos.y + oy;

    const dx1 = hw * c - hh * s;
    const dy1 = hw * s + hh * c;
    const dx2 = -hw * c - hh * s;
    const dy2 = -hw * s + hh * c;

    return [
      new Vec2(cx + dx1, cy + dy1), // top-right
      new Vec2(cx + dx2, cy + dy2), // top-left
      new Vec2(cx - dx1, cy - dy1), // bottom-left
      new Vec2(cx - dx2, cy - dy2), // bottom-right
    ];
  }

  getNormals(angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
      new Vec2(c, s),   // right normal
      new Vec2(-s, c),  // up normal
    ];
  }

  computeAABB(pos, angle) {
    const verts = this.getVertices(pos, angle);
    let minX = verts[0].x;
    let maxX = verts[0].x;
    let minY = verts[0].y;
    let maxY = verts[0].y;
    for (let i = 1; i < 4; i += 1) {
      const v = verts[i];
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
    }
    return { minX, minY, maxX, maxY };
  }
}
