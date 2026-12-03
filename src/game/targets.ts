import { TARGET_BASES } from "../config/scene";
import type { Difficulty, TargetPlacement, Vec3 } from "./types";

// The positions and motion envelope are shared with procedural placement.
export function targetMotionEnvelope(difficulty: Difficulty): readonly [number, number] {
  return difficulty === "normal" ? [0, 0] : difficulty === "hard" ? [2.25, 0] : [3.6, 3.2];
}

// A pure integer hash: the same seed, target and waypoint give the same result.
function unit(seed: number, index: number, step: number, channel: number): number {
  let n = (seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(step + 1, 0x85ebca6b) ^ Math.imul(channel + 1, 0xc2b2ae35)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const SLOT = 3.4;
function waypoint(seed: number, index: number, step: number): readonly [number, number] {
  if (step < 0) return [0, 0];
  const [dx, dz] = targetMotionEnvelope("extreme");
  // Avoid tiny waypoints, alternate the X side, and vary depth independently.
  const sign = (step + index) % 2 === 0 ? 1 : -1;
  return [sign * dx * (0.40 + 0.60 * unit(seed,index,step,0)),
    dz * (2 * unit(seed,index,step,1) - 1)];
}

export function getTargetPosition(
  index: number,
  difficulty: Difficulty,
  time: number,
  bases: readonly TargetPlacement[] = TARGET_BASES,
  seed = 0,
): Vec3 {
  const [x, y, z] = bases[index].position;
  if (difficulty === "normal") return [x, y, z];
  const t = Math.max(0, time);
  if (difficulty === "hard") {
    const direction = index % 2 === 0 ? 1 : -1;
    return [x + direction * 2.25 * Math.sin(1.45 * (1 + index * 0.12) * t), y, z];
  }
  // Each slot starts where the previous one ended. Move with smooth easing,
  // then wait. Duration varies independently of the rendering frame rate.
  const step = Math.floor(t / SLOT);
  const duration = 0.95 + 1.45 * unit(seed,index,step,2);
  const u = Math.min(1, (t - step * SLOT) / duration);
  const eased = u * u * (3 - 2 * u);
  const a = waypoint(seed,index,step-1), b = waypoint(seed,index,step);
  return [x + a[0] + (b[0]-a[0])*eased, y, z + a[1] + (b[1]-a[1])*eased];
}
