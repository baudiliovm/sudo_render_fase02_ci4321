import type { ReadonlyMat4 } from "gl-matrix";
import type { Color } from "../vendor/ff/ff";

export type MeshName = "plane" | "box" | "sphere" | "cylinder" | "quad";

export interface SceneObject {
  mesh: MeshName;
  model: ReadonlyMat4;
  color: Color;
  unlit?: boolean;
  texture?: WebGLTexture;
}
