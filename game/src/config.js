// Game configuration, physics constants, tool definitions, and palette
export const GAME_TITLE = 'Contraption Canyon';
export const VIEWPORT = { width: 1280, height: 720 };

export const PHYSICS = {
  fixedDelta: 1 / 60,
  substeps: 6,
  velocityIterations: 8,
  positionIterations: 4,
  gravity: { x: 0, y: 920 },
  sleepLinearSq: 12.0,
  sleepAngularSq: 0.04,
  timeToSleep: 0.6,
  baumgarte: 0.22,
  penetrationSlop: 0.75,
};

export const BUILDER = {
  gridSize: 24,
  snapDistance: 18,
  minBeamLength: 22,
  maxBeamLength: 170,
};

export const PART_COSTS = {
  plank: 20,
  girder: 45,
  block: 35,
  wheel: 30,
  motor: 70,
  spring: 30,
  thruster: 85,
  tnt: 75,
  ball: 40,
};

export const PART_TYPES = [
  { id: 'plank', name: 'Wood Plank', key: '1', kind: 'beam', cost: PART_COSTS.plank, desc: 'Lightweight wooden beam. Good flexibility, moderate strength.' },
  { id: 'girder', name: 'Steel Girder', key: '2', kind: 'beam', cost: PART_COSTS.girder, desc: 'Heavy structural steel truss. Extremely high strength.' },
  { id: 'block', name: 'Stone Block', key: '3', kind: 'prop', cost: PART_COSTS.block, desc: 'Heavy stone block for weights, foundations, and barriers.' },
  { id: 'wheel', name: 'Free Wheel', key: '4', kind: 'prop', cost: PART_COSTS.wheel, desc: 'Smooth rolling rubber wheel with ball bearings.' },
  { id: 'motor', name: 'Motor Wheel', key: '5', kind: 'prop', cost: PART_COSTS.motor, desc: 'Electric drive wheel. Steer with [A/D] or [Left/Right].' },
  { id: 'spring', name: 'Spring Cable', key: '6', kind: 'beam', cost: PART_COSTS.spring, desc: 'Coiled steel spring for shock absorption and suspension.' },
  { id: 'thruster', name: 'Rocket Engine', key: '7', kind: 'prop', cost: PART_COSTS.thruster, desc: 'High-thrust rocket booster. Ignite with [W] or [Up].' },
  { id: 'tnt', name: 'TNT Crate', key: '8', kind: 'prop', cost: PART_COSTS.tnt, desc: 'High explosive crate. Detonates on impact or trigger.' },
  { id: 'ball', name: 'Iron Ball', key: '9', kind: 'prop', cost: PART_COSTS.ball, desc: 'Dense cast iron sphere for wrecking pendulums and catapults.' },
];

export const PALETTE = {
  skyTop: '#1b263b',
  skyBottom: '#415a77',
  canyonFar: '#2c3e50',
  canyonMid: '#5d4037',
  canyonNear: '#3e2723',
  groundTop: '#6d4c41',
  groundFill: '#2b1b17',
  gridLines: 'rgba(255, 255, 255, 0.08)',
  gridDots: 'rgba(255, 255, 255, 0.22)',
  woodPlank: '#b87333',
  woodDark: '#8d4c1e',
  steelGirder: '#5c768d',
  steelDark: '#394b59',
  stoneBlock: '#8a8f98',
  stoneDark: '#565a62',
  rubberTire: '#212529',
  rubberRim: '#adb5bd',
  glassFill: 'rgba(173, 216, 230, 0.45)',
  glassEdge: '#b0e0e6',
  tntRed: '#d90429',
  tntYellow: '#ffbe0b',
  flameCore: '#ffffff',
  flameMid: '#ffdd00',
  flameOuter: '#ff4d00',
  stressSafe: '#2ec4b6',
  stressWarning: '#ff9f1c',
  stressDanger: '#e71d36',
  accentGreen: '#2ec4b6',
  accentGold: '#ffd166',
  uiBg: 'rgba(15, 23, 42, 0.92)',
  uiBorder: 'rgba(255, 255, 255, 0.15)',
  textLight: '#f8f9fa',
  textMuted: '#94a3b8',
};
