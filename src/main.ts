import atlasUrl from "./assets/hud.png";
import bushUrl from "./assets/bush.png";
import terrainUrl from "./assets/textures/terrain.png";
import skyUrl from "./assets/textures/sky-day.jpg";
import metalUrl from "./assets/textures/metal-neutral.png";
import woodUrl from "./assets/textures/wood.png";
import stoneUrl from "./assets/textures/stone.png";
import { createGameState, updateGameState } from "./game/state";
import { createKeyboardInput } from "./input/keyboard";
import { createRenderer } from "./rendering/renderer";
import { getCamera } from "./scene/camera";
import { createScene } from "./scene/scene";
import { createObstacles } from "./scene/obstacles";
import "./styles/main.css";
import { createHud } from "./ui/hud";

const stage = document.querySelector<HTMLCanvasElement>("#stage");
if (!stage) throw new Error("Canvas element not found.");
const canvas = stage;

const renderer = createRenderer(canvas);
const [atlas, bushTexture, terrain, sky, metal, wood, stone] = await Promise.all([
  renderer.loadTexture(atlasUrl, "nearest"),
  renderer.loadTexture(bushUrl, "nearest"),
  renderer.loadTexture(terrainUrl, "linear", true, true),
  renderer.loadTexture(skyUrl, "linear", false, true),
  renderer.loadTexture(metalUrl, "linear", false, true),
  renderer.loadTexture(woodUrl, "linear", false, true),
  renderer.loadTexture(stoneUrl, "linear", false, true),
]);
const textures = { bush: bushTexture, terrain, sky, metal, stone, obstacles: createObstacles(wood, stone) };
const state = createGameState();
const keyboard = createKeyboardInput(window);
const viewport = { width: 1, height: 1 };
let lastTime: number | null = null;

function render(): void {
  const camera = getCamera(state, canvas.width / canvas.height, state.cameraMode);
  const overlay = createHud(atlas, viewport, {
    camera: camera.mode,
    hits: state.hitTargets.filter(Boolean).length,
    targetCount: state.hitTargets.length,
    power: state.powerLevel,
    difficulty: state.difficulty,
    shots: state.shotsFired,
    inFlight: state.projectile !== null,
    falling: state.fall !== null,
  });
  renderer.render(createScene(state, camera.eye, textures), camera, overlay);
}

function resize(): void {
  viewport.width = Math.max(1, canvas.clientWidth);
  viewport.height = Math.max(1, canvas.clientHeight);
  const ratio = Math.min(window.devicePixelRatio, 2);
  renderer.resize(
    Math.max(1, Math.round(viewport.width * ratio)),
    Math.max(1, Math.round(viewport.height * ratio)),
  );
  render();
}

resize();
new ResizeObserver(resize).observe(canvas);
window.addEventListener("resize", resize);

document.addEventListener("visibilitychange", () => {
  lastTime = null;
});

function frame(now: number): void {
  const dt = lastTime === null ? 0 : Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  if (updateGameState(state, keyboard.read(), dt)) {
    render();
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
