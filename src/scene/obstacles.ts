import { mat4 } from "gl-matrix";
import type { BattlefieldObstacle, Vec3 } from "../game/types";
import type { SceneObject } from "../rendering/types";
import type { Color } from "../vendor/ff/ff";

export function createObstacles(
  wood: WebGLTexture,
  stone: WebGLTexture,
  obstacles: readonly BattlefieldObstacle[],
  metal: WebGLTexture = stone,
): SceneObject[] {
  const objects: SceneObject[] = [];
  function box(
    position: Vec3,
    size: Vec3,
    color: Color,
    texture: WebGLTexture,
  ): void {
    const model = mat4.fromTranslation(mat4.create(), position);
    mat4.scale(model, model, size);
    objects.push({ mesh: "box", model, color, texture });
  }
  for (const o of obstacles) {
    if (o.kind === "air") {
      // An intentionally suspended, steel-colored barrier with yellow edge bands.
      // Every visible part stays within the same elevated collision box.
      const y = o.baseY ?? 0;
      box([o.x,y+o.height/2,o.z], [o.width,o.height-0.22,o.depth], [0.42,0.56,0.66], metal);
      for (const offset of [0.055,o.height-0.055]) {
        box([o.x,y+offset,o.z], [o.width,0.11,o.depth], [0.94,0.70,0.25], metal);
      }
    } else if (o.kind === "crate") {
      // Recessed core and timber bands: the outer dimensions match the collider.
      box(
        [o.x, o.height / 2, o.z],
        [o.width - 0.12, o.height - 0.12, o.depth - 0.12],
        [0.90, 0.81, 0.66],
        wood,
      );
      for (const y of [0.17, o.height - 0.17]) {
        box([o.x, y, o.z], [o.width, 0.34, o.depth], [0.48, 0.39, 0.27], wood);
      }
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          box(
            [
              o.x + sx * (o.width / 2 - 0.14),
              o.height / 2,
              o.z + sz * (o.depth / 2 - 0.14),
            ],
            [0.28, o.height - 0.68, 0.28],
            [0.52, 0.42, 0.29],
            wood,
          );
        }
    } else {
      box(
        [o.x, o.height / 2, o.z],
        [o.width, o.height, o.depth],
        [0.80, 0.82, 0.80],
        stone,
      );
    }
  }
  return objects;
}
