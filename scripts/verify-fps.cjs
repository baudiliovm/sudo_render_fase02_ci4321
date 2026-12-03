// Run the actual game state and physics at simulated 30 and 144 FPS.
// This does not change the monitor's refresh rate or open the 3D renderer.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("@typescript/typescript6");

// Compile the project's TypeScript modules in memory for this Node test.
require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filename,
  });
  module._compile(compiled.outputText, filename);
};

const { createGameState, updateGameState } = require("../src/game/state.ts");
const { getTargetPosition } = require("../src/game/targets.ts");
const { generateBattlefield } = require("../src/game/procedural.ts");
const {
  intersectAabb,
  tankBounds,
  getObstacleBounds,
  blocked,
} = require("../src/game/collision.ts");
const { getCamera } = require("../src/scene/camera.ts");
const { GROUND, TANK_COLORS } = require("../src/config/scene.ts");
const { moveTank } = require("../src/game/movement.ts");

const noInput = () => ({
  drive: 0,
  bodyTurn: 0,
  turretTurn: 0,
  elevation: 0,
  fire: false,
  reset: false,
});

function simulate(fps, difficulty, targetIndex, warmup = 0) {
  const state = createGameState();
  updateGameState(state, { ...noInput(), difficulty }, 0);
  for (let i = 0; i < Math.round(warmup * fps); i++) {
    updateGameState(state, noInput(), 1 / fps);
  }

  state.x = state.layout.targets[targetIndex].position[0];
  state.elevation = 35;
  state.powerLevel = targetIndex + 1;
  updateGameState(state, { ...noInput(), fire: true }, 0);
  assert.equal(state.shotsFired, 1);

  let frames = 0;
  while (state.projectile && frames < fps * 10) {
    updateGameState(state, noInput(), 1 / fps);
    frames++;
  }
  assert.equal(
    state.projectile,
    null,
    "The projectile should eventually return",
  );
  return state.hitTargets.join(",");
}

for (const index of [0, 1, 2]) {
  const a = simulate(30, "normal", index);
  const b = simulate(144, "normal", index);
  assert.equal(a, b, "Normal-mode impacts must be independent of FPS");
  assert.equal(
    a.split(",")[index],
    "true",
    `Normal-mode target ${index + 1} must be reachable`,
  );
}

for (const difficulty of ["hard", "extreme"]) {
  for (const index of [0, 1, 2]) {
    const a = simulate(30, difficulty, index, 0.5);
    const b = simulate(144, difficulty, index, 0.5);
    assert.equal(
      a,
      b,
      `${difficulty}, target ${index + 1} changed outcome with FPS`,
    );
  }
}

for (const difficulty of ["hard", "extreme"]) {
  const layout = generateBattlefield(
    difficulty,
    difficulty === "hard" ? 2001 : 2002,
  );
  const x0 = getTargetPosition(0, difficulty, 0, layout.targets)[0];
  const x1 = getTargetPosition(0, difficulty, 0.5, layout.targets)[0];
  assert.notEqual(x0, x1, `${difficulty} should move the targets`);
}

const wonState = createGameState();
const events = [];
for (const index of [0, 1, 2]) {
  wonState.x = wonState.layout.targets[index].position[0];
  wonState.elevation = 35;
  wonState.powerLevel = index + 1;
  updateGameState(wonState, { ...noInput(), fire: true }, 0, (event) =>
    events.push(event),
  );
  for (let frame = 0; wonState.projectile && frame < 300; frame++) {
    updateGameState(wonState, noInput(), 1 / 60, (event) => events.push(event));
  }
}
assert.equal(wonState.shotsFired, 3);
assert.ok(
  wonState.hitTargets.every(Boolean),
  "Three targets should be defeated",
);
assert.equal(
  events.filter((event) => event.kind === "won").length,
  1,
  "Victory occurs once",
);

