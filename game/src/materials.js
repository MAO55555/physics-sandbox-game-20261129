// Material specifications, densities, friction, restitution, and failure properties
export const MATERIALS = {
  WOOD: {
    id: 'wood',
    name: 'Wood',
    density: 0.7,
    friction: 0.45,
    restitution: 0.18,
    breakForce: 2400,
    shatters: false,
    explosive: false,
    color: '#b87333',
    particle: 'splinter',
  },
  STEEL: {
    id: 'steel',
    name: 'Steel',
    density: 2.6,
    friction: 0.35,
    restitution: 0.10,
    breakForce: 8500,
    shatters: false,
    explosive: false,
    color: '#5c768d',
    particle: 'spark',
  },
  STONE: {
    id: 'stone',
    name: 'Stone',
    density: 3.2,
    friction: 0.65,
    restitution: 0.05,
    breakForce: 6000,
    shatters: false,
    explosive: false,
    color: '#8a8f98',
    particle: 'dust',
  },
  RUBBER: {
    id: 'rubber',
    name: 'Rubber',
    density: 1.1,
    friction: 0.92,
    restitution: 0.65,
    breakForce: 4000,
    shatters: false,
    explosive: false,
    color: '#212529',
    particle: 'dust',
  },
  GLASS: {
    id: 'glass',
    name: 'Glass',
    density: 1.3,
    friction: 0.15,
    restitution: 0.12,
    breakForce: 750,
    shatters: true,
    explosive: false,
    color: 'rgba(173, 216, 230, 0.45)',
    particle: 'glass',
  },
  TNT: {
    id: 'tnt',
    name: 'TNT',
    density: 1.5,
    friction: 0.50,
    restitution: 0.15,
    breakForce: 900,
    shatters: false,
    explosive: true,
    blastRadius: 180,
    blastPower: 2200,
    color: '#d90429',
    particle: 'explosion',
  },
  STATIC: {
    id: 'static',
    name: 'Static Terrain',
    density: 0,
    friction: 0.70,
    restitution: 0.10,
    breakForce: Infinity,
    shatters: false,
    explosive: false,
    color: '#4a332d',
    particle: 'dust',
  },
};

/** Combine friction using geometric mean */
export function combineFriction(f1, f2) {
  return Math.sqrt(f1 * f2);
}

/** Combine restitution using maximum */
export function combineRestitution(e1, e2) {
  return Math.max(e1, e2);
}
