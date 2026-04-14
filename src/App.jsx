import { useEffect, useMemo, useRef, useState } from "react";
import { AccidentWarningOverlay } from "./components/AccidentWarningOverlay";
import { CameraPanel } from "./components/CameraPanel";
import { CatWarningOverlay } from "./components/CatWarningOverlay";
import { DriveScene3D } from "./components/DriveScene3D";
import { MinimalHud } from "./components/MinimalHud";
import { PreDrivePanel } from "./components/PreDrivePanel";
import { QuizOverlay } from "./components/QuizOverlay";
import { ResultOverlay } from "./components/ResultOverlay";
import { useDriveAudio } from "./hooks/useDriveAudio";
import { useDriveGame } from "./hooks/useDriveGame";
import { useMediaDrive } from "./hooks/useMediaDrive";

const MENU_OPTIONS = {
  timeOfDay: ["아침", "낮", "노을", "저녁", "밤", "새벽"],
  location: ["숲길", "바닷길"],
  season: ["봄", "여름", "가을", "겨울"]
};

const MENU_ORDER = ["timeOfDay", "location", "season"];

function App() {
  const shellRef = useRef(null);
  const [settings, setSettings] = useState({
    timeOfDay: "밤",
    location: "바닷길",
    season: "겨울"
  });
  const [activeMenu, setActiveMenu] = useState("timeOfDay");

  const game = useDriveGame(settings);
  const audio = useDriveAudio({ phase: game.phase, drive: game.drive });

  const triggerClick = () => {
    audio.unlock();
    audio.playButtonClick();
  };

  const cycleOption = (direction) => {
    if (!["setup", "driving"].includes(game.phase)) return;
    triggerClick();
    setSettings((current) => {
      const options = MENU_OPTIONS[activeMenu];
      const currentIndex = options.indexOf(current[activeMenu]);
      const nextIndex =
        direction === "next"
          ? (currentIndex + 1) % options.length
          : (currentIndex - 1 + options.length) % options.length;

      return {
        ...current,
        [activeMenu]: options[nextIndex]
      };
    });
  };

  const shiftHorizontal = (direction) => {
    if (game.phase === "quiz") {
      triggerClick();
      game.selectQuizChoice(direction === "left" ? "O" : "X");
      return;
    }

    if (!["setup", "driving"].includes(game.phase)) return;
    triggerClick();
    const currentIndex = MENU_ORDER.indexOf(activeMenu);
    const nextIndex =
      direction === "right"
        ? (currentIndex + 1) % MENU_ORDER.length
        : (currentIndex - 1 + MENU_ORDER.length) % MENU_ORDER.length;
    setActiveMenu(MENU_ORDER[nextIndex]);
  };

  const handleBang = async () => {
    triggerClick();
    if (game.phase === "setup") {
      await game.startRun(async () => {
        try {
          if (shellRef.current?.requestFullscreen) {
            await shellRef.current.requestFullscreen();
          }
        } catch {
          return;
        }
      });
      return;
    }

    if (game.phase === "results") {
      game.openQuiz();
      return;
    }

    if (game.phase === "quiz") {
      game.confirmQuizChoice();
      return;
    }

    if (game.phase === "driving") {
      return;
    }

    if (game.phase === "complete") {
      game.resetExperience();
    }
  };

  const media = useMediaDrive({
    onMenuCycle: cycleOption,
    onMenuHorizontal: shiftHorizontal,
    onBang: handleBang
  });

  useEffect(() => {
    game.setVisionInput(media.driveInput);
  }, [game, media.driveInput]);

  const statusLabel = useMemo(() => {
    if (!media.isCameraReady) return "CAM OFF";
    if (media.gestureState.boostActive) return "BOOST";
    if (game.drive.brakeHold) return "BRAKE";
    if (media.driveInput.braking) return "BRAKE";
    if (media.driveInput.accelerating) return "DRIVE";
    return "READY";
  }, [
    game.drive.brakeHold,
    media.driveInput.accelerating,
    media.driveInput.braking,
    media.gestureState.boostActive,
    media.isCameraReady
  ]);

  return (
    <div
      ref={shellRef}
      className={`app-shell phase-${game.phase} ${game.drive.boostActive ? "boost-on" : ""}`}
    >
      <DriveScene3D
        settings={settings}
        drive={game.drive}
        phase={game.phase}
        statusLabel={statusLabel}
      />

      {game.phase === "setup" ? (
        <div className="setup-overlay">
          <PreDrivePanel
            settings={settings}
            options={MENU_OPTIONS}
            activeMenu={activeMenu}
            onSelectMenu={(key) => {
              triggerClick();
              setActiveMenu(key);
            }}
            onChangeSetting={(key, value) => {
              triggerClick();
              setSettings((current) => ({ ...current, [key]: value }));
            }}
            onStart={() => handleBang()}
            gestureState={media.gestureState}
          />
        </div>
      ) : null}

      <div className={`camera-floating ${game.phase === "setup" ? "setup" : "driving"}`}>
        <CameraPanel
          videoRef={media.videoRef}
          overlayRef={media.overlayRef}
          onStartCamera={() => {
            triggerClick();
            media.startCamera();
          }}
          onStopCamera={() => {
            triggerClick();
            media.stopCamera();
          }}
          isCameraReady={media.isCameraReady}
          error={media.error}
          gestureState={media.gestureState}
          compact={game.phase !== "setup"}
        />
      </div>

      {game.phase === "driving" ? (
        <MinimalHud
          drive={game.drive}
          score={game.score}
          signalState={game.currentSignal?.color || "NONE"}
          signalRequiredAction={game.currentSignal?.requiredAction || "hold"}
          timeLeft={game.timeLeft}
          boostCharge={media.gestureState.boostCharge}
          location={settings.location}
          season={settings.season}
          activeMenu={activeMenu}
          activeValue={settings[activeMenu]}
          brakeHold={game.drive.brakeHold}
        />
      ) : null}

      {game.phase === "driving" && game.catWarning ? (
        <CatWarningOverlay warning={game.catWarning} />
      ) : null}

      {game.phase === "driving" && game.accidentWarning ? (
        <AccidentWarningOverlay warning={game.accidentWarning} />
      ) : null}

      {game.phase === "results" ? (
        <ResultOverlay
          summary={game.summary}
          onNext={() => {
            triggerClick();
            game.openQuiz();
          }}
        />
      ) : null}

      {game.phase === "quiz" || game.phase === "complete" ? (
        <QuizOverlay
          quiz={game.quiz}
          phase={game.phase}
          onSelect={(choice) => {
            triggerClick();
            game.selectQuizChoice(choice);
          }}
          onConfirm={() => {
            triggerClick();
            game.confirmQuizChoice();
          }}
          onRestart={() => {
            triggerClick();
            game.resetExperience();
          }}
        />
      ) : null}
    </div>
  );
}

export default App;
