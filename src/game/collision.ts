import { CHASSIS } from "../config/gameplay";
import type { BattlefieldObstacle, TankPose, Vec3 } from "./types";

export interface Aabb {
  min: Vec3;
  max: Vec3;
}

// AABB includes the rotated chassis, but not the barrel (which can turn independently).
export function tankBounds(pose: TankPose): Aabb {
  const c = Math.abs(Math.cos(pose.bodyYaw));
  const s = Math.abs(Math.sin(pose.bodyYaw));
  const hx = (CHASSIS.width * c + CHASSIS.length * s) / 2;
  const hz = (CHASSIS.width * s + CHASSIS.length * c) / 2;
  return {
    min: [pose.x - hx, pose.y, pose.z - hz],
    max: [pose.x + hx, pose.y + 1.32, pose.z + hz],
  };
}

export function getObstacleBounds(
  obstacles: readonly BattlefieldObstacle[],
): readonly Aabb[] {
  return obstacles.map((o) => ({
    min: [o.x - o.width / 2, 0, o.z - o.depth / 2],
    max: [o.x + o.width / 2, o.height, o.z + o.depth / 2],
  }));
}

/** Strict overlap on all axes. Contact alone is not penetration.
 * Returns an XZ correction vector along the shortest separating axis. */
export function intersectAabb(a: Aabb, b: Aabb): readonly [boolean, Vec3] {
  for (let i = 0; i < 3; i++) {
    if (a.max[i] <= b.min[i] || a.min[i] >= b.max[i])
      return [false, [0, 0, 0]];
  }
  const corrections: Vec3[] = [
    [b.min[0] - a.max[0], 0, 0],
    [b.max[0] - a.min[0], 0, 0],
    [0, 0, b.min[2] - a.max[2]],
    [0, 0, b.max[2] - a.min[2]],
  ];
  return [
    true,
    corrections.reduce((best, next) =>
      Math.hypot(...next) < Math.hypot(...best) ? next : best,
    ),
  ];
}

export function blocked(
  pose: TankPose,
  obstacles: readonly BattlefieldObstacle[] = [],
): boolean {
  const bounds = tankBounds(pose);
  return getObstacleBounds(obstacles).some(
    (obstacle) => intersectAabb(bounds, obstacle)[0],
  );
}
