import { mat3, mat4, type ReadonlyVec3 } from "gl-matrix";
import { GROUND } from "../config/scene";
import { droneOffset } from "../game/drone-motion";
import { getTargetPosition } from "../game/targets";
import type { BattlefieldLayout, GameState, PropTankPlacement, TargetPlacement, Vec3 } from "../game/types";
import type { SceneObject } from "../rendering/types";
import { createAmbientShots } from "./ambient";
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
  // The floating sphere is exactly the same shape as the hit volume.
  // Do not add decorative supports or discs outside the collision geometry.
  return [{
    mesh: "sphere",
    model: transform(currentPosition, [target.radius, target.radius, target.radius]),
    color: [0.94, 0.83, 0.36],
    texture: metal,
  }];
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
  const x = -29.5, z = -82;
  const white = [0.97, 0.96, 0.92] as const;
  const black = [0.035, 0.026, 0.04] as const;
  const red = [0.78, 0.085, 0.14] as const;
  const ball = (position: Vec3, scale: Vec3, color: SceneObject["color"], tilt = 0) => {
    const model = mat4.fromTranslation(mat4.create(), position);
    mat4.rotateZ(model, model, tilt);
    mat4.scale(model, model, scale);
    objects.push({ mesh: "sphere", model, color });
  };
  objects.push({ mesh: "box", model: transform([x, 0.12, z], [2.2, 0.24, 2.2]), color: [0.26, 0.19, 0.15] });
  // Dark legs and flared red cloak, with a white mask facing +Z (toward spawn).
  for (const side of [-1, 1]) ball([x + side * 0.16, 0.36, z], [0.10, 0.19, 0.12], black);
  ball([x, 0.72, z], [0.51, 0.49, 0.37], red);
  ball([x, 0.99, z], [0.32, 0.24, 0.30], red);
  ball([x, 1.39, z], [0.50, 0.46, 0.43], white);
  for (const side of [-1, 1]) {
    // Tall, outward-curving horns: two overlapping tapered ellipsoids each.
    ball([x + side * 0.31, 1.91, z - 0.035], [0.155, 0.50, 0.16], white, -side * 0.29);
    ball([x + side * 0.44, 2.24, z - 0.035], [0.095, 0.28, 0.105], white, -side * 0.40);
    // Eyes project beyond the front of the ellipsoid, unlike the old buried cubes.
    ball([x + side * 0.18, 1.39, z + 0.40], [0.115, 0.18, 0.063], black, side * 0.10);
  }
  // A thin silver needle next to the cloak completes the silhouette.
  const needle = mat4.fromTranslation(mat4.create(), [x + 0.65, 0.36, z + 0.12]);
  mat4.rotateZ(needle, needle, -0.20);
  mat4.rotateX(needle, needle, Math.PI / 2);
  mat4.scale(needle, needle, [0.035, 0.035, 1.62]);
  objects.push({ mesh: "cylinder", model: needle, color: [0.72, 0.75, 0.80] });
  return objects;
}

// Static objects are rebuilt only when the generated layout or textures change.
let cachedLayout: BattlefieldLayout | undefined;
let cachedTextures: SceneTextures | undefined;
let cachedObjects: SceneObject[] = [];
let cachedDrones: { index: number; parts: { object: SceneObject; model: mat4; base: Vec3 }[] }[] = [];
function staticObjects(layout: BattlefieldLayout, textures: SceneTextures): readonly SceneObject[] {
  if (cachedLayout !== layout || cachedTextures !== textures) {
    cachedLayout = layout;
    cachedTextures = textures;
    cachedObjects = [
      ...createParkedTankObjects(layout.parkedTanks, textures.metal),
      ...createHornetHomage(),
      ...createObstacles(textures.wood, textures.stone, layout.obstacles.filter(o=>o.kind !== "air"), textures.metal),
    ];
    cachedDrones = [];
    layout.obstacles.forEach((o,index)=> {
      if(o.kind !== "air") return;
      const parts = createObstacles(textures.wood,textures.stone,[o],textures.metal)
        .map(object=> {
          const model = mat4.clone(object.model);
          return {object:{...object,model}, model, base:[model[12],model[13],model[14]] as Vec3};
        });
      cachedDrones.push({index,parts});
    });
  }
  return cachedObjects;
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

  objects.push(...staticObjects(state.layout, textures));
  // Update only the translation column of each cached drone matrix.
  for (const drone of cachedDrones) {
    const offset = droneOffset(drone.index,state.layout.seed,state.ambientTime);
    for (const {object,model,base} of drone.parts) {
      model[12] = base[0]+offset[0];
      model[13] = base[1]+offset[1];
      model[14] = base[2]+offset[2];
      objects.push(object);
    }
  }
  objects.push(...createAmbientShots(state.layout, state.ambientTime));

  for (const [index, target] of state.layout.targets.entries()) {
    if (state.hitTargets[index]) continue;
    const position = getTargetPosition(
      index,
      state.difficulty,
      state.targetTime,
      state.layout.targets,
      state.layout.seed,
    );
    objects.push(...createTargetObjects(target, position, textures.metal));
  }

  objects.push(...createTank(state, state.powerLevel, state.colorIndex, textures.metal));
  // Hide the loaded sphere in first person so it does not obstruct the sight.
  // The actual in-flight projectile remains visible.
  if (state.cameraMode !== "barrel" || state.projectile !== null)
    objects.push(createProjectile(state, state.projectile));
  objects.push(...createBillboards(eye, textures.bush, state.layout.bushes));
  return objects;
}