const state = createGameState();
updateGameState(state, { ...noInput(), difficulty: "extreme", fire: true }, 0);
const seedBeforeReset = state.layout.seed;
updateGameState(state, { ...noInput(), reset: true }, 0);
assert.equal(state.difficulty, "extreme");
assert.equal(state.projectile, null);
assert.equal(state.shotsFired, 0);
assert.ok(state.hitTargets.every((hit) => !hit));
assert.notEqual(state.layout.seed, seedBeforeReset);

console.log("OK: simulated 30 vs 144 FPS in all three difficulty modes.");
console.log(
  "OK: targets move, victory triggers once and R preserves difficulty while resetting the scenario.",
);

const tank = createGameState();
updateGameState(tank, { ...noInput(), bodyTurn: 1 }, 1 / 1.3);
updateGameState(tank, { ...noInput(), drive: 1, fire: true }, 0.1);
const shot = tank.projectile;
assert.ok(shot && shot.velocity[0] < -9);
assert.ok(Math.abs(shot.velocity[2]) < 1e-5);
assert.ok(tank.x < -0.5 && Math.abs(tank.z) < 1e-5);
const { origin, velocity } = shot;
updateGameState(
  tank,
  { ...noInput(), turretTurn: -1, elevation: 1, fire: true },
  0.1,
);
assert.strictEqual(tank.projectile.origin, origin);
assert.strictEqual(tank.projectile.velocity, velocity);
assert.equal(tank.shotsFired, 1);
updateGameState(tank, { ...noInput(), reset: true }, 0);
assert.equal(tank.projectile, null);
assert.equal(tank.shotsFired, 0);
console.log(
  "OK: the cannon follows the tank and shots already in flight keep their heading.",
);

const selection = createGameState();
for (const mode of ["top", "barrel", "chase"]) {
  assert.equal(
    updateGameState(selection, { ...noInput(), cycleCamera: true }, 0),
    true,
  );
  assert.equal(selection.cameraMode, mode);
  const camera = getCamera(selection, 16 / 9, mode);
  assert.equal(camera.mode, mode);
  assert.ok([...camera.view, ...camera.projection].every(Number.isFinite));
}
selection.elevation = 90;
const vertical = getCamera(selection, 16 / 9, "barrel");
assert.ok([...vertical.view].every(Number.isFinite));
for (let i = 1; i <= TANK_COLORS.length; i++) {
  updateGameState(selection, { ...noInput(), cycleColor: true }, 0);
  assert.equal(selection.colorIndex, i % TANK_COLORS.length);
}

const unit = { min: [0, 0, 0], max: [1, 1, 1] };
assert.equal(intersectAabb(unit, { min: [1, 0, 0], max: [2, 1, 1] })[0], false);
const [overlaps, correction] = intersectAabb(unit, {
  min: [0.75, 0, 0],
  max: [2, 1, 1],
});
assert.equal(overlaps, true);
assert.deepEqual(correction, [-0.25, 0, 0]);
const obstacle = { x: 0, z: -8, width: 3, depth: 3, height: 3, kind: "crate" };
const obstacleBounds = getObstacleBounds([obstacle]);
const approach = createGameState();
approach.elevation = 5;
approach.z = -2;
assert.equal(blocked(approach, [obstacle]), false);
const stopped = moveTank(
  approach,
  { ...noInput(), drive: 1 },
  1,
  approach.cameraMode,
  [obstacle],
);
assert.equal(intersectAabb(tankBounds(stopped), obstacleBounds[0])[0], false);
assert.equal(blocked(stopped, [obstacle]), false);
assert.ok(stopped.z < approach.z && stopped.z > -4);
const {
  barrelSegment,
  segmentIntersectsAabb,
  getSolidBounds,
  blockedAgainst,
} = require("../src/game/collision.ts");
const [gunStart, gunEnd] = barrelSegment(stopped);
assert.equal(
  segmentIntersectsAabb(gunStart, gunEnd, obstacleBounds[0], 0.3),
  false,
);
// A side wall blocks turret yaw even while the chassis stands still.
const side = { x: -2.7, z: 0, width: 0.5, depth: 3, height: 3, kind: "wall" };
const swivel = createGameState();
swivel.elevation = 5;
const rotated = moveTank(swivel, { ...noInput(), turretTurn: 1 }, 1, "barrel", [
  side,
]);
assert.ok(rotated.turretYaw > 0 && rotated.turretYaw < Math.PI / 2);
assert.equal(blocked(rotated, [side]), false);
const retreat = moveTank(stopped, { ...noInput(), drive: -1 }, 0.5, "barrel", [
  obstacle,
]);
assert.ok(retreat.z > stopped.z);
const parked = selection.layout.parkedTanks[0];
assert.equal(
  blockedAgainst({ ...parked, y: 0 }, getSolidBounds(selection.layout)),
  true,
);
console.log(
  "OK: cannon, sight and turret rotations respect solid obstacles and parked tanks.",
);

