import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../../../../core/api/apiClient';
import Alert from '../../../../shared/components/Alert.jsx';
import EmptyState from '../../../../shared/components/EmptyState.jsx';
import Loading from '../../../../shared/components/Loading.jsx';
import { formatDateTime } from '../../../../shared/utils/format.js';
import { listResumes } from '../../resume-builder/services/resumeService';
import JobDescription from '../components/JobDescription/JobDescription.jsx';
import ResumeUpload from '../components/ResumeUpload/ResumeUpload.jsx';
import { checkResume, checkUpload, deleteReport, listReports } from '../services/atsService';
import { MIN_JD_LENGTH, SOURCE_LABEL, scoreStatus } from '../utils/atsLabels';

export default function ATSChecker() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const presetResumeId = params.get('resumeId') ?? '';

  const [mode, setMode] = useState(presetResumeId ? 'builder' : 'upload');
  const [upload, setUpload] = useState(null);
  const [resumes, setResumes] = useState(null);
  const [resumeId, setResumeId] = useState(presetResumeId);
  const [jd, setJd] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [reports, setReports] = useState(null);
  const [historyError, setHistoryError] = useState('');

  const loadHistory = useCallback(async () => {
    setHistoryError('');
    try { setReports(await listReports()); }
    catch (err) { setHistoryError(getErrorMessage(err, 'Could not load previous reports.')); setReports([]); }
  }, []);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  useEffect(() => {
    if (mode !== 'builder' || resumes) return;
    listResumes().then(setResumes).catch((err) => { setError(getErrorMessage(err, 'Could not load your resumes.')); setResumes([]); });
  }, [mode, resumes]);

  const jdOk = jd.trim().length >= MIN_JD_LENGTH;
  const sourceOk = mode === 'upload' ? !!upload : !!resumeId;

  const run = async () => {
    setError('');
    setBusy(true);
    try {
      const report = mode === 'upload' ? await checkUpload(upload.fileId, jd.trim()) : await checkResume(resumeId, jd.trim());
      navigate(`/ats/report/${report.id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'The ATS check failed.'));
      setBusy(false);
    }
  };

  const remove = async (r) => {
    if (!window.confirm('Delete this report?')) return;
    try { await deleteReport(r.id); loadHistory(); }
    catch (err) { setHistoryError(getErrorMessage(err, 'Could not delete the report.')); }
  };

  return (
    <div>
      <div className="page-head"><h1>ATS checker</h1></div>

      <div className="card">
        <div className="tabs">
          <button className={`tab ${mode === 'upload' ? 'active' : ''}`} onClick={() => setMode('upload')}>Upload a resume</button>
          <button className={`tab ${mode === 'builder' ? 'active' : ''}`} onClick={() => setMode('builder')}>Use a resume I built</button>
        </div>

        {mode === 'upload' && <ResumeUpload onUploaded={setUpload} onCleared={() => setUpload(null)} />}

        {mode === 'builder' && (
          <div>
            {resumes === null && <Loading label="Loading your resumes…" />}
            {resumes?.length === 0 && <EmptyState title="You have no resumes yet" action={<Link className="btn" to="/resume/create">Create a resume</Link>}>Build one first, or upload an existing file.</EmptyState>}
            {resumes?.length > 0 && (
              <label className="field">
                <span>Resume *</span>
                <select className="input" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
                  <option value="">Select a resume…</option>
                  {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
                </select>
              </label>
            )}
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          <JobDescription value={jd} onChange={setJd} />
        </div>

        <Alert type="error">{error}</Alert>
        <button className="btn btn-primary" disabled={!sourceOk || !jdOk || busy} onClick={run}>
          {busy ? 'Analysing…' : 'Run ATS check'}
        </button>
        {!busy && (!sourceOk || !jdOk) && (
          <span className="muted small" style={{ marginLeft: 10 }}>
            {!sourceOk ? (mode === 'upload' ? 'Upload a resume first.' : 'Select a resume.') : `Paste at least ${MIN_JD_LENGTH} characters of the job description.`}
          </span>
        )}
      </div>

      <h2>Previous reports</h2>
      <Alert type="error">{historyError}</Alert>
      {reports === null && <Loading label="Loading previous reports…" />}
      {reports?.length === 0 && !historyError && <EmptyState title="No reports yet">Run your first ATS check above and it will appear here.</EmptyState>}
      {reports?.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Score</th><th>Resume</th><th>Job description</th><th>Date</th><th /></tr></thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td><span className={`badge badge-${scoreStatus(r.score)}`}>{r.score} / 100</span></td>
                  <td>{r.sourceName}<div className="muted small">{SOURCE_LABEL[r.sourceType] ?? r.sourceType}{r.resumeVersion ? ` · v${r.resumeVersion}` : ''}</div></td>
                  <td className="muted small">{r.jobDescriptionPreview}{r.jobDescriptionPreview?.length >= 140 ? '…' : ''}</td>
                  <td>{formatDateTime(r.createdAt)}</td>
                  <td><div className="row" style={{ justifyContent: 'flex-end' }}>
                    <Link className="btn btn-sm" to={`/ats/report/${r.id}`}>View</Link>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(r)}>Delete</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
