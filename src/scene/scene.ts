import { mat3, mat4, type ReadonlyVec3 } from "gl-matrix";
import { COLORS, GROUND } from "../config/scene";
import { getTargetPosition } from "../game/targets";
import type { GameState, Vec3 } from "../game/types";
import type { SceneObject } from "../rendering/types";
import { createBillboards } from "./billboards";
import { createObstacles } from "./obstacles";
import { createProjectile } from "./projectile";
import { createTank } from "./turret";

export function transform(position: ReadonlyVec3, scale: ReadonlyVec3): mat4 {
  const model = mat4.fromTranslation(mat4.create(), position);
  return mat4.scale(model, model, scale);
}

export interface SceneTextures {
  bush: WebGLTexture;
  terrain: WebGLTexture;
  sky: WebGLTexture;
  metal: WebGLTexture;
  wood: WebGLTexture;
  stone: WebGLTexture;
}

export function createScene(
  state: GameState,
  eye: Vec3,
  textures: SceneTextures,
): SceneObject[] {
  const objects: SceneObject[] = [
    {
      mesh: "sphere",
      model: transform(eye, [150, 150, 150]),
      color: [1, 1, 1],
      texture: textures.sky,
      unlit: true,
      sky: true,
    },
    {
      mesh: "plane",
      model: transform(GROUND.center, GROUND.size),
      color: [0.93, 0.91, 0.82],
      texture: textures.terrain,
      textureMatrix: mat3.fromScaling(mat3.create(), [20, 30]),
    },
    {
      mesh: "box",
      model: transform(
        [GROUND.center[0], -1.51, GROUND.center[2]],
        [GROUND.size[0], 3, GROUND.size[2]],
      ),
      color: [0.53, 0.43, 0.32],
      texture: textures.stone,
    },
  ];
  for (const [index, target] of state.layout.targets.entries()) {
    if (state.hitTargets[index]) continue;
    objects.push({
      mesh: "sphere",
      model: transform(
        getTargetPosition(
          index,
          state.difficulty,
          state.targetTime,
          state.layout.targets,
        ),
        [target.radius, target.radius, target.radius],
      ),
      color: COLORS.target,
    });
  }
  objects.push(...createObstacles(textures.wood, textures.stone, state.layout.obstacles));
  objects.push(...createTank(state, state.powerLevel, state.colorIndex, textures.metal));
  // Hide the loaded sphere in first person so it does not obstruct the sight.
  // The actual in-flight projectile remains visible.
  if (state.cameraMode !== "barrel" || state.projectile !== null)
    objects.push(createProjectile(state, state.projectile));
  objects.push(...createBillboards(eye, textures.bush, state.layout.bushes));
  return objects;
}