const falling = createGameState();
falling.x = GROUND.center[0] + GROUND.size[0] / 2 - 0.1;
falling.bodyYaw = -Math.PI / 2;
updateGameState(falling, { ...noInput(), drive: 1 }, 0.1);
assert.ok(falling.fall);
updateGameState(falling, noInput(), 0.5);
assert.ok(falling.y < 0);
assert.ok(falling.x > GROUND.center[0] + GROUND.size[0] / 2);
for (let i = 0; i < 60 && falling.fall; i++)
  updateGameState(falling, noInput(), 1 / 30);
assert.equal(falling.projectile, null);
console.log(
  "OK: camera/color cycling, procedural AABB blocking and falling/reset.",
);

const firstPerson = createGameState();
firstPerson.cameraMode = "barrel";
firstPerson.turretYaw = Math.PI / 2;
const fpMoved = moveTank(
  firstPerson,
  { ...noInput(), drive: 1 },
  0.5,
  "barrel",
);
assert.ok(
  fpMoved.x < -2.7,
  "In first person, W should follow the turret heading",
);
assert.ok(
  Math.abs(fpMoved.z) < 0.35,
  "First-person forward movement should no longer follow the old chassis axis",
);
console.log("OK: first-person driving follows the current aiming direction.");

// Verify the formation and clearance over a broad range of procedural seeds.
for (const difficulty of ["normal", "hard", "extreme"]) {
  for (let seed = 1; seed <= 100; seed++) {
    const layout = generateBattlefield(difficulty, seed);
    assert.equal(layout.parkedTanks.length, 6);
    assert.equal(
      layout.obstacles.length,
      { normal: 6, hard: 10, extreme: 12 }[difficulty],
    );
    assert.deepEqual(layout, generateBattlefield(difficulty, seed));
    for (let i = 0; i < 3; i++) {
      const left = layout.parkedTanks[i],
        right = layout.parkedTanks[i + 3];
      assert.ok(left.x < right.x && left.z === right.z && left.z < -50);
      assert.ok(Math.sin(left.bodyYaw) < 0 && Math.sin(right.bodyYaw) > 0);
    }
    for (const tank of layout.parkedTanks) {
      for (const obstacle of layout.obstacles) {
        assert.ok(
          Math.abs(tank.x - obstacle.x) >= 3 + obstacle.width / 2 ||
            Math.abs(tank.z - obstacle.z) >= 3 + obstacle.depth / 2,
        );
      }
    }
  }
}
console.log(
  "OK: 300 seeded layouts have inward-facing factions and obstacle clearance.",
);

const ambientState = createGameState();
updateGameState(ambientState, noInput(), 1);
assert.equal(ambientState.ambientTime, 1);
assert.equal(ambientState.projectile, null);
assert.equal(ambientState.shotsFired, 0);
assert.ok(ambientState.hitTargets.every((hit) => !hit));
console.log("OK: ambient animation cannot alter player projectile or score.");

