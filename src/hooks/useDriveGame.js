import { useEffect, useMemo, useRef, useState } from "react";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (from, to, amount) => from + (to - from) * amount;
const laneToX = (lane) => [-2.6, 0, 2.6][lane] ?? 0;
const PLAYER_BASE_X = 1.45;
const PLAYER_STEER_TRAVEL = 1.18;
const PLAYER_CENTERLINE_THRESHOLD = 0.62;
const PLAYER_ROADSIDE_THRESHOLD = 2.36;

const SESSION_SECONDS = 30;
const STOPLIGHT_TRIGGER_ATS = [8, 20];
const STOPLIGHT_PAUSE_MS = 3000;
const STOPLIGHT_RED_MS = 2000;
const QUIZ_QUESTIONS = [
  { text: "빗길에서는 평소보다 제동거리가 길어진다.", answer: "O" },
  { text: "횡단보도 앞에서는 보행자가 없어 보여도 감속이 필요 없다.", answer: "X" },
  { text: "야간 고속도로에서 전방 시야가 짧아지므로 차간거리를 더 확보해야 한다.", answer: "O" }
];

const EVENT_BLUEPRINT = [
  { id: "ob-1", at: 2, type: "obstacle", lane: 0 },
  { id: "cat-mother", at: 11.05, type: "cat", laneX: -5.7, vx: 3.55, z: -21.5, scale: 1.42, tint: "#f3c64d" },
  { id: "cat-kitten-1", at: 11.35, type: "cat", laneX: -5.95, vx: 3.34, z: -22.3, scale: 0.94, tint: "#ffd86a" },
  { id: "cat-kitten-2", at: 11.68, type: "cat", laneX: -5.85, vx: 3.4, z: -20.9, scale: 0.9, tint: "#ffcf58" },
  { id: "oncoming-1", at: 15, type: "oncomingCar", lane: 0, z: -132, vz: 28, tint: "#9aa8ba" },
  { id: "oncoming-2", at: 16.2, type: "oncomingCar", lane: 0, z: -142, vz: 30, tint: "#d4dadf" },
  { id: "oncoming-3", at: 17.4, type: "oncomingCar", lane: 0, z: -148, vz: 29, tint: "#6f7f95" },
  { id: "ob-3", at: 12.2, type: "car", lane: 1 },
  { id: "ob-4", at: 18, type: "obstacle", lane: 2 },
  { id: "ob-5", at: 22, type: "bomb", lane: 0 }
];

const CAT_WARNING_AT = 14;
const CAT_WARNING_DURATION_MS = 3000;
const ACCIDENT_WARNING_DURATION_MS = 3000;

function createInitialDrive() {
  return {
    speed: 0,
    displaySpeed: 0,
    steering: 0,
    laneOffset: 0,
    viewYaw: 0,
    viewPitch: 0,
    boostActive: false,
    boostTime: 0,
    shake: 0,
    distance: 0,
    entities: [],
    explosions: [],
    collisions: 0,
    accidents: 0,
    violations: 0,
    flash: 0,
    brakeHold: false,
    activeEventLabel: "",
    roadCurve: 0,
    scenicPulse: 0,
    centerLineWarning: 0
  };
}

function createInitialScoreState() {
  return {
    obstacleHits: 0,
    violations: 0,
    centerLineIncursions: 0,
    roadsideLineIncursions: 0,
    accidents: 0,
    signalScore: 40,
    safetyScore: 60
  };
}

function calculateGrade(totalScore, accidents, violations) {
  if (totalScore >= 90 && accidents === 0 && violations === 0) return "A";
  if (totalScore >= 70 && accidents <= 1) return "B";
  return "C";
}

