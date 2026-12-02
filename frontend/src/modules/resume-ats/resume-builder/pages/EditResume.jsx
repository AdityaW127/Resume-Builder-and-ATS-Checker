import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getErrorMessage } from '../../../../core/api/apiClient';
import Alert from '../../../../shared/components/Alert.jsx';
import Loading from '../../../../shared/components/Loading.jsx';
import { formatDateTime } from '../../../../shared/utils/format.js';
import { TEMPLATES } from '../../templates/templateRegistry.js';
import Certifications from '../components/Certifications/Certifications.jsx';
import Education from '../components/Education/Education.jsx';
import Experience from '../components/Experience/Experience.jsx';
import PersonalInfo from '../components/PersonalInfo/PersonalInfo.jsx';
import Projects from '../components/Projects/Projects.jsx';
import Skills from '../components/Skills/Skills.jsx';
import useResumeEditor from '../hooks/useResumeEditor';
import * as api from '../services/resumeService';

const TABS = [
  ['personal', 'Personal info'],
  ['education', 'Education'],
  ['experience', 'Experience'],
  ['projects', 'Projects'],
  ['skills', 'Skills'],
  ['certifications', 'Certifications'],
  ['template', 'Template'],
  ['versions', 'Versions'],
];

export default function EditResume() {
  const { id } = useParams();
  const ed = useResumeEditor(id);
  const [tab, setTab] = useState('personal');
  const [errors, setErrors] = useState([]);
  const [notice, setNotice] = useState('');

  // warn before closing the tab with unsaved edits
  useEffect(() => {
    const handler = (e) => { if (ed.dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [ed.dirty]);

  if (ed.status === 'loading') return <Loading label="Loading resume…" />;
  if (ed.status === 'error') {
    return (
      <div>
        <Alert type="error">{ed.loadError}</Alert>
        <Link className="btn" to="/resume">Back to my resumes</Link>
      </div>
    );
  }

  const { form, resume } = ed;

  const doSave = async () => {
    setErrors([]);
    setNotice('');
    const res = await ed.save();
    if (!res.ok) setErrors(res.errors);
    else setNotice('Saved.');
    return res.ok;
  };

  const saveVersion = async () => {
    if (!(await doSave())) return;
    try {
      const v = await api.createVersion(id);
      await ed.reload();
      setNotice(`Saved as version ${v.versionNumber}.`);
    } catch (err) {
      setErrors([getErrorMessage(err, 'Could not create a version.')]);
    }
  };

  return (
    <div>
      <div className="page-head">
        <h1>Edit resume</h1>
        <div className="row">
          <Link className="btn" to={`/resume/${id}/preview`}>Preview</Link>
          <Link className="btn" to={`/ats?resumeId=${id}`}>ATS check</Link>
        </div>
      </div>

      <label className="field">
        <span>Resume title *</span>
        <input className="input" value={form.title} maxLength={150} onChange={(e) => ed.update({ title: e.target.value })} />
      </label>

      <div className="tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={`tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      <div className="card">
        {tab === 'personal' && <PersonalInfo values={form.personal} onChange={ed.setPersonal} />}
        {tab === 'education' && <Education entries={form.sections.education} onChange={(v) => ed.setSection('education', v)} />}
        {tab === 'experience' && <Experience entries={form.sections.experience} onChange={(v) => ed.setSection('experience', v)} />}
        {tab === 'projects' && <Projects entries={form.sections.projects} onChange={(v) => ed.setSection('projects', v)} />}
        {tab === 'skills' && <Skills entries={form.sections.skills} onChange={(v) => ed.setSection('skills', v)} />}
        {tab === 'certifications' && <Certifications entries={form.sections.certifications} onChange={(v) => ed.setSection('certifications', v)} />}
        {tab === 'template' && (
          <div>
            <h2>Choose a template</h2>
            {TEMPLATES.map((t) => (
              <label className="check" key={t.id}>
                <input type="radio" name="template" checked={form.templateId === t.id} onChange={() => ed.update({ templateId: t.id })} />
                <span><strong>{t.name}</strong> <span className="muted">– {t.description}</span></span>
              </label>
            ))}
            <p className="muted small">Save, then open Preview to see the result.</p>
          </div>
        )}
        {tab === 'versions' && (
          <div>
            <h2>Versions</h2>
            <p className="muted">Use "Save as new version" to mark a milestone (for example before tailoring the resume to a job). ATS reports record the latest version at the time of the check.</p>
            <ul>
              {resume.versions.map((v) => <li key={v.id}>Version {v.versionNumber} – {formatDateTime(v.createdAt)}</li>)}
            </ul>
          </div>
        )}
      </div>

      {errors.length > 0 && <Alert type="error">{errors.length === 1 ? errors[0] : <ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}</Alert>}
      <Alert type="success">{notice}</Alert>

      <div className="savebar">
        <button className="btn btn-primary" onClick={doSave} disabled={ed.saving}>{ed.saving ? 'Saving…' : 'Save'}</button>
        <button className="btn" onClick={saveVersion} disabled={ed.saving}>Save as new version</button>
        <span className="muted small">{ed.dirty ? 'You have unsaved changes.' : 'All changes saved.'}</span>
      </div>
    </div>
  );
}
