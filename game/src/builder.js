// Interactive contraption construction, grid snapping, ghost preview, and undo history
import { Vec2 } from './vec2.js';
import { BUILDER, PART_COSTS } from './config.js';
import {
  createBeamPart,
  createSpringPart,
  createWheelPart,
  createBlockPart,
  createThrusterPart,
  createTNTPart,
  createBallPart,
  BuiltPart,
} from './parts.js';

export class Builder {
  /**
   * @param {import('./world.js').PhysicsWorld} world
   * @param {Object} [options]
   */
  constructor(world, options = {}) {
    this.world = world;
    this.activeTool = 'plank';
    this.gridSnap = true;
    this.budgetLimit = options.budgetLimit || 1000;
    this.budgetUsed = 0;

    this.isDragging = false;
    this.dragStart = null;
    this.dragCurrent = null;
    this.propRotation = 0; // In radians

    /** @type {BuiltPart[]} */
    this.parts = [];
    /** @type {Array<{ part: BuiltPart }>} */
    this.undoStack = [];

    this.buildZone = options.buildZone || null; // { minX, minY, maxX, maxY }
    this.onBudgetChange = options.onBudgetChange || null;
  }

  setBudgetLimit(limit) {
    this.budgetLimit = limit;
  }

  setBuildZone(zone) {
    this.buildZone = zone;
  }

  setTool(toolId) {
    this.activeTool = toolId;
  }

  toggleGrid() {
    this.gridSnap = !this.gridSnap;
    return this.gridSnap;
  }

  rotateProp(delta) {
    this.propRotation += delta;
  }

  /**
   * Snap point to existing joint nodes or grid
   * @param {Vec2} pt
   * @returns {{ pos: Vec2, isNode: boolean }}
   */
  snap(pt) {
    // 1. Try snapping to existing part nodes or static anchors
    let closestNode = null;
    let minDist = BUILDER.snapDistance;

    // Check all built parts' nodes
    for (let i = 0; i < this.parts.length; i += 1) {
      const part = this.parts[i];
      for (let n = 0; n < part.nodes.length; n += 1) {
        const node = part.nodes[n];
        const dist = pt.dist(node);
        if (dist < minDist) {
          minDist = dist;
          closestNode = node;
        }
      }
    }

    // Check static anchor bodies in world
    for (let i = 0; i < this.world.bodies.length; i += 1) {
      const b = this.world.bodies[i];
      if (b.isStatic() && b.name.includes('anchor')) {
        const dist = pt.dist(b.pos);
        if (dist < minDist) {
          minDist = dist;
          closestNode = b.pos;
        }
      }
    }

    if (closestNode) {
      return { pos: closestNode.clone(), isNode: true };
    }

    // 2. Otherwise snap to grid if enabled
    if (this.gridSnap) {
      const gs = BUILDER.gridSize;
      const gx = Math.round(pt.x / gs) * gs;
      const gy = Math.round(pt.y / gs) * gs;
      return { pos: new Vec2(gx, gy), isNode: false };
    }

    return { pos: pt.clone(), isNode: false };
  }

  /** Check if a point is within allowed build zone */
  isInsideBuildZone(pt) {
    if (!this.buildZone) return true;
    return (
      pt.x >= this.buildZone.minX - 5 &&
      pt.x <= this.buildZone.maxX + 5 &&
      pt.y >= this.buildZone.minY - 5 &&
      pt.y <= this.buildZone.maxY + 5
    );
  }

  onPointerDown(rawWorldPos) {
    const snapped = this.snap(rawWorldPos).pos;

    if (this.activeTool === 'delete') {
      this.deleteAt(rawWorldPos);
      return;
    }

    if (this.activeTool === 'plank' || this.activeTool === 'girder' || this.activeTool === 'spring') {
      this.isDragging = true;
      this.dragStart = snapped;
      this.dragCurrent = snapped.clone();
    } else {
      // Point-based prop (wheel, motor, block, thruster, tnt, ball)
      this.placeProp(snapped);
    }
  }

  onPointerMove(rawWorldPos) {
    if (this.isDragging) {
      this.dragCurrent = this.snap(rawWorldPos).pos;
    }
  }

  onPointerUp(rawWorldPos) {
    if (!this.isDragging) return;
    this.isDragging = false;

    const p1 = this.dragStart;
    const p2 = this.snap(rawWorldPos).pos;
    this.dragStart = null;
    this.dragCurrent = null;

    const len = p1.dist(p2);
    if (len < BUILDER.minBeamLength || len > BUILDER.maxBeamLength) return;
    if (!this.isInsideBuildZone(p1) || !this.isInsideBuildZone(p2)) return;

    let part = null;
    if (this.activeTool === 'plank') {
      if (this.budgetUsed + PART_COSTS.plank > this.budgetLimit) return;
      part = createBeamPart(this.world, p1, p2, 'wood');
    } else if (this.activeTool === 'girder') {
      if (this.budgetUsed + PART_COSTS.girder > this.budgetLimit) return;
      part = createBeamPart(this.world, p1, p2, 'steel');
    } else if (this.activeTool === 'spring') {
      if (this.budgetUsed + PART_COSTS.spring > this.budgetLimit) return;
      part = createSpringPart(this.world, p1, p2);
    }

    if (part) {
      this.parts.push(part);
      this.undoStack.push({ part });
      this.budgetUsed += part.cost;
      if (this.onBudgetChange) this.onBudgetChange(this.budgetUsed);
    }
  }

