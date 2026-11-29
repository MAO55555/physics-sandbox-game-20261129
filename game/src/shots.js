// Scripted screenshot scene generation for ?shot=collapse|build|flight|result
import { Vec2 } from './vec2.js';
import { LEVELS } from './levels.js';
import {
  createBeamPart,
  createWheelPart,
  createThrusterPart,
  createTNTPart,
  createBallPart,
} from './parts.js';
import { BoxShape, CircleShape } from './shapes.js';
import { RigidBody } from './rigidbody.js';
import { RevoluteJoint, WeldJoint } from './joints.js';
import { MATERIALS } from './materials.js';

/** Deterministic Seeded PRNG */
function makePRNG(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Configure game state for scripted screenshot capture
 * @param {string} shotName 'collapse' | 'build' | 'flight' | 'result'
 * @param {number} seed
 * @param {Object} game Context holding world, builder, camera, particles, etc.
 */
export function stageShot(shotName, seed, game) {
  const prng = makePRNG(seed || 1);
  Math.random = prng; // Deterministic simulation & particles

  if (shotName === 'collapse') {
    stageCollapseShot(game);
  } else if (shotName === 'build') {
    stageBuildShot(game);
  } else if (shotName === 'flight') {
    stageFlightShot(game);
  } else if (shotName === 'result') {
    stageResultShot(game);
  } else {
    stageCollapseShot(game);
  }
}

/** 1. COLLAPSE (COVER): Spectacular toppling tower collapse with flying debris, explosion, and ram vehicle */
function stageCollapseShot(game) {
  const level = LEVELS.find((l) => l.id === 2); // Topple the Tower
  game.loadLevel(level);

  const w = game.world;
  const b = game.builder;

  // Add tower spire and reinforced cross-braces with stress-colored joints
  const spire = new RigidBody({
    pos: new Vec2(830, 160),
    shape: new BoxShape(16, 74),
    material: MATERIALS.STEEL,
    name: 'tower_spire',
  });
  w.addBody(spire);

  // Extra steel truss bracing on tower with joints
  const brace1 = new RigidBody({
    pos: new Vec2(780, 200),
    angle: 0.4,
    shape: new BoxShape(70, 12),
    material: MATERIALS.STEEL,
  });
  const brace2 = new RigidBody({
    pos: new Vec2(880, 200),
    angle: -0.4,
    shape: new BoxShape(70, 12),
    material: MATERIALS.STEEL,
  });
  w.addBody(brace1);
  w.addBody(brace2);

  // Add highly-stressed joints between tower sections
  const j1 = new WeldJoint(brace1, spire, new Vec2(810, 180), { breakForce: 18000 });
  const j2 = new WeldJoint(brace2, spire, new Vec2(850, 180), { breakForce: 18000 });
  j1.stress = 0.92; // Visible bright red stress ring
  j2.stress = 0.84; // Visible orange-red stress ring
  w.addJoint(j1);
  w.addJoint(j2);

  // Build the player's motorized rocket battering ram leaping off the ramp
  const chassis = new RigidBody({
    pos: new Vec2(480, 415),
    angle: -0.28,
    shape: new BoxShape(86, 18),
    material: MATERIALS.STEEL,
    name: 'ram_chassis',
  });
  chassis.vel.set(320, -120);
  chassis.angVel = -0.35;
  w.addBody(chassis);

  const w1 = new RigidBody({
    pos: new Vec2(445, 432),
    shape: new CircleShape(18),
    material: MATERIALS.RUBBER,
    friction: 0.98,
    name: 'ram_wheel_1',
  });
  w1.vel.set(320, -120);
  w1.angVel = 18;

  const w2 = new RigidBody({
    pos: new Vec2(515, 432),
    shape: new CircleShape(18),
    material: MATERIALS.RUBBER,
    friction: 0.98,
    name: 'ram_wheel_2',
  });
  w2.vel.set(320, -120);
  w2.angVel = 18;
  w.addBody(w1);
  w.addBody(w2);

  const pin1 = new RevoluteJoint(chassis, w1, w1.pos, { isMotorEnabled: true, motorSpeed: 24.0, breakForce: 500000 });
  const pin2 = new RevoluteJoint(chassis, w2, w2.pos, { isMotorEnabled: true, motorSpeed: 24.0, breakForce: 500000 });
  pin1.stress = 0.45;
  pin2.stress = 0.52;
  w.addJoint(pin1);
  w.addJoint(pin2);

  const thruster = new RigidBody({
    pos: new Vec2(425, 410),
    angle: -0.28,
    shape: new BoxShape(34, 16),
    material: MATERIALS.STEEL,
    name: 'ram_thruster',
  });
  thruster.isThruster = true;
  thruster.thrustPower = 4500;
  thruster.isFiring = true;
  thruster.vel.set(320, -120);
  w.addBody(thruster);
  w.addJoint(new WeldJoint(chassis, thruster, thruster.pos, { breakForce: 500000 }));

  // Battering ram heavy nose cone
  const spike = new RigidBody({
    pos: new Vec2(535, 400),
    angle: -0.28,
    shape: new BoxShape(36, 12),
    material: MATERIALS.STEEL,
  });
  spike.vel.set(320, -120);
  w.addBody(spike);
  w.addJoint(new WeldJoint(chassis, spike, spike.pos, { breakForce: 500000 }));

  b.budgetUsed = 385;
  game.isPlaying = true;
  game.toolbar.setPlaying(true);
  game.playTimer = 1.8;

  // Trigger blast at mid-tower and step physics & particles forward
  w.explode(new Vec2(830, 290), 175, 2400);

  // Emit blast particles at detonation point
  game.particles.emitExplosion(new Vec2(830, 290), 150);
  game.particles.emitGlassShards(new Vec2(830, 340), 40);
  game.particles.emitSplinters(new Vec2(830, 390), 30);
  game.particles.emitSparks(new Vec2(830, 240), 35);
  game.particles.emitDust(new Vec2(840, 480), 25);

  // Run simulation forward so debris scatters and particles disperse into an action cloud
  for (let s = 0; s < 16; s += 1) {
    w.substep(1 / 360);
    game.particles.update(1 / 120);
  }

  // Flash and glowing concentric shockwaves framing the moment of impact
  game.particles.emit('shockwave', new Vec2(830, 290), new Vec2(), 90, '#ffd166', 0.6);
  game.particles.emit('shockwave', new Vec2(830, 290), new Vec2(), 140, '#ffbe0b', 0.7);
  game.particles.emit('shockwave', new Vec2(830, 290), new Vec2(), 185, 'rgba(255, 230, 150, 0.5)', 0.8);

  // Rocket plume trailing behind the airborne ram
  for (let p = 0; p < 12; p += 1) {
    const plumePos = new Vec2(415 - p * 14, 415 + p * 4);
    game.particles.emitThrusterPlume(plumePos, new Vec2(1, -0.28), 1.4 - p * 0.08);
  }

  // Remove unused starter pendulum so player contraption takes center stage
  for (let i = w.bodies.length - 1; i >= 0; i -= 1) {
    const b = w.bodies[i];
    if (b.pos.x < 360 && b.pos.y < 300) {
      w.removeBody(b);
    }
  }

  // Camera framing the whole spectacle
  game.camera.setTarget(new Vec2(640, 360), true);
  game.camera.zoom = 1.0;
  game.camera.addShake(8, 0.4);
}

/** 2. BUILD: Construction mode showing toolbar, grid, snap points, and ghost preview */
function stageBuildShot(game) {
  const level = LEVELS.find((l) => l.id === 1); // Canyon Crossing
  game.loadLevel(level);

  const w = game.world;
  const b = game.builder;

  // Build partial bridge truss across gorge
  const aL = new Vec2(360, 430); // Left anchor
  const n1 = new Vec2(432, 430);
  const n2 = new Vec2(504, 430);
  const top1 = new Vec2(468, 382);
  const previewTarget = new Vec2(540, 382);

  // Deck beams
  const p1 = createBeamPart(w, aL, n1, 'wood');
  const p2 = createBeamPart(w, n1, n2, 'wood');
  // Truss diagonal members
  const p3 = createBeamPart(w, aL, top1, 'steel');
  const p4 = createBeamPart(w, n1, top1, 'steel');
  const p5 = createBeamPart(w, n2, top1, 'steel');

  b.parts.push(p1, p2, p3, p4, p5);
  b.budgetUsed = 175;

  // Active tool: Girder
  b.setTool('girder');
  game.toolbar.selectTool('girder');
  b.gridSnap = true;

  // Set ghost preview extending from top1 to previewTarget
  b.isDragging = true;
  b.dragStart = top1.clone();
  b.dragCurrent = previewTarget.clone();
  game.input.mouseWorld.copy(previewTarget);

  game.isPlaying = false;
  game.toolbar.setPlaying(false);
  game.playTimer = 0;
  game.camera.setTarget(new Vec2(550, 410), true);
  game.camera.zoom = 1.0;
}

/** 3. FLIGHT: High-speed rocket rover mid-flight over canyon chasm */
function stageFlightShot(game) {
  const level = LEVELS.find((l) => l.id === 3); // Rocket Jumper
  game.loadLevel(level);

  const w = game.world;
  const b = game.builder;
  const chassis = game.levelState.vehicle;

  // Wheels attached to chassis
  const w1 = new RigidBody({
    pos: new Vec2(170, 458),
    shape: new CircleShape(18),
    material: MATERIALS.RUBBER,
    friction: 0.95,
    name: 'flight_wheel_1',
  });
  const w2 = new RigidBody({
    pos: new Vec2(230, 458),
    shape: new CircleShape(18),
    material: MATERIALS.RUBBER,
    friction: 0.95,
    name: 'flight_wheel_2',
  });
  w.addBody(w1);
  w.addBody(w2);

  const pin1 = new RevoluteJoint(chassis, w1, w1.pos, { isMotorEnabled: true, motorSpeed: 25.0, maxMotorTorque: 9000, breakForce: 2000000 });
  const pin2 = new RevoluteJoint(chassis, w2, w2.pos, { isMotorEnabled: true, motorSpeed: 25.0, maxMotorTorque: 9000, breakForce: 2000000 });
  w.addJoint(pin1);
  w.addJoint(pin2);

  // Twin rocket engines attached to rear of chassis
  const thruster1 = new RigidBody({
    pos: new Vec2(148, 432),
    angle: 0.12,
    shape: new BoxShape(34, 16),
    material: MATERIALS.STEEL,
    name: 'flight_thruster_1',
  });
  const thruster2 = new RigidBody({
    pos: new Vec2(152, 416),
    angle: 0.12,
    shape: new BoxShape(34, 16),
    material: MATERIALS.STEEL,
    name: 'flight_thruster_2',
  });
  thruster1.isThruster = true;
  thruster2.isThruster = true;
  thruster1.isFiring = true;
  thruster2.isFiring = true;
  w.addBody(thruster1);
  w.addBody(thruster2);
  w.addJoint(new WeldJoint(chassis, thruster1, thruster1.pos, { breakForce: 2000000, breakTorque: 20000000 }));
  w.addJoint(new WeldJoint(chassis, thruster2, thruster2.pos, { breakForce: 2000000, breakTorque: 20000000 }));

  // Aerodynamic roof cowl
  const roof = new RigidBody({
    pos: new Vec2(200, 418),
    angle: 0.1,
    shape: new BoxShape(48, 12),
    material: MATERIALS.STEEL,
  });
  w.addBody(roof);
  w.addJoint(new WeldJoint(chassis, roof, roof.pos, { breakForce: 2000000, breakTorque: 20000000 }));

  b.budgetUsed = 420;
  game.isPlaying = true;
  game.toolbar.setPlaying(true);
  game.playTimer = 1.1;

  // Run simulation until rover launches high over the chasm
  for (let step = 0; step < 46; step += 1) {
    pin1.motorSpeed = 25.0;
    pin2.motorSpeed = 25.0;
    for (let s = 0; s < 6; s += 1) {
      thruster1.applyForce(new Vec2(12000, -4200), thruster1.pos);
      thruster2.applyForce(new Vec2(12000, -4200), thruster2.pos);
      w.substep(1 / 360);
    }
    game.particles.emitThrusterPlume(thruster1.pos, new Vec2(1, -0.3), 1.4);
    game.particles.emitThrusterPlume(thruster2.pos, new Vec2(1, -0.3), 1.4);
  }

  // Camera follows vehicle
  game.camera.setTarget(new Vec2(chassis.pos.x + 40, chassis.pos.y - 10), true);
  game.camera.zoom = 1.0;

  // Motion speed lines
  for (let i = 0; i < 12; i += 1) {
    game.particles.emit('spark', new Vec2(chassis.pos.x - 140 + i * 15, chassis.pos.y + (Math.random() - 0.5) * 60), new Vec2(-240, 0), 2, 'rgba(255, 255, 255, 0.6)', 0.35);
  }
}

/** 4. RESULT: Completed level with Level Complete Card, 3 stars, and standing bridge */
function stageResultShot(game) {
  const level = LEVELS.find((l) => l.id === 1); // Canyon Crossing
  game.loadLevel(level);

  const w = game.world;
  const b = game.builder;

  // Build a strong node-connected truss bridge
  const aL = new Vec2(360, 430);
  const aR = new Vec2(720, 430);
  const leftAnchor = w.bodies.find((body) => body.name === 'anchor_left');
  const rightAnchor = w.bodies.find((body) => body.name === 'anchor_right');

  // Intermediary bridge deck nodes
  const n1 = new RigidBody({ pos: new Vec2(450, 430), shape: new CircleShape(4), type: 'dynamic' });
  const n2 = new RigidBody({ pos: new Vec2(540, 430), shape: new CircleShape(4), type: 'dynamic' });
  const n3 = new RigidBody({ pos: new Vec2(630, 430), shape: new CircleShape(4), type: 'dynamic' });
  const top1 = new RigidBody({ pos: new Vec2(495, 360), shape: new CircleShape(4), type: 'dynamic' });
  const top2 = new RigidBody({ pos: new Vec2(585, 360), shape: new CircleShape(4), type: 'dynamic' });

  w.addBody(n1);
  w.addBody(n2);
  w.addBody(n3);
  w.addBody(top1);
  w.addBody(top2);

  function makeBeam(p1, p2, isSteel = false) {
    const mid = new Vec2((p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5);
    const body = new RigidBody({
      pos: mid,
      angle: Math.atan2(p2.y - p1.y, p2.x - p1.x),
      shape: new BoxShape(p1.dist(p2), isSteel ? 14 : 12),
      material: isSteel ? MATERIALS.STEEL : MATERIALS.WOOD,
    });
    w.addBody(body);
    return body;
  }

  // Deck beams
  const d1 = makeBeam(aL, n1.pos, false);
  const d2 = makeBeam(n1.pos, n2.pos, false);
  const d3 = makeBeam(n2.pos, n3.pos, false);
  const d4 = makeBeam(n3.pos, aR, false);

  // Upper steel truss members
  const s1 = makeBeam(aL, top1.pos, true);
  const s2 = makeBeam(n1.pos, top1.pos, true);
  const s3 = makeBeam(top1.pos, top2.pos, true);
  const s4 = makeBeam(n2.pos, top1.pos, false);
  const s5 = makeBeam(n2.pos, top2.pos, false);
  const s6 = makeBeam(n3.pos, top2.pos, true);
  const s7 = makeBeam(aR, top2.pos, true);

  // Connect to anchors and nodes
  w.addJoint(new RevoluteJoint(leftAnchor, d1, aL, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n1, d1, n1.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n1, d2, n1.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n2, d2, n2.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n2, d3, n2.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n3, d3, n3.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n3, d4, n3.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(rightAnchor, d4, aR, { breakForce: 500000 }));

  w.addJoint(new RevoluteJoint(leftAnchor, s1, aL, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(top1, s1, top1.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n1, s2, n1.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(top1, s2, top1.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(top1, s3, top1.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(top2, s3, top2.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n2, s4, n2.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(top1, s4, top1.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n2, s5, n2.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(top2, s5, top2.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(n3, s6, n3.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(top2, s6, top2.pos, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(rightAnchor, s7, aR, { breakForce: 500000 }));
  w.addJoint(new RevoluteJoint(top2, s7, top2.pos, { breakForce: 500000 }));

  b.budgetUsed = 310;
  game.isPlaying = true;
  game.toolbar.setPlaying(true);
  game.playTimer = 4.2;

  // Place cart parked right at the goal flag
  const cart = game.levelState.vehicle;
  if (cart) {
    cart.pos.set(840, 414);
    cart.vel.set(0, 0);
  }

  // Trigger won status and 3 stars
  game.goalEvaluator.status = 'won';
  game.goalEvaluator.stars = 3;
  game.goalEvaluator.elapsedTime = 4.2;

  game.camera.setTarget(new Vec2(640, 400), true);
  game.camera.zoom = 1.0;
}
