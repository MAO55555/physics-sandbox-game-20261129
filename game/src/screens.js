// Title Screen, Level Select menu, and Controls/Help overlays
import { LEVELS } from './levels.js';
import { GAME_TITLE } from './config.js';

export class ScreenManager {
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} [options]
   */
  constructor(ctx, options = {}) {
    this.ctx = ctx;
    this.currentScreen = 'title'; // 'title' | 'select' | 'game' | 'help'
    this.onSelectLevel = options.onSelectLevel || null;
    this.levelProgress = options.levelProgress || {}; // { levelId: { stars, bestCost } }
    this.animTime = 0;
  }

  update(dt) {
    this.animTime += dt;
  }

  setScreen(screen) {
    this.currentScreen = screen;
  }

  draw(width, height) {
    if (this.currentScreen === 'title') {
      this.drawTitleScreen(width, height);
    } else if (this.currentScreen === 'select') {
      this.drawLevelSelectScreen(width, height);
    } else if (this.currentScreen === 'help') {
      this.drawHelpScreen(width, height);
    }
  }

  drawTitleScreen(width, height) {
    const ctx = this.ctx;
    ctx.save();

    // Dark gradient background with subtle canyon lighting
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#332724');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Decorative background engineering grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Glowing logo
    const cx = width * 0.5;
    const cy = height * 0.35;

    ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
    ctx.beginPath();
    ctx.arc(cx, cy, 180, 0, Math.PI * 2);
    ctx.fill();

    // Logo Text: CONTRAPTION CANYON
    ctx.font = '900 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 3D Drop Shadow
    ctx.fillStyle = '#090d16';
    ctx.fillText(GAME_TITLE.toUpperCase(), cx + 4, cy + 4);
    ctx.fillStyle = '#b45309';
    ctx.fillText(GAME_TITLE.toUpperCase(), cx + 2, cy + 2);

    // Primary Gradient Text
    const textGrad = ctx.createLinearGradient(0, cy - 30, 0, cy + 30);
    textGrad.addColorStop(0, '#fbbf24');
    textGrad.addColorStop(0.5, '#f59e0b');
    textGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = textGrad;
    ctx.fillText(GAME_TITLE.toUpperCase(), cx, cy);

    // Subtitle
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('2D RIGID-BODY PHYSICS ENGINE & ENGINEERING SANDBOX', cx, cy + 46);

    // Feature Badges
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px sans-serif';
    ctx.fillText('★ Custom Impulse Solver  •  Breakable Joints  •  Explosive TNT  •  Shatterable Glass ★', cx, cy + 74);

    // Menu Action Buttons
    const btnW = 240;
    const btnH = 50;
    const startY = cy + 120;

    // 1. Play Challenges Button
    const b1Y = startY;
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(cx - btnW * 0.5, b1Y, btnW, btnH);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - btnW * 0.5, b1Y, btnW, btnH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('PLAY CHALLENGES', cx, b1Y + 25);

    // 2. Free Sandbox Button
    const b2Y = startY + 65;
    ctx.fillStyle = '#059669';
    ctx.fillRect(cx - btnW * 0.5, b2Y, btnW, btnH);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - btnW * 0.5, b2Y, btnW, btnH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('FREE SANDBOX', cx, b2Y + 25);

    // 3. How to Play Button
    const b3Y = startY + 130;
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - btnW * 0.5, b3Y, btnW, btnH);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - btnW * 0.5, b3Y, btnW, btnH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('HOW TO PLAY', cx, b3Y + 25);

    ctx.restore();
  }

  drawLevelSelectScreen(width, height) {
    const ctx = this.ctx;
    ctx.save();

    // Dark backdrop
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);

    // Header
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SELECT A CHALLENGE', width * 0.5, 60);

    // Back to Title button
    ctx.fillStyle = '#334155';
    ctx.fillRect(40, 35, 100, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('◀ BACK', 90, 53);

    // Grid of level cards (3 cols x 2 rows)
    const cardW = 320;
    const cardH = 180;
    const gapX = 30;
    const gapY = 24;
    const startX = (width - (3 * cardW + 2 * gapX)) * 0.5;
    const startY = 110;

    for (let i = 0; i < 6; i += 1) {
      const level = LEVELS[i];
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      // Card background
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.fillRect(x, y, cardW, cardH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, cardW, cardH);

      // Category tag badge
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(x + 16, y + 16, 75, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(level.category.toUpperCase(), x + 16 + 37, y + 27);

      // Level Title
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Level ${level.id}: ${level.name}`, x + 16, y + 64);

      // Objective description
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.fillText(level.objective, x + 16, y + 88);

      // Budget label
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`Budget: $${level.budget}`, x + 16, y + 115);

      // Star badges
      const prog = this.levelProgress[level.id] || { stars: 0 };
      const starY = y + 145;
      for (let s = 1; s <= 3; s += 1) {
        const earned = s <= prog.stars;
        ctx.fillStyle = earned ? '#fbbf24' : '#475569';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('★', x + 16 + (s - 1) * 28, starY);
      }

      // Play button on card
      ctx.fillStyle = '#10b981';
      ctx.fillRect(x + cardW - 90, y + cardH - 45, 75, 32);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('START', x + cardW - 90 + 37, y + cardH - 29);
    }

    ctx.restore();
  }

  drawHelpScreen(width, height) {
    const ctx = this.ctx;
    ctx.save();

    // Dark backdrop overlay
    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fillRect(0, 0, width, height);

    const cx = width * 0.5;
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOW TO PLAY & CONTROLS', cx, 65);

    // Back button
    ctx.fillStyle = '#334155';
    ctx.fillRect(40, 45, 100, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('◀ BACK', 90, 63);

    // Two column layout: Building & Driving
    const colW = 520;
    const colY = 110;

    // Left Column: Construction
    const c1X = cx - colW - 20;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(c1X, colY, colW, 460);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(c1X, colY, colW, 460);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🔨 CONSTRUCTION MODE', c1X + 24, colY + 36);

    const buildLines = [
      '• Click & Drag: Draw beams (Wood Planks, Steel Girders, Springs) between snap points.',
      '• Click: Place props (Wheels, Motor Wheels, Stone Blocks, TNT, Rockets, Balls).',
      '• Auto-Connect: Placing parts on existing node anchors automatically joins them!',
      '• Tools [1 - 9]: Quick-select parts from the bottom toolbar.',
      '• Rotate [Q / E / Wheel]: Rotate props and rocket thruster orientation.',
      '• Undo [Z] / Clear [C]: Undo the last action or clear your build.',
      '• Delete [X]: Click any part to delete it and refund budget.',
      '• Grid [G]: Toggle grid snapping on or off.',
      '• Stress Monitoring: Joints display real-time stress from green -> yellow -> red!',
    ];

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    for (let i = 0; i < buildLines.length; i += 1) {
      ctx.fillText(buildLines[i], c1X + 24, colY + 75 + i * 40);
    }

    // Right Column: Simulation & Driving
    const c2X = cx + 20;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(c2X, colY, colW, 460);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(c2X, colY, colW, 460);

    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('🚀 SIMULATION & DRIVING', c2X + 24, colY + 36);

    const playLines = [
      '• Play / Pause [Space]: Test your construction against realistic gravity & physics.',
      '• Reset [R]: Return immediately to construction mode to tweak your design.',
      '• Steer Motors [A / D] or [← / →]: Drive motorized vehicle wheels forward and reverse.',
      '• Fire Thrusters [W] or [↑]: Ignite rocket engines for high-thrust leaps.',
      '• Breakable Joints: Excessive forces cause pins and welds to snap dramatically!',
      '• Destructible Materials: Glass shatters into shards; TNT detonates with shockwaves.',
      '• Objectives & Stars: Complete levels under budget to earn 1, 2, or 3 Gold Stars!',
    ];

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    for (let i = 0; i < playLines.length; i += 1) {
      ctx.fillText(playLines[i], c2X + 24, colY + 75 + i * 40);
    }

    ctx.restore();
  }

  handlePointerDown(x, y, width, height) {
    if (this.currentScreen === 'title') {
      const cx = width * 0.5;
      const cy = height * 0.35;
      const btnW = 240;
      const btnH = 50;
      const startY = cy + 120;

      // Play Challenges
      if (x >= cx - btnW * 0.5 && x <= cx + btnW * 0.5 && y >= startY && y <= startY + btnH) {
        this.setScreen('select');
        return true;
      }
      // Free Sandbox
      if (x >= cx - btnW * 0.5 && x <= cx + btnW * 0.5 && y >= startY + 65 && y <= startY + 65 + btnH) {
        if (this.onSelectLevel) this.onSelectLevel(LEVELS.find((l) => l.id === 0));
        return true;
      }
      // How to Play
      if (x >= cx - btnW * 0.5 && x <= cx + btnW * 0.5 && y >= startY + 130 && y <= startY + 130 + btnH) {
        this.setScreen('help');
        return true;
      }
    } else if (this.currentScreen === 'select') {
      // Back button
      if (x >= 40 && x <= 140 && y >= 35 && y <= 71) {
        this.setScreen('title');
        return true;
      }

      // Check level cards
      const cardW = 320;
      const cardH = 180;
      const gapX = 30;
      const gapY = 24;
      const startX = (width - (3 * cardW + 2 * gapX)) * 0.5;
      const startY = 110;

      for (let i = 0; i < 6; i += 1) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const bx = startX + col * (cardW + gapX);
        const by = startY + row * (cardH + gapY);

        if (x >= bx && x <= bx + cardW && y >= by && y <= by + cardH) {
          if (this.onSelectLevel) this.onSelectLevel(LEVELS[i]);
          return true;
        }
      }
    } else if (this.currentScreen === 'help') {
      // Back button
      if (x >= 40 && x <= 140 && y >= 45 && y <= 81) {
        this.setScreen('title');
        return true;
      }
    }

    return false;
  }
}
