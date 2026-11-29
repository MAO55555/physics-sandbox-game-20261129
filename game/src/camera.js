// 2D Camera with smooth target tracking, screen shake, and coordinate transformations
import { Vec2 } from './vec2.js';
import { VIEWPORT } from './config.js';

export class Camera {
  constructor() {
    this.pos = new Vec2(640, 360);
    this.target = new Vec2(640, 360);
    this.zoom = 1.0;
    this.targetZoom = 1.0;

    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeOffset = new Vec2();

    this.screenWidth = VIEWPORT.width;
    this.screenHeight = VIEWPORT.height;
  }

  resize(w, h) {
    this.screenWidth = w;
    this.screenHeight = h;
  }

  setTarget(pos, immediate = false) {
    this.target.copy(pos);
    if (immediate) {
      this.pos.copy(pos);
    }
  }

  addShake(intensity, duration = 0.4) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
  }

  update(dt) {
    // Smooth camera tracking
    const lerpSpeed = 4.5 * dt;
    this.pos.x += (this.target.x - this.pos.x) * lerpSpeed;
    this.pos.y += (this.target.y - this.pos.y) * lerpSpeed;
    this.zoom += (this.targetZoom - this.zoom) * lerpSpeed;

    // Screen shake decay
    if (this.shakeDuration > 0) {
      this.shakeDuration -= dt;
      const mag = this.shakeIntensity * (this.shakeDuration / 0.4);
      this.shakeOffset.set((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      if (this.shakeDuration <= 0) {
        this.shakeIntensity = 0;
        this.shakeOffset.set(0, 0);
      }
    } else {
      this.shakeOffset.set(0, 0);
    }
  }

  /** Convert screen pixels to world coordinates */
  screenToWorld(screenX, screenY) {
    const cx = this.screenWidth * 0.5;
    const cy = this.screenHeight * 0.5;
    const wx = (screenX - cx) / this.zoom + this.pos.x + this.shakeOffset.x;
    const wy = (screenY - cy) / this.zoom + this.pos.y + this.shakeOffset.y;
    return new Vec2(wx, wy);
  }

  /** Convert world coordinates to screen pixels */
  worldToScreen(worldX, worldY) {
    const cx = this.screenWidth * 0.5;
    const cy = this.screenHeight * 0.5;
    const sx = (worldX - (this.pos.x + this.shakeOffset.x)) * this.zoom + cx;
    const sy = (worldY - (this.pos.y + this.shakeOffset.y)) * this.zoom + cy;
    return new Vec2(sx, sy);
  }

  /** Apply camera transform to 2D canvas context */
  apply(ctx) {
    const cx = this.screenWidth * 0.5;
    const cy = this.screenHeight * 0.5;
    ctx.translate(cx, cy);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-(this.pos.x + this.shakeOffset.x), -(this.pos.y + this.shakeOffset.y));
  }
}
