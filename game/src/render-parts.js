// Procedural rendering of materials: wood grain, steel truss girders, stone, rubber, glass, and TNT
import { PALETTE } from './config.js';

export class PartsRenderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /**
   * Render dynamic or static rigid body with procedural material textures
   * @param {import('./rigidbody.js').RigidBody} body
   */
  drawBody(body) {
    if (body.destroyed || body.shattered) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(body.pos.x, body.pos.y);
    ctx.rotate(body.angle);

    const mat = body.material.id;

    if (body.shape.type === 2) { // Box Shape
      const hw = body.shape.halfWidth;
      const hh = body.shape.halfHeight;

      if (mat === 'wood') {
        this.drawWoodPlank(-hw, -hh, hw * 2, hh * 2);
      } else if (mat === 'steel') {
        if (body.isThruster) {
          this.drawThrusterBody(-hw, -hh, hw * 2, hh * 2, body.isFiring);
        } else {
          this.drawSteelGirder(-hw, -hh, hw * 2, hh * 2);
        }
      } else if (mat === 'stone') {
        this.drawStoneBlock(-hw, -hh, hw * 2, hh * 2);
      } else if (mat === 'glass') {
        this.drawGlassPane(-hw, -hh, hw * 2, hh * 2);
      } else if (mat === 'tnt') {
        this.drawTNTCrate(-hw, -hh, hw * 2, hh * 2);
      } else {
        // Generic box
        ctx.fillStyle = body.color || '#666';
        ctx.fillRect(-hw, -hh, hw * 2, hh * 2);
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
      }
    } else if (body.shape.type === 1) { // Circle Shape
      const r = body.shape.radius;
      if (mat === 'rubber') {
        this.drawRubberWheel(0, 0, r, body.isMotor);
      } else {
        // Steel / Iron Ball
        this.drawIronBall(0, 0, r);
      }
    }

    ctx.restore();
  }

  drawWoodPlank(x, y, w, h) {
    const ctx = this.ctx;
    // Base amber wood fill
    ctx.fillStyle = '#b87333';
    ctx.fillRect(x, y, w, h);

    // Lengthwise wood grain lines
    ctx.strokeStyle = 'rgba(100, 45, 12, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + h * 0.3);
    ctx.lineTo(x + w - 4, y + h * 0.3);
    ctx.moveTo(x + 4, y + h * 0.7);
    ctx.lineTo(x + w - 4, y + h * 0.7);
    ctx.stroke();

    // Wood knot
    if (w > 60) {
      ctx.fillStyle = 'rgba(80, 30, 8, 0.4)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.4, y + h * 0.5, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer border
    ctx.strokeStyle = '#6d3c1b';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y, w, h);

    // End fasteners
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(x + 5, y + h * 0.5, 2, 0, Math.PI * 2);
    ctx.arc(x + w - 5, y + h * 0.5, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSteelGirder(x, y, w, h) {
    const ctx = this.ctx;
    // Metallic slate-blue base
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#64748b');
    grad.addColorStop(0.5, '#475569');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Diagonal truss cutouts if beam is long enough
    if (w > 36) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      const step = 28;
      const count = Math.floor((w - 16) / step);
      const startX = x + (w - count * step) * 0.5;

      for (let i = 0; i < count; i += 1) {
        const tx = startX + i * step;
        ctx.beginPath();
        if (i % 2 === 0) {
          ctx.moveTo(tx + 4, y + 3);
          ctx.lineTo(tx + step - 4, y + 3);
          ctx.lineTo(tx + step * 0.5, y + h - 3);
        } else {
          ctx.moveTo(tx + step * 0.5, y + 3);
          ctx.lineTo(tx + step - 4, y + h - 3);
          ctx.lineTo(tx + 4, y + h - 3);
        }
        ctx.closePath();
        ctx.fill();
      }
    }

    // Metallic highlight stripe along top
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(x, y, w, 2);

    // Outer border
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y, w, h);

    // Heavy rivets
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(x + 5, y + h * 0.5, 2.5, 0, Math.PI * 2);
    ctx.arc(x + w - 5, y + h * 0.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawStoneBlock(x, y, w, h) {
    const ctx = this.ctx;
    // Granite gray base
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x, y, w, h);

    // Beveled 3D borders
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 4, y + 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - 4, y + h - 4);
    ctx.lineTo(x + 4, y + h - 4);
    ctx.closePath();
    ctx.fill();

    // Dark border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  drawRubberWheel(cx, cy, r, isMotor = false) {
    const ctx = this.ctx;
    // Dark tire rubber
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Tread pattern lugs
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (r - 4), cy + Math.sin(ang) * (r - 4));
      ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      ctx.stroke();
    }

    // Steel / Copper Hubcap
    ctx.fillStyle = isMotor ? '#b45309' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isMotor ? '#78350f' : '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Wheel spokes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const ang = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * (r * 0.55), cy + Math.sin(ang) * (r * 0.55));
      ctx.stroke();
    }

    // Axle center bolt
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGlassPane(x, y, w, h) {
    const ctx = this.ctx;
    // Translucent light-cyan
    ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.fillRect(x, y, w, h);

    // Diagonal reflection shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.moveTo(x + 6, y + h - 4);
    ctx.lineTo(x + w * 0.4, y + 4);
    ctx.lineTo(x + w * 0.5, y + 4);
    ctx.lineTo(x + 16, y + h - 4);
    ctx.closePath();
    ctx.fill();

    // Crisp icy cyan edge
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y, w, h);
  }

  drawTNTCrate(x, y, w, h) {
    const ctx = this.ctx;
    // Safety red crate
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x, y, w, h);

    // Yellow warning bands
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x, y + 4, w, 4);
    ctx.fillRect(x, y + h - 8, w, 4);

    // Stencil "TNT" text
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', x + w * 0.5, y + h * 0.5);

    // Border
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  drawThrusterBody(x, y, w, h, isFiring = false) {
    const ctx = this.ctx;
    // Rocket fuselage (metallic gray/chrome)
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x, y, w, h);

    // Red nose tip
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x, y, 6, h);

    // Nozzle bell at rear
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + 6, y - 3);
    ctx.lineTo(x + w + 6, y + h + 3);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Border
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
  }

  drawIronBall(cx, cy, r) {
    const ctx = this.ctx;
    // Shaded metallic sphere with 3D specular highlight
    const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, 2, cx, cy, r);
    grad.addColorStop(0, '#f1f5f9');
    grad.addColorStop(0.3, '#94a3b8');
    grad.addColorStop(0.8, '#475569');
    grad.addColorStop(1, '#0f172a');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /**
   * Draw joint with stress-colored ring (green -> yellow -> red)
   * @param {import('./joints.js').Joint} joint
   */
  drawJoint(joint) {
    if (joint.isBroken) return;
    const ctx = this.ctx;

    if (joint.type === 'spring') {
      const p1 = joint.getAnchorA();
      const p2 = joint.getAnchorB();
      this.drawSpringCable(p1, p2, joint.stress);
      return;
    }

    const anchor = joint.getAnchorA ? joint.getAnchorA() : joint.bodyA.pos;

    // Stress coloring: 0 -> Green (#2ec4b6), 0.5 -> Yellow (#ffbe0b), 1.0 -> Red (#e71d36)
    const stress = joint.stress || 0;
    let r, g, b;
    if (stress < 0.5) {
      const t = stress / 0.5;
      r = Math.round(46 + (255 - 46) * t);
      g = Math.round(196 + (190 - 196) * t);
      b = Math.round(182 + (11 - 182) * t);
    } else {
      const t = (stress - 0.5) / 0.5;
      r = Math.round(255 + (231 - 255) * t);
      g = Math.round(190 + (29 - 190) * t);
      b = Math.round(11 + (54 - 11) * t);
    }
    const stressColor = `rgb(${r}, ${g}, ${b})`;

    ctx.save();
    // Outer stress glow if under heavy load
    if (stress > 0.6) {
      ctx.strokeStyle = stressColor;
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }

    // Pin ring
    ctx.fillStyle = stressColor;
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Central axle hole
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawSpringCable(p1, p2, stress = 0) {
    const ctx = this.ctx;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(p1.x, p1.y);
    ctx.rotate(angle);

    // Coiled wire zig-zag loops
    const coils = Math.max(6, Math.floor(dist / 14));
    const step = dist / coils;
    const amplitude = 7;

    ctx.strokeStyle = stress > 0.6 ? '#ef4444' : '#64748b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);

    for (let i = 1; i < coils; i += 1) {
      const x = i * step;
      const y = (i % 2 === 0 ? 1 : -1) * amplitude;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(dist, 0);
    ctx.stroke();

    // Anchor rings at each end
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.arc(dist, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draw ghost preview while building
   * @param {Object} preview
   */
  drawGhostPreview(preview) {
    if (!preview) return;
    const ctx = this.ctx;
    ctx.save();

    const color = preview.valid ? 'rgba(46, 196, 182, 0.75)' : 'rgba(231, 29, 54, 0.75)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;

    if (preview.type === 'beam') {
      const { p1, p2, length, cost } = preview;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Endpoint circles
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, 4, 0, Math.PI * 2);
      ctx.arc(p2.x, p2.y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Dimension & cost label badge
      const midX = (p1.x + p2.x) * 0.5;
      const midY = (p1.x + p2.x) * 0.5;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(midX - 35, midY - 26, 70, 20);

      ctx.fillStyle = '#ffffff';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${length}px  $${cost}`, midX, midY - 16);
    } else if (preview.type === 'prop') {
      const { pos, tool, cost } = preview;
      ctx.translate(pos.x, pos.y);
      ctx.rotate(preview.angle || 0);

      if (tool === 'wheel' || tool === 'motor') {
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(-20, -14, 40, 28);
      }

      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(-22, -32, 44, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`$${cost}`, 0, -23);
    }

    ctx.restore();
  }
}
