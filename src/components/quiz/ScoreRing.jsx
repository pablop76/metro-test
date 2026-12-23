const ScoreRing = ({ percentage, color = "var(--score-ok)", size = 56 }) => (
  <div className="score-ring" style={{ width: size, height: size, fontSize: size * 0.27 }}>
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="26" stroke="var(--track)" strokeWidth="5" fill="none" />
      {percentage > 0 && (
        <circle cx="30" cy="30" r="26" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" pathLength="100" strokeDasharray={`${percentage} 100`} />
      )}
    </svg>
    <span>{percentage}%</span>
  </div>
);

export default ScoreRing;
