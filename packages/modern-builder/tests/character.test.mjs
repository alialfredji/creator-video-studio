import test from "node:test";
import assert from "node:assert/strict";
import { characterMotion, solveArm } from "../src/styles/character-motion.mjs";

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
test("arm joints stay connected with constant bone lengths through all six actions", () => {
  for (const action of [
    "wave",
    "point",
    "laptop",
    "think",
    "approve",
    "celebrate",
  ]) {
    for (let frame = 0; frame < 300; frame++) {
      const pose = characterMotion(action, frame / 30);
      for (const arm of [pose.left, pose.right]) {
        assert.ok(
          Math.abs(distance(arm.shoulder, arm.elbow) - arm.upper) < 0.00001,
        );
        assert.ok(
          Math.abs(distance(arm.elbow, arm.wrist) - arm.lower) < 0.00001,
        );
        assert.ok(arm.wrist.x >= 70 && arm.wrist.x <= 430);
      }
      assert.ok(pose.blink >= 0.03 && pose.blink <= 1);
    }
  }
});
test("typing wrists move independently while the torso remains near its resting position", () => {
  const states = Array.from({ length: 60 }, (_, i) =>
    characterMotion("laptop", i / 30),
  );
  const span = (values) => Math.max(...values) - Math.min(...values);
  assert.ok(span(states.map((s) => s.left.wrist.y - s.bodyY)) > 8);
  assert.ok(span(states.map((s) => s.right.wrist.y - s.bodyY)) > 8);
  assert.ok(span(states.map((s) => s.bodyY)) < 4);
  assert.ok(states.some((s) => Math.abs(s.left.wrist.y - s.right.wrist.y) > 5));
});
test("pointing extends toward its target and blinking closes and reopens", () => {
  const rest = characterMotion("point", 0),
    reach = characterMotion("point", 1.1);
  assert.ok(reach.right.wrist.x - rest.right.wrist.x > 70);
  assert.ok(rest.right.wrist.y - reach.right.wrist.y > 100);
  assert.ok(characterMotion("point", 1.45).blink < 0.1);
  assert.ok(characterMotion("point", 1.7).blink > 0.99);
});
test("unreachable hand targets are clamped rather than stretching or breaking the arm", () => {
  const arm = solveArm({ x: 0, y: 0 }, { x: 1000, y: 0 });
  assert.ok(distance(arm.shoulder, arm.wrist) < 132);
  assert.ok(Math.abs(distance(arm.elbow, arm.wrist) - 67) < 0.00001);
});
