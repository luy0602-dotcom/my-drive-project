export function CameraPanel({
  videoRef,
  overlayRef,
  onStartCamera,
  onStopCamera,
  isCameraReady,
  error,
  gestureState,
  compact = false
}) {
  return (
    <section className={`glass-panel camera-panel ${compact ? "compact" : ""}`}>
      <div className="panel-head">
        <div>
          <p className="eyebrow">Media Input</p>
          <h2>웹캠 트래킹</h2>
        </div>
        <div className={`status-chip ${isCameraReady ? "ready" : ""}`}>
          {isCameraReady ? "TRACKING" : "IDLE"}
        </div>
      </div>

      <div className="camera-stage">
        <video ref={videoRef} className="camera-video" autoPlay muted playsInline />
        <canvas ref={overlayRef} className="camera-overlay" />
      </div>

      {!compact ? (
        <div className="button-row">
          <button type="button" className="primary-button" onClick={onStartCamera}>
            카메라 시작
          </button>
          <button type="button" className="secondary-button" onClick={onStopCamera}>
            종료
          </button>
        </div>
      ) : null}

      <div className="telemetry-grid">
        <div>
          <span>Gesture</span>
          <strong>{gestureState.primaryGestureLabel}</strong>
        </div>
        <div>
          <span>Boost</span>
          <strong>{Math.round(gestureState.boostCharge * 100)}%</strong>
        </div>
        <div>
          <span>Head</span>
          <strong>
            {gestureState.headYaw.toFixed(2)} / {gestureState.headPitch.toFixed(2)}
          </strong>
        </div>
      </div>

      {error ? <p className="error-text">{error}</p> : null}
    </section>
  );
}