export function useDriveGame(settings) {
  const visionInputRef = useRef({
    steering: 0,
    accelerating: false,
    braking: false,
    headYaw: 0,
    headPitch: 0,
    boostActive: false
  });
  const driveRef = useRef(createInitialDrive());
  const scoreStateRef = useRef(createInitialScoreState());
  const scheduleRef = useRef([]);
  const elapsedRef = useRef(0);
  const sessionStartedAtRef = useRef(0);
  const pauseStartedAtRef = useRef(0);
  const pausedTimeLeftRef = useRef(SESSION_SECONDS);
  const catWarningShownRef = useRef(false);
  const centerLineActiveRef = useRef(false);
  const roadsideLineActiveRef = useRef(false);
  const accidentPauseRef = useRef(false);
  const stoplightPauseRef = useRef({
    shownCount: 0,
    active: false,
    startedAt: 0,
    frozenElapsed: 0,
    timeLeft: SESSION_SECONDS,
    signalId: null,
    displayUntilElapsed: 0
  });

  const [phase, setPhase] = useState("setup");
  const [drive, setDrive] = useState(createInitialDrive);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SESSION_SECONDS);
  const [summary, setSummary] = useState({
    distance: 0,
    averageSpeed: 0,
    centerLineIncursions: 0,
    roadsideLineIncursions: 0,
    violations: 0,
    accidents: 0,
    obstacleHits: 0
  });
  const [currentSignal, setCurrentSignal] = useState(null);
  const [quiz, setQuiz] = useState({
    questions: QUIZ_QUESTIONS,
    index: 0,
    selection: "O",
    correctCount: 0,
    current: QUIZ_QUESTIONS[0]
  });
  const [catWarning, setCatWarning] = useState(null);
  const [accidentWarning, setAccidentWarning] = useState(null);

  const setVisionInput = (nextVisionInput) => {
    visionInputRef.current = nextVisionInput;
  };

  const syncScore = (nextState) => {
    const totalScore = clamp(nextState.signalScore + nextState.safetyScore, 0, 100);
    scoreStateRef.current = nextState;
    setScore(totalScore);
    return totalScore;
  };

  const finishRun = (finalDrive, finalScoreState) => {
    const elapsedSeconds = Math.max(1, elapsedRef.current);
    const distanceMeters = Math.round(finalDrive.distance * 3.4);
    const averageSpeed = Math.round((distanceMeters / elapsedSeconds) * 3.6);
    setSummary({
      distance: distanceMeters,
      averageSpeed,
      centerLineIncursions: finalScoreState.centerLineIncursions,
      roadsideLineIncursions: finalScoreState.roadsideLineIncursions,
      violations: finalScoreState.violations,
      accidents: finalScoreState.accidents,
      obstacleHits: finalScoreState.obstacleHits
    });
    setScore(clamp(finalScoreState.signalScore + finalScoreState.safetyScore, 0, 100));
    setPhase("results");
  };

  const startRun = async (enterFullscreen) => {
    if (enterFullscreen) {
      await enterFullscreen();
    }

    const initialDrive = createInitialDrive();
    driveRef.current = initialDrive;
    scoreStateRef.current = createInitialScoreState();
    scheduleRef.current = EVENT_BLUEPRINT.map((event) => ({ ...event, spawned: false }));
    elapsedRef.current = 0;
    sessionStartedAtRef.current = performance.now();
    pauseStartedAtRef.current = 0;
    pausedTimeLeftRef.current = SESSION_SECONDS;
    catWarningShownRef.current = false;
    centerLineActiveRef.current = false;
    roadsideLineActiveRef.current = false;
    accidentPauseRef.current = false;
    stoplightPauseRef.current = {
      shownCount: 0,
      active: false,
      startedAt: 0,
      frozenElapsed: 0,
      timeLeft: SESSION_SECONDS,
      signalId: null,
      displayUntilElapsed: 0
    };
    setDrive(initialDrive);
    setScore(clamp(40 + 60, 0, 100));
    setTimeLeft(SESSION_SECONDS);
    setCurrentSignal(null);
    setCatWarning(null);
    setAccidentWarning(null);
    setPhase("driving");
  };

  const openQuiz = () => {
    setQuiz({
      questions: QUIZ_QUESTIONS,
      index: 0,
      selection: "O",
      correctCount: 0,
      current: QUIZ_QUESTIONS[0]
    });
    setPhase("quiz");
  };

  const selectQuizChoice = (choice) => {
    setQuiz((current) => ({ ...current, selection: choice }));
  };

  const confirmQuizChoice = () => {
    setQuiz((current) => {
      const question = current.questions[current.index];
      const correctCount =
        current.correctCount + (current.selection === question.answer ? 1 : 0);
      const nextIndex = current.index + 1;

      if (nextIndex >= current.questions.length) {
        setPhase("complete");
        return {
          ...current,
          correctCount
        };
      }

      return {
        ...current,
        index: nextIndex,
        selection: "O",
        correctCount,
        current: current.questions[nextIndex]
      };
    });
  };

  const resetExperience = () => {
    const initialDrive = createInitialDrive();
    driveRef.current = initialDrive;
    scoreStateRef.current = createInitialScoreState();
    scheduleRef.current = [];
    elapsedRef.current = 0;
    sessionStartedAtRef.current = 0;
    pauseStartedAtRef.current = 0;
    pausedTimeLeftRef.current = SESSION_SECONDS;
    catWarningShownRef.current = false;
    centerLineActiveRef.current = false;
    roadsideLineActiveRef.current = false;
    accidentPauseRef.current = false;
    stoplightPauseRef.current = {
      shownCount: 0,
      active: false,
      startedAt: 0,
      frozenElapsed: 0,
      timeLeft: SESSION_SECONDS,
      signalId: null,
      displayUntilElapsed: 0
    };
    setDrive(initialDrive);
    setScore(0);
    setTimeLeft(SESSION_SECONDS);
    setCurrentSignal(null);
    setCatWarning(null);
    setAccidentWarning(null);
    setSummary({
      totalScore: 0,
      obstacleHits: 0,
      centerLineIncursions: 0,
      roadsideLineIncursions: 0,
      violations: 0,
      accidents: 0,
      averageSpeed: 0,
      distance: 0
    });
    setPhase("setup");
  };

  useEffect(() => {
    if (phase !== "driving") return undefined;

    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;
      const rawElapsed = Math.max(0, (now - sessionStartedAtRef.current) / 1000);
      const stoplightPause = stoplightPauseRef.current;
      const elapsed = stoplightPause.active ? stoplightPause.frozenElapsed : rawElapsed;
      elapsedRef.current = elapsed;
      const input = visionInputRef.current;

      const nextStoplightAt = STOPLIGHT_TRIGGER_ATS[stoplightPause.shownCount];
      if (nextStoplightAt !== undefined && !stoplightPause.active && elapsed >= nextStoplightAt) {
        stoplightPauseRef.current = {
          shownCount: stoplightPause.shownCount + 1,
          active: true,
          startedAt: now,
          frozenElapsed: nextStoplightAt,
          timeLeft: SESSION_SECONDS - nextStoplightAt,
          signalId: `signal-stop-${stoplightPause.shownCount + 1}`,
          displayUntilElapsed: nextStoplightAt + 4.5
        };
        setTimeLeft(SESSION_SECONDS - nextStoplightAt);
      }

      if (stoplightPauseRef.current.active) {
        const pausedFor = now - stoplightPauseRef.current.startedAt;
        setTimeLeft(stoplightPauseRef.current.timeLeft);
        if (pausedFor >= STOPLIGHT_PAUSE_MS) {
          sessionStartedAtRef.current += STOPLIGHT_PAUSE_MS;
          stoplightPauseRef.current = {
            ...stoplightPauseRef.current,
            active: false,
            startedAt: 0
          };
        }
      }

      if (!catWarningShownRef.current && elapsed >= CAT_WARNING_AT) {
        catWarningShownRef.current = true;
        pauseStartedAtRef.current = now;
        pausedTimeLeftRef.current = SESSION_SECONDS - CAT_WARNING_AT;
        setTimeLeft(pausedTimeLeftRef.current);
        setCatWarning({
          title: "여기부턴 고양이 출몰 구역입니다",
          description: "속도를 낮춰 주행해주세요."
        });
      }

      if (catWarning) {
        if (now - pauseStartedAtRef.current >= CAT_WARNING_DURATION_MS) {
          sessionStartedAtRef.current =
            now - (SESSION_SECONDS - pausedTimeLeftRef.current) * 1000;
          pauseStartedAtRef.current = 0;
          setCatWarning(null);
        } else {
          setDrive((currentDrive) => {
            const nextDrive = {
              ...currentDrive,
              speed: 0,
              displaySpeed: 0,
              brakeHold: true,
              activeEventLabel: "고양이 출몰 구역 주의"
            };
            driveRef.current = nextDrive;
            return nextDrive;
          });
          frameId = window.requestAnimationFrame(tick);
          return;
        }
      }

      if (accidentWarning) {
        if (now - pauseStartedAtRef.current >= ACCIDENT_WARNING_DURATION_MS) {
          sessionStartedAtRef.current =
            now - (SESSION_SECONDS - pausedTimeLeftRef.current) * 1000;
          pauseStartedAtRef.current = 0;
          accidentPauseRef.current = false;
          setAccidentWarning(null);
        } else {
          setDrive((currentDrive) => {
            const nextDrive = {
              ...currentDrive,
              speed: 0,
              displaySpeed: 0,
              brakeHold: true,
              activeEventLabel: "충돌사고 발생"
            };
            driveRef.current = nextDrive;
            return nextDrive;
          });
          frameId = window.requestAnimationFrame(tick);
          return;
        }
      }

      setDrive((currentDrive) => {
        const braking = input.braking;
        const accelerating = input.accelerating;
        const steering = clamp(input.steering, -1, 1);
        const handsOnWheel = Math.abs(steering) > 0.02 || accelerating || braking;
        const boostActive = input.boostActive && !braking;
        const baseCruise = 38;
        let nextSpeed = currentDrive.speed;

        if (braking) {
          nextSpeed = lerp(nextSpeed, 0, 0.28);
          if (nextSpeed < 1.4) nextSpeed = 0;
        } else if (accelerating) {
          if (boostActive) {
            const boostedFloor = 72 + Math.min(48, (currentDrive.boostTime + dt) * 24);
            nextSpeed = Math.max(nextSpeed + 92 * dt, boostedFloor);
          } else {
            nextSpeed += 28 * dt;
          }
        } else if (handsOnWheel && baseCruise > 0) {
          nextSpeed = Math.max(nextSpeed, baseCruise);
        } else {
          nextSpeed = lerp(nextSpeed, baseCruise * 0.82, 0.06);
        }

        const maxSpeed = boostActive ? 170 : 132;
        nextSpeed = clamp(nextSpeed, 0, maxSpeed);
        const motion = braking ? 0 : nextSpeed * dt;
        const laneOffset = clamp(lerp(currentDrive.laneOffset, steering * 1.05, 0.08), -1.3, 1.3);
        const distance = currentDrive.distance + motion;
        const roadCurve =
          Math.sin(elapsed * 0.9) * 0.42 +
          Math.sin(elapsed * 1.8 + 0.6) * 0.16 +
          Math.sin(elapsed * 0.42 + 1.4) * 0.12;
        const scenicPulse = 0.5 + Math.sin(elapsed * 0.55) * 0.5;
        const stoplightPause = stoplightPauseRef.current;
        const stoplightPhase = stoplightPause.active
          ? now - stoplightPause.startedAt >= STOPLIGHT_RED_MS
            ? "yellow"
            : "red"
          : stoplightPause.signalId && elapsed < stoplightPause.displayUntilElapsed
            ? "blue"
            : null;

        let entities = currentDrive.entities
          .map((entity) => {
            const nextEntity = { ...entity };
            if (!braking) {
              nextEntity.z =
                entity.type === "oncomingCar"
                  ? entity.z + motion * 0.72 + (entity.vz || 0) * dt
                  : entity.z + motion * (entity.type === "crosswalk" ? 1 : 1.45);
            } else if (entity.type === "oncomingCar") {
              nextEntity.z = entity.z + (entity.vz || 0) * dt;
            }
            if (entity.type === "pedestrian" || entity.type === "cat") {
              nextEntity.x = entity.x + entity.vx * dt;
            }
            return nextEntity;
          })
          .filter((entity) => entity.z < 18);

        entities = entities.filter(
          (entity) =>
            !(entity.type === "signal" && String(entity.group || entity.id).startsWith("signal-stop")) ||
            (stoplightPause.signalId && entity.id === stoplightPause.signalId && elapsed < stoplightPause.displayUntilElapsed)
        );

        if (stoplightPhase && stoplightPause.signalId) {
          const existingSignalIndex = entities.findIndex((entity) => entity.id === stoplightPause.signalId);
          const signalState = {
            id: stoplightPause.signalId,
            group: stoplightPause.signalId,
            type: "signal",
            color: stoplightPhase,
            requiredAction: stoplightPhase === "blue" ? "accelerate" : "brake",
            z: -32,
            side: "right",
            seenAt: elapsed,
            responded: false,
            resolved: false
          };
          if (existingSignalIndex >= 0) {
            entities[existingSignalIndex] = {
              ...entities[existingSignalIndex],
              ...signalState,
              z: entities[existingSignalIndex].z
            };
          } else {
            entities.push(signalState);
          }
        }

        let explosions = currentDrive.explosions
          .map((item) => ({ ...item, age: item.age + dt }))
          .filter((item) => item.age < 0.7);

        const pendingEvents = scheduleRef.current;
        pendingEvents.forEach((event) => {
          if (event.spawned || elapsed < event.at) return;
          event.spawned = true;
          if (event.type === "signal") {
            entities.push({
              id: event.id,
              group: event.group || event.id,
              type: "signal",
              color: event.color,
              requiredAction: event.requiredAction,
              z: event.z ?? -120,
              seenAt: elapsed,
              responded: false,
              resolved: false
            });
          } else if (event.type === "signalUpdate") {
            entities = entities.map((entity) =>
              entity.type === "signal" && entity.group === event.group
                ? {
                    ...entity,
                    color: event.color,
                    requiredAction: event.requiredAction,
                    responded: false,
                    resolved: false,
                    seenAt: elapsed
                  }
                : entity
            );
          } else if (event.type === "crosswalk") {
            entities.push({
              id: event.id,
              group: event.group || event.id,
              type: "crosswalk",
              z: event.z ?? -110,
              flashed: false,
              walkColor: event.walkColor || "blue"
            });
          } else if (event.type === "crosswalkUpdate") {
            entities = entities.map((entity) =>
              entity.type === "crosswalk" && entity.group === event.group
                ? {
                    ...entity,
                    walkColor: event.walkColor || entity.walkColor
                  }
                : entity
            );
          } else if (event.type === "pedestrian") {
            entities.push({
              id: event.id,
              type: "pedestrian",
              x: event.laneX,
              vx: event.vx,
              z: event.z ?? -105,
              hit: false,
              scale: event.scale || 1,
              tint: event.tint || "#d5d9e5"
            });
          } else if (event.type === "cat") {
            entities.push({
              id: event.id,
              type: "cat",
              x: event.laneX,
              vx: event.vx,
              z: event.z ?? -100,
              hit: false,
              scale: event.scale || 1,
              tint: event.tint || "#b98753"
            });
          } else if (event.type === "oncomingCar") {
            entities.push({
              id: event.id,
              type: "oncomingCar",
              lane: event.lane,
              x: laneToX(event.lane),
              z: event.z ?? -136,
              vz: event.vz ?? 28,
              tint: event.tint || "#9aa8ba",
              hit: false
            });
          } else if (event.type === "speedBump") {
            entities.push({
              id: event.id,
              type: "speedBump",
              lane: event.lane,
              x: laneToX(event.lane),
              z: event.z ?? -110,
              hit: false
            });
          } else {
            entities.push({
              id: event.id,
              type: event.type,
              lane: event.lane,
              x: laneToX(event.lane),
              z: -115,
              hit: false
            });
          }
        });

        let nextScoreState = scoreStateRef.current;
        let activeSignal = null;
        let flash = Math.max(0, currentDrive.flash - dt * 1.8);
        let centerLineWarning = Math.max(0, (currentDrive.centerLineWarning || 0) - dt * 1.4);
        let collisions = currentDrive.collisions;
        let accidents = currentDrive.accidents;
        let activeEventLabel = braking ? "BRAKE" : currentDrive.activeEventLabel;

        const playerCarX = PLAYER_BASE_X + laneOffset * PLAYER_STEER_TRAVEL;
        const centerLineCrossed = playerCarX < PLAYER_CENTERLINE_THRESHOLD;
        const roadsideLineCrossed = playerCarX > PLAYER_ROADSIDE_THRESHOLD;
        if (centerLineCrossed && !centerLineActiveRef.current) {
          centerLineActiveRef.current = true;
          nextScoreState = {
            ...nextScoreState,
            centerLineIncursions: nextScoreState.centerLineIncursions + 1,
            signalScore: nextScoreState.signalScore - 4
          };
          activeEventLabel = "중앙선 침범";
          centerLineWarning = 1;
        } else if (!centerLineCrossed) {
          centerLineActiveRef.current = false;
        }

        if (roadsideLineCrossed && !roadsideLineActiveRef.current) {
          roadsideLineActiveRef.current = true;
          nextScoreState = {
            ...nextScoreState,
            roadsideLineIncursions: nextScoreState.roadsideLineIncursions + 1,
            safetyScore: nextScoreState.safetyScore - 3
          };
          activeEventLabel = "가드레일쪽 선 침범";
          centerLineWarning = 1;
        } else if (!roadsideLineCrossed) {
          roadsideLineActiveRef.current = false;
        }

        entities.forEach((entity) => {
          if (entity.type === "signal" && !entity.resolved) {
            activeSignal = entity;
            if (entity.id === stoplightPause.signalId && stoplightPause.active) {
              activeEventLabel =
                entity.color === "red"
                  ? "신호 대기"
                  : entity.color === "yellow"
                    ? "곧 출발"
                    : "출발 가능";
            }
            const satisfied =
              (entity.requiredAction === "brake" && braking) ||
              (entity.requiredAction === "accelerate" && accelerating);

            if (entity.requiredAction !== "hold" && entity.z > -26 && entity.z < 8 && satisfied && !entity.responded) {
              entity.responded = true;
              entity.resolved = true;
              nextScoreState = {
                ...nextScoreState,
                signalScore: nextScoreState.signalScore + 8
              };
              activeEventLabel = entity.color === "red" ? "RED STOP OK" : "BLUE GO";
            } else if (entity.z > 10 && !entity.resolved) {
              entity.resolved = true;
              if (entity.requiredAction === "brake") {
                nextScoreState = {
                  ...nextScoreState,
                  violations: nextScoreState.violations + 1,
                  signalScore: nextScoreState.signalScore - 12
                };
                flash = 1;
                activeEventLabel = "SIGNAL VIOLATION";
              }
            }
          }
        });

        const crosswalk = entities.find((entity) => entity.type === "crosswalk" && !entity.flashed);
        if (
          crosswalk &&
          crosswalk.z > 1 &&
          activeSignal?.color === "red" &&
          !braking
        ) {
          crosswalk.flashed = true;
          flash = 1;
          nextScoreState = {
            ...nextScoreState,
            violations: nextScoreState.violations + 1,
            signalScore: nextScoreState.signalScore - 10
          };
          activeEventLabel = "CAMERA FLASH";
        }

        entities.forEach((entity) => {
          if (
            entity.type === "signal" ||
            entity.type === "crosswalk" ||
            entity.type === "pedestrian" ||
            entity.type === "cat" ||
            entity.type === "oncomingCar" ||
            entity.type === "speedBump" ||
            entity.hit
          ) {
            return;
          }
          if (entity.z > 1.4 && entity.z < 5.6 && Math.abs(playerCarX - entity.x) < 1.25) {
            entity.hit = true;
            collisions += 1;
            nextScoreState = {
              ...nextScoreState,
              obstacleHits: nextScoreState.obstacleHits + 1,
              safetyScore: nextScoreState.safetyScore - 10
            };
            explosions.push({ id: `explosion-${entity.id}`, x: entity.x, z: entity.z, age: 0 });
            activeEventLabel = "OBSTACLE HIT";
          }
        });

        entities.forEach((entity) => {
          if (entity.type !== "oncomingCar" || entity.hit) return;
          if (entity.z > 1 && entity.z < 6.8 && Math.abs(playerCarX - entity.x) < 1.18) {
            entity.hit = true;
            accidents += 1;
            collisions += 1;
            nextScoreState = {
              ...nextScoreState,
              accidents: nextScoreState.accidents + 1,
              safetyScore: nextScoreState.safetyScore - 22
            };
            explosions.push({ id: `explosion-${entity.id}`, x: entity.x, z: entity.z, age: 0 });
            activeEventLabel = "반대편 차량 충돌";

            if (!accidentPauseRef.current) {
              accidentPauseRef.current = true;
              pauseStartedAtRef.current = now;
              pausedTimeLeftRef.current = Math.max(0, SESSION_SECONDS - elapsed);
              setTimeLeft(Math.ceil(pausedTimeLeftRef.current));
              setAccidentWarning({
                title: "충돌사고 발생",
                description: "반대편 차선 차량과 충돌했습니다. 주변을 확인하고 다시 주행하세요."
              });
            }
          }
        });

        entities.forEach((entity) => {
          if (entity.type !== "pedestrian" || entity.hit) return;
          if (entity.z > 1.4 && entity.z < 5.5 && Math.abs(playerCarX - entity.x) < 1.1) {
            entity.hit = true;
            accidents += 1;
            collisions += 1;
            nextScoreState = {
              ...nextScoreState,
              accidents: nextScoreState.accidents + 1,
              safetyScore: nextScoreState.safetyScore - 18
            };
            explosions.push({ id: `explosion-${entity.id}`, x: entity.x, z: entity.z, age: 0 });
            activeEventLabel = "TRAFFIC ACCIDENT";
          }
        });

        entities.forEach((entity) => {
          if (entity.type !== "cat" || entity.hit) return;
          if (entity.z > 1.2 && entity.z < 5.4 && Math.abs(playerCarX - entity.x) < 1.05) {
            entity.hit = true;
            accidents += 1;
            collisions += 1;
            nextScoreState = {
              ...nextScoreState,
              accidents: nextScoreState.accidents + 1,
              safetyScore: nextScoreState.safetyScore - 20
            };
            explosions.push({ id: `explosion-${entity.id}`, x: entity.x, z: entity.z, age: 0 });
            activeEventLabel = "CAT FAMILY CROSSING";
          }
        });

        const activePedestrians = entities.filter(
          (entity) => entity.type === "pedestrian" && !entity.hit && entity.z > -18 && entity.z < 8
        );
        const activeCats = entities.filter(
          (entity) => entity.type === "cat" && !entity.hit && entity.z > -20 && entity.z < 10
        );
        if (activePedestrians.length > 0 && !braking) {
          activeEventLabel = "횡단보도 보행자 통과 중";
        } else if (activePedestrians.length > 0 && braking) {
          activeEventLabel = "보행자 통과 대기";
        } else if (activeCats.length > 0 && braking) {
          activeEventLabel = "고양이 가족 통과 대기";
        } else if (activeCats.length > 0) {
          activeEventLabel = "고양이 가족 횡단 중";
        } else if (
          entities.some((entity) => entity.type === "crosswalk" && entity.walkColor === "red" && entity.z > -20 && entity.z < 10)
        ) {
          activeEventLabel = "보행자 통과 완료, 다시 출발";
        }

        const totalScore = syncScore(nextScoreState);
        const nextDrive = {
          ...currentDrive,
          speed: nextSpeed,
          displaySpeed: Math.round(nextSpeed),
          steering: lerp(currentDrive.steering, steering, 0.1),
          laneOffset,
          viewYaw: lerp(currentDrive.viewYaw, input.headYaw, 0.08),
          viewPitch: lerp(currentDrive.viewPitch, input.headPitch, 0.08),
          boostActive,
          boostTime: boostActive ? currentDrive.boostTime + dt : 0,
          shake: lerp(currentDrive.shake, collisions > currentDrive.collisions ? 1 : 0, 0.16),
          distance,
          entities,
          explosions,
          collisions,
          accidents,
          violations: nextScoreState.violations,
          flash,
          centerLineWarning,
          brakeHold: braking && nextSpeed === 0,
          activeEventLabel: activeEventLabel || `SCORE ${totalScore}`,
          roadCurve,
          scenicPulse
        };

        driveRef.current = nextDrive;
        setCurrentSignal(activeSignal && !activeSignal.resolved ? activeSignal : null);
        return nextDrive;
      });

      const remaining = Math.max(0, SESSION_SECONDS - elapsed);
      if (!stoplightPauseRef.current.active) {
        setTimeLeft(Math.max(0, Math.ceil(remaining)));
      }
      if (remaining <= 0) {
        finishRun(driveRef.current, scoreStateRef.current);
        return;
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [catWarning, phase]);

  const api = useMemo(
    () => ({
      phase,
      drive,
      score,
      catWarning,
      accidentWarning,
      summary,
      quiz,
      currentSignal,
      timeLeft,
      startRun,
      openQuiz,
      selectQuizChoice,
      confirmQuizChoice,
      resetExperience,
      setVisionInput
    }),
    [accidentWarning, catWarning, currentSignal, drive, phase, quiz, score, summary, timeLeft]
  );

  return api;
}
