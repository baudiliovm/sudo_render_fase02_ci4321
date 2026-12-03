import { AIMING } from "../config/gameplay";
import { TANK_COLORS, TARGETS } from "../config/scene";
import { moveTank } from "./movement";
import { firstImpact, launchProjectile } from "./physics";
import { getTargetPosition } from "./targets";
import type { AimingInput, GameEvent, GameState } from "./types";

export function createGameState(): GameState {
  return {
    x: 0,
    z: 0,
    bodyYaw: 0,
    turretYaw: 0,
    elevation: AIMING.initialElevation,
    cameraMode: "chase",
    colorIndex: 0,
    powerLevel: 1,
    projectile: null,
    hitTargets: TARGETS.map(() => false),
    shotsFired: 0,
    difficulty: "normal",
    targetTime: 0,
  };
}

export function resetGameState(state: GameState): void {
  Object.assign(state, createGameState());
}

export function updateGameState(
  state: GameState,
  input: AimingInput,
  dt: number,
  onEvent?: (event: GameEvent) => void,
): boolean {
  if (input.reset) {
    resetGameState(state);
    onEvent?.({ kind: "reset" });
    return true;
  }

  let changed = false;
  if (input.cycleColor) {
    state.colorIndex = (state.colorIndex + 1) % TANK_COLORS.length;
    changed = true;
  }
  if (input.cycleCamera) {
    const modes = ["chase", "top", "barrel"] as const;
    state.cameraMode = modes[(modes.indexOf(state.cameraMode) + 1) % modes.length];
    changed = true;
  }
  if (input.difficulty !== undefined && input.difficulty !== state.difficulty) {
    state.difficulty = input.difficulty;
    state.targetTime = 0;
    onEvent?.({ kind: "difficulty", difficulty: state.difficulty });
    changed = true;
  }
  if (input.powerLevel !== undefined && input.powerLevel !== state.powerLevel) {
    state.powerLevel = input.powerLevel;
    changed = true;
  }

  const nextPose = moveTank(state, input, dt);
  if (
    nextPose.x !== state.x ||
    nextPose.z !== state.z ||
    nextPose.bodyYaw !== state.bodyYaw ||
    nextPose.turretYaw !== state.turretYaw ||
    nextPose.elevation !== state.elevation
  ) {
    Object.assign(state, nextPose);
    changed = true;
  }
  if (input.fire && state.projectile === null) {
    state.projectile = launchProjectile(state, state.powerLevel);
    state.shotsFired++;
    onEvent?.({
      kind: "fire",
      power: state.powerLevel,
      shots: state.shotsFired,
    });
    changed = true;
  }
  // Evaluate the ballistic formula from launch time, not by accumulating
  // a displacement per frame. This keeps the trajectory independent of FPS.
  if (state.projectile !== null && dt > 0) {
    const shot = state.projectile;
    const end = shot.elapsed + dt;
    const impact = firstImpact(
      shot,
      shot.elapsed,
      end,
      TARGETS,
      state.hitTargets,
      (index, shotTime) =>
        getTargetPosition(
          index,
          state.difficulty,
          state.targetTime + (shotTime - shot.elapsed),
        ),
    );
    if (impact !== null) {
      if (impact.kind === "target") {
        state.hitTargets[impact.index] = true;
        const hits = state.hitTargets.filter(Boolean).length;
        onEvent?.({
          kind: "hit",
          index: impact.index,
          hits,
          total: TARGETS.length,
        });
        if (hits === TARGETS.length)
          onEvent?.({ kind: "won", shots: state.shotsFired });
      } else {
        onEvent?.({ kind: "ground" });
      }
      state.projectile = null;
    } else {
      shot.elapsed = end;
    }
    changed = true;
  }
  if (dt > 0 && state.difficulty !== "normal") {
    state.targetTime += dt;
    if (state.hitTargets.some((hit) => !hit)) changed = true;
  }
  return changed;
}
