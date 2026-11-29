// Narrowphase collision detection: SAT for Box-Box, Circle-Box, and Circle-Circle
import { Vec2, dotVec, distVec } from './vec2.js';
import { SHAPE_CIRCLE, SHAPE_BOX } from './shapes.js';

export class ContactPoint {
  /**
   * @param {Vec2} point World contact position
   * @param {Vec2} normal Collision normal pointing from bodyA to bodyB
   * @param {number} penetration Penetration depth
   */
  constructor(point, normal, penetration) {
    this.point = point;
    this.normal = normal;
    this.penetration = penetration;
    this.normalImpulse = 0;
    this.tangentImpulse = 0;
  }
}

export class ContactManifold {
  /**
   * @param {import('./rigidbody.js').RigidBody} bodyA
   * @param {import('./rigidbody.js').RigidBody} bodyB
   */
  constructor(bodyA, bodyB) {
    this.bodyA = bodyA;
    this.bodyB = bodyB;
    /** @type {ContactPoint[]} */
    this.points = [];
  }
}

/** Circle vs Circle collision */
export function collideCircleCircle(bodyA, bodyB) {
  const shapeA = bodyA.shape;
  const shapeB = bodyB.shape;
  const posA = bodyA.localToWorld(shapeA.offset);
  const posB = bodyB.localToWorld(shapeB.offset);

  const dx = posB.x - posA.x;
  const dy = posB.y - posA.y;
  const distSq = dx * dx + dy * dy;
  const rSum = shapeA.radius + shapeB.radius;

  if (distSq >= rSum * rSum) return null;

  const dist = Math.sqrt(distSq);
  let normal;
  let penetration;
  let point;

  if (dist > 1e-6) {
    normal = new Vec2(dx / dist, dy / dist);
    penetration = rSum - dist;
    point = new Vec2(posA.x + normal.x * (shapeA.radius - penetration * 0.5), posA.y + normal.y * (shapeA.radius - penetration * 0.5));
  } else {
    normal = new Vec2(0, -1);
    penetration = rSum;
    point = posA.clone();
  }

  const manifold = new ContactManifold(bodyA, bodyB);
  manifold.points.push(new ContactPoint(point, normal, penetration));
  return manifold;
}

/** Circle vs Box collision */
export function collideCircleBox(circleBody, boxBody, flip = false) {
  const cShape = circleBody.shape;
  const bShape = boxBody.shape;

  const cWorld = circleBody.localToWorld(cShape.offset);
  const cLocal = boxBody.worldToLocal(cWorld);

  const hw = bShape.halfWidth;
  const hh = bShape.halfHeight;

  // Clamp point to box limits
  const clampedX = Math.max(-hw, Math.min(hw, cLocal.x));
  const clampedY = Math.max(-hh, Math.min(hh, cLocal.y));

  let localNormal = new Vec2(cLocal.x - clampedX, cLocal.y - clampedY);
  let distSq = localNormal.lenSq();
  let penetration = 0;

  // If circle center is strictly inside box
  if (distSq < 1e-8) {
    const dx = hw - Math.abs(cLocal.x);
    const dy = hh - Math.abs(cLocal.y);
    if (dx < dy) {
      localNormal.set(cLocal.x > 0 ? 1 : -1, 0);
      penetration = dx + cShape.radius;
    } else {
      localNormal.set(0, cLocal.y > 0 ? 1 : -1);
      penetration = dy + cShape.radius;
    }
  } else {
    const dist = Math.sqrt(distSq);
    if (dist > cShape.radius) return null;
    penetration = cShape.radius - dist;
    localNormal.scale(1 / dist);
  }

  // Rotate local normal back to world
  const c = Math.cos(boxBody.angle);
  const s = Math.sin(boxBody.angle);
  let worldNormal = new Vec2(
    localNormal.x * c - localNormal.y * s,
    localNormal.x * s + localNormal.y * c
  );

  // Normal should point from circleBody to boxBody
  let worldPoint = new Vec2(
    cWorld.x + worldNormal.x * (cShape.radius - penetration * 0.5),
    cWorld.y + worldNormal.y * (cShape.radius - penetration * 0.5)
  );

  // If worldNormal points towards box, ensure correct sign (pointing from A to B)
  if (!flip) {
    // A = circle, B = box -> normal points from circle to box
    const toBox = new Vec2(boxBody.pos.x - cWorld.x, boxBody.pos.y - cWorld.y);
    if (dotVec(worldNormal, toBox) < 0) {
      worldNormal.scale(-1);
    }
    const manifold = new ContactManifold(circleBody, boxBody);
    manifold.points.push(new ContactPoint(worldPoint, worldNormal, penetration));
    return manifold;
  } else {
    // A = box, B = circle -> normal points from box to circle
    const toCircle = new Vec2(cWorld.x - boxBody.pos.x, cWorld.y - boxBody.pos.y);
    if (dotVec(worldNormal, toCircle) < 0) {
      worldNormal.scale(-1);
    }
    const manifold = new ContactManifold(boxBody, circleBody);
    manifold.points.push(new ContactPoint(worldPoint, worldNormal, penetration));
    return manifold;
  }
}

