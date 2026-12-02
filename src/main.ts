import { createGameState, updateGameState } from "./game/state";
import { createKeyboardInput } from "./input/keyboard";
import { createRenderer } from "./rendering/renderer";
import { getInitialCamera } from "./scene/camera";
import { createScene } from "./scene/scene";
import "./styles/main.css";
import { createHud } from "./ui/hud";

const canvas = document.createElement("canvas");
canvas.setAttribute(
  "aria-label",
  "Tanque frente a tres objetivos esféricos en un campo de tiro",
);
const stage = document.getElementById("stage");
if (!stage) throw new Error("Stage element not found.");
stage.append(canvas);

const renderer = createRenderer(canvas);
const state = createGameState();
const notify = createHud(state);
const keyboard = createKeyboardInput(window);
let lastTime: number | null = null;

function render(): void {
  const camera = getInitialCamera(state, canvas.width / canvas.height);
  renderer.render(createScene(state), camera);
}

render();

document.addEventListener("visibilitychange", () => {
  lastTime = null;
});

function frame(now: number): void {
  const dt = lastTime === null ? 0 : Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  if (updateGameState(state, keyboard.read(), dt, notify)) {
    render();
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
