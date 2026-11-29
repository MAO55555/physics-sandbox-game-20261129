// Builder toolbar layout, hit detection, and tool state selection
import { PART_TYPES, PART_COSTS } from './config.js';

export class Toolbar {
  /**
   * @param {import('./builder.js').Builder} builder
   * @param {Object} [options]
   */
  constructor(builder, options = {}) {
    this.builder = builder;
    this.onPlay = options.onPlay || null;
    this.onReset = options.onReset || null;
    this.onMenu = options.onMenu || null;
    this.isPlaying = false;

    this.height = 76;
    this.tools = [
      ...PART_TYPES,
      { id: 'delete', name: 'Delete', key: 'X', kind: 'action', desc: 'Click part or joint to delete and refund cost' },
      { id: 'undo', name: 'Undo', key: 'Z', kind: 'action', desc: 'Undo last placed part' },
      { id: 'clear', name: 'Clear', key: 'C', kind: 'action', desc: 'Remove all player constructed parts' },
    ];
  }

  setPlaying(playing) {
    this.isPlaying = playing;
  }

  /**
   * Check if click hits toolbar and activate corresponding tool/action
   * @param {number} x Screen X
   * @param {number} y Screen Y
   * @param {number} screenWidth
   * @param {number} screenHeight
   * @returns {boolean} True if click was consumed by toolbar
   */
  handlePointerDown(x, y, screenWidth, screenHeight) {
    const barY = screenHeight - this.height;

    // Check top right header buttons (Menu, Audio)
    if (y < 50) {
      if (x >= screenWidth - 140 && x <= screenWidth - 20) {
        if (this.onMenu) this.onMenu();
        return true;
      }
    }

    if (y < barY) return false; // Click is in playfield

    // Play / Reset / Grid buttons on the left
    const btnWidth = 100;
    const btnGap = 8;
    let startX = 20;

    // Play / Pause button
    if (x >= startX && x <= startX + btnWidth) {
      if (this.onPlay) this.onPlay();
      return true;
    }
    startX += btnWidth + btnGap;

    // Reset button
    if (x >= startX && x <= startX + 80) {
      if (this.onReset) this.onReset();
      return true;
    }
    startX += 80 + btnGap;

    // Grid toggle button
    if (x >= startX && x <= startX + 70) {
      this.builder.toggleGrid();
      return true;
    }
    startX += 70 + btnGap * 2 + 10;

    // Tool buttons
    const toolBtnWidth = 64;
    for (let i = 0; i < this.tools.length; i += 1) {
      const tool = this.tools[i];
      const bx = startX + i * (toolBtnWidth + 6);
      if (x >= bx && x <= bx + toolBtnWidth) {
        this.selectTool(tool.id);
        return true;
      }
    }

    return true; // Click inside toolbar background
  }

  selectTool(id) {
    if (id === 'undo') {
      this.builder.undo();
    } else if (id === 'clear') {
      this.builder.clear();
    } else {
      this.builder.setTool(id);
    }
  }

  handleKeyDown(key) {
    const k = key.toUpperCase();
    if (k === ' ') {
      if (this.onPlay) this.onPlay();
      return true;
    }
    if (k === 'R') {
      if (this.onReset) this.onReset();
      return true;
    }
    if (k === 'Z') {
      this.builder.undo();
      return true;
    }
    if (k === 'G') {
      this.builder.toggleGrid();
      return true;
    }
    if (k === 'X') {
      this.builder.setTool('delete');
      return true;
    }

    // Number keys 1-9
    const num = parseInt(key, 10);
    if (!isNaN(num) && num >= 1 && num <= PART_TYPES.length) {
      this.builder.setTool(PART_TYPES[num - 1].id);
      return true;
    }

    // Q/E for rotating props
    if (k === 'Q') {
      this.builder.rotateProp(-Math.PI / 8);
      return true;
    }
    if (k === 'E') {
      this.builder.rotateProp(Math.PI / 8);
      return true;
    }

    return false;
  }
}