const { firstImpact, projectileBoxContact } = require("../src/game/physics.ts");
const box = { min: [-1, 0, -6], max: [1, 3, -5] };
const shotThrough = { origin: [0, 2, 0], velocity: [0, 0, -22], elapsed: 0 };
const hitTime = projectileBoxContact(shotThrough, box, 0, 0.5);
assert.ok(Math.abs(hitTime - (5 - 0.18) / 22) < 1e-8);
const behind = [{ position: [0, 1.5, -8], radius: 1.3 }];
assert.equal(
  firstImpact(shotThrough, 0, 0.5, behind, [false], undefined, [box]).kind,
  "obstacle",
);
const before = [{ position: [0, 1.9, -2.5], radius: 0.6 }];
assert.equal(
  firstImpact(shotThrough, 0, 0.5, before, [false], undefined, [box]).kind,
  "target",
);
assert.equal(
  projectileBoxContact({ ...shotThrough, origin: [0, 7, 0] }, box, 0, 0.5),
  null,
);
// An entire crossing within one large frame must not tunnel through the box.
for (const fps of [30, 144]) {
  const player = createGameState();
  player.layout = {
    ...player.layout,
    obstacles: [
      { x: 0, z: -5.5, width: 2, depth: 1, height: 3, kind: "crate" },
    ],
    parkedTanks: [],
  };
  player.elevation = 5;
  player.powerLevel = 3;
  const contacts = [];
  updateGameState(player, { ...noInput(), fire: true }, 0);
  for (let i = 0; i < fps * 2 && player.projectile; i++)
    updateGameState(player, noInput(), 1 / fps, (e) => contacts.push(e));
  assert.equal(player.projectile, null);
  assert.equal(player.shotsFired, 1);
  assert.ok(contacts.some((e) => e.kind === "obstacle"));
  assert.ok(player.hitTargets.every((hit) => !hit));
  updateGameState(player, { ...noInput(), fire: true }, 0);
  assert.equal(player.shotsFired, 2);
}
console.log(
  "OK: ballistic impacts stop at solids, preserve scoring and release the next shot at 30/144 FPS.",
);

// Identity clip matrix: a conservative frustum test must keep edge intersections.
const {
  extractFrustum,
  visibleInFrustum,
} = require("../src/rendering/frustum.ts");
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const planes = extractFrustum(identity);
const modelAt = (x, y, z) => {
  const m = [...identity];
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
};
assert.equal(
  visibleInFrustum({ mesh: "box", model: modelAt(0, 0, 0) }, planes),
  true,
);
assert.equal(
  visibleInFrustum({ mesh: "box", model: modelAt(1.4, 0, 0) }, planes),
  true,
);
assert.equal(
  visibleInFrustum({ mesh: "box", model: modelAt(1.6, 0, 0) }, planes),
  false,
);
assert.equal(
  visibleInFrustum({ mesh: "sphere", model: modelAt(1.9, 0, 0) }, planes),
  true,
);
assert.equal(
  visibleInFrustum({ mesh: "cylinder", model: modelAt(0, 0, 1.8) }, planes),
  true,
);
assert.equal(
  visibleInFrustum({ mesh: "box", model: modelAt(0, 0, 3) }, planes),
  false,
);
console.log("OK: conservative frustum culling keeps partially visible meshes.");

const { targetMotionEnvelope } = require("../src/game/targets.ts");
const hardState = createGameState("hard", 2001);
const initialHardSeed = hardState.layout.seed;
updateGameState(hardState, { ...noInput(), reset: true }, 0);
assert.equal(hardState.difficulty, "hard");
assert.notEqual(hardState.layout.seed, initialHardSeed);
let totalStationary = 0;
let extremeDistance = 0,
  hardDistance = 0;
