import { useRef, useState } from 'react';
import { getErrorMessage } from '../../../../../core/api/apiClient';
import Alert from '../../../../../shared/components/Alert.jsx';
import { uploadResume } from '../../services/atsService';
import { validateFile } from '../../utils/atsLabels';

/** Picks a PDF/DOCX, uploads it, and reports what the parser understood. Calls onUploaded(result) / onCleared(). */
export default function ResumeUpload({ onUploaded, onCleared }) {
  const inputRef = useRef(null);
  const [state, setState] = useState({ status: 'idle', error: '', result: null }); // idle | uploading | done | error

  const choose = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onCleared?.();
    const problem = validateFile(file);
    if (problem) return setState({ status: 'error', error: problem, result: null });

    setState({ status: 'uploading', error: '', result: null });
    try {
      const result = await uploadResume(file);
      setState({ status: 'done', error: '', result });
      onUploaded(result);
    } catch (err) {
      // 422 = the file itself is the problem (unreadable, wrong type, scanned…)
      setState({ status: 'error', error: getErrorMessage(err, 'Upload failed.'), result: null });
    }
  };

  const reset = () => {
    if (inputRef.current) inputRef.current.value = '';
    setState({ status: 'idle', error: '', result: null });
    onCleared?.();
  };

  const { status, error, result } = state;
  const p = result?.parsed;

  return (
    <div>
      <div className="dropzone">
        <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={choose} disabled={status === 'uploading'} aria-label="Resume file" />
        <p className="muted small" style={{ margin: '8px 0 0' }}>PDF or DOCX, up to 5 MB. Text-based files only (not scans).</p>
      </div>
      {status === 'uploading' && <p className="muted">Uploading and reading your resume…</p>}
      <Alert type="error">{error && <>{error} <button type="button" className="btn btn-sm" onClick={reset}>Try another file</button></>}</Alert>

      {status === 'done' && result && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>{result.fileName}</strong>
            <button type="button" className="btn btn-sm" onClick={reset}>Remove</button>
          </div>
          <p className="muted small">
            {result.fileType.toUpperCase()} · {result.pageCount ? `${result.pageCount} page(s) · ` : ''}{result.wordCount} words
          </p>
          <p className="small"><strong>Detected:</strong> {p.personal.fullName || 'no name'} · {p.personal.email || 'no email'} · {p.education.length} education · {p.experience.length} experience · {p.projects.length} projects · {p.skills.length} skills · {p.certifications.length} certifications</p>
          <div className="chips" style={{ marginBottom: 8 }}>
            {result.headings.map((h) => <span key={h} className="chip chip-ok">{h}</span>)}
          </div>
          {result.warnings.map((w, i) => <Alert key={i} type="warning">{w}</Alert>)}
        </div>
      )}
    </div>
  );
}
