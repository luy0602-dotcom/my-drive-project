export function AccidentWarningOverlay({ warning }) {
  if (!warning) return null;

  return (
    <section className="glass-panel cat-warning-overlay accident-warning-overlay">
      <div className="cat-warning-visual accident-warning-visual">
        <div className="accident-sign">
          <div className="accident-car accident-car-left" />
          <div className="accident-impact" />
          <div className="accident-car accident-car-right" />
        </div>
      </div>

      <div className="cat-warning-copy">
        <p className="eyebrow">ACCIDENT ALERT</p>
        <h2>{warning.title}</h2>
        <p>{warning.description}</p>
      </div>
    </section>
  );
}
