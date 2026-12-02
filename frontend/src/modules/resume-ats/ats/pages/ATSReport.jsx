import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getErrorMessage } from '../../../../core/api/apiClient';
import Alert from '../../../../shared/components/Alert.jsx';
import EmptyState from '../../../../shared/components/EmptyState.jsx';
import Loading from '../../../../shared/components/Loading.jsx';
import CategoryBreakdown from '../components/Score/CategoryBreakdown.jsx';
import ScoreSummary from '../components/Score/ScoreSummary.jsx';
import SuggestionList from '../components/Suggestions/SuggestionList.jsx';
import { EducationPanel, ExperiencePanel, FormattingPanel, KeywordPanel, SectionsPanel, SkillsPanel } from '../components/Report/ReportDetails.jsx';
import useAtsReport from '../hooks/useAtsReport';
import { deleteReport } from '../services/atsService';

export default function ATSReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { report, status, error } = useAtsReport(id);
  const [actionError, setActionError] = useState('');

  if (status === 'loading') return <Loading label="Loading report…" />;
  if (status === 'notfound') {
    return <EmptyState title="Report not found" action={<Link className="btn" to="/ats">Back to ATS checker</Link>}>It may have been deleted, or it does not belong to your account.</EmptyState>;
  }
  if (status === 'error') return <div><Alert type="error">{error}</Alert><Link className="btn" to="/ats">Back to ATS checker</Link></div>;

  const remove = async () => {
    if (!window.confirm('Delete this report?')) return;
    try { await deleteReport(id); navigate('/ats', { replace: true }); }
    catch (err) { setActionError(getErrorMessage(err, 'Could not delete the report.')); }
  };

  return (
    <div>
      <div className="page-head">
        <h1>ATS report</h1>
        <div className="row">
          <Link className="btn" to={report.resumeId ? `/ats?resumeId=${report.resumeId}` : '/ats'}>Run another check</Link>
          {report.resumeId && <Link className="btn" to={`/resume/${report.resumeId}/edit`}>Edit resume</Link>}
          <button className="btn btn-danger" onClick={remove}>Delete</button>
        </div>
      </div>
      <Alert type="error">{actionError}</Alert>

      <ScoreSummary report={report} />
      <CategoryBreakdown categories={report.categories} />
      <SuggestionList suggestions={report.suggestions} />
      <KeywordPanel report={report} />
      <SectionsPanel report={report} />
      <SkillsPanel report={report} />
      <ExperiencePanel report={report} />
      <FormattingPanel report={report} />
      <EducationPanel report={report} />

      <details className="card">
        <summary>Job description used</summary>
        <p className="muted" style={{ whiteSpace: 'pre-wrap', marginTop: 10 }}>{report.jobDescription}</p>
      </details>
    </div>
  );
}
