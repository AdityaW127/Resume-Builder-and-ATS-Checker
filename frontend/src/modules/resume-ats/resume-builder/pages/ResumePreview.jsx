import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getBlobErrorMessage, getErrorMessage } from '../../../../core/api/apiClient';
import Alert from '../../../../shared/components/Alert.jsx';
import Loading from '../../../../shared/components/Loading.jsx';
import { downloadBlob } from '../../../../shared/utils/format.js';
import { TEMPLATES, getTemplate } from '../../templates/templateRegistry.js';
import * as api from '../services/resumeService';

export default function ResumePreview() {
  const { id } = useParams();
  const [resume, setResume] = useState(null);
  const [templateId, setTemplateId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    api
      .getResume(id)
      .then((r) => { setResume(r); setTemplateId(r.templateId); })
      .catch((err) => setError(getErrorMessage(err, 'Could not load this resume.')));
  }, [id]);

  if (error && !resume) return <div><Alert type="error">{error}</Alert><Link className="btn" to="/resume">Back to my resumes</Link></div>;
  if (!resume) return <Loading label="Loading preview…" />;

  const Template = getTemplate(templateId).component;

  const exportPdf = async () => {
    setError(''); setNotice(''); setBusy('export');
    try {
      const blob = await api.exportResume(id, templateId);
      downloadBlob(blob, `${resume.title.replace(/[^a-z0-9]+/gi, '-') || 'resume'}.pdf`);
      setNotice('PDF exported.');
    } catch (err) {
      setError(await getBlobErrorMessage(err, 'Export failed.'));
    } finally { setBusy(''); }
  };

  const applyTemplate = async () => {
    setError(''); setNotice(''); setBusy('apply');
    try {
      await api.updateResume(id, { templateId });
      setResume({ ...resume, templateId });
      setNotice('Template saved for this resume.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the template.'));
    } finally { setBusy(''); }
  };

  return (
    <div>
      <div className="page-head">
        <h1>{resume.title}</h1>
        <div className="row">
          <Link className="btn" to={`/resume/${id}/edit`}>Edit</Link>
          <Link className="btn" to={`/ats?resumeId=${id}`}>ATS check</Link>
          <button className="btn btn-primary" onClick={exportPdf} disabled={busy === 'export'}>{busy === 'export' ? 'Exporting…' : 'Export PDF'}</button>
        </div>
      </div>
      <Alert type="error">{error}</Alert>
      <Alert type="success">{notice}</Alert>

      <div className="card row">
        <label className="row">
          <span className="muted">Template</span>
          <select className="input" style={{ width: 'auto' }} value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
            {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        {templateId !== resume.templateId && (
          <button className="btn btn-sm" onClick={applyTemplate} disabled={busy === 'apply'}>Use this template for the resume</button>
        )}
        <span className="muted small">The on-screen preview approximates the PDF; export for the exact result.</span>
      </div>

      <Template resume={resume} />
    </div>
  );
}
