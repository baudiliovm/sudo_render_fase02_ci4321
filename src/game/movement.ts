import { AIMING, CHASSIS } from "../config/gameplay";
import { GROUND } from "../config/scene";
import type { AimingInput, TankPose } from "./types";

export function moveTank(
  pose: TankPose,
  input: AimingInput,
  dt: number,
): TankPose {
  const turn = input.bodyTurn * AIMING.bodyTurnSpeed * dt;
  const heading = pose.bodyYaw + turn / 2;
  const distance = input.drive * AIMING.movementSpeed * dt;
  const clearance = Math.hypot(CHASSIS.width, CHASSIS.length) / 2;
  const xLimit = GROUND.size[0] / 2 - clearance;
  const zLimit = GROUND.size[2] / 2 - clearance;
  const x = pose.x - Math.sin(heading) * distance;
  const z = pose.z - Math.cos(heading) * distance;
  return {
    x: Math.max(GROUND.center[0] - xLimit, Math.min(GROUND.center[0] + xLimit, x)),
    z: Math.max(GROUND.center[2] - zLimit, Math.min(GROUND.center[2] + zLimit, z)),
    bodyYaw: pose.bodyYaw + turn,
    turretYaw: pose.turretYaw + input.turretTurn * AIMING.turretTurnSpeed * dt,
    elevation: Math.max(
      AIMING.minElevation,
      Math.min(AIMING.maxElevation, pose.elevation + input.elevation * AIMING.elevationSpeed * dt),
    ),
  };
}
