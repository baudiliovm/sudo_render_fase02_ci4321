import { AIMING } from "../config/gameplay";
import { blocked } from "./collision";
import type { AimingInput, BattlefieldObstacle, CameraMode, TankPose } from "./types";

function angleWrap(angle: number): number {
  const tau = Math.PI * 2;
  let wrapped = (angle + Math.PI) % tau;
  if (wrapped < 0) wrapped += tau;
  return wrapped - Math.PI;
}

function moveBarrelCameraTank(
  pose: TankPose,
  input: AimingInput,
  dt: number,
  obstacles: readonly BattlefieldObstacle[],
): TankPose {
  const next: TankPose = {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    bodyYaw: pose.bodyYaw,
    turretYaw: pose.turretYaw,
    elevation: pose.elevation,
  };

  const steps = Math.max(1, Math.ceil(dt * 60));
  const h = dt / steps;

  for (let i = 0; i < steps; i++) {
    const bodyTurn = input.bodyTurn * AIMING.bodyTurnSpeed * h;
    if (bodyTurn !== 0) {
      const turnedBody = next.bodyYaw + bodyTurn;
      if (!blocked({ ...next, bodyYaw: turnedBody }, obstacles)) next.bodyYaw = turnedBody;
    }

    if (input.drive !== 0) {
      const worldAim = next.bodyYaw + next.turretYaw;
      const delta = angleWrap(worldAim - next.bodyYaw);
      const maxAlign = AIMING.bodyTurnSpeed * 1.5 * h;
      const align = Math.max(-maxAlign, Math.min(maxAlign, delta));
      const candidateBody = next.bodyYaw + align;
      if (!blocked({ ...next, bodyYaw: candidateBody }, obstacles)) {
        const preservedAim = next.bodyYaw + next.turretYaw;
        next.bodyYaw = candidateBody;
        next.turretYaw = preservedAim - next.bodyYaw;
      }

      const heading = next.bodyYaw + next.turretYaw;
      const distance = input.drive * AIMING.movementSpeed * h;
      const x = next.x - Math.sin(heading) * distance;
      const z = next.z - Math.cos(heading) * distance;
      if (!blocked({ ...next, x }, obstacles)) next.x = x;
      if (!blocked({ ...next, z }, obstacles)) next.z = z;
    }
  }

  return {
    ...next,
    turretYaw: next.turretYaw + input.turretTurn * AIMING.turretTurnSpeed * dt,
    elevation: Math.max(
      AIMING.minElevation,
      Math.min(
        AIMING.maxElevation,
        pose.elevation + input.elevation * AIMING.elevationSpeed * dt,
      ),
    ),
  };
}

function moveDefaultTank(
  pose: TankPose,
  input: AimingInput,
  dt: number,
  obstacles: readonly BattlefieldObstacle[],
): TankPose {
  const next: TankPose = {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    bodyYaw: pose.bodyYaw,
    turretYaw: pose.turretYaw,
    elevation: pose.elevation,
  };
  // Short substeps prevent tunneling through an obstacle during a slow frame.
  const steps = Math.max(1, Math.ceil(dt * 60));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const yaw = next.bodyYaw + input.bodyTurn * AIMING.bodyTurnSpeed * h;
    const heading = (next.bodyYaw + yaw) / 2;
    if (!blocked({ ...next, bodyYaw: yaw }, obstacles)) next.bodyYaw = yaw;
    const distance = input.drive * AIMING.movementSpeed * h;
    const direction = next.bodyYaw === yaw ? heading : next.bodyYaw;
    const x = next.x - Math.sin(direction) * distance;
    const z = next.z - Math.cos(direction) * distance;
    // Test each axis independently to allow sliding along obstacle edges.
    if (!blocked({ ...next, x }, obstacles)) next.x = x;
    if (!blocked({ ...next, z }, obstacles)) next.z = z;
  }
  return {
    ...next,
    turretYaw: pose.turretYaw + input.turretTurn * AIMING.turretTurnSpeed * dt,
    elevation: Math.max(
      AIMING.minElevation,
      Math.min(
        AIMING.maxElevation,
        pose.elevation + input.elevation * AIMING.elevationSpeed * dt,
      ),
    ),
  };
}

export function moveTank(
  pose: TankPose,
  input: AimingInput,
  dt: number,
  cameraMode?: CameraMode,
  obstacles: readonly BattlefieldObstacle[] = [],
): TankPose {
  if (cameraMode === "barrel")
    return moveBarrelCameraTank(pose, input, dt, obstacles);
  return moveDefaultTank(pose, input, dt, obstacles);
}
