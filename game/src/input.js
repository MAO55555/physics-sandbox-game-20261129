// Mouse and keyboard input coordinator with coordinate transformations
import { Vec2 } from './vec2.js';

export class Input {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./camera.js').Camera} camera
   */
  constructor(canvas, camera) {
    this.canvas = canvas;
    this.camera = camera;

    this.mouseScreen = new Vec2();
    this.mouseWorld = new Vec2();
    this.isPointerDown = false;
    this.pointerButton = 0; // 0 = left, 2 = right

    this.keysDown = new Set();
    this.listeners = {
      pointerDown: [],
      pointerMove: [],
      pointerUp: [],
      keyDown: [],
      keyUp: [],
      wheel: [],
    };

    this.setupListeners();
  }

  on(event, cb) {
    if (this.listeners[event]) {
      this.listeners[event].push(cb);
    }
  }

  emit(event, data) {
    const cbs = this.listeners[event];
    if (cbs) {
      for (let i = 0; i < cbs.length; i += 1) {
        cbs[i](data);
      }
    }
  }

  updateMouseCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    this.mouseScreen.set((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
    const worldPt = this.camera.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
    this.mouseWorld.copy(worldPt);
  }

  setupListeners() {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.updateMouseCoords(e.clientX, e.clientY);
      this.isPointerDown = true;
      this.pointerButton = e.button;
      this.emit('pointerDown', {
        screen: this.mouseScreen.clone(),
        world: this.mouseWorld.clone(),
        button: e.button,
      });
    });

    window.addEventListener('pointermove', (e) => {
      this.updateMouseCoords(e.clientX, e.clientY);
      this.emit('pointerMove', {
        screen: this.mouseScreen.clone(),
        world: this.mouseWorld.clone(),
      });
    });

    window.addEventListener('pointerup', (e) => {
      this.isPointerDown = false;
      this.emit('pointerUp', {
        screen: this.mouseScreen.clone(),
        world: this.mouseWorld.clone(),
        button: e.button,
      });
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.emit('wheel', { deltaY: e.deltaY });
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      this.keysDown.add(e.key.toUpperCase());
      this.emit('keyDown', { key: e.key, code: e.code });
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.key.toUpperCase());
      this.emit('keyUp', { key: e.key, code: e.code });
    });
  }

  isKeyHeld(key) {
    return this.keysDown.has(key.toUpperCase());
  }
}
