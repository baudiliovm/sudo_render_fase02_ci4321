import { mat4 } from "gl-matrix";
import type { Vec3 } from "../game/types";
import type { SceneObject } from "../rendering/types";

const BUSHES = [
  { x: -7.5, z: -4, width: 3.5 },
  { x: 7.8, z: -7, width: 3.1 },
  { x: 9.6, z: -8.8, width: 2.25 },
  { x: -11.5, z: -17, width: 4.5 },
  { x: 12.6, z: -21, width: 4.1 },
  { x: -8, z: -30, width: 3.6 },
  { x: 11.5, z: -41, width: 3.6 },
  { x: -14.5, z: -47, width: 4.3 },
] as const;

const BUSH_HEIGHT_RATIO = 42 / 53;

export function createBillboards(
  eye: Vec3,
  texture: WebGLTexture,
): SceneObject[] {
  return BUSHES.map(({ x, z, width }) => {
    const height = width * BUSH_HEIGHT_RATIO;
    const yaw = Math.atan2(eye[0] - x, eye[2] - z);
    const model = mat4.fromTranslation(mat4.create(), [x, height / 2, z]);
    mat4.rotateY(model, model, yaw);
    mat4.scale(model, model, [width, height, 1]);
    return {
      mesh: "quad",
      model,
      color: [0.89, 0.95, 0.84],
      unlit: true,
      texture,
      transparent: true,
    };
  });
}
