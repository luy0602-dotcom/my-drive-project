import { useCallback, useEffect, useRef } from "react";

function createNoiseBuffer(context, durationSeconds = 1.2) {
  const length = Math.floor(context.sampleRate * durationSeconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    data[index] = (Math.random() * 2 - 1) * 0.35;
  }
  return buffer;
}

export function useDriveAudio({ phase, drive }) {
  const audioRef = useRef({
    initialized: false,
    context: null,
    master: null,
    idleOsc: null,
    idleGain: null,
    driveOsc: null,
    driveGain: null,
    brakeSource: null,
    brakeGain: null,
    brakeFilter: null
  });

  const initializeAudio = useCallback(async () => {
    if (typeof window === "undefined") return null;

    if (audioRef.current.initialized && audioRef.current.context) {
      if (audioRef.current.context.state === "suspended") {
        try {
          await audioRef.current.context.resume();
        } catch {}
      }
      return audioRef.current;
    }

    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;

    const context = new AudioContextCtor();
    try {
      await context.resume();
    } catch {}

    const master = context.createGain();
    master.gain.value = 0.58;
    master.connect(context.destination);

    const idleOsc = context.createOscillator();
    idleOsc.type = "sawtooth";
    idleOsc.frequency.value = 58;
    const idleGain = context.createGain();
    idleGain.gain.value = 0.0001;
    idleOsc.connect(idleGain);
    idleGain.connect(master);

    const driveOsc = context.createOscillator();
    driveOsc.type = "triangle";
    driveOsc.frequency.value = 84;
    const driveGain = context.createGain();
    driveGain.gain.value = 0.0001;
    driveOsc.connect(driveGain);
    driveGain.connect(master);

    const brakeSource = context.createBufferSource();
    brakeSource.buffer = createNoiseBuffer(context);
    brakeSource.loop = true;
    const brakeFilter = context.createBiquadFilter();
    brakeFilter.type = "bandpass";
    brakeFilter.frequency.value = 1280;
    brakeFilter.Q.value = 0.9;
    const brakeGain = context.createGain();
    brakeGain.gain.value = 0.0001;
    brakeSource.connect(brakeFilter);
    brakeFilter.connect(brakeGain);
    brakeGain.connect(master);

    idleOsc.start();
    driveOsc.start();
    brakeSource.start();

    audioRef.current = {
      initialized: true,
      context,
      master,
      idleOsc,
      idleGain,
      driveOsc,
      driveGain,
      brakeSource,
      brakeGain,
      brakeFilter
    };

    return audioRef.current;
  }, []);

  const unlock = useCallback(() => {
    initializeAudio().catch(() => {});
  }, [initializeAudio]);

  const playButtonClick = useCallback(() => {
    initializeAudio()
      .then((audio) => {
        if (!audio?.context) return;
        const { context, master } = audio;
        const now = context.currentTime;
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.24, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now);
        osc.stop(now + 0.16);
      })
      .catch(() => {});
  }, [initializeAudio]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio.initialized || !audio.context) return undefined;

    const { context, idleOsc, idleGain, driveOsc, driveGain, brakeGain, brakeFilter } = audio;
    const now = context.currentTime;
    const speed = drive?.displaySpeed || 0;
    const boost = Boolean(drive?.boostActive);
    const braking = Boolean(drive?.brakeHold);

    let idleLevel = 0.0001;
    let driveLevel = 0.0001;

    if (phase === "setup") {
      idleLevel = 0.11;
      driveLevel = 0.04;
    } else if (phase === "driving") {
      idleLevel = 0.06 + Math.min(0.07, speed / 3800);
      driveLevel = 0.1 + Math.min(0.24, speed / 520);
    }

    idleOsc.frequency.cancelScheduledValues(now);
    idleOsc.frequency.linearRampToValueAtTime(
      phase === "setup" ? 56 : 62 + speed * 0.24 + (boost ? 16 : 0),
      now + 0.12
    );
    driveOsc.frequency.cancelScheduledValues(now);
    driveOsc.frequency.linearRampToValueAtTime(
      phase === "setup" ? 82 : 96 + speed * 0.58 + (boost ? 42 : 0),
      now + 0.12
    );

    idleGain.gain.cancelScheduledValues(now);
    idleGain.gain.linearRampToValueAtTime(idleLevel, now + 0.08);
    driveGain.gain.cancelScheduledValues(now);
    driveGain.gain.linearRampToValueAtTime(driveLevel, now + 0.08);

    brakeFilter.frequency.cancelScheduledValues(now);
    brakeFilter.frequency.linearRampToValueAtTime(1000 + speed * 12, now + 0.06);
    brakeGain.gain.cancelScheduledValues(now);
    brakeGain.gain.linearRampToValueAtTime(
      phase === "driving" && braking ? 0.14 : 0.0001,
      now + 0.04
    );

    return undefined;
  }, [drive?.boostActive, drive?.brakeHold, drive?.displaySpeed, phase]);

  useEffect(() => {
    const handleUnlock = () => {
      initializeAudio().catch(() => {});
    };

    window.addEventListener("pointerdown", handleUnlock, { passive: true });
    window.addEventListener("keydown", handleUnlock);
    window.addEventListener("touchstart", handleUnlock, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", handleUnlock);
      window.removeEventListener("keydown", handleUnlock);
      window.removeEventListener("touchstart", handleUnlock);
    };
  }, [initializeAudio]);

  useEffect(
    () => () => {
      const audio = audioRef.current;
      if (!audio.context) return;
      try {
        audio.idleOsc?.stop();
        audio.driveOsc?.stop();
        audio.brakeSource?.stop();
      } catch {}
      audio.context.close().catch(() => {});
    },
    []
  );

  return {
    unlock,
    playButtonClick
  };
}
