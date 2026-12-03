import { mat3, mat4, type ReadonlyVec3 } from "gl-matrix";
import { GROUND } from "../config/scene";
import { getTargetPosition } from "../game/targets";
import type { GameState, PropTankPlacement, TargetPlacement, Vec3 } from "../game/types";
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

function createTargetObjects(
  target: TargetPlacement,
  currentPosition: Vec3,
  metal: WebGLTexture,
): SceneObject[] {
  const [x, y, z] = currentPosition;
  const objects: SceneObject[] = [];
  const supportHeight = Math.max(2.8, y - 1.3);
  objects.push({
    mesh: "box",
    model: transform([x, 0.35, z], [1.3, 0.7, 1.3]),
    color: [0.35, 0.36, 0.38],
    texture: metal,
  });
  objects.push({
    mesh: "cylinder",
    model: transform([x, supportHeight / 2, z], [0.18, 0.18, supportHeight]),
    color: [0.78, 0.79, 0.82],
    texture: metal,
  });
  objects.push({
    mesh: "sphere",
    model: transform([x, y, z], [target.radius, target.radius, target.radius]),
    color: [0.94, 0.83, 0.36],
    texture: metal,
  });
  objects.push({
    mesh: "cylinder",
    model: transform([x, y, z], [target.radius * 1.05, target.radius * 1.05, 0.12]),
    color: [0.96, 0.97, 0.99],
    texture: metal,
  });
  objects.push({
    mesh: "cylinder",
    model: transform([x, y, z], [target.radius * 0.58, target.radius * 0.58, 0.1]),
    color: [0.55, 0.23, 0.18],
    texture: metal,
  });
  return objects;
}

function createParkedTankObjects(
  props: readonly PropTankPlacement[],
  metal: WebGLTexture,
): SceneObject[] {
  const objects: SceneObject[] = [];
  for (const pose of props) {
    objects.push(
      ...createTank(
        {
          x: pose.x,
          y: pose.y ?? 0,
          z: pose.z,
          bodyYaw: pose.bodyYaw,
          turretYaw: pose.turretYaw,
          elevation: pose.elevation,
        },
        1,
        pose.colorIndex,
        metal,
        { showPowerBars: false },
      ),
    );
  }
  return objects;
}

function createHornetHomage(): SceneObject[] {
  const objects: SceneObject[] = [];
  const baseX = -29.5;
  const baseZ = -82;
  objects.push({
    mesh: "box",
    model: transform([baseX, 0.12, baseZ], [2.2, 0.24, 2.2]),
    color: [0.26, 0.19, 0.15],
  });
  objects.push({
    mesh: "sphere",
    model: transform([baseX, 1.25, baseZ], [0.52, 0.52, 0.52]),
    color: [0.96, 0.96, 0.97],
  });
  objects.push({
    mesh: "cylinder",
    model: transform([baseX - 0.23, 1.78, baseZ - 0.12], [0.08, 0.08, 0.72]),
    color: [0.96, 0.96, 0.97],
  });
  objects.push({
    mesh: "cylinder",
    model: transform([baseX + 0.23, 1.78, baseZ - 0.12], [0.08, 0.08, 0.72]),
    color: [0.96, 0.96, 0.97],
  });
  objects.push({
    mesh: "box",
    model: transform([baseX - 0.12, 1.19, baseZ + 0.43], [0.1, 0.1, 0.1]),
    color: [0.08, 0.08, 0.1],
  });
  objects.push({
    mesh: "box",
    model: transform([baseX + 0.12, 1.19, baseZ + 0.43], [0.1, 0.1, 0.1]),
    color: [0.08, 0.08, 0.1],
  });
  objects.push({
    mesh: "box",
    model: transform([baseX, 0.64, baseZ + 0.1], [0.82, 0.64, 0.82]),
    color: [0.69, 0.11, 0.14],
  });
  return objects;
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

  objects.push(...createParkedTankObjects(state.layout.parkedTanks, textures.metal));
  objects.push(...createHornetHomage());

  for (const [index, target] of state.layout.targets.entries()) {
    if (state.hitTargets[index]) continue;
    const position = getTargetPosition(
      index,
      state.difficulty,
      state.targetTime,
      state.layout.targets,
    );
    objects.push(...createTargetObjects(target, position, textures.metal));
  }

  objects.push(
    ...createObstacles(textures.wood, textures.stone, state.layout.obstacles),
  );
  objects.push(...createTank(state, state.powerLevel, state.colorIndex, textures.metal));
  // Hide the loaded sphere in first person so it does not obstruct the sight.
  // The actual in-flight projectile remains visible.
  if (state.cameraMode !== "barrel" || state.projectile !== null)
    objects.push(createProjectile(state, state.projectile));
  objects.push(...createBillboards(eye, textures.bush, state.layout.bushes));
  return objects;
}
