export type Vec3 = readonly [number, number, number];

export interface TankPose {
  x: number;
  z: number;
  y: number;
  /** Body orientation and relative turret orientation, in radians. */
  bodyYaw: number;
  turretYaw: number;
  /** Elevation in degrees, measured from the ground. */
  elevation: number;
}

export type CameraMode = "chase" | "top" | "barrel";

export type PowerLevel = 1 | 2 | 3;
export type Difficulty = "normal" | "hard" | "extreme";

export interface AimingInput {
  drive: number;
  bodyTurn: number;
  turretTurn: number;
  elevation: number;
  powerLevel?: PowerLevel;
  fire: boolean;
  reset: boolean;
  difficulty?: Difficulty;
  cycleCamera?: boolean;
  cycleColor?: boolean;
}

export interface ActiveProjectile {
  /** Position of the projectile when it leaves the barrel. */
  origin: Vec3;
  /** Initial velocity in world coordinates. */
  velocity: Vec3;
  elapsed: number;
}

export interface GameState extends TankPose {
  cameraMode: CameraMode;
  colorIndex: number;
  fall: { elapsed: number; vx: number; vz: number } | null;
  powerLevel: PowerLevel;
  projectile: ActiveProjectile | null;
  hitTargets: boolean[];
  shotsFired: number;
  difficulty: Difficulty;
  targetTime: number;
}

export type GameEvent =
  | { kind: "fire"; power: PowerLevel; shots: number }
  | { kind: "hit"; index: number; hits: number; total: number }
  | { kind: "ground" }
  | { kind: "won"; shots: number }
  | { kind: "reset" }
  | { kind: "difficulty"; difficulty: Difficulty };
