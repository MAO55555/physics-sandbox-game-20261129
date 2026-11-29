// World backdrop, procedural canyon environment, terrain, grids, and goal beacons
import { PALETTE, BUILDER } from './config.js';

export class WorldRenderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
    this.flagAnimTime = 0;
  }

  update(dt) {
    this.flagAnimTime += dt;
  }

  /**
   * Render sky gradient and parallax mountain silhouettes
   * @param {number} width
   * @param {number} height
   * @param {import('./camera.js').Camera} camera
   */
  drawBackdrop(width, height, camera) {
    const ctx = this.ctx;

    // 1. Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, '#101726');
    skyGrad.addColorStop(0.4, '#1b2a47');
    skyGrad.addColorStop(0.7, '#433d59');
    skyGrad.addColorStop(1.0, '#7a5148');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Warm canyon sun / ambient glow
    const sunGrad = ctx.createRadialGradient(width * 0.72, height * 0.35, 10, width * 0.72, height * 0.35, 320);
    sunGrad.addColorStop(0, 'rgba(255, 220, 160, 0.45)');
    sunGrad.addColorStop(0.5, 'rgba(255, 150, 90, 0.18)');
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Parallax Distant Mountain Silhouettes
    const camX = camera.pos.x;

    // Distant jagged mountains
    ctx.fillStyle = 'rgba(28, 35, 54, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 60) {
      const px = x + camX * 0.08;
      const h = Math.sin(px * 0.005) * 80 + Math.cos(px * 0.012) * 50 + 260;
      ctx.lineTo(x, height - h);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Mid-ground canyon cliffs
    ctx.fillStyle = 'rgba(56, 38, 42, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 80) {
      const px = x + camX * 0.2;
      const h = Math.sin(px * 0.008) * 110 + Math.cos(px * 0.018) * 40 + 200;
      ctx.lineTo(x, height - h);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Draw building grid with snap points inside the build zone
   * @param {Object} buildZone
   * @param {boolean} showSnapDots
   */
  drawGrid(buildZone, showSnapDots = true) {
    const ctx = this.ctx;
    if (!buildZone) return;

    const gs = BUILDER.gridSize;
    ctx.save();

    // Subtle build zone background fill
    ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
    ctx.fillRect(buildZone.minX, buildZone.minY, buildZone.maxX - buildZone.minX, buildZone.maxY - buildZone.minY);

    // Dashed border around build zone
    ctx.strokeStyle = 'rgba(46, 196, 182, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(buildZone.minX, buildZone.minY, buildZone.maxX - buildZone.minX, buildZone.maxY - buildZone.minY);
    ctx.setLineDash([]);

    // Grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.ceil(buildZone.minX / gs) * gs; x <= buildZone.maxX; x += gs) {
      ctx.moveTo(x, buildZone.minY);
      ctx.lineTo(x, buildZone.maxY);
    }
    for (let y = Math.ceil(buildZone.minY / gs) * gs; y <= buildZone.maxY; y += gs) {
      ctx.moveTo(buildZone.minX, y);
      ctx.lineTo(buildZone.maxX, y);
    }
    ctx.stroke();

    // Snap dots
    if (showSnapDots) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      for (let x = Math.ceil(buildZone.minX / gs) * gs; x <= buildZone.maxX; x += gs) {
        for (let y = Math.ceil(buildZone.minY / gs) * gs; y <= buildZone.maxY; y += gs) {
          ctx.beginPath();
          ctx.arc(x, y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  /**
   * Render static terrain body (cliffs, ledges, ramps)
   * @param {import('./rigidbody.js').RigidBody} body
   */
  drawTerrainBody(body) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(body.pos.x, body.pos.y);
    ctx.rotate(body.angle);

    if (body.shape.type === 2) { // Box
      const hw = body.shape.halfWidth;
      const hh = body.shape.halfHeight;

      // Dark brown canyon earth fill
      const grad = ctx.createLinearGradient(0, -hh, 0, hh);
      grad.addColorStop(0, '#5a3d31');
      grad.addColorStop(0.3, '#3e2723');
      grad.addColorStop(1, '#241411');
      ctx.fillStyle = grad;
      ctx.fillRect(-hw, -hh, hw * 2, hh * 2);

      // Top grassy/rocky cap ledge
      ctx.fillStyle = '#7a5445';
      ctx.fillRect(-hw, -hh, hw * 2, 7);

      // Strata stripes along canyon wall
      ctx.fillStyle = 'rgba(30, 16, 12, 0.45)';
      ctx.fillRect(-hw, -hh + 20, hw * 2, 8);
      ctx.fillRect(-hw, -hh + 48, hw * 2, 12);

      // Border outline
      ctx.strokeStyle = '#2b1813';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
    } else if (body.shape.type === 1) { // Anchor plate (circle)
      const r = body.shape.radius;
      // Steel mounting plate
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Industrial bolts around perimeter
      ctx.fillStyle = '#94a3b8';
      for (let i = 0; i < 4; i += 1) {
        const ang = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * (r - 4), Math.sin(ang) * (r - 4), 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Central axle ring
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Draw checkered destination goal flag
   * @param {number} x
   * @param {number} y
   */
  drawGoalFlag(x, y) {
    const ctx = this.ctx;
    ctx.save();

    // Flagpole
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x - 2, y - 60, 4, 60);

    // Pole tip golden ball
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x, y - 62, 5, 0, Math.PI * 2);
    ctx.fill();

    // Waving checkered flag
    const wave = Math.sin(this.flagAnimTime * 4) * 5;
    const fw = 34;
    const fh = 22;

    ctx.save();
    ctx.translate(x + 2, y - 58);

    // Checkered pattern
    const rows = 3;
    const cols = 4;
    const cw = fw / cols;
    const ch = fh / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const isWhite = (r + c) % 2 === 0;
        ctx.fillStyle = isWhite ? '#f8f9fa' : '#111827';
        const waveOff = (c / cols) * wave;
        ctx.fillRect(c * cw, r * ch + waveOff, cw, ch);
      }
    }

    // Flag border
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, fw, fh);
    ctx.restore();

    // Green goal beacon circle on ground
    ctx.strokeStyle = 'rgba(46, 196, 182, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(x, y, 40, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  /**
   * Draw red/yellow laser demolition target height line
   * @param {number} targetY
   * @param {number} minX
   * @param {number} maxX
   */
  drawDemolitionTargetLine(targetY, minX = 400, maxX = 900) {
    const ctx = this.ctx;
    ctx.save();

    // Glowing laser line
    ctx.strokeStyle = 'rgba(231, 29, 54, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(minX, targetY);
    ctx.lineTo(maxX, targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Target label badge
    ctx.fillStyle = 'rgba(231, 29, 54, 0.9)';
    ctx.fillRect(minX + 15, targetY - 24, 160, 20);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▼ DEMOLITION TARGET ▼', minX + 95, targetY - 14);

    ctx.restore();
  }
}
