// Challenge level specifications, terrain geometry, starter props, and objectives
import { Vec2 } from './vec2.js';
import { BoxShape, CircleShape } from './shapes.js';
import { RigidBody } from './rigidbody.js';
import { RevoluteJoint, WeldJoint } from './joints.js';
import { MATERIALS } from './materials.js';

export const LEVELS = [
  {
    id: 1,
    name: 'Canyon Crossing',
    category: 'Bridge',
    objective: 'Build a bridge across the gorge for the supply cart.',
    budget: 650,
    allowedTools: ['plank', 'girder', 'spring'],
    buildZone: { minX: 300, minY: 320, maxX: 750, maxY: 560 },
    goal: { type: 'cart_reach', targetX: 840, targetY: 430, width: 80, height: 60 },
    stars: { three: 360, two: 500 },
    setup(world) {
      // Left cliff
      const leftCliff = new RigidBody({
        pos: new Vec2(180, 500),
        shape: new BoxShape(360, 140),
        material: MATERIALS.STATIC,
        type: 'static',
        name: 'left_cliff',
      });
      world.addBody(leftCliff);

      // Left steel anchor plate
      const leftAnchor = new RigidBody({
        pos: new Vec2(360, 430),
        shape: new CircleShape(14),
        material: MATERIALS.STATIC,
        type: 'static',
        name: 'anchor_left',
      });
      world.addBody(leftAnchor);

      // Right cliff
      const rightCliff = new RigidBody({
        pos: new Vec2(900, 500),
        shape: new BoxShape(360, 140),
        material: MATERIALS.STATIC,
        type: 'static',
        name: 'right_cliff',
      });
      world.addBody(rightCliff);

      // Right steel anchor plate
      const rightAnchor = new RigidBody({
        pos: new Vec2(720, 430),
        shape: new CircleShape(14),
        material: MATERIALS.STATIC,
        type: 'static',
        name: 'anchor_right',
      });
      world.addBody(rightAnchor);

      // Supply cart on left cliff
      return setupSupplyCart(world, new Vec2(180, 400));
    },
  },

  {
    id: 2,
    name: 'Topple the Tower',
    category: 'Demolition',
    objective: 'Destroy the tower! Bring the summit below the target line.',
    budget: 850,
    allowedTools: ['plank', 'girder', 'block', 'wheel', 'motor', 'thruster', 'tnt', 'ball'],
    buildZone: { minX: 120, minY: 200, maxX: 500, maxY: 560 },
    goal: { type: 'topple_height', targetY: 380, towerAnchorX: 820 },
    stars: { three: 450, two: 650 },
    setup(world) {
      // Launch ramp on left
      const launchGround = new RigidBody({
        pos: new Vec2(280, 520),
        shape: new BoxShape(400, 80),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(launchGround);

      const ramp = new RigidBody({
        pos: new Vec2(420, 470),
        angle: -0.28,
        shape: new BoxShape(160, 24),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(ramp);

      // Tower foundation on right
      const towerBase = new RigidBody({
        pos: new Vec2(840, 520),
        shape: new BoxShape(280, 80),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(towerBase);

      // Build destructible tower: Stone columns, wood floors, glass panels, and TNT
      const towerBodies = [];
      const baseY = 460;
      const colX1 = 780;
      const colX2 = 880;

      for (let floor = 0; floor < 3; floor += 1) {
        const fy = baseY - floor * 90;

        // Left pillar
        const p1 = new RigidBody({
          pos: new Vec2(colX1, fy - 40),
          shape: new BoxShape(20, 80),
          material: MATERIALS.STONE,
        });
        world.addBody(p1);
        towerBodies.push(p1);

        // Right pillar
        const p2 = new RigidBody({
          pos: new Vec2(colX2, fy - 40),
          shape: new BoxShape(20, 80),
          material: MATERIALS.STONE,
        });
        world.addBody(p2);
        towerBodies.push(p2);

        // Glass window in middle
        const glass = new RigidBody({
          pos: new Vec2((colX1 + colX2) * 0.5, fy - 40),
          shape: new BoxShape(60, 60),
          material: MATERIALS.GLASS,
        });
        world.addBody(glass);
        towerBodies.push(glass);

        // Wood deck floor
        const deck = new RigidBody({
          pos: new Vec2((colX1 + colX2) * 0.5, fy - 85),
          shape: new BoxShape(140, 16),
          material: MATERIALS.WOOD,
        });
        world.addBody(deck);
        towerBodies.push(deck);
      }

      // Tower summit spire with TNT crate
      const tnt = new RigidBody({
        pos: new Vec2((colX1 + colX2) * 0.5, baseY - 300),
        shape: new BoxShape(34, 34),
        material: MATERIALS.TNT,
      });
      world.addBody(tnt);
      towerBodies.push(tnt);

      // Starter wrecking ball pendulum on left
      const ballPin = new RigidBody({ pos: new Vec2(220, 240), shape: new CircleShape(12), type: 'static' });
      world.addBody(ballPin);
      const ball = new RigidBody({ pos: new Vec2(320, 240), shape: new CircleShape(26), material: MATERIALS.STEEL });
      world.addBody(ball);
      const chain = new RevoluteJoint(ballPin, ball, new Vec2(220, 240), { breakForce: 300000 });
      world.addJoint(chain);

      return { vehicle: null, targetBodies: towerBodies };
    },
  },

  {
    id: 3,
    name: 'Rocket Jumper',
    category: 'Vehicle',
    objective: 'Build a rocket rover to leap over the chasm to the landing pad.',
    budget: 1000,
    allowedTools: ['plank', 'girder', 'wheel', 'motor', 'thruster', 'tnt'],
    buildZone: { minX: 100, minY: 280, maxX: 460, maxY: 520 },
    goal: { type: 'cart_reach', targetX: 950, targetY: 470, width: 90, height: 60 },
    stars: { three: 520, two: 780 },
    setup(world) {
      // Launch hill and curved ramp
      const hill = new RigidBody({
        pos: new Vec2(220, 530),
        shape: new BoxShape(380, 100),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(hill);

      const ramp = new RigidBody({
        pos: new Vec2(400, 460),
        angle: -0.38,
        shape: new BoxShape(140, 22),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(ramp);

      // Landing pad on the right
      const landingLedge = new RigidBody({
        pos: new Vec2(950, 530),
        shape: new BoxShape(300, 100),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(landingLedge);

      // Hazard spikes in the deep pit
      const spikes = new RigidBody({
        pos: new Vec2(650, 680),
        shape: new BoxShape(340, 40),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(spikes);

      // Starter chassis on launch pad
      const chassis = new RigidBody({
        pos: new Vec2(200, 440),
        shape: new BoxShape(80, 16),
        material: MATERIALS.STEEL,
      });
      world.addBody(chassis);

      return { vehicle: chassis };
    },
  },

  {
    id: 4,
    name: 'Heavy Haul Bridge',
    category: 'Bridge',
    objective: 'Engineer a heavy-duty bridge to hold the 8-ton cargo truck.',
    budget: 1500,
    allowedTools: ['plank', 'girder', 'spring', 'block'],
    buildZone: { minX: 280, minY: 280, maxX: 820, maxY: 560 },
    goal: { type: 'cart_reach', targetX: 920, targetY: 420, width: 80, height: 60 },
    stars: { three: 850, two: 1200 },
    setup(world) {
      // Left abutment
      const leftAbutment = new RigidBody({
        pos: new Vec2(160, 510),
        shape: new BoxShape(320, 120),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(leftAbutment);

      const a1 = new RigidBody({ pos: new Vec2(310, 440), shape: new CircleShape(15), type: 'static', name: 'anchor_l1' });
      const a2 = new RigidBody({ pos: new Vec2(280, 340), shape: new CircleShape(15), type: 'static', name: 'anchor_l2' });
      world.addBody(a1);
      world.addBody(a2);

      // Right abutment
      const rightAbutment = new RigidBody({
        pos: new Vec2(960, 510),
        shape: new BoxShape(320, 120),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(rightAbutment);

      const a3 = new RigidBody({ pos: new Vec2(790, 440), shape: new CircleShape(15), type: 'static', name: 'anchor_r1' });
      const a4 = new RigidBody({ pos: new Vec2(820, 340), shape: new CircleShape(15), type: 'static', name: 'anchor_r2' });
      world.addBody(a3);
      world.addBody(a4);

      // Heavy 8-ton multi-axle freight truck
      return setupHeavyTruck(world, new Vec2(150, 410));
    },
  },

  {
    id: 5,
    name: 'Demolition Zone',
    category: 'Demolition',
    objective: 'Place TNT charges to collapse the skyscraper below the target line.',
    budget: 500,
    allowedTools: ['tnt'],
    buildZone: { minX: 520, minY: 160, maxX: 780, maxY: 500 },
    goal: { type: 'topple_height', targetY: 410, towerAnchorX: 650 },
    stars: { three: 240, two: 380 },
    setup(world) {
      const ground = new RigidBody({
        pos: new Vec2(640, 540),
        shape: new BoxShape(800, 80),
        material: MATERIALS.STATIC,
        type: 'static',
      });
      world.addBody(ground);

      // 4-story high-rise
      const towerBodies = [];
      const baseY = 490;
      const xL = 570;
      const xR = 730;

      for (let floor = 0; floor < 4; floor += 1) {
        const fy = baseY - floor * 80;

        // Steel columns
        const col1 = new RigidBody({ pos: new Vec2(xL, fy - 35), shape: new BoxShape(16, 70), material: MATERIALS.STEEL });
        const col2 = new RigidBody({ pos: new Vec2(xR, fy - 35), shape: new BoxShape(16, 70), material: MATERIALS.STEEL });
        world.addBody(col1);
        world.addBody(col2);
        towerBodies.push(col1, col2);

        // Glass curtain wall
        const glass = new RigidBody({ pos: new Vec2((xL + xR) * 0.5, fy - 35), shape: new BoxShape(90, 60), material: MATERIALS.GLASS });
        world.addBody(glass);
        towerBodies.push(glass);

        // Floor slab
        const slab = new RigidBody({ pos: new Vec2((xL + xR) * 0.5, fy - 75), shape: new BoxShape(190, 16), material: MATERIALS.STONE });
        world.addBody(slab);
        towerBodies.push(slab);
      }

      return { vehicle: null, targetBodies: towerBodies };
    },
  },

  {
    id: 6,
    name: 'Cliff Climber',
    category: 'Vehicle',
    objective: 'Build an all-terrain rover to conquer the rocky steps to the summit flag.',
    budget: 1200,
    allowedTools: ['plank', 'girder', 'wheel', 'motor', 'spring', 'thruster'],
    buildZone: { minX: 80, minY: 360, maxX: 400, maxY: 560 },
    goal: { type: 'cart_reach', targetX: 980, targetY: 210, width: 80, height: 60 },
    stars: { three: 650, two: 950 },
    setup(world) {
      // Step 1: Base ground
      world.addBody(new RigidBody({ pos: new Vec2(220, 540), shape: new BoxShape(400, 80), material: MATERIALS.STATIC, type: 'static' }));
      // Step 2: Rock step 1
      world.addBody(new RigidBody({ pos: new Vec2(480, 480), shape: new BoxShape(140, 80), material: MATERIALS.STATIC, type: 'static' }));
      // Step 3: Rock step 2
      world.addBody(new RigidBody({ pos: new Vec2(640, 400), shape: new BoxShape(140, 90), material: MATERIALS.STATIC, type: 'static' }));
      // Step 4: Steep incline
      world.addBody(new RigidBody({ pos: new Vec2(790, 310), angle: -0.45, shape: new BoxShape(180, 30), material: MATERIALS.STATIC, type: 'static' }));
      // Step 5: Summit plateau
      world.addBody(new RigidBody({ pos: new Vec2(1000, 250), shape: new BoxShape(260, 60), material: MATERIALS.STATIC, type: 'static' }));

      // Starter chassis frame
      const chassis = new RigidBody({ pos: new Vec2(180, 470), shape: new BoxShape(90, 18), material: MATERIALS.STEEL });
      world.addBody(chassis);

      return { vehicle: chassis };
    },
  },

  {
    id: 0,
    name: 'Free Sandbox',
    category: 'Sandbox',
    objective: 'Unbounded engineering playground with full arsenal and zero budget limits.',
    budget: 999999,
    allowedTools: ['plank', 'girder', 'block', 'wheel', 'motor', 'spring', 'thruster', 'tnt', 'ball'],
    buildZone: { minX: 20, minY: 80, maxX: 1260, maxY: 640 },
    goal: { type: 'sandbox' },
    stars: { three: 0, two: 0 },
    setup(world) {
      // Valley ground
      world.addBody(new RigidBody({ pos: new Vec2(640, 660), shape: new BoxShape(1300, 80), material: MATERIALS.STATIC, type: 'static' }));
      // Left hill
      world.addBody(new RigidBody({ pos: new Vec2(160, 540), shape: new BoxShape(300, 180), material: MATERIALS.STATIC, type: 'static' }));
      // Half-pipe ramp
      world.addBody(new RigidBody({ pos: new Vec2(320, 540), angle: -0.5, shape: new BoxShape(160, 24), material: MATERIALS.STATIC, type: 'static' }));
      // Right ramp
      world.addBody(new RigidBody({ pos: new Vec2(960, 540), angle: 0.5, shape: new BoxShape(160, 24), material: MATERIALS.STATIC, type: 'static' }));
      world.addBody(new RigidBody({ pos: new Vec2(1120, 540), shape: new BoxShape(300, 180), material: MATERIALS.STATIC, type: 'static' }));

      // Central fun obstacle: glass pyramid
      for (let i = 0; i < 3; i += 1) {
        for (let j = 0; j <= i; j += 1) {
          const b = new RigidBody({
            pos: new Vec2(640 + (j - i * 0.5) * 44, 580 - (2 - i) * 36),
            shape: new BoxShape(36, 32),
            material: (i + j) % 2 === 0 ? MATERIALS.GLASS : MATERIALS.STONE,
          });
          world.addBody(b);
        }
      }

      return { vehicle: null };
    },
  },
];

/** Helper: assemble 4-wheel test cart */
function setupSupplyCart(world, pos) {
  const chassis = new RigidBody({
    pos: pos.clone(),
    shape: new BoxShape(70, 18),
    material: MATERIALS.WOOD,
    name: 'cart_chassis',
  });
  world.addBody(chassis);

  const w1 = new RigidBody({
    pos: new Vec2(pos.x - 26, pos.y + 16),
    shape: new CircleShape(15),
    material: MATERIALS.RUBBER,
    friction: 0.95,
    name: 'cart_wheel_1',
  });
  const w2 = new RigidBody({
    pos: new Vec2(pos.x + 26, pos.y + 16),
    shape: new CircleShape(15),
    material: MATERIALS.RUBBER,
    friction: 0.95,
    name: 'cart_wheel_2',
  });
  world.addBody(w1);
  world.addBody(w2);

  // Pin wheels to chassis with motor enabled
  const pin1 = new RevoluteJoint(chassis, w1, w1.pos, { isMotorEnabled: true, motorSpeed: 9.0, maxMotorTorque: 4000, breakForce: 90000 });
  const pin2 = new RevoluteJoint(chassis, w2, w2.pos, { isMotorEnabled: true, motorSpeed: 9.0, maxMotorTorque: 4000, breakForce: 90000 });
  world.addJoint(pin1);
  world.addJoint(pin2);

  return { vehicle: chassis, motorJoints: [pin1, pin2] };
}

/** Helper: assemble heavy 8-ton multi-axle freight truck */
function setupHeavyTruck(world, pos) {
  const cab = new RigidBody({
    pos: pos.clone(),
    shape: new BoxShape(90, 32),
    material: MATERIALS.STEEL,
    name: 'truck_cab',
  });
  cab.mass *= 2.5; // Heavy weight
  cab.recomputeMassData();
  world.addBody(cab);

  const wheels = [];
  const motorJoints = [];
  const wheelOffsets = [-32, 0, 32];

  for (let i = 0; i < wheelOffsets.length; i += 1) {
    const wx = pos.x + wheelOffsets[i];
    const wy = pos.y + 24;
    const w = new RigidBody({
      pos: new Vec2(wx, wy),
      shape: new CircleShape(18),
      material: MATERIALS.RUBBER,
      friction: 0.98,
      name: `truck_wheel_${i}`,
    });
    world.addBody(w);
    wheels.push(w);

    const pin = new RevoluteJoint(cab, w, w.pos, { isMotorEnabled: true, motorSpeed: 6.5, maxMotorTorque: 7500, breakForce: 150000 });
    world.addJoint(pin);
    motorJoints.push(pin);
  }

  return { vehicle: cab, motorJoints, wheels };
}
