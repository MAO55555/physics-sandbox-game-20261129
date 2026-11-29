// 2D Vector mathematics and geometric primitives
export class Vec2 {
  /** @param {number} x @param {number} y */
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }

  copy(v) {
    this.x = v.x;
    this.y = v.y;
    return this;
  }

  clone() {
    return new Vec2(this.x, this.y);
  }

  add(v) {
    this.x += v.x;
    this.y += v.y;
    return this;
  }

  sub(v) {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }

  scale(s) {
    this.x *= s;
    this.y *= s;
    return this;
  }

  dot(v) {
    return this.x * v.x + this.y * v.y;
  }

  cross(v) {
    return this.x * v.y - this.y * v.x;
  }

  lenSq() {
    return this.x * this.x + this.y * this.y;
  }

  len() {
    return Math.hypot(this.x, this.y);
  }

  norm() {
    const l = this.len();
    if (l > 1e-8) {
      this.x /= l;
      this.y /= l;
    }
    return this;
  }

  perp() {
    const px = -this.y;
    this.y = this.x;
    this.x = px;
    return this;
  }

  rot(angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const nx = this.x * c - this.y * s;
    this.y = this.x * s + this.y * c;
    this.x = nx;
    return this;
  }

  distSq(v) {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    return dx * dx + dy * dy;
  }

  dist(v) {
    return Math.hypot(this.x - v.x, this.y - v.y);
  }
}

/** Vector factory */
export function vec(x = 0, y = 0) {
  return new Vec2(x, y);
}

/** Vector addition (a + b) */
export function addVec(a, b) {
  return new Vec2(a.x + b.x, a.y + b.y);
}

/** Vector subtraction (a - b) */
export function subVec(a, b) {
  return new Vec2(a.x - b.x, a.y - b.y);
}

/** Vector scaled by scalar */
export function scaleVec(v, s) {
  return new Vec2(v.x * s, v.y * s);
}

/** 2D cross product of scalar and vector (s x v = (-s * v.y, s * v.x)) */
export function crossSV(s, v) {
  return new Vec2(-s * v.y, s * v.x);
}

/** 2D cross product of vector and scalar (v x s = (s * v.y, -s * v.x)) */
export function crossVS(v, s) {
  return new Vec2(s * v.y, -s * v.x);
}

/** Dot product between two vectors */
export function dotVec(a, b) {
  return a.x * b.x + a.y * b.y;
}

/** 2D Cross product between two vectors (a.x * b.y - a.y * b.x) */
export function crossVec(a, b) {
  return a.x * b.y - a.y * b.x;
}

/** Linear interpolation between two vectors */
export function lerpVec(a, b, t) {
  return new Vec2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
}

/** Distance between two vectors */
export function distVec(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
