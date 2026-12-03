import { AIMING, CHASSIS } from "../config/gameplay";
import { GROUND } from "../config/scene";
import { blocked } from "./collision";
import type { AimingInput, TankPose } from "./types";

export function moveTank(pose: TankPose, input: AimingInput, dt: number): TankPose {
  const next = { ...pose };
  const clearance = Math.hypot(CHASSIS.width, CHASSIS.length) / 2;
  const xLimit = GROUND.size[0] / 2 - clearance;
  const zLimit = GROUND.size[2] / 2 - clearance;
  // Short substeps prevent tunneling through an obstacle during a slow frame.
  const steps = Math.max(1, Math.ceil(dt * 60));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const yaw = next.bodyYaw + input.bodyTurn * AIMING.bodyTurnSpeed * h;
    const heading = (next.bodyYaw + yaw) / 2;
    if (!blocked({ ...next, bodyYaw: yaw })) next.bodyYaw = yaw;
    const distance = input.drive * AIMING.movementSpeed * h;
    const direction = next.bodyYaw === yaw ? heading : next.bodyYaw;
    const x = Math.max(GROUND.center[0] - xLimit, Math.min(GROUND.center[0] + xLimit, next.x - Math.sin(direction) * distance));
    const z = Math.max(GROUND.center[2] - zLimit, Math.min(GROUND.center[2] + zLimit, next.z - Math.cos(direction) * distance));
    // Test each axis independently to allow sliding along obstacle edges.
    if (!blocked({ ...next, x })) next.x = x;
    if (!blocked({ ...next, z })) next.z = z;
  }
  return {
    ...next,
    turretYaw: pose.turretYaw + input.turretTurn * AIMING.turretTurnSpeed * dt,
    elevation: Math.max(AIMING.minElevation, Math.min(AIMING.maxElevation, pose.elevation + input.elevation * AIMING.elevationSpeed * dt)),
  };
}
