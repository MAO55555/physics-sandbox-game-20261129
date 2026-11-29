// HUD meters, toolbar buttons, dialog cards, and interactive UI styling
import { PALETTE, PART_TYPES } from './config.js';

export class UIRenderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor(ctx) {
    this.ctx = ctx;
  }

  /**
   * Render top HUD: Level title, budget meter, timer, and controls prompt
   * @param {Object} level
   * @param {number} budgetUsed
   * @param {number} budgetLimit
   * @param {boolean} isPlaying
   * @param {number} timer
   * @param {number} width
   * @param {number} height
   */
  drawHUD(level, budgetUsed, budgetLimit, isPlaying, timer, width, height) {
    const ctx = this.ctx;
    ctx.save();

    // 1. Top left: Budget Meter Card
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(16, 14, 230, 52);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 14, 230, 52);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BUDGET USED', 28, 30);

    const budgetRatio = Math.min(1.0, budgetUsed / budgetLimit);
    const budgetColor = budgetRatio > 0.9 ? '#ef4444' : budgetRatio > 0.7 ? '#f59e0b' : '#10b981';

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`$${budgetUsed}`, 28, 52);
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText(`/ $${budgetLimit}`, 90, 52);

    // Budget progress bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(140, 42, 90, 10);
    ctx.fillStyle = budgetColor;
    ctx.fillRect(140, 42, 90 * budgetRatio, 10);

    // 2. Top center: Level Objective Card
    const cardW = 460;
    const cardX = (width - cardW) * 0.5;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(cardX, 14, cardW, 52);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cardX, 14, cardW, 52);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(level ? level.name : 'Contraption Canyon', width * 0.5, 32);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText(level ? level.objective : 'Build contraptions and experiment freely!', width * 0.5, 52);

    // 3. Top right: Simulation Status & Timer
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(width - 246, 14, 230, 52);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(width - 246, 14, 230, 52);

    ctx.fillStyle = isPlaying ? '#10b981' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(width - 225, 40, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(isPlaying ? 'SIMULATION RUNNING' : 'CONSTRUCTION MODE', width - 210, 36);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    const formattedTime = (timer || 0).toFixed(1);
    ctx.fillText(`TIME: ${formattedTime}s    [Space] Toggle`, width - 210, 52);

    // Controls hint bar during play mode
    if (isPlaying) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(width * 0.5 - 180, 72, 360, 26);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('[A / D] Drive Wheels    [W] Fire Thrusters    [R] Reset', width * 0.5, 89);
    }

    ctx.restore();
  }

  /**
   * Render bottom builder toolbar
   * @param {import('./toolbar.js').Toolbar} toolbar
   * @param {string} activeTool
   * @param {boolean} gridSnap
   * @param {number} width
   * @param {number} height
   */
  drawToolbar(toolbar, activeTool, gridSnap, width, height) {
    const ctx = this.ctx;
    const barH = toolbar.height;
    const barY = height - barH;

    ctx.save();
    // Toolbar background bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(0, barY, width, barH);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, barY);
    ctx.lineTo(width, barY);
    ctx.stroke();

    let startX = 20;
    const btnGap = 8;

    // 1. PLAY / PAUSE Button
    const playW = 100;
    const isPlaying = toolbar.isPlaying;
    ctx.fillStyle = isPlaying ? '#e11d48' : '#059669';
    ctx.fillRect(startX, barY + 12, playW, 52);
    ctx.strokeStyle = isPlaying ? '#fda4af' : '#6ee7b7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(startX, barY + 12, playW, 52);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isPlaying ? '⏸ PAUSE' : '▶ PLAY', startX + playW * 0.5, barY + 34);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('[Space]', startX + playW * 0.5, barY + 50);

    startX += playW + btnGap;

    // 2. RESET Button
    const resetW = 80;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(startX, barY + 12, resetW, 52);
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(startX, barY + 12, resetW, 52);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('↺ RESET', startX + resetW * 0.5, barY + 34);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('[R]', startX + resetW * 0.5, barY + 50);

    startX += resetW + btnGap;

    // 3. GRID Button
    const gridW = 70;
    ctx.fillStyle = gridSnap ? '#0284c7' : '#334155';
    ctx.fillRect(startX, barY + 12, gridW, 52);
    ctx.strokeStyle = gridSnap ? '#7dd3fc' : 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(startX, barY + 12, gridW, 52);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('⊞ GRID', startX + gridW * 0.5, barY + 34);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(gridSnap ? 'ON [G]' : 'OFF [G]', startX + gridW * 0.5, barY + 50);

    startX += gridW + btnGap * 2 + 10;

    // 4. Tools (Plank, Girder, Block, Wheel, Motor, Spring, Rocket, TNT, Ball, Delete, Undo, Clear)
    const toolW = 64;
    for (let i = 0; i < toolbar.tools.length; i += 1) {
      const tool = toolbar.tools[i];
      const bx = startX + i * (toolW + 6);
      const isSelected = activeTool === tool.id;

      // Button background
      ctx.fillStyle = isSelected ? '#1e293b' : 'rgba(30, 41, 59, 0.6)';
      ctx.fillRect(bx, barY + 12, toolW, 52);

      // Border with active highlight
      ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = isSelected ? 2.5 : 1;
      ctx.strokeRect(bx, barY + 12, toolW, 52);

      // Tool Icon Thumbnail
      this.drawToolThumbnail(tool.id, bx + toolW * 0.5, barY + 28);

      // Tool Name / Label
      ctx.fillStyle = isSelected ? '#38bdf8' : '#e2e8f0';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tool.name, bx + toolW * 0.5, barY + 45);

      // Cost badge or key shortcut
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px sans-serif';
      const badge = tool.cost ? `$${tool.cost}` : `[${tool.key}]`;
      ctx.fillText(badge, bx + toolW * 0.5, barY + 58);
    }

    ctx.restore();
  }

  drawToolThumbnail(toolId, cx, cy) {
    const ctx = this.ctx;
    ctx.save();
    if (toolId === 'plank') {
      ctx.fillStyle = '#b87333';
      ctx.fillRect(cx - 16, cy - 4, 32, 8);
    } else if (toolId === 'girder') {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - 16, cy - 4, 32, 8);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(cx - 16, cy - 4, 32, 8);
    } else if (toolId === 'block') {
      ctx.fillStyle = '#8a8f98';
      ctx.fillRect(cx - 10, cy - 7, 20, 14);
    } else if (toolId === 'wheel' || toolId === 'motor') {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = toolId === 'motor' ? '#f59e0b' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (toolId === 'spring') {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.lineTo(cx - 7, cy - 5);
      ctx.lineTo(cx, cy + 5);
      ctx.lineTo(cx + 7, cy - 5);
      ctx.lineTo(cx + 14, cy);
      ctx.stroke();
    } else if (toolId === 'thruster') {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - 8, cy - 5, 16, 10);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - 12, cy - 5, 4, 10);
    } else if (toolId === 'tnt') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx - 9, cy - 8, 18, 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText('TNT', cx, cy + 1);
    } else if (toolId === 'ball') {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (toolId === 'delete') {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('✕', cx, cy + 4);
    } else if (toolId === 'undo') {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('↶', cx, cy + 4);
    } else if (toolId === 'clear') {
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('🗑', cx, cy + 4);
    }
    ctx.restore();
  }

  /**
   * Render Level Complete modal card
   * @param {Object} level
   * @param {number} stars 1 to 3
   * @param {number} budgetUsed
   * @param {number} timeElapsed
   * @param {number} width
   * @param {number} height
   */
  drawLevelComplete(level, stars, budgetUsed, timeElapsed, width, height) {
    const ctx = this.ctx;
    ctx.save();

    // Dark backdrop overlay
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(0, 0, width, height);

    // Modal card
    const cardW = 460;
    const cardH = 360;
    const cardX = (width - cardW) * 0.5;
    const cardY = (height - cardH) * 0.5;

    ctx.fillStyle = 'rgba(30, 41, 59, 0.98)';
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    // Header banner
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(cardX, cardY, cardW, 50);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ LEVEL COMPLETE! ★', width * 0.5, cardY + 32);

    // Star Badges
    const starY = cardY + 105;
    for (let s = 1; s <= 3; s += 1) {
      const sx = width * 0.5 + (s - 2) * 55;
      const earned = s <= stars;
      ctx.fillStyle = earned ? '#fbbf24' : '#475569';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText('★', sx, starY);
    }

    // Stats Grid
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.fillText(`Level: ${level ? level.name : ''}`, width * 0.5, cardY + 160);

    const saved = Math.max(0, (level ? level.budget : 0) - budgetUsed);
    ctx.fillText(`Budget Spent: $${budgetUsed}   (Saved: $${saved})`, width * 0.5, cardY + 190);
    ctx.fillText(`Completion Time: ${timeElapsed.toFixed(1)}s`, width * 0.5, cardY + 220);

    // Action Buttons
    const btnW = 120;
    const btnH = 44;
    const btnY = cardY + 280;

    // Next Level Button (Glowing green)
    const b1X = cardX + 30;
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(b1X, btnY, btnW, btnH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('NEXT LEVEL', b1X + btnW * 0.5, btnY + 26);

    // Retry Button
    const b2X = cardX + 170;
    ctx.fillStyle = '#334155';
    ctx.fillRect(b2X, btnY, btnW, btnH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('RETRY', b2X + btnW * 0.5, btnY + 26);

    // Edit Build Button
    const b3X = cardX + 310;
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(b3X, btnY, btnW, btnH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('EDIT BUILD', b3X + btnW * 0.5, btnY + 26);

    ctx.restore();
  }

  /**
   * Render Level Failed modal card
   * @param {string} reason
   * @param {number} width
   * @param {number} height
   */
  drawLevelFailed(reason, width, height) {
    const ctx = this.ctx;
    ctx.save();

    // Dark backdrop overlay
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(0, 0, width, height);

    const cardW = 440;
    const cardH = 280;
    const cardX = (width - cardW) * 0.5;
    const cardY = (height - cardH) * 0.5;

    ctx.fillStyle = 'rgba(30, 41, 59, 0.98)';
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cardX, cardY, cardW, 50);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ STRUCTURAL FAILURE', width * 0.5, cardY + 32);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '14px sans-serif';
    ctx.fillText(reason || 'The structure collapsed under tension!', width * 0.5, cardY + 110);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.fillText('Tip: Triangulate trusses and use steel girders for heavy load joints.', width * 0.5, cardY + 145);

    // Action Buttons
    const btnW = 140;
    const btnH = 44;
    const btnY = cardY + 200;

    const b1X = cardX + 60;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(b1X, btnY, btnW, btnH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('RETRY', b1X + btnW * 0.5, btnY + 26);

    const b2X = cardX + 240;
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(b2X, btnY, btnW, btnH);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('EDIT BUILD', b2X + btnW * 0.5, btnY + 26);

    ctx.restore();
  }
}
