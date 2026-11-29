// Main Game Loop, state orchestration, event dispatch, and screenshot bootstrapping
import { VIEWPORT, GAME_TITLE, BUILDER } from './config.js';
import { Vec2 } from './vec2.js';
import { PhysicsWorld } from './world.js';
import { Camera } from './camera.js';
import { ParticleSystem } from './particles.js';
import { SoundEffects } from './audio.js';
import { WorldRenderer } from './render-world.js';
import { PartsRenderer } from './render-parts.js';
import { UIRenderer } from './render-ui.js';
import { ScreenManager } from './screens.js';
import { SaveManager } from './save.js';
import { Builder } from './builder.js';
import { Toolbar } from './toolbar.js';
import { Input } from './input.js';
import { LEVELS } from './levels.js';
import { GoalEvaluator } from './goals.js';
import { stageShot } from './shots.js';

export class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');

    this.world = new PhysicsWorld();
    this.camera = new Camera();
    this.particles = new ParticleSystem();
    this.audio = new SoundEffects();

    this.worldRenderer = new WorldRenderer(this.ctx);
    this.partsRenderer = new PartsRenderer(this.ctx);
    this.uiRenderer = new UIRenderer(this.ctx);
    this.saveManager = new SaveManager();

    this.builder = new Builder(this.world, {
      onBudgetChange: (b) => {},
    });

    this.toolbar = new Toolbar(this.builder, {
      onPlay: () => this.togglePlay(),
      onReset: () => this.resetSimulation(),
      onMenu: () => this.screens.setScreen('select'),
    });

    this.screens = new ScreenManager(this.ctx, {
      onSelectLevel: (lvl) => {
        this.loadLevel(lvl);
        this.screens.setScreen('game');
      },
      levelProgress: this.saveManager.data.levels,
    });

    this.input = new Input(this.canvas, this.camera);

    this.currentLevel = LEVELS[0];
    this.levelState = {};
    this.goalEvaluator = new GoalEvaluator(this.currentLevel, {});

    this.isPlaying = false;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.playTimer = 0;

    this.setupPhysicsEvents();
    this.setupInputEvents();
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    this.checkShotMode();
  }

  setupPhysicsEvents() {
    this.world.on('impact', (ev) => {
      if (ev.impulse > 40) {
        if (ev.bodyA.material.id === 'steel' || ev.bodyB.material.id === 'steel') {
          this.audio.playMetalClang();
          this.particles.emitSparks(ev.point, ev.normal, 10);
        } else if (ev.bodyA.material.id === 'wood' || ev.bodyB.material.id === 'wood') {
          this.particles.emitSplinters(ev.point, 8);
        } else {
          this.particles.emitDust(ev.point, 6);
        }
      }
    });

    this.world.on('jointBreak', (ev) => {
      this.audio.playWoodBreak();
      this.particles.emitSplinters(ev.point, 12);
      this.camera.addShake(4, 0.2);
    });

    this.world.on('explosion', (ev) => {
      this.audio.playExplosion();
      this.particles.emitExplosion(ev.center, ev.radius);
      this.camera.addShake(15, 0.45);
    });

    this.world.on('shatter', (ev) => {
      this.audio.playGlassShatter();
      this.particles.emitGlassShards(ev.point, 24);
      this.camera.addShake(6, 0.25);
    });
  }

  setupInputEvents() {
    this.input.on('pointerDown', (e) => {
      this.audio.ensureContext();

      // Screen manager modal clicks
      if (this.screens.currentScreen !== 'game') {
        if (this.screens.handlePointerDown(e.screen.x, e.screen.y, VIEWPORT.width, VIEWPORT.height)) {
          return;
        }
      }

      // Level Complete / Failed dialog clicks
      if (this.goalEvaluator.status === 'won') {
        const cx = VIEWPORT.width * 0.5;
        const cy = VIEWPORT.height * 0.5;
        const btnY = cy + 100;
        // Next Level
        if (e.screen.x >= cx - 200 && e.screen.x <= cx - 80 && e.screen.y >= btnY && e.screen.y <= btnY + 44) {
          const nextIdx = (this.currentLevel.id % 6) + 1;
          const nextLvl = LEVELS.find((l) => l.id === nextIdx) || LEVELS[0];
          this.loadLevel(nextLvl);
          return;
        }
        // Retry
        if (e.screen.x >= cx - 60 && e.screen.x <= cx + 60 && e.screen.y >= btnY && e.screen.y <= btnY + 44) {
          this.resetSimulation();
          this.togglePlay();
          return;
        }
        // Edit Build
        if (e.screen.x >= cx + 80 && e.screen.x <= cx + 200 && e.screen.y >= btnY && e.screen.y <= btnY + 44) {
          this.resetSimulation();
          return;
        }
      }

      if (this.goalEvaluator.status === 'lost') {
        const cx = VIEWPORT.width * 0.5;
        const cy = VIEWPORT.height * 0.5;
        const btnY = cy + 60;
        if (e.screen.x >= cx - 160 && e.screen.x <= cx - 20 && e.screen.y >= btnY && e.screen.y <= btnY + 44) {
          this.resetSimulation();
          this.togglePlay();
          return;
        }
        if (e.screen.x >= cx + 20 && e.screen.x <= cx + 160 && e.screen.y >= btnY && e.screen.y <= btnY + 44) {
          this.resetSimulation();
          return;
        }
      }

      // Toolbar clicks
      if (this.toolbar.handlePointerDown(e.screen.x, e.screen.y, VIEWPORT.width, VIEWPORT.height)) {
        return;
      }

      // In Construction Mode: pass click to builder
      if (!this.isPlaying) {
        if (e.button === 2) { // Right click -> delete
          this.builder.deleteAt(e.world);
          this.audio.playWoodBreak();
        } else {
          this.builder.onPointerDown(e.world);
          this.audio.playPlace();
        }
      }
    });

    this.input.on('pointerMove', (e) => {
      if (!this.isPlaying) {
        this.builder.onPointerMove(e.world);
      }
    });

    this.input.on('pointerUp', (e) => {
      if (!this.isPlaying) {
        this.builder.onPointerUp(e.world);
        this.audio.playSnap();
      }
    });

    this.input.on('wheel', (e) => {
      if (!this.isPlaying) {
        this.builder.rotateProp(e.deltaY > 0 ? Math.PI / 8 : -Math.PI / 8);
      }
    });

    this.input.on('keyDown', (e) => {
      this.audio.ensureContext();
      if (e.key === 'Escape') {
        this.screens.setScreen('select');
        return;
      }
      this.toolbar.handleKeyDown(e.key);
    });
  }

  resizeCanvas() {
    this.canvas.width = VIEWPORT.width;
    this.canvas.height = VIEWPORT.height;
    this.camera.resize(VIEWPORT.width, VIEWPORT.height);
  }

  loadLevel(level) {
    this.currentLevel = level;
    this.world.clear();
    this.particles.particles = [];
    this.builder.clear();
    this.builder.setBudgetLimit(level.budget);
    this.builder.setBuildZone(level.buildZone);

    this.levelState = level.setup(this.world);
    this.goalEvaluator = new GoalEvaluator(level, this.levelState);

    this.isPlaying = false;
    this.toolbar.setPlaying(false);
    this.playTimer = 0;

    // Focus camera on level center
    const cx = (level.buildZone ? (level.buildZone.minX + level.buildZone.maxX) * 0.5 : 640);
    const cy = (level.buildZone ? (level.buildZone.minY + level.buildZone.maxY) * 0.5 : 360);
    this.camera.setTarget(new Vec2(cx, cy), true);
    this.camera.zoom = 1.0;
  }

  resetSimulation() {
    this.isPlaying = false;
    this.toolbar.setPlaying(false);
    this.playTimer = 0;

    // Save player's built parts before resetting level
    const playerParts = [...this.builder.parts];

    this.world.clear();
    this.particles.particles = [];
    this.levelState = this.currentLevel.setup(this.world);
    this.goalEvaluator = new GoalEvaluator(this.currentLevel, this.levelState);

    // Re-instantiate player's built parts into fresh world
    this.builder.parts = [];
    this.builder.undoStack = [];
    this.builder.budgetUsed = 0;

    for (let i = 0; i < playerParts.length; i += 1) {
      const p = playerParts[i];
      if (p.type === 'plank' || p.type === 'girder') {
        const b = this.builder;
        const part = b.world;
        const np = this.builder.snap(p.nodes[0]).pos;
        // Direct body restore
        for (let j = 0; j < p.bodies.length; j += 1) {
          const body = p.bodies[j];
          body.wakeUp();
          body.destroyed = false;
          body.shattered = false;
          body.exploded = false;
          this.world.addBody(body);
        }
        for (let k = 0; k < p.joints.length; k += 1) {
          const joint = p.joints[k];
          joint.isBroken = false;
          joint.stress = 0;
          this.world.addJoint(joint);
        }
        this.builder.parts.push(p);
        this.builder.budgetUsed += p.cost;
      } else {
        for (let j = 0; j < p.bodies.length; j += 1) {
          const body = p.bodies[j];
          body.wakeUp();
          body.destroyed = false;
          this.world.addBody(body);
        }
        for (let k = 0; k < p.joints.length; k += 1) {
          const joint = p.joints[k];
          joint.isBroken = false;
          this.world.addJoint(joint);
        }
        this.builder.parts.push(p);
        this.builder.budgetUsed += p.cost;
      }
    }
  }

  togglePlay() {
    this.isPlaying = !this.isPlaying;
    this.toolbar.setPlaying(this.isPlaying);
    if (this.isPlaying) {
      this.goalEvaluator.status = 'playing';
    }
  }

  stepPhysics(dt) {
    // Steer motorized wheels with A/D or Arrow keys
    let motorDrive = 0;
    if (this.input.isKeyHeld('A') || this.input.isKeyHeld('ArrowLeft')) motorDrive -= 1;
    if (this.input.isKeyHeld('D') || this.input.isKeyHeld('ArrowRight')) motorDrive += 1;

    for (let i = 0; i < this.world.joints.length; i += 1) {
      const j = this.world.joints[i];
      if (j.isMotorEnabled) {
        if (motorDrive !== 0) {
          j.motorSpeed = motorDrive * 18.0;
        }
      }
    }
    this.audio.updateMotorHum(Math.abs(motorDrive));

    // Fire rocket thrusters with W or Up key
    const fireThruster = this.input.isKeyHeld('W') || this.input.isKeyHeld('ArrowUp');
    this.audio.updateThrusterRoar(fireThruster);

    for (let i = 0; i < this.world.bodies.length; i += 1) {
      const b = this.world.bodies[i];
      if (b.isThruster && (fireThruster || b.isFiring)) {
        const force = new Vec2(Math.cos(b.angle) * b.thrustPower, Math.sin(b.angle) * b.thrustPower);
        b.applyForce(force, b.pos);
        this.particles.emitThrusterPlume(b.pos, new Vec2(Math.cos(b.angle), Math.sin(b.angle)), 1.2);
        this.camera.addShake(1.2, 0.05);
      }
    }

    this.world.step(dt);
    this.particles.update(dt);
  }

  update(dt) {
    this.screens.update(dt);
    this.worldRenderer.update(dt);

    if (this.isPlaying && this.screens.currentScreen === 'game') {
      this.playTimer += dt;
      this.stepPhysics(dt);

      // Camera smoothly follows target vehicle if one exists
      if (this.levelState.vehicle && !this.levelState.vehicle.destroyed) {
        this.camera.setTarget(this.levelState.vehicle.pos);
      }

      // Check win/loss goals
      const status = this.goalEvaluator.update(dt, this.builder.budgetUsed);
      if (status === 'won') {
        this.audio.playWinFanfare();
        this.saveManager.recordLevelCompletion(this.currentLevel.id, this.goalEvaluator.stars, this.builder.budgetUsed);
      } else if (status === 'lost') {
        this.audio.playFailTone();
      }
    } else {
      this.particles.update(dt);
    }

    this.camera.update(dt);
  }

  render() {
    const ctx = this.ctx;
    const w = VIEWPORT.width;
    const h = VIEWPORT.height;

    ctx.clearRect(0, 0, w, h);

    if (this.screens.currentScreen !== 'game') {
      this.screens.draw(w, h);
      return;
    }

    // 1. Sky & Parallax canyon backdrop
    this.worldRenderer.drawBackdrop(w, h, this.camera);

    // 2. Camera coordinate space
    ctx.save();
    this.camera.apply(ctx);

    // Build zone grid
    if (!this.isPlaying) {
      this.worldRenderer.drawGrid(this.currentLevel.buildZone, this.builder.gridSnap);
    }

    // Static terrain
    for (let i = 0; i < this.world.bodies.length; i += 1) {
      const b = this.world.bodies[i];
      if (b.isStatic()) {
        this.worldRenderer.drawTerrainBody(b);
      }
    }

    // Goal Flag / Demolition Line
    if (this.currentLevel.goal.type === 'cart_reach') {
      this.worldRenderer.drawGoalFlag(this.currentLevel.goal.targetX, this.currentLevel.goal.targetY);
    } else if (this.currentLevel.goal.type === 'topple_height') {
      this.worldRenderer.drawDemolitionTargetLine(this.currentLevel.goal.targetY, 680, 960);
    }

    // Dynamic bodies (planks, girders, blocks, wheels, thrusters, glass, tnt)
    for (let i = 0; i < this.world.bodies.length; i += 1) {
      const b = this.world.bodies[i];
      if (!b.isStatic()) {
        this.partsRenderer.drawBody(b);
      }
    }

    // Joints & Springs (with stress coloring)
    for (let i = 0; i < this.world.joints.length; i += 1) {
      this.partsRenderer.drawJoint(this.world.joints[i]);
    }

    // Ghost preview in construction mode
    if (!this.isPlaying) {
      const preview = this.builder.getGhostPreview(this.input.mouseWorld);
      if (preview) {
        this.partsRenderer.drawGhostPreview(preview);
      }
    }

    // Particles (fire, smoke, splinters, glass shards, sparks, shockwave)
    this.particles.draw(ctx);

    ctx.restore();

    // 3. Screen UI overlay: HUD & Toolbar
    this.uiRenderer.drawHUD(
      this.currentLevel,
      this.builder.budgetUsed,
      this.currentLevel.budget,
      this.isPlaying,
      this.playTimer,
      w,
      h
    );

    this.uiRenderer.drawToolbar(
      this.toolbar,
      this.builder.activeTool,
      this.builder.gridSnap,
      w,
      h
    );

    // Modals
    if (this.goalEvaluator.status === 'won') {
      this.uiRenderer.drawLevelComplete(
        this.currentLevel,
        this.goalEvaluator.stars,
        this.builder.budgetUsed,
        this.goalEvaluator.elapsedTime,
        w,
        h
      );
    } else if (this.goalEvaluator.status === 'lost') {
      this.uiRenderer.drawLevelFailed(this.goalEvaluator.failReason, w, h);
    }
  }

  loop(currentTime) {
    const dt = Math.min(0.1, (currentTime - this.lastTime) * 0.001);
    this.lastTime = currentTime;

    this.accumulator += dt;
    while (this.accumulator >= 1 / 60) {
      this.update(1 / 60);
      this.accumulator -= 1 / 60;
    }

    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }

  checkShotMode() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = parseInt(params.get('seed') || '1', 10);

    if (shot) {
      this.screens.setScreen('game');
      stageShot(shot, seed, this);
      this.render(); // Immediate synchronous render
      document.title = 'ready';
      document.body.dataset.ready = 'true';
      window.__shotReady = true;

      requestAnimationFrame(() => {
        this.render();
        requestAnimationFrame(() => {
          this.render();
        });
      });
    } else {
      // Normal interactive gameplay
      this.loadLevel(LEVELS[0]);
      this.screens.setScreen('title');
      requestAnimationFrame((t) => {
        this.lastTime = t;
        this.loop(t);
      });
    }
  }
}

// Bootstrap game instance immediately
new Game();
