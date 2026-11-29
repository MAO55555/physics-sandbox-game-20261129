// Particle systems for sparks, wood splinters, glass shards, dust, smoke, and explosions
import { Vec2 } from './vec2.js';

export class Particle {
  constructor() {
    this.pos = new Vec2();
    this.vel = new Vec2();
    this.life = 0;
    this.maxLife = 1;
    this.size = 2;
    this.color = '#ffffff';
    this.alpha = 1;
    this.type = 'spark'; // 'spark' | 'splinter' | 'glass' | 'dust' | 'fire' | 'smoke' | 'shockwave'
    this.angle = 0;
    this.omega = 0;
  }
}

export class ParticleSystem {
  constructor() {
    /** @type {Particle[]} */
    this.particles = [];
  }

  emit(type, pos, vel, size, color, maxLife) {
    if (this.particles.length > 500) {
      this.particles.shift(); // Evict oldest
    }
    const p = new Particle();
    p.type = type;
    p.pos.copy(pos);
    p.vel.copy(vel);
    p.size = size;
    p.color = color;
    p.maxLife = maxLife;
    p.life = maxLife;
    p.alpha = 1.0;
    p.angle = Math.random() * Math.PI * 2;
    p.omega = (Math.random() - 0.5) * 12;
    this.particles.push(p);
  }

  emitSparks(pos, normal, count = 12) {
    for (let i = 0; i < count; i += 1) {
      const spread = (Math.random() - 0.5) * 1.8;
      const speed = 80 + Math.random() * 220;
      const angle = Math.atan2(normal.y, normal.x) + spread;
      const vel = new Vec2(Math.cos(angle) * speed, Math.sin(angle) * speed);
      this.emit('spark', pos, vel, 2 + Math.random() * 2, '#ffea00', 0.35 + Math.random() * 0.4);
    }
  }

  emitSplinters(pos, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 160;
      const vel = new Vec2(Math.cos(angle) * speed, Math.sin(angle) * speed);
      const color = Math.random() > 0.4 ? '#b87333' : '#8d4c1e';
      this.emit('splinter', pos, vel, 3 + Math.random() * 5, color, 0.6 + Math.random() * 0.6);
    }
  }

  emitGlassShards(pos, count = 22) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 240;
      const vel = new Vec2(Math.cos(angle) * speed, Math.sin(angle) * speed);
      this.emit('glass', pos, vel, 4 + Math.random() * 8, 'rgba(180, 230, 245, 0.85)', 0.8 + Math.random() * 0.6);
    }
  }

  emitDust(pos, count = 8) {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.6;
      const speed = 20 + Math.random() * 80;
      const vel = new Vec2(Math.cos(angle) * speed, Math.sin(angle) * speed);
      this.emit('dust', pos, vel, 6 + Math.random() * 10, 'rgba(180, 160, 140, 0.6)', 0.5 + Math.random() * 0.5);
    }
  }

  emitThrusterPlume(pos, dir, intensity = 1.0) {
    const opp = new Vec2(-dir.x, -dir.y);
    for (let i = 0; i < 3; i += 1) {
      const spread = (Math.random() - 0.5) * 0.45;
      const speed = (220 + Math.random() * 180) * intensity;
      const angle = Math.atan2(opp.y, opp.x) + spread;
      const vel = new Vec2(Math.cos(angle) * speed, Math.sin(angle) * speed);
      const colors = ['#ffffff', '#ffdd00', '#ff5500', '#ff1100'];
      const c = colors[Math.floor(Math.random() * colors.length)];
      this.emit('fire', pos, vel, 6 + Math.random() * 8, c, 0.25 + Math.random() * 0.2);
    }
  }

  emitExplosion(pos, radius = 160) {
    // Shockwave ring
    this.emit('shockwave', pos, new Vec2(0, 0), radius, 'rgba(255, 230, 150, 0.9)', 0.4);

    // Fireball center
    for (let i = 0; i < 35; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 320;
      const vel = new Vec2(Math.cos(angle) * speed, Math.sin(angle) * speed);
      const colors = ['#ffffff', '#ffea00', '#ff5722', '#d50000'];
      const c = colors[Math.floor(Math.random() * colors.length)];
      this.emit('fire', pos, vel, 12 + Math.random() * 18, c, 0.4 + Math.random() * 0.4);
    }

    // Flying smoke and debris
    for (let i = 0; i < 25; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 200;
      const vel = new Vec2(Math.cos(angle) * speed, Math.sin(angle) * speed);
      this.emit('smoke', pos, vel, 16 + Math.random() * 20, 'rgba(60, 60, 60, 0.7)', 0.8 + Math.random() * 0.8);
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      p.alpha = Math.max(0, p.life / p.maxLife);

      // Physics integration
      p.pos.x += p.vel.x * dt;
      p.pos.y += p.vel.y * dt;
      p.angle += p.omega * dt;

      if (p.type === 'spark' || p.type === 'splinter' || p.type === 'glass') {
        p.vel.y += 650 * dt; // Gravity
        p.vel.x *= Math.max(0, 1 - 0.5 * dt);
      } else if (p.type === 'dust' || p.type === 'smoke') {
        p.vel.y -= 25 * dt; // Slight buoyancy
        p.vel.scale(Math.max(0, 1 - 1.2 * dt));
        p.size += 14 * dt;
      } else if (p.type === 'shockwave') {
        p.size += 450 * dt;
      }
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      ctx.save();
      ctx.globalAlpha = p.alpha;

      if (p.type === 'shockwave') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * p.alpha;
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'splinter') {
        ctx.translate(p.pos.x, p.pos.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.2, p.size, p.size * 0.4);
      } else if (p.type === 'glass') {
        ctx.translate(p.pos.x, p.pos.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-p.size * 0.5, -p.size * 0.5);
        ctx.lineTo(p.size * 0.5, -p.size * 0.2);
        ctx.lineTo(p.size * 0.3, p.size * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (p.type === 'fire') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'dust' || p.type === 'smoke') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
