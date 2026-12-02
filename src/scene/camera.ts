import { mat4, type ReadonlyMat4 } from "gl-matrix";
import type { TankPose, Vec3 } from "../game/types";

export type CameraMode = "chase" | "top" | "barrel";

export interface SceneCamera {
  mode: CameraMode;
  eye: Vec3;
  view: ReadonlyMat4;
  projection: ReadonlyMat4;
}

export function getInitialCamera(pose: TankPose, aspect: number): SceneCamera {
  const eye: Vec3 = [pose.x, 11, pose.z + 18];
  return {
    mode: "chase",
    eye,
    view: mat4.lookAt(mat4.create(), eye, [pose.x, 4, pose.z - 16], [0, 1, 0]),
    projection: mat4.perspective(mat4.create(), (55 * Math.PI) / 180, aspect, 0.1, 180),
  };
}
