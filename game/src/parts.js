// Part factories, assembly functions, and structural connection logic
import { Vec2 } from './vec2.js';
import { BoxShape, CircleShape } from './shapes.js';
import { RigidBody } from './rigidbody.js';
import { RevoluteJoint, WeldJoint, SpringJoint } from './joints.js';
import { MATERIALS } from './materials.js';
import { PART_COSTS } from './config.js';

let nextPartId = 1;

export class BuiltPart {
  constructor(type, cost) {
    this.id = nextPartId++;
    this.type = type;
    this.cost = cost;
    /** @type {RigidBody[]} */
    this.bodies = [];
    /** @type {import('./joints.js').Joint[]} */
    this.joints = [];
    /** @type {Vec2[]} */
    this.nodes = [];
  }
}

/** Create a beam (Wood Plank or Steel Girder) between two endpoints */
export function createBeamPart(world, p1, p2, materialType = 'wood') {
  const isSteel = materialType === 'steel';
  const mat = isSteel ? MATERIALS.STEEL : MATERIALS.WOOD;
  const cost = isSteel ? PART_COSTS.girder : PART_COSTS.plank;

  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const mid = new Vec2((p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5);
  const thickness = isSteel ? 14 : 12;

  const body = new RigidBody({
    pos: mid,
    angle: angle,
    shape: new BoxShape(length, thickness),
    material: mat,
    name: `${materialType}_beam_${nextPartId}`,
  });
  world.addBody(body);

  const part = new BuiltPart(isSteel ? 'girder' : 'plank', cost);
  part.bodies.push(body);
  part.nodes = [p1.clone(), p2.clone()];
  body.partId = part.id;
  body.partTag = part.type;

  // Connect endpoints to existing bodies near p1 and p2
  connectEndpoint(world, part, body, p1, isSteel ? 120000 : 45000);
  connectEndpoint(world, part, body, p2, isSteel ? 120000 : 45000);

  return part;
}

/** Connect a beam endpoint to existing nearby bodies or static anchors */
function connectEndpoint(world, part, body, pt, breakForce) {
  for (let i = 0; i < world.bodies.length; i += 1) {
    const other = world.bodies[i];
    if (other === body || other.partId === part.id) continue;

    // Check if point is inside or near other body
    const local = other.worldToLocal(pt);
    let isNear = false;

    if (other.shape.type === 1) { // Circle
      isNear = local.lenSq() <= (other.shape.radius + 12) * (other.shape.radius + 12);
    } else if (other.shape.type === 2) { // Box
      const hw = other.shape.halfWidth + 14;
      const hh = other.shape.halfHeight + 14;
      isNear = Math.abs(local.x) <= hw && Math.abs(local.y) <= hh;
    }

    if (isNear) {
      const joint = new WeldJoint(other, body, pt, { breakForce });
      world.addJoint(joint);
      part.joints.push(joint);
      break;
    }
  }
}

/** Create a Spring / Suspension cable between two endpoints */
export function createSpringPart(world, p1, p2) {
  const part = new BuiltPart('spring', PART_COSTS.spring);
  part.nodes = [p1.clone(), p2.clone()];

  // Find bodies at p1 and p2
  let bodyA = null;
  let bodyB = null;

  for (let i = 0; i < world.bodies.length; i += 1) {
    const b = world.bodies[i];
    const l1 = b.worldToLocal(p1);
    const l2 = b.worldToLocal(p2);

    if (!bodyA && Math.abs(l1.x) <= (b.shape.halfWidth || b.shape.radius || 20) + 10 &&
        Math.abs(l1.y) <= (b.shape.halfHeight || b.shape.radius || 20) + 10) {
      bodyA = b;
    }
    if (!bodyB && Math.abs(l2.x) <= (b.shape.halfWidth || b.shape.radius || 20) + 10 &&
        Math.abs(l2.y) <= (b.shape.halfHeight || b.shape.radius || 20) + 10) {
      bodyB = b;
    }
  }

  // If no bodies found at endpoints, create small anchor pins
  if (!bodyA) {
    bodyA = new RigidBody({ pos: p1.clone(), shape: new CircleShape(8), material: MATERIALS.STEEL, type: 'dynamic' });
    world.addBody(bodyA);
    part.bodies.push(bodyA);
  }
  if (!bodyB) {
    bodyB = new RigidBody({ pos: p2.clone(), shape: new CircleShape(8), material: MATERIALS.STEEL, type: 'dynamic' });
    world.addBody(bodyB);
    part.bodies.push(bodyB);
  }

  const length = p1.dist(p2);
  const joint = new SpringJoint(bodyA, bodyB, p1, p2, { length, stiffness: 1200, damping: 45, breakForce: 55000 });
  world.addJoint(joint);
  part.joints.push(joint);

  return part;
}

/** Create a Wheel (Free rolling or Motorized drive wheel) */
export function createWheelPart(world, pos, isMotor = false) {
  const cost = isMotor ? PART_COSTS.motor : PART_COSTS.wheel;
  const radius = 22;

  const wheelBody = new RigidBody({
    pos: pos.clone(),
    shape: new CircleShape(radius),
    material: MATERIALS.RUBBER,
    friction: 0.95,
    restitution: 0.2,
    name: isMotor ? `motor_${nextPartId}` : `wheel_${nextPartId}`,
  });
  wheelBody.isMotor = isMotor;
  wheelBody.motorSpeed = 0;
  world.addBody(wheelBody);

  const part = new BuiltPart(isMotor ? 'motor' : 'wheel', cost);
  part.bodies.push(wheelBody);
  part.nodes = [pos.clone()];
  wheelBody.partId = part.id;
  wheelBody.partTag = part.type;

  // Pin wheel to underlying chassis/beam if one exists at pos
  for (let i = 0; i < world.bodies.length; i += 1) {
    const other = world.bodies[i];
    if (other === wheelBody) continue;

    const local = other.worldToLocal(pos);
    const hw = (other.shape.halfWidth || other.shape.radius || 15) + 12;
    const hh = (other.shape.halfHeight || other.shape.radius || 15) + 12;

    if (Math.abs(local.x) <= hw && Math.abs(local.y) <= hh) {
      const pin = new RevoluteJoint(other, wheelBody, pos, {
        breakForce: 95000,
        isMotorEnabled: isMotor,
        motorSpeed: 0,
        maxMotorTorque: isMotor ? 8500 : 0,
      });
      world.addJoint(pin);
      part.joints.push(pin);
      wheelBody.pinJoint = pin;
      break;
    }
  }

  return part;
}

/** Create a Stone Block */
export function createBlockPart(world, pos, width = 48, height = 36, material = MATERIALS.STONE) {
  const body = new RigidBody({
    pos: pos.clone(),
    shape: new BoxShape(width, height),
    material: material,
    name: `block_${nextPartId}`,
  });
  world.addBody(body);

  const part = new BuiltPart('block', PART_COSTS.block);
  part.bodies.push(body);
  part.nodes = [pos.clone()];
  body.partId = part.id;
  body.partTag = 'block';

  return part;
}

/** Create a Thruster / Rocket Engine */
export function createThrusterPart(world, pos, angle = -Math.PI * 0.5) {
  const body = new RigidBody({
    pos: pos.clone(),
    angle: angle,
    shape: new BoxShape(36, 18),
    material: MATERIALS.STEEL,
    name: `thruster_${nextPartId}`,
  });
  body.isThruster = true;
  body.thrustPower = 4200;
  body.isFiring = false;
  world.addBody(body);

  const part = new BuiltPart('thruster', PART_COSTS.thruster);
  part.bodies.push(body);
  part.nodes = [pos.clone()];
  body.partId = part.id;
  body.partTag = 'thruster';

  // Weld to chassis if touching
  for (let i = 0; i < world.bodies.length; i += 1) {
    const other = world.bodies[i];
    if (other === body) continue;

    const local = other.worldToLocal(pos);
    const hw = (other.shape.halfWidth || other.shape.radius || 15) + 12;
    const hh = (other.shape.halfHeight || other.shape.radius || 15) + 12;

    if (Math.abs(local.x) <= hw && Math.abs(local.y) <= hh) {
      const weld = new WeldJoint(other, body, pos, { breakForce: 95000 });
      world.addJoint(weld);
      part.joints.push(weld);
      break;
    }
  }

  return part;
}

/** Create a TNT Crate */
export function createTNTPart(world, pos) {
  const body = new RigidBody({
    pos: pos.clone(),
    shape: new BoxShape(32, 32),
    material: MATERIALS.TNT,
    name: `tnt_${nextPartId}`,
  });
  world.addBody(body);

  const part = new BuiltPart('tnt', PART_COSTS.tnt);
  part.bodies.push(body);
  part.nodes = [pos.clone()];
  body.partId = part.id;
  body.partTag = 'tnt';

  return part;
}

/** Create a heavy Iron Wrecking Ball */
export function createBallPart(world, pos, radius = 22) {
  const body = new RigidBody({
    pos: pos.clone(),
    shape: new CircleShape(radius),
    material: MATERIALS.STEEL,
    friction: 0.4,
    restitution: 0.1,
    name: `ball_${nextPartId}`,
  });
  world.addBody(body);

  const part = new BuiltPart('ball', PART_COSTS.ball);
  part.bodies.push(body);
  part.nodes = [pos.clone()];
  body.partId = part.id;
  body.partTag = 'ball';

  return part;
}

/** Reset part counter */
export function resetPartCounter() {
  nextPartId = 1;
}
