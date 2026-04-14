export function ResultOverlay({ summary, onNext }) {
  return (
    <section className="glass-panel result-panel">
      <p className="eyebrow">Run Complete</p>
      <h2>30초 도로 주행 결과</h2>

      <div className="result-grid">
        <div>
          <span>주행 거리</span>
          <strong>{summary.distance}m</strong>
        </div>
        <div>
          <span>주행 평균속도</span>
          <strong>{summary.averageSpeed}km/h</strong>
        </div>
        <div>
          <span>중앙선 침범</span>
          <strong>{summary.centerLineIncursions}회</strong>
        </div>
        <div>
          <span>가드레일쪽 선 침범</span>
          <strong>{summary.roadsideLineIncursions}회</strong>
        </div>
        <div>
          <span>신호위반</span>
          <strong>{summary.violations}회</strong>
        </div>
        <div>
          <span>교통사고</span>
          <strong>{summary.accidents}회</strong>
        </div>
      </div>

      <button type="button" className="primary-button" onClick={onNext}>
        안전 퀴즈로 이동
      </button>
    </section>
  );
}