/** Clip a segment against a plane defined by normal and offset */
function clipSegment(vIn, normal, offset) {
  const vOut = [];
  const d0 = dotVec(normal, vIn[0]) - offset;
  const d1 = dotVec(normal, vIn[1]) - offset;

  if (d0 >= 0) vOut.push(vIn[0]);
  if (d1 >= 0) vOut.push(vIn[1]);

  if (d0 * d1 < 0) {
    const alpha = d0 / (d0 - d1);
    vOut.push(new Vec2(
      vIn[0].x + alpha * (vIn[1].x - vIn[0].x),
      vIn[0].y + alpha * (vIn[1].y - vIn[0].y)
    ));
  }
  return vOut;
}

/** Box vs Box collision using Separating Axis Theorem (SAT) */
export function collideBoxBox(bodyA, bodyB) {
  const shapeA = bodyA.shape;
  const shapeB = bodyB.shape;

  const vertsA = shapeA.getVertices(bodyA.pos, bodyA.angle);
  const vertsB = shapeB.getVertices(bodyB.pos, bodyB.angle);

  const axesA = shapeA.getNormals(bodyA.angle);
  const axesB = shapeB.getNormals(bodyB.angle);
  const axes = [axesA[0], axesA[1], axesB[0], axesB[1]];

  let minPenetration = Infinity;
  let bestAxis = null;
  let bestAxisIndex = -1;

  for (let i = 0; i < 4; i += 1) {
    const axis = axes[i];
    let minA = Infinity, maxA = -Infinity;
    let minB = Infinity, maxB = -Infinity;

    for (let j = 0; j < 4; j += 1) {
      const projA = dotVec(vertsA[j], axis);
      if (projA < minA) minA = projA;
      if (projA > maxA) maxA = projA;

      const projB = dotVec(vertsB[j], axis);
      if (projB < minB) minB = projB;
      if (projB > maxB) maxB = projB;
    }

    const overlap1 = maxA - minB;
    const overlap2 = maxB - minA;
    const overlap = Math.min(overlap1, overlap2);

    if (overlap <= 0) return null; // Separating axis found: no intersection

    if (overlap < minPenetration) {
      minPenetration = overlap;
      bestAxis = axis;
      bestAxisIndex = i;
    }
  }

  // Ensure normal points from bodyA to bodyB
  const dCenter = new Vec2(bodyB.pos.x - bodyA.pos.x, bodyB.pos.y - bodyA.pos.y);
  let normal = bestAxis.clone();
  if (dotVec(normal, dCenter) < 0) {
    normal.scale(-1);
  }

  // Identify reference face and incident face
  const aIsRef = bestAxisIndex < 2;
  const refBody = aIsRef ? bodyA : bodyB;
  const incBody = aIsRef ? bodyB : bodyA;
  const refVerts = aIsRef ? vertsA : vertsB;
  const incVerts = aIsRef ? vertsB : vertsA;

  // Find incident edge (the edge on incBody whose normal is most opposite to collision normal)
  const incNormal = aIsRef ? normal : new Vec2(-normal.x, -normal.y);
  let minDot = Infinity;
  let incEdgeIndex = 0;
  for (let i = 0; i < 4; i += 1) {
    const v1 = incVerts[i];
    const v2 = incVerts[(i + 1) % 4];
    const edgeNormal = new Vec2(-(v2.y - v1.y), v2.x - v1.x).norm();
    const d = dotVec(edgeNormal, incNormal);
    if (d < minDot) {
      minDot = d;
      incEdgeIndex = i;
    }
  }

  let incidentSegment = [
    incVerts[incEdgeIndex].clone(),
    incVerts[(incEdgeIndex + 1) % 4].clone(),
  ];

  // Reference face normal and side planes
  const refNormal = aIsRef ? normal : new Vec2(-normal.x, -normal.y);
  // Find reference edge vertices
  let maxDot = -Infinity;
  let refEdgeIndex = 0;
  for (let i = 0; i < 4; i += 1) {
    const v1 = refVerts[i];
    const v2 = refVerts[(i + 1) % 4];
    const edgeNormal = new Vec2(-(v2.y - v1.y), v2.x - v1.x).norm();
    const d = dotVec(edgeNormal, refNormal);
    if (d > maxDot) {
      maxDot = d;
      refEdgeIndex = i;
    }
  }

  const v1 = refVerts[refEdgeIndex];
  const v2 = refVerts[(refEdgeIndex + 1) % 4];
  const sideTangent = new Vec2(v2.x - v1.x, v2.y - v1.y).norm();
  const sideNormal1 = sideTangent;
  const sideOffset1 = dotVec(sideNormal1, v1);
  const sideNormal2 = new Vec2(-sideTangent.x, -sideTangent.y);
  const sideOffset2 = -dotVec(sideNormal1, v2);

  // Clip incident segment against side planes
  let clipped = clipSegment(incidentSegment, sideNormal1, sideOffset1);
  if (clipped.length < 2) return null;
  clipped = clipSegment(clipped, sideNormal2, sideOffset2);
  if (clipped.length === 0) return null;

  // Keep points behind reference face
  const frontNormal = new Vec2(-sideTangent.y, sideTangent.x);
  const frontOffset = dotVec(frontNormal, v1);

  const manifold = new ContactManifold(bodyA, bodyB);
  for (const pt of clipped) {
    const depth = dotVec(frontNormal, pt) - frontOffset;
    if (depth <= 1.0) { // Slight tolerance for edge points
      const pen = Math.max(0, -depth);
      const cp = new ContactPoint(pt, normal, pen > 0 ? pen : minPenetration);
      manifold.points.push(cp);
    }
  }

  if (manifold.points.length === 0) {
    // Fallback: use midpoint of clipped segment
    const mid = new Vec2((clipped[0].x + clipped[1].x) * 0.5, (clipped[0].y + clipped[1].y) * 0.5);
    manifold.points.push(new ContactPoint(mid, normal, minPenetration));
  }

  return manifold;
}

/** General collision detection dispatcher between two rigid bodies */
export function detectCollision(bodyA, bodyB) {
  // AABB pre-check
  const aabbA = bodyA.computeAABB();
  const aabbB = bodyB.computeAABB();

  if (
    aabbA.maxX < aabbB.minX ||
    aabbA.minX > aabbB.maxX ||
    aabbA.maxY < aabbB.minY ||
    aabbA.minY > aabbB.maxY
  ) {
    return null;
  }

  const typeA = bodyA.shape.type;
  const typeB = bodyB.shape.type;

  if (typeA === SHAPE_CIRCLE && typeB === SHAPE_CIRCLE) {
    return collideCircleCircle(bodyA, bodyB);
  }
  if (typeA === SHAPE_CIRCLE && typeB === SHAPE_BOX) {
    return collideCircleBox(bodyA, bodyB, false);
  }
  if (typeA === SHAPE_BOX && typeB === SHAPE_CIRCLE) {
    return collideCircleBox(bodyB, bodyA, true);
  }
  if (typeA === SHAPE_BOX && typeB === SHAPE_BOX) {
    return collideBoxBox(bodyA, bodyB);
  }

  return null;
}
