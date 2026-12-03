import { AIMING } from "../config/gameplay";
import { blocked } from "./collision";
import type { AimingInput, TankPose } from "./types";

export function moveTank(pose: TankPose, input: AimingInput, dt: number): TankPose {
  const next: TankPose = { x: pose.x, y: pose.y, z: pose.z, bodyYaw: pose.bodyYaw, turretYaw: pose.turretYaw, elevation: pose.elevation };
  // Short substeps prevent tunneling through an obstacle during a slow frame.
  const steps = Math.max(1, Math.ceil(dt * 60));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const yaw = next.bodyYaw + input.bodyTurn * AIMING.bodyTurnSpeed * h;
    const heading = (next.bodyYaw + yaw) / 2;
    if (!blocked({ ...next, bodyYaw: yaw })) next.bodyYaw = yaw;
    const distance = input.drive * AIMING.movementSpeed * h;
    const direction = next.bodyYaw === yaw ? heading : next.bodyYaw;
    const x = next.x - Math.sin(direction) * distance;
    const z = next.z - Math.cos(direction) * distance;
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
