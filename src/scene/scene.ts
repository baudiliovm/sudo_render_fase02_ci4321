import { mat4, type ReadonlyVec3 } from "gl-matrix";
import { COLORS, GROUND, TARGETS } from "../config/scene";
import { getTargetPosition } from "../game/targets";
import type { GameState, Vec3 } from "../game/types";
import type { SceneObject } from "../rendering/types";
import { createBillboards } from "./billboards";
import { createProjectile } from "./projectile";
import { createTank } from "./turret";

export function transform(position: ReadonlyVec3, scale: ReadonlyVec3): mat4 {
  const model = mat4.fromTranslation(mat4.create(), position);
  return mat4.scale(model, model, scale);
}

export function createScene(
  state: GameState,
  eye: Vec3,
  bushTexture: WebGLTexture,
): SceneObject[] {
  const objects: SceneObject[] = [
    {
      mesh: "plane",
      model: transform(GROUND.center, GROUND.size),
      color: COLORS.ground,
    },
  ];
  for (const [index, target] of TARGETS.entries()) {
    if (state.hitTargets[index]) continue;
    objects.push({
      mesh: "sphere",
      model: transform(
        getTargetPosition(index, state.difficulty, state.targetTime),
        [target.radius, target.radius, target.radius],
      ),
      color: COLORS.target,
    });
  }
  objects.push(...createTank(state, state.powerLevel));
  // Hide the loaded sphere in first person so it does not obstruct the sight.
  // The actual in-flight projectile remains visible.
  if (state.cameraMode !== "barrel" || state.projectile !== null)
    objects.push(createProjectile(state, state.projectile));
  objects.push(...createBillboards(eye, bushTexture));
  return objects;
}
