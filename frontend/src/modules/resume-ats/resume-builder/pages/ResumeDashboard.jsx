import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../../../core/api/apiClient';
import Alert from '../../../../shared/components/Alert.jsx';
import EmptyState from '../../../../shared/components/EmptyState.jsx';
import Loading from '../../../../shared/components/Loading.jsx';
import { formatDateTime } from '../../../../shared/utils/format.js';
import { getTemplate } from '../../templates/templateRegistry.js';
import * as api from '../services/resumeService';

export default function ResumeDashboard() {
  const [resumes, setResumes] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setResumes(await api.listResumes());
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your resumes.'));
      setResumes([]);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const remove = async (r) => {
    if (!window.confirm(`Delete "${r.title}"? This also removes its versions. This cannot be undone.`)) return;
    try {
      await api.deleteResume(r.id);
      setNotice(`Deleted "${r.title}".`);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete the resume.'));
    }
  };

  return (
    <div>
      <div className="page-head">
        <h1>My resumes</h1>
        <Link className="btn btn-primary" to="/resume/create">+ New resume</Link>
      </div>
      <Alert type="error">{error}</Alert>
      <Alert type="success">{notice}</Alert>

      {resumes === null && <Loading label="Loading your resumes…" />}
      {resumes?.length === 0 && !error && (
        <EmptyState title="No resumes yet" action={<Link className="btn btn-primary" to="/resume/create">Create your first resume</Link>}>
          Build one section by section, preview it, and export it as a PDF.
        </EmptyState>
      )}
      {resumes?.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Title</th><th>Template</th><th>Status</th><th>Last updated</th><th /></tr></thead>
            <tbody>
              {resumes.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/resume/${r.id}/edit`}>{r.title}</Link></td>
                  <td>{getTemplate(r.templateId).name}</td>
                  <td><span className="badge">{r.status}</span></td>
                  <td>{formatDateTime(r.updatedAt)}</td>
                  <td>
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <Link className="btn btn-sm" to={`/resume/${r.id}/edit`}>Edit</Link>
                      <Link className="btn btn-sm" to={`/resume/${r.id}/preview`}>Preview</Link>
                      <Link className="btn btn-sm" to={`/ats?resumeId=${r.id}`}>ATS check</Link>
                      <button className="btn btn-sm btn-danger" onClick={() => remove(r)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
