import { useEffect, useMemo, useRef, useState } from "react";
import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker
} from "@mediapipe/tasks-vision";
import {
  createDriveInput,
  detectGunActions,
  drawHandOverlay,
  drawPoseOverlay,
  estimateHeadOrientation,
  interpretHands
} from "../lib/gestureInterpreter";

const HAND_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const FACE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export function useMediaDrive({ onMenuCycle, onMenuHorizontal, onBang }) {
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const streamRef = useRef(null);
  const tasksRef = useRef(null);
  const frameRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const memoryRef = useRef({
    center: null,
    primed: false,
    lastVerticalAt: 0,
    lastHorizontalAt: 0,
    lastBangAt: 0,
    fistStartAt: 0
  });

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [error, setError] = useState("");
  const [gestureState, setGestureState] = useState({
    steering: 0,
    accelerating: false,
    braking: false,
    headYaw: 0,
    headPitch: 0,
    primaryGestureLabel: "대기",
    boostCharge: 0,
    boostActive: false
  });

  const driveInput = useMemo(() => createDriveInput(gestureState), [gestureState]);

  const resetGestureState = () => {
    setGestureState({
      steering: 0,
      accelerating: false,
      braking: false,
      headYaw: 0,
      headPitch: 0,
      primaryGestureLabel: "대기",
      boostCharge: 0,
      boostActive: false
    });
  };

  const isVideoFrameReady = (video) =>
    Boolean(
      video &&
      video.readyState >= 2 &&
      Number.isFinite(video.videoWidth) &&
      Number.isFinite(video.videoHeight) &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    );

  const stopCamera = () => {
    window.cancelAnimationFrame(frameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    const canvas = overlayRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    lastVideoTimeRef.current = -1;
    memoryRef.current = {
      center: null,
      primed: false,
      lastVerticalAt: 0,
      lastHorizontalAt: 0,
      lastBangAt: 0,
      fistStartAt: 0
    };
    resetGestureState();
    setIsCameraReady(false);
  };

  const initializeTasks = async () => {
    if (tasksRef.current) return tasksRef.current;
    const resolver = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
    );

    const [handLandmarker, faceLandmarker, poseLandmarker] = await Promise.all([
      HandLandmarker.createFromOptions(resolver, {
        baseOptions: { modelAssetPath: HAND_MODEL_URL },
        runningMode: "VIDEO",
        numHands: 2
      }),
      FaceLandmarker.createFromOptions(resolver, {
        baseOptions: { modelAssetPath: FACE_MODEL_URL },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: false
      }),
      PoseLandmarker.createFromOptions(resolver, {
        baseOptions: { modelAssetPath: POSE_MODEL_URL },
        runningMode: "VIDEO",
        numPoses: 1
      })
    ]);

    tasksRef.current = { handLandmarker, faceLandmarker, poseLandmarker };
    return tasksRef.current;
  };

  const detectFrame = () => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    const tasks = tasksRef.current;
    if (!video || !overlay || !tasks) return;

    if (!isVideoFrameReady(video)) {
      frameRef.current = window.requestAnimationFrame(detectFrame);
      return;
    }

    const now = performance.now();
    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;

      try {
        const handResult = tasks.handLandmarker.detectForVideo(video, now);
        const faceResult = tasks.faceLandmarker.detectForVideo(video, now);
        const poseResult = tasks.poseLandmarker.detectForVideo(video, now);

        const handInterpretation = interpretHands(handResult);
        const head = estimateHeadOrientation(faceResult, poseResult);
        const action = detectGunActions(handInterpretation.gunHand, memoryRef.current, now);

        if (action?.vertical === "up") onMenuCycle?.("next");
        if (action?.vertical === "down") onMenuCycle?.("prev");
        if (action?.horizontal) onMenuHorizontal?.(action.horizontal);
        if (action?.bang) onBang?.();

        let fistStartAt = memoryRef.current.fistStartAt;
        if (handInterpretation.accelerating) {
          if (!fistStartAt) fistStartAt = now;
        } else {
          fistStartAt = 0;
        }
        memoryRef.current.fistStartAt = fistStartAt;
        const boostCharge = fistStartAt ? Math.min(1, (now - fistStartAt) / 2000) : 0;
        const boostActive = boostCharge >= 1;

        setGestureState({
          steering: handInterpretation.steering,
          accelerating: handInterpretation.accelerating,
          braking: handInterpretation.braking,
          headYaw: head.yaw,
          headPitch: head.pitch,
          primaryGestureLabel: handInterpretation.label,
          boostCharge,
          boostActive
        });

        const ratio = window.devicePixelRatio || 1;
        overlay.width = video.videoWidth * ratio;
        overlay.height = video.videoHeight * ratio;
        const ctx = overlay.getContext("2d");
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, video.videoWidth, video.videoHeight);
        drawHandOverlay(ctx, handResult, video.videoWidth, video.videoHeight);
        drawPoseOverlay(ctx, poseResult, video.videoWidth, video.videoHeight);
      } catch (detectError) {
        const message = detectError?.message || "";
        if (message.includes("ROI width") || message.includes("NormalizedRect")) {
          lastVideoTimeRef.current = -1;
          resetGestureState();
        } else {
          setError(message || "MediaPipe 추적 중 오류가 발생했습니다.");
        }
      }
    }

    frameRef.current = window.requestAnimationFrame(detectFrame);
  };

  const startCamera = async () => {
    try {
      setError("");
      stopCamera();
      await initializeTasks();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await new Promise((resolve) => {
          if (isVideoFrameReady(videoRef.current)) {
            resolve();
            return;
          }

          const handleReady = () => {
            if (isVideoFrameReady(videoRef.current)) {
              videoRef.current?.removeEventListener("loadedmetadata", handleReady);
              videoRef.current?.removeEventListener("loadeddata", handleReady);
              resolve();
            }
          };

          videoRef.current.addEventListener("loadedmetadata", handleReady);
          videoRef.current.addEventListener("loadeddata", handleReady);
        });
        await videoRef.current.play();
      }
      setIsCameraReady(true);
      detectFrame();
    } catch (cameraError) {
      setError(
        cameraError?.message ||
          "웹캠 초기화에 실패했습니다. 브라우저 카메라 권한을 확인해주세요."
      );
      stopCamera();
    }
  };

  useEffect(() => () => stopCamera(), []);

  return {
    videoRef,
    overlayRef,
    isCameraReady,
    error,
    startCamera,
    stopCamera,
    gestureState,
    driveInput
  };
}