for (let seed = 1; seed <= 100; seed++) {
  const layout = generateBattlefield("extreme", seed);
  for (let index = 0; index < 3; index++) {
    const base = layout.targets[index].position;
    const [maxX, maxZ] = targetMotionEnvelope("extreme");
    const at = (t) =>
      getTargetPosition(index, "extreme", t, layout.targets, seed);
    assert.notEqual(at(1)[2], base[2]);
    let stationary = 0,
      run = 0,
      longest = 0;
    let minSpeed = Infinity,
      maxSpeed = 0;
    for (let k = 1; k <= 1000; k++) {
      const t = k * 0.02;
      const prev = at(t - 0.02),
        pos = at(t);
      const distance = Math.hypot(...pos.map((v, i) => v - prev[i]));
      const speed = distance / 0.02;
      // The faster clock raises the maximum continuous speed, not the spatial envelope.
      assert.ok(distance < 0.4, "no position jumps");
      extremeDistance += distance;
      const hardNow = getTargetPosition(index, "hard", t, layout.targets, seed);
      const hardPrev = getTargetPosition(
        index,
        "hard",
        t - 0.02,
        layout.targets,
        seed,
      );
      hardDistance += Math.hypot(...hardNow.map((v, i) => v - hardPrev[i]));
      if (distance < 1e-9) {
        stationary++;
        run++;
        longest = Math.max(longest, run);
      } else {
        run = 0;
        minSpeed = Math.min(minSpeed, speed);
        maxSpeed = Math.max(maxSpeed, speed);
      }
    }
    assert.ok(longest <= 5, "holds at most 0.10 seconds");
    assert.ok(stationary <= 70, "stationary samples at most 7% of time");
    assert.ok(maxSpeed > 2 * minSpeed, "variable speed");
    totalStationary += stationary;
    for (let t = 0; t < 20; t += 0.1) {
      const pos = at(t);
      assert.ok(Math.abs(pos[0] - base[0]) <= maxX + 1e-8);
      assert.ok(Math.abs(pos[2] - base[2]) <= maxZ + 1e-8);
      assert.equal(pos[1], base[1]);
      if (index < 2) {
        const next = getTargetPosition(
          index + 1,
          "extreme",
          t,
          layout.targets,
          seed,
        );
        assert.ok(
          Math.hypot(...pos.map((v, i) => v - next[i])) >
            2 * layout.targets[index].radius,
        );
      }
    }
  }
}
assert.ok(
  extremeDistance > 1.35 * hardDistance,
  "extreme is substantially faster than hard on average",
);
assert.ok(
  totalStationary > 0 && totalStationary < 9000,
  "rare brief pauses across seeded layouts",
);
console.log(
  "OK: hard retains lateral motion; extreme uses continuous seeded XZ waypoints and pauses.",
);

// The aerial barriers are real elevated AABBs, not ground-height colliders.
for (const difficulty of ["hard", "extreme"]) {
  for (let seed = 1; seed <= 100; seed++) {
    const layout = generateBattlefield(difficulty, seed);
    const [mx, mz] = targetMotionEnvelope(difficulty);
    const air = layout.obstacles.filter((o) => o.kind === "air");
    assert.equal(air.length, difficulty === "extreme" ? 4 : 2);
    const bounds = getObstacleBounds(layout.obstacles);
    for (let i = 0; i < layout.obstacles.length; i++) {
      const o = layout.obstacles[i];
      assert.equal(bounds[i].min[1], o.baseY ?? 0);
      assert.equal(bounds[i].max[1], (o.baseY ?? 0) + o.height);
      assert.ok(
        layout.targets.every(
          (t) =>
            Math.abs(o.x - t.position[0]) >=
              mx + t.radius + o.width / 2 + 0.6 ||
            Math.abs(o.z - t.position[2]) >= mz + t.radius + o.depth / 2 + 0.6,
        ),
      );
      if (o.kind === "air") assert.ok(o.baseY > 3);
    }
  }
}
const airborne = {
  x: 0,
  z: -5.5,
  width: 4,
  depth: 1,
  height: 1,
  baseY: 4,
  kind: "air",
};
const elevated = getObstacleBounds([airborne])[0];
assert.equal(
  projectileBoxContact(
    { origin: [0, 4.5, 0], velocity: [0, 0, -22], elapsed: 0 },
    elevated,
    0,
    0.5,
  ) !== null,
  true,
);
assert.equal(
  projectileBoxContact(
    { origin: [0, 2, 0], velocity: [0, 0, -22], elapsed: 0 },
    elevated,
    0,
    0.5,
  ),
  null,
);
const under = { ...createGameState(), x: 0, z: -5.5, elevation: 5 };
assert.equal(blockedAgainst(under, [elevated]), false);
console.log(
  "OK: weighted layouts preserve swept target clearance; elevated solids stop shots but allow passage below.",
);

