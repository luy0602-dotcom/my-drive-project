const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function fingerExtended(landmarks, tipIndex, pipIndex, mcpIndex) {
  return landmarks[tipIndex].y < landmarks[pipIndex].y && landmarks[pipIndex].y < landmarks[mcpIndex].y;
}

function thumbExtended(landmarks, handedness) {
  const direction = handedness === "Left" ? -1 : 1;
  return (landmarks[4].x - landmarks[3].x) * direction > 0.018;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function averagePoint(points) {
  return points.reduce(
    (sum, point) => ({
      x: sum.x + point.x / points.length,
      y: sum.y + point.y / points.length
    }),
    { x: 0, y: 0 }
  );
}

function analyzeHand(landmarks, handedness) {
  const fingers = {
    thumb: thumbExtended(landmarks, handedness),
    index: fingerExtended(landmarks, 8, 6, 5),
    middle: fingerExtended(landmarks, 12, 10, 9),
    ring: fingerExtended(landmarks, 16, 14, 13),
    pinky: fingerExtended(landmarks, 20, 18, 17)
  };

  const wrist = landmarks[0];
  const fist =
    !fingers.index &&
    !fingers.middle &&
    [8, 12, 16, 20].every((index) => distance(landmarks[index], wrist) < 0.21);
  const openPalm = fingers.index && fingers.middle && fingers.ring && fingers.pinky;
  const gunGesture = fingers.index && fingers.middle && !fingers.ring && !fingers.pinky;
  const center = averagePoint([landmarks[0], landmarks[5], landmarks[9], landmarks[13], landmarks[17]]);

  return {
    center,
    fingers,
    fist,
    openPalm,
    gunGesture,
    thumbExtended: fingers.thumb
  };
}

export function interpretHands(handResult) {
  const hands = (handResult.landmarks || []).map((landmarks, index) =>
    analyzeHand(
      landmarks,
      handResult.handednesses?.[index]?.[0]?.categoryName || "Right"
    )
  );

  const fists = hands.filter((hand) => hand.fist).length;
  const palms = hands.filter((hand) => hand.openPalm).length;
  const gunHand = hands.find((hand) => hand.gunGesture) || null;
  let steering = 0;

  if (hands.length >= 2) {
    const sorted = [...hands].sort((a, b) => a.center.x - b.center.x);
    const left = sorted[0];
    const right = sorted[1];
    const angle = Math.atan2(right.center.y - left.center.y, right.center.x - left.center.x);
    steering = clamp(angle / 0.55, -1, 1);
  }

  return {
    hands,
    steering,
    accelerating: hands.length >= 2 && fists >= 2,
    braking: palms >= 1,
    gunHand,
    label:
      hands.length >= 2 && fists >= 2
        ? "가속"
        : palms >= 1
          ? "브레이크"
          : gunHand
            ? "총모양"
            : hands.length >= 2
              ? "조향"
              : "대기"
  };
}

export function estimateHeadOrientation(faceResult, poseResult) {
  const face = faceResult.faceLandmarks?.[0];
  const pose = poseResult.landmarks?.[0];
  if (!face) {
    return { yaw: 0, pitch: 0 };
  }

  const nose = face[1];
  const leftCheek = face[234];
  const rightCheek = face[454];
  const forehead = face[10];
  const chin = face[152];
  const faceCenterX = (leftCheek.x + rightCheek.x) * 0.5;
  const faceCenterY = (forehead.y + chin.y) * 0.5;
  let yaw = clamp((faceCenterX - nose.x) * 4.5, -1, 1);
  let pitch = clamp((faceCenterY - nose.y) * 5.5, -1, 1);

  if (pose) {
    const shouldersMidX = (pose[11].x + pose[12].x) * 0.5;
    yaw = clamp(yaw + (shouldersMidX - nose.x) * 0.35, -1, 1);
  }

  return { yaw, pitch };
}

export function detectGunActions(gunHand, memory, now) {
  if (!gunHand) {
    memory.center = null;
    memory.primed = false;
    return null;
  }

  const current = gunHand.center;
  const action = {};

  if (!memory.center) {
    memory.center = current;
    memory.lastSeen = now;
    memory.primed = gunHand.thumbExtended;
    return null;
  }

  if (memory.primed && !gunHand.thumbExtended && now - memory.lastBangAt > 850) {
    memory.lastBangAt = now;
    memory.primed = gunHand.thumbExtended;
    memory.center = current;
    return { bang: true };
  }

  const deltaX = current.x - memory.center.x;
  const deltaY = memory.center.y - current.y;

  if (Math.abs(deltaX) > 0.1 && now - memory.lastHorizontalAt > 650) {
    action.horizontal = deltaX > 0 ? "right" : "left";
    memory.lastHorizontalAt = now;
    memory.center = current;
  }

  if (Math.abs(deltaY) > 0.08 && now - memory.lastVerticalAt > 520) {
    action.vertical = deltaY > 0 ? "up" : "down";
    memory.lastVerticalAt = now;
    memory.center = current;
  }

  memory.primed = gunHand.thumbExtended;
  memory.center = {
    x: memory.center.x * 0.86 + current.x * 0.14,
    y: memory.center.y * 0.86 + current.y * 0.14
  };

  return action.vertical || action.horizontal || action.bang ? action : null;
}

export function createDriveInput(gestureState) {
  return {
    steering: gestureState.steering,
    accelerating: gestureState.accelerating,
    braking: gestureState.braking,
    headYaw: gestureState.headYaw,
    headPitch: gestureState.headPitch,
    boostActive: gestureState.boostActive
  };
}

export function drawHandOverlay(ctx, handResult, width, height) {
  const landmarksList = handResult.landmarks || [];
  ctx.save();
  ctx.lineWidth = 2;
  landmarksList.forEach((landmarks, handIndex) => {
    const color = handIndex === 0 ? "rgba(116, 236, 255, 0.9)" : "rgba(255, 170, 120, 0.9)";
    ctx.fillStyle = color;
    landmarks.forEach((point) => {
      ctx.beginPath();
      ctx.arc(point.x * width, point.y * height, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  ctx.restore();
}

export function drawPoseOverlay(ctx, poseResult, width, height) {
  const pose = poseResult.landmarks?.[0];
  if (!pose) return;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  [
    [11, 12],
    [11, 13],
    [13, 15],
    [12, 14],
    [14, 16]
  ].forEach(([from, to]) => {
    ctx.beginPath();
    ctx.moveTo(pose[from].x * width, pose[from].y * height);
    ctx.lineTo(pose[to].x * width, pose[to].y * height);
    ctx.stroke();
  });
  ctx.restore();
}
