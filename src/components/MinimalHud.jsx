export function MinimalHud({
  drive,
  score,
  signalState,
  signalRequiredAction,
  timeLeft,
  boostCharge,
  location,
  season,
  activeMenu,
  activeValue,
  brakeHold
}) {
  const speedRatio = Math.min(1, drive.displaySpeed / 180);
  const dialRotation = -130 + speedRatio * 260;
  const signalGuide =
    signalRequiredAction === "brake"
      ? "손바닥으로 정지"
      : signalRequiredAction === "accelerate"
        ? "주먹으로 가속"
        : "잠시 대기";

  return (
    <div className="minimal-hud">
      <div className="hud-map">
        <div className="map-card">
          <div className="map-header">POSITION</div>
          <div className="map-circle">
            <div className="map-road" />
            <div className="map-road secondary" />
            <div className="map-node node-a" />
            <div className="map-node node-b" />
            <div className="map-car" />
          </div>
          <div className="map-caption">
            <strong>{location}</strong>
            <span>{season}</span>
          </div>
        </div>
      </div>

      <div className="hud-topline">
        <div className={`signal-core signal-${signalState.toLowerCase()} ${brakeHold ? "brake-focus" : ""}`}>
          <span>signal</span>
          <strong>{signalState}</strong>
          <small>{signalGuide}</small>
        </div>
        <div className="hud-stats">
          <div className="hud-tile">
            <span>score</span>
            <strong>{score}</strong>
          </div>
          <div className="hud-tile">
            <span>time</span>
            <strong>{timeLeft}</strong>
          </div>
        </div>
      </div>

      <div className="drive-option-toast">
        <span>{activeMenu === "timeOfDay" ? "시간대" : activeMenu === "location" ? "장소" : "계절"}</span>
        <strong>{activeValue}</strong>
      </div>

      <div className="hud-dial">
        <div className="dial-shell">
          <div className="dial-ring" />
          <div
            className="dial-needle"
            style={{ transform: `translateX(-50%) rotate(${dialRotation}deg)` }}
          />
          <div className="dial-center">
            <div className="speed-number">{drive.displaySpeed}</div>
            <div className="speed-unit">KM/H</div>
            <div className="assist-row">
              <span className="active">ABS</span>
              <span className="active">TCS</span>
            </div>
          </div>
        </div>
        <div className="dial-meta">
          <span>BOOST {Math.round(boostCharge * 100)}%</span>
          <span>{brakeHold ? "BRAKE HOLD" : "STABILITY ON"}</span>
        </div>
      </div>
    </div>
  );
}
