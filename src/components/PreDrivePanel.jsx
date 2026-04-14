const LABELS = {
  timeOfDay: "시간대",
  location: "장소",
  season: "계절"
};

export function PreDrivePanel({
  settings,
  options,
  activeMenu,
  onSelectMenu,
  onChangeSetting,
  onStart,
  gestureState
}) {
  return (
    <section className="glass-panel setup-panel">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Cinematic Scenic Drive</p>
          <h1>Neon Drive Simulator</h1>
        </div>
        <button type="button" className="primary-button launch-button" onClick={onStart}>
          주행 시작
        </button>
      </div>

      <div className="setup-summary compact">
        <div>
          <span>메뉴 이동</span>
          <strong>총모양 좌우 스와이프</strong>
        </div>
        <div className="hide-mobile">
          <span>옵션 변경</span>
          <strong>총모양 위아래 스와이프</strong>
        </div>
        <div className="hide-mobile">
          <span>플레이 모드</span>
          <strong>20초 타임어택</strong>
        </div>
      </div>

      <div className="menu-carousel">
        {Object.entries(options).map(([key, values]) => (
          <article
            key={key}
            className={`menu-panel ${activeMenu === key ? "active" : ""}`}
            onClick={() => onSelectMenu(key)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                onSelectMenu(key);
              }
            }}
          >
            <header>
              <span>{LABELS[key]}</span>
              <strong>{settings[key]}</strong>
            </header>
            <div className="menu-track">
              {values.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`choice-chip ${settings[key] === value ? "selected" : ""}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onChangeSetting(key, value);
                    onSelectMenu(key);
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div className="gesture-ribbon compact">
        <div>
          <span>현재 제스처</span>
          <strong>{gestureState.primaryGestureLabel}</strong>
        </div>
        <div>
          <span>조향</span>
          <strong>{Math.round(gestureState.steering * 100)}%</strong>
        </div>
        <div>
          <span>시점</span>
          <strong>
            Y {Math.round(gestureState.headYaw * 100)} / P {Math.round(gestureState.headPitch * 100)}
          </strong>
        </div>
      </div>
    </section>
  );
}