  placeProp(pos) {
    if (!this.isInsideBuildZone(pos)) return;

    let part = null;
    const tool = this.activeTool;

    if (tool === 'wheel') {
      if (this.budgetUsed + PART_COSTS.wheel > this.budgetLimit) return;
      part = createWheelPart(this.world, pos, false);
    } else if (tool === 'motor') {
      if (this.budgetUsed + PART_COSTS.motor > this.budgetLimit) return;
      part = createWheelPart(this.world, pos, true);
    } else if (tool === 'block') {
      if (this.budgetUsed + PART_COSTS.block > this.budgetLimit) return;
      part = createBlockPart(this.world, pos, 48, 32);
      if (part.bodies[0]) part.bodies[0].angle = this.propRotation;
    } else if (tool === 'thruster') {
      if (this.budgetUsed + PART_COSTS.thruster > this.budgetLimit) return;
      part = createThrusterPart(this.world, pos, this.propRotation - Math.PI * 0.5);
    } else if (tool === 'tnt') {
      if (this.budgetUsed + PART_COSTS.tnt > this.budgetLimit) return;
      part = createTNTPart(this.world, pos);
    } else if (tool === 'ball') {
      if (this.budgetUsed + PART_COSTS.ball > this.budgetLimit) return;
      part = createBallPart(this.world, pos);
    }

    if (part) {
      this.parts.push(part);
      this.undoStack.push({ part });
      this.budgetUsed += part.cost;
      if (this.onBudgetChange) this.onBudgetChange(this.budgetUsed);
    }
  }

  deleteAt(rawWorldPos) {
    const body = this.world.queryPoint(rawWorldPos);
    if (!body || !body.partId) return;

    const partIdx = this.parts.findIndex((p) => p.id === body.partId);
    if (partIdx === -1) return;

    const part = this.parts[partIdx];
    this.removePart(part);
    this.parts.splice(partIdx, 1);
    this.budgetUsed = Math.max(0, this.budgetUsed - part.cost);
    if (this.onBudgetChange) this.onBudgetChange(this.budgetUsed);
  }

  removePart(part) {
    for (let i = 0; i < part.joints.length; i += 1) {
      this.world.removeJoint(part.joints[i]);
    }
    for (let i = 0; i < part.bodies.length; i += 1) {
      this.world.removeBody(part.bodies[i]);
    }
  }

  undo() {
    if (this.undoStack.length === 0) return;
    const action = this.undoStack.pop();
    const part = action.part;

    const idx = this.parts.indexOf(part);
    if (idx !== -1) {
      this.parts.splice(idx, 1);
      this.removePart(part);
      this.budgetUsed = Math.max(0, this.budgetUsed - part.cost);
      if (this.onBudgetChange) this.onBudgetChange(this.budgetUsed);
    }
  }

  clear() {
    for (let i = 0; i < this.parts.length; i += 1) {
      this.removePart(this.parts[i]);
    }
    this.parts = [];
    this.undoStack = [];
    this.budgetUsed = 0;
    if (this.onBudgetChange) this.onBudgetChange(this.budgetUsed);
  }

  /**
   * Get ghost preview structure for rendering
   * @param {Vec2} mouseWorld
   */
  getGhostPreview(mouseWorld) {
    const snapped = this.snap(mouseWorld).pos;

    if (this.isDragging && this.dragStart) {
      const p1 = this.dragStart;
      const p2 = snapped;
      const len = p1.dist(p2);
      const isBeam = this.activeTool === 'plank' || this.activeTool === 'girder' || this.activeTool === 'spring';
      const cost = isBeam ? (this.activeTool === 'girder' ? PART_COSTS.girder : PART_COSTS.plank) : 0;
      const valid = len >= BUILDER.minBeamLength && len <= BUILDER.maxBeamLength && (this.budgetUsed + cost <= this.budgetLimit) && this.isInsideBuildZone(p1) && this.isInsideBuildZone(p2);

      return {
        type: 'beam',
        tool: this.activeTool,
        p1,
        p2,
        length: Math.round(len),
        cost,
        valid,
      };
    } else if (this.activeTool !== 'delete' && this.activeTool !== 'select') {
      const cost = PART_COSTS[this.activeTool] || 0;
      const valid = (this.budgetUsed + cost <= this.budgetLimit) && this.isInsideBuildZone(snapped);

      return {
        type: 'prop',
        tool: this.activeTool,
        pos: snapped,
        angle: this.propRotation,
        cost,
        valid,
      };
    }
    return null;
  }
}
