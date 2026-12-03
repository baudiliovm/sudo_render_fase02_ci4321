import { mat4, type ReadonlyMat4, type ReadonlyVec3 } from "gl-matrix";
import { CHASSIS } from "../config/gameplay";
import { COLORS, TANK_COLORS } from "../config/scene";
import type { PowerLevel, TankPose } from "../game/types";
import type { MeshName, SceneObject } from "../rendering/types";
import type { Color } from "../vendor/ff/ff";

export const TURRET = {
  pivotHeight: 1.6,
  barrelLength: 2.45,
} as const;

export function getTankTransforms(pose: TankPose) {
  const body = mat4.fromTranslation(mat4.create(), [pose.x, pose.y, pose.z]);
  mat4.rotateY(body, body, pose.bodyYaw);
  const turret = mat4.translate(mat4.create(), body, [0, TURRET.pivotHeight, 0]);
  mat4.rotateY(turret, turret, pose.turretYaw);
  const barrel = mat4.rotateX(mat4.create(), turret, (pose.elevation * Math.PI) / 180);
  const muzzle = mat4.translate(mat4.create(), barrel, [0, 0, -TURRET.barrelLength]);
  return { body, turret, barrel, muzzle };
}

interface TankVisualOptions {
  showPowerBars?: boolean;
}

export function createTank(
  pose: TankPose,
  powerLevel: PowerLevel,
  colorIndex: number,
  metal: WebGLTexture,
  options: TankVisualOptions = {},
): SceneObject[] {
  const { body, turret, barrel } = getTankTransforms(pose);
  const objects: SceneObject[] = [];
  const paint = TANK_COLORS[colorIndex % TANK_COLORS.length];
  const showPowerBars = options.showPowerBars ?? true;
  const part = (
    mesh: MeshName,
    parent: ReadonlyMat4,
    position: ReadonlyVec3,
    scale: ReadonlyVec3,
    color: Color,
    unlit = false,
    texture?: WebGLTexture,
  ) => {
    const model = mat4.translate(mat4.create(), parent, position);
    mat4.scale(model, model, scale);
    objects.push({ mesh, model, color, unlit, texture });
  };

  part("box", body, [0, 0.14, 0], [2.58, 0.28, 2.62], COLORS.base);
  for (const side of [-1, 1]) {
    const trackWidth = 0.46;
    const trackX = side * (CHASSIS.width - trackWidth) / 2;
    part("box", body, [trackX, 0.28, 0], [trackWidth, 0.56, CHASSIS.length], COLORS.base);
  }
  part("box", body, [0, 0.755, 0], [2.65, 0.95, 2.45], paint, false, metal);
  part("box", body, [0, 1.25, 0], [2.8, 0.14, 2.6], paint, false, metal);

  part("box", turret, [0, -0.12, 0.16], [1.7, 0.45, 1.57], paint, false, metal);
  part("sphere", turret, [0, 0, 0], [0.72, 0.57, 0.72], paint, false, metal);
  part("cylinder", barrel, [0, 0, -0.25], [0.18, 0.18, 2.2], paint, false, metal);
  part("cylinder", barrel, [0, 0, -0.3], [0.26, 0.26, 0.55], COLORS.base);
  part("cylinder", barrel, [0, 0, -2.25], [0.24, 0.24, 0.2], COLORS.turret);
  part("cylinder", barrel, [0, 0, -2.45], [0.165, 0.165, 0.002], COLORS.muzzle);

  part("box", body, [0, 0.74, 1.25], [1.65, 0.86, 0.04], COLORS.base);
  if (showPowerBars) {
    for (let i = 0; i < 3; i++) {
      part(
        "box",
        body,
        [0, 0.47 + i * 0.27, 1.29],
        [1.3, 0.14, 0.035],
        i < powerLevel ? COLORS.powerOn : COLORS.powerOff,
        true,
      );
    }
  }
  return objects;
}