// Drone visuals must fit the original elevated collision volume.
const { createObstacles } = require("../src/scene/obstacles.ts");
const { createBox, createCylinder } = require("../src/rendering/geometry.ts");
const droneMeshes = { box: createBox(), cylinder: createCylinder() };
const dummyTexture = {};
for (const difficulty of ["hard", "extreme"])
  for (let seed = 1; seed <= 100; seed++) {
    const drones = generateBattlefield(difficulty, seed).obstacles.filter(
      (o) => o.kind === "air",
    );
    assert.equal(drones.length, difficulty === "hard" ? 2 : 4);
    for (const drone of drones) {
      const bounds = getObstacleBounds([drone])[0];
      const parts = createObstacles(
        dummyTexture,
        dummyTexture,
        [drone],
        dummyTexture,
      );
      assert.equal(parts.filter((p) => p.mesh === "cylinder").length, 4);
      assert.equal(parts.filter((p) => p.unlit).length, 1);
      for (const part of parts) {
        const { vertices } = droneMeshes[part.mesh];
        const m = part.model;
        for (let i = 0; i < vertices.length; i += 8) {
          for (let axis = 0; axis < 3; axis++) {
            const v =
              m[axis] * vertices[i] +
              m[4 + axis] * vertices[i + 1] +
              m[8 + axis] * vertices[i + 2] +
              m[12 + axis];
            assert.ok(
              v >= bounds.min[axis] - 1e-5 && v <= bounds.max[axis] + 1e-5,
              "Drone mesh exceeds its collision volume",
            );
          }
        }
      }
    }
  }
console.log(
  "OK: 600 drones have four rotors and every mesh vertex fits the elevated AABB.",
);

// Hover is shared by render and physics; swept footprints are reserved.
const {
  droneOffset,
  DRONE_SWAY,
  DRONE_MIN_BASE,
} = require("../src/game/drone-motion.ts");
const { movingBoxContact } = require("../src/game/physics.ts");
for (const difficulty of ["hard", "extreme"])
  for (let seed = 1; seed <= 100; seed++) {
    const layout = generateBattlefield(difficulty, seed);
    const [mx, mz] = targetMotionEnvelope(difficulty);
    for (let index = 0; index < layout.obstacles.length; index++) {
      const o = layout.obstacles[index];
      if (o.kind !== "air") continue;
      assert.ok(o.baseY >= DRONE_MIN_BASE);
      assert.ok(
        layout.targets.every(
          (t) =>
            Math.abs(o.x - t.position[0]) >=
              mx + t.radius + o.width / 2 + 0.6 + DRONE_SWAY.x ||
            Math.abs(o.z - t.position[2]) >=
              mz + t.radius + o.depth / 2 + 0.6 + DRONE_SWAY.z,
        ),
      );
      const base = getSolidBounds(layout)[index];
      for (const t of [0, 0.5, 1, 3, 6]) {
        const offset = droneOffset(index, seed, t);
        const live = getSolidBounds(layout, t)[index];
        for (let a = 0; a < 3; a++)
          assert.ok(Math.abs(live.min[a] - base.min[a] - offset[a]) < 1e-8);
        assert.equal(
          blockedAgainst(
            { ...createGameState(), x: o.x, z: o.z, elevation: 90 },
            [live],
          ),
          false,
        );
      }
    }
  }
