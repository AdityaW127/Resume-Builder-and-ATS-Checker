import { formatDateTime } from '../../../../../shared/utils/format.js';
import { SOURCE_LABEL, scoreLabel, scoreStatus } from '../../utils/atsLabels';

export default function ScoreSummary({ report }) {
  const status = scoreStatus(report.score);
  return (
    <div className="card">
      <div className="score-box">
        <span className={`score-num score-${status}`}>{report.score}</span>
        <span className="muted">/ 100</span>
        <span className={`badge badge-${status}`}>{scoreLabel(report.score)}</span>
      </div>
      <p className="muted small" style={{ margin: '10px 0 0' }}>
        {SOURCE_LABEL[report.sourceType] ?? report.sourceType}: <strong>{report.sourceName}</strong>
        {report.resumeVersion ? ` (version ${report.resumeVersion})` : ''} · {formatDateTime(report.createdAt)}
      </p>
    </div>
  );
}
