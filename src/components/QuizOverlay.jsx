export function QuizOverlay({ quiz, phase, onSelect, onConfirm, onRestart }) {
  const isComplete = phase === "complete";

  return (
    <section className="glass-panel quiz-panel">
      <p className="eyebrow">Safety Quiz</p>
      <h2>{isComplete ? "안전 퀴즈 완료" : "운전 안전 OX 퀴즈"}</h2>

      {isComplete ? (
        <>
          <div className="quiz-score">
            <span>정답 수</span>
            <strong>
              {quiz.correctCount} / {quiz.questions.length}
            </strong>
          </div>
          <button type="button" className="primary-button" onClick={onRestart}>
            다시 체험하기
          </button>
        </>
      ) : (
        <>
          <div className="quiz-question">
            <span>
              Q{quiz.index + 1}. {quiz.current?.text}
            </span>
          </div>

          <div className="ox-row">
            {["O", "X"].map((choice) => (
              <button
                key={choice}
                type="button"
                className={`ox-button ${quiz.selection === choice ? "selected" : ""}`}
                onClick={() => onSelect(choice)}
              >
                {choice}
              </button>
            ))}
          </div>

          <div className="quiz-hint">
            <span>총모양 왼쪽 = O / 오른쪽 = X / 빵야 = 선택</span>
          </div>

          <button type="button" className="primary-button" onClick={onConfirm}>
            선택 확정
          </button>
        </>
      )}
    </section>
  );
}