const movingShot = { origin: [0, 5.5, 0], velocity: [0, 0, -22], elapsed: 0 };
const movingBox = { min: [-0.5, 4.5, -6], max: [0.5, 6.5, -5] };
const shift = (t) => [
  0.25 * Math.sin(t),
  0.1 * Math.sin(t * 1.4),
  0.3 * Math.cos(t),
];
const referenceContact = movingBoxContact(movingShot, movingBox, 0, 0.5, shift);
assert.ok(referenceContact !== null);
for (const fps of [30, 144]) {
  let contact = null;
  for (let t = 0; t < 0.5 && contact === null; t += 1 / fps)
    contact = movingBoxContact(
      movingShot,
      movingBox,
      t,
      Math.min(0.5, t + 1 / fps),
      shift,
    );
  assert.ok(contact !== null && Math.abs(contact - referenceContact) < 0.0001);
}
console.log(
  "OK: two/four hovering drones reserve their swept footprints and synchronize moving impacts at 30/144 FPS.",
);

// Both commanders and their standards have reserved sites in every layout.
const { COMMANDERS } = require("../src/config/scene.ts");
const { createCommanders } = require("../src/scene/commanders.ts");
const { createSphere, createHorn } = require("../src/rendering/geometry.ts");
const commanderMeshes = {
  ...droneMeshes,
  sphere: createSphere(),
  horn: createHorn(),
};
const commanders = createCommanders();
for (const side of [-1, 1]) {
  const parts = commanders.filter((p) => side * p.model[12] > 0);
  assert.ok(parts.length > 15);
  for (const part of parts) {
    const { vertices } = commanderMeshes[part.mesh];
    const m = part.model;
    for (let i = 0; i < vertices.length; i += 8) {
      const x =
        m[0] * vertices[i] +
        m[4] * vertices[i + 1] +
        m[8] * vertices[i + 2] +
        m[12];
      const y =
        m[1] * vertices[i] +
        m[5] * vertices[i + 1] +
        m[9] * vertices[i + 2] +
        m[13];
      const z =
        m[2] * vertices[i] +
        m[6] * vertices[i + 1] +
        m[10] * vertices[i + 2] +
        m[14];
      assert.ok(
        Math.abs(x - side * COMMANDERS.x) < COMMANDERS.clearance &&
          Math.abs(z - COMMANDERS.z) < COMMANDERS.clearance &&
          y >= -1e-5,
      );
    }
  }
}
for (const difficulty of ["normal", "hard", "extreme"]) {
  for (let seed = 1; seed <= 100; seed++) {
    const layout = generateBattlefield(difficulty, seed);
    for (const o of layout.obstacles) {
      const sx = o.kind === "air" ? DRONE_SWAY.x : 0,
        sz = o.kind === "air" ? DRONE_SWAY.z : 0;
      assert.ok(
        Math.abs(Math.abs(o.x) - COMMANDERS.x) >=
          COMMANDERS.clearance + o.width / 2 + sx ||
          Math.abs(o.z - COMMANDERS.z) >=
            COMMANDERS.clearance + o.depth / 2 + sz,
      );
    }
    for (const b of layout.bushes) {
      assert.ok(
        Math.abs(Math.abs(b.x) - COMMANDERS.x) >=
          COMMANDERS.clearance + b.width / 2 ||
          Math.abs(b.z - COMMANDERS.z) >= COMMANDERS.clearance + b.width / 2,
      );
    }
  }
}
console.log(
  "OK: both commanders and standards fit their reserved sites in 300 layouts.",
);

