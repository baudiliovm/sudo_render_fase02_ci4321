import type { Color } from "../vendor/ff/ff";

export const GROUND = {
  center: [0, 0, -35],
  size: [80, 1, 120],
} as const;

export const COLORS = {
  ground: [0.55, 0.3, 0.14],
  target: [0.95, 0.22, 0.065],
  body: [0.19, 0.22, 0.25],
  base: [0.13, 0.15, 0.18],
  turret: [0.24, 0.27, 0.3],
  barrel: [0.19, 0.22, 0.25],
  muzzle: [0.07, 0.08, 0.09],
  powerOff: [0.035, 0.19, 0.08],
  powerOn: [0.45, 1, 0.28],
  projectile: [0.015, 0.015, 0.02],
} satisfies Record<string, Color>;

// Neutral metal is modulated by these material colors in FixedFunction.
export const TANK_COLORS = [
  [0.58, 0.67, 0.39], // olive
  [0.83, 0.70, 0.48], // sand
  [0.43, 0.63, 0.82], // slate blue
  [0.68, 0.70, 0.72], // steel
] as const satisfies readonly Color[];

// Positions and sizes are shared by rendering and collision detection.
export const OBSTACLES = [
  { x: -10, z: -9, width: 3.2, depth: 3.2, height: 3.2, kind: "crate" },
  { x: 11, z: -14, width: 3.4, depth: 3.4, height: 3.4, kind: "crate" },
  { x: -15, z: -24, width: 7, depth: 1.5, height: 2.5, kind: "wall" },
  { x: 14, z: -32, width: 1.5, depth: 7, height: 2.5, kind: "wall" },
  { x: -10, z: -40, width: 3, depth: 3, height: 3, kind: "crate" },
  { x: 13, z: -48, width: 6, depth: 1.5, height: 2.5, kind: "wall" },
] as const;

export const TARGETS = [
  { position: [-5, 4.983, -11.837], radius: 1.3 },
  { position: [0, 6.595, -22.895], radius: 1.3 },
  { position: [5, 8.623, -38.05], radius: 1.3 },
] as const;
