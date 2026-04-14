export function CatWarningOverlay({ warning }) {
  if (!warning) return null;

  return (
    <section className="glass-panel cat-warning-overlay">
      <div className="cat-warning-visual">
        <div className="cat-sign">
          <div className="cat-sign-inner">
            <div className="cat-icon-group">
              <div className="cat-icon cat-mother">
                <span className="cat-ear left" />
                <span className="cat-ear right" />
                <span className="cat-body" />
              </div>
              <div className="cat-icon cat-kitten kitten-left">
                <span className="cat-ear left" />
                <span className="cat-ear right" />
                <span className="cat-body" />
              </div>
              <div className="cat-icon cat-kitten kitten-right">
                <span className="cat-ear left" />
                <span className="cat-ear right" />
                <span className="cat-body" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="cat-warning-copy">
        <p className="eyebrow">CAT ZONE</p>
        <h2>{warning.title}</h2>
        <p>{warning.description}</p>
      </div>
    </section>
  );
}