// Both skins stay inside the existing solid volumes and use the same muzzle.
const { createTank, getTankTransforms } = require("../src/scene/turret.ts");
const skinsLayout = generateBattlefield("normal", 1001);
const skinBounds = getSolidBounds(skinsLayout);
for (let index = 0; index < skinsLayout.parkedTanks.length; index++) {
  const pose = { ...skinsLayout.parkedTanks[index], y: 0 };
  const faction = pose.x < 0 ? "void" : "magitek";
  const parts = createTank(pose, 1, pose.colorIndex, dummyTexture, {
    showPowerBars: false,
    faction,
  });
  const original = createTank(pose, 1, pose.colorIndex, dummyTexture, {
    showPowerBars: false,
  });
  assert.ok(parts.length > original.length);
  assert.ok(parts.length <= original.length + 6);
  assert.notDeepEqual(parts, original);
  assert.equal(
    parts.filter((o) => o.mesh === "horn").length,
    faction === "void" ? 2 : 0,
  );
  const muzzle = getTankTransforms(pose).muzzle;
  assert.deepEqual(
    parts.filter((o) => o.mesh === "cylinder").map((o) => o.model),
    original.filter((o) => o.mesh === "cylinder").map((o) => o.model),
  );
  assert.ok(muzzle[12] * Math.sign(pose.x) < Math.abs(pose.x));
  const bounds = skinBounds.slice(
    skinsLayout.obstacles.length + 3 * index,
    skinsLayout.obstacles.length + 3 * index + 3,
  );
  // Only the modified visual pieces must fit the existing body or turret box;
  // the unchanged gun uses its pre-existing conservative collider.
  for (const part of parts.filter((o) => o.mesh !== "cylinder")) {
    const { vertices } = commanderMeshes[part.mesh];
    const m = part.model;
    for (let i = 0; i < vertices.length; i += 8) {
      const point = [0, 1, 2].map(
        (a) =>
          m[a] * vertices[i] +
          m[4 + a] * vertices[i + 1] +
          m[8 + a] * vertices[i + 2] +
          m[12 + a],
      );
      assert.ok(
        bounds.some((b) =>
          point.every((v, a) => v >= b.min[a] - 1e-5 && v <= b.max[a] + 1e-5),
        ),
        "Faction mesh outside solid volumes",
      );
    }
  }
}
const neutralPose = createGameState();
assert.deepEqual(
  createTank(neutralPose, 1, 0, dummyTexture),
  createTank(neutralPose, 1, 0, dummyTexture, { showPowerBars: true }),
);
assert.notDeepEqual(
  createTank(neutralPose, 1, 0, dummyTexture),
  createTank(neutralPose, 1, 1, dummyTexture),
);
console.log(
  "OK: faction skins preserve collider bounds, cannon transforms and player color selection.",
);

// Camouflage is exclusive to the default player skin; V retains four neutral tints.
const camoTexture = {};
assert.equal(TANK_COLORS.length, 5);
const camoTank = createTank(neutralPose, 1, 0, dummyTexture, {
  camouflage: camoTexture,
});
assert.equal(camoTank.filter((o) => o.texture === camoTexture).length, 5);
for (let i = 1; i < TANK_COLORS.length; i++) {
  const parts = createTank(neutralPose, 1, i, dummyTexture, {
    camouflage: camoTexture,
  });
  assert.ok(parts.every((o) => o.texture !== camoTexture));
  assert.equal(parts.filter((o) => o.texture === dummyTexture).length, 5);
}
for (const faction of ["void", "magitek"]) {
  const parts = createTank(neutralPose, 1, 0, dummyTexture, {
    faction,
    camouflage: camoTexture,
  });
  assert.ok(parts.every((o) => o.texture !== camoTexture));
}
console.log(
  "OK: pointed Void horns fit their solid bounds; player camouflage preserves neutral color choices.",
);
