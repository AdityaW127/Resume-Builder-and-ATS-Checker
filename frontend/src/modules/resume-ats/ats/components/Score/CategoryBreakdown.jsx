export default function CategoryBreakdown({ categories }) {
  return (
    <div className="card">
      <h2>Score by category</h2>
      {categories.map((c) => (
        <div className="cat-row" key={c.category}>
          <strong>{c.label}</strong>
          <div className={`bar ${c.status}`} role="img" aria-label={`${c.score} of ${c.maxScore}`}><div style={{ width: `${(c.score / c.maxScore) * 100}%` }} /></div>
          <span>{c.score} / {c.maxScore}</span>
          <span className={`badge badge-${c.status}`}>{c.status}</span>
        </div>
      ))}
    </div>
  );
}
