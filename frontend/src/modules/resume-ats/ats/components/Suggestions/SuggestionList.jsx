import { SEVERITY_LABEL } from '../../utils/atsLabels';

const CATEGORY_LABEL = {
  keyword_match: 'Keywords', section_completeness: 'Sections', skills_match: 'Skills',
  experience_quality: 'Experience', formatting: 'Formatting', education: 'Education',
};

export default function SuggestionList({ suggestions }) {
  return (
    <div className="card">
      <h2>Suggestions</h2>
      {suggestions.length === 0 && <p className="muted">No suggestions – nothing needs attention.</p>}
      {suggestions.map((s, i) => (
        <div key={i} className={`sugg sugg-${s.severity}`}>
          <span className="badge" style={{ marginRight: 8 }}>{SEVERITY_LABEL[s.severity] ?? s.severity}</span>
          <span className="muted small">{CATEGORY_LABEL[s.category] ?? s.category}</span>
          <div>{s.message}</div>
        </div>
      ))}
    </div>
  );
}
