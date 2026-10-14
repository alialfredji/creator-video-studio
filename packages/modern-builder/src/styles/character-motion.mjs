const tau = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};
const blend = (a, b, p) => ({
  x: a.x + (b.x - a.x) * p,
  y: a.y + (b.y - a.y) * p,
});
const envelope = (t, inAt, inLength, outAt, outLength) =>
  smooth((t - inAt) / inLength) * (1 - smooth((t - outAt) / outLength));

/** Two-bone inverse kinematics: wrists drive the elbow, while bone lengths stay fixed. */
export const solveArm = (
  shoulder,
  requestedWrist,
  bend = 1,
  upper = 65,
  lower = 67,
) => {
  const dx = requestedWrist.x - shoulder.x,
    dy = requestedWrist.y - shoulder.y;
  const rawDistance = Math.hypot(dx, dy);
  const distance = clamp(
    rawDistance,
    Math.abs(upper - lower) + 0.1,
    upper + lower - 0.1,
  );
  const direction = Math.atan2(dy, dx);
  const offset = Math.acos(
    clamp(
      (upper * upper + distance * distance - lower * lower) /
        (2 * upper * distance),
      -1,
      1,
    ),
  );
  const angle = direction + bend * offset;
  return {
    shoulder,
    elbow: {
      x: shoulder.x + Math.cos(angle) * upper,
      y: shoulder.y + Math.sin(angle) * upper,
    },
    wrist: {
      x: shoulder.x + Math.cos(direction) * distance,
      y: shoulder.y + Math.sin(direction) * distance,
    },
    upper,
    lower,
  };
};

export const characterMotion = (pose, time) => {
  const t = Math.max(0, time),
    phase = t % 4.2;
  const gesture = envelope(phase, 0.25, 0.75, 2.9, 0.95);
  const breathe = Math.sin((t * tau) / 2.8) * 1.7;
  const seated = pose === "laptop";
  const bob =
    pose === "celebrate"
      ? -Math.max(0, Math.sin(((t - 0.6) * tau) / 1.3)) *
        9 *
        smooth((t - 0.6) / 0.4)
      : 0;
  const bodyY = breathe + bob;
  const leftShoulder = { x: 211, y: (seated ? 298 : 281) + bodyY };
  const rightShoulder = { x: 301, y: (seated ? 298 : 281) + bodyY };
  let leftWrist = { x: 204 + Math.sin(t * 1.2) * 2, y: 365 + bodyY };
  let rightWrist = { x: 307 + Math.sin(t * 1.3 + 1) * 2, y: 365 + bodyY };
  let gazeX = Math.sin(t * 0.8) * 0.12,
    gazeY = 0,
    headAngle = Math.sin(t * 1.4) * 1.2;
  let rightBend = -1,
    leftBend = 1,
    rightHand = "relaxed",
    leftHand = "relaxed";
  let rightAngle = 0,
    leftAngle = 0,
    finger = 0,
    joy = 0;
  if (pose === "point") {
    rightWrist = blend(
      rightWrist,
      {
        x: 391 + Math.sin(t * 2.2) * 3,
        y: 235 + Math.sin(t * 1.6) * 5 + bodyY,
      },
      gesture,
    );
    rightBend = 1;
    rightHand = "point";
    rightAngle = 18 - gesture * 28;
    gazeX = gesture * 0.8;
    gazeY = -gesture * 0.25;
    headAngle = -gesture * 4 + Math.sin(t * 1.2);
    finger = gesture;
  } else if (pose === "wave") {
    rightWrist = blend(
      rightWrist,
      {
        x: 406 + Math.sin(t * 5.6) * 5,
        y: 232 + Math.sin(t * 5.6) * 7 + bodyY,
      },
      gesture,
    );
    rightBend = 1;
    rightHand = "wave";
    rightAngle = Math.sin(t * 7) * 19 * gesture;
    headAngle = Math.sin(t * 2.4) * 3;
    joy = 0.35 * gesture;
  } else if (pose === "think") {
    rightWrist = blend(rightWrist, { x: 294, y: 246 + bodyY }, gesture);
    rightBend = 1;
    rightHand = "think";
    rightAngle = -20;
    gazeX = -0.6 * gesture;
    gazeY = -0.65 * gesture;
    headAngle = 5 * gesture + Math.sin(t * 1.1);
  } else if (pose === "approve") {
    rightWrist = blend(rightWrist, { x: 366, y: 283 + bodyY }, gesture);
    rightBend = 1;
    rightHand = "approve";
    rightAngle = Math.sin(t * 2.1) * 4;
    headAngle = Math.sin(t * 7) * 4 * envelope(phase, 0.65, 0.2, 1.5, 0.45);
    joy = gesture * 0.3;
    gazeX = 0.3;
  } else if (pose === "celebrate") {
    const lift = smooth((t - 0.2) / 0.65);
    leftWrist = blend(
      leftWrist,
      {
        x: 113 + Math.sin(t * 4.5) * 4,
        y: 209 + Math.sin(t * 4.5) * 10 + bodyY,
      },
      lift,
    );
    rightWrist = blend(
      rightWrist,
      {
        x: 398 - Math.sin(t * 4.5) * 4,
        y: 207 - Math.sin(t * 4.5) * 10 + bodyY,
      },
      lift,
    );
    leftBend = -1;
    rightBend = 1;
    leftHand = rightHand = "fist";
    headAngle = Math.sin(t * 4.2) * 2.5;
    joy = lift;
    gazeY = -0.1;
  } else if (seated) {
    const activity = 0.7 + 0.3 * Math.sin(t * 0.9) ** 2;
    leftWrist = {
      x: 219 + Math.sin(t * 2.2) * 4,
      y:
        418 -
        Math.max(0, Math.sin(t * tau * 2.7)) * 11 * activity +
        bodyY * 0.2,
    };
    rightWrist = {
      x: 294 + Math.sin(t * 2.7) * 5,
      y:
        418 -
        Math.max(0, Math.sin(t * tau * 3.1 + 1.7)) * 10 * activity +
        bodyY * 0.2,
    };
    leftHand = rightHand = "type";
    leftAngle = -14;
    rightAngle = 13;
    gazeX = Math.sin(t * 1.5) * 0.35;
    gazeY = 0.75;
    headAngle = Math.sin(t * 1.2) * 2.2 + Math.sin(t * 3.1) * 0.7;
  }
  const blinkOffset =
    {
      point: 0,
      wave: 0.5,
      laptop: 0.75,
      think: 0.25,
      approve: 1.3,
      celebrate: 1.7,
    }[pose] ?? 0;
  const blinkTime = (t + blinkOffset) % 3.4;
  const blink = 1 - Math.exp(-(((blinkTime - 1.45) / 0.068) ** 2));
  return {
    seated,
    bodyY,
    bob,
    gesture,
    gazeX,
    gazeY,
    headAngle,
    blink: Math.max(0.03, blink),
    joy,
    left: solveArm(
      leftShoulder,
      leftWrist,
      leftBend,
      seated ? 73 : 65,
      seated ? 69 : 67,
    ),
    right: solveArm(
      rightShoulder,
      rightWrist,
      rightBend,
      seated ? 73 : 65,
      seated ? 69 : 67,
    ),
    leftHand,
    rightHand,
    leftAngle,
    rightAngle,
    finger,
  };
};
