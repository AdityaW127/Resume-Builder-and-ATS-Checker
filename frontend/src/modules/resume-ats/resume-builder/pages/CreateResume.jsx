import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../../core/api/apiClient';
import Alert from '../../../../shared/components/Alert.jsx';
import { DEFAULT_TEMPLATE_ID, TEMPLATES } from '../../templates/templateRegistry.js';
import * as api from '../services/resumeService';

export default function CreateResume() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [templateId, setTemplateId] = useState(DEFAULT_TEMPLATE_ID);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) return setError('Give your resume a title.');
    setBusy(true);
    try {
      const resume = await api.createResume({ title: title.trim(), templateId });
      navigate(`/resume/${resume.id}/edit`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create the resume.'));
      setBusy(false);
    }
  };

  return (
    <form className="card" style={{ maxWidth: 560 }} onSubmit={submit}>
      <h1>New resume</h1>
      <Alert type="error">{error}</Alert>
      <label className="field">
        <span>Resume title *</span>
        <input className="input" autoFocus value={title} maxLength={150} placeholder="e.g. Backend Developer – 2026" onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="field">
        <span>Template</span>
        {TEMPLATES.map((t) => (
          <label className="check" key={t.id}>
            <input type="radio" name="template" checked={templateId === t.id} onChange={() => setTemplateId(t.id)} />
            <span><strong>{t.name}</strong> <span className="muted">– {t.description}</span></span>
          </label>
        ))}
      </div>
      <div className="row">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create and continue'}</button>
        <Link className="btn" to="/resume">Cancel</Link>
      </div>
    </form>
  );
}
