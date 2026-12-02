import { MIN_JD_LENGTH } from '../../utils/atsLabels';

export default function JobDescription({ value, onChange }) {
  const len = value.trim().length;
  return (
    <label className="field">
      <span>Job description *</span>
      <textarea className="input" style={{ minHeight: 200 }} value={value} maxLength={20000} placeholder="Paste the full job description, including the requirements section…" onChange={(e) => onChange(e.target.value)} />
      <span className={len > 0 && len < MIN_JD_LENGTH ? 'small' : 'small muted'} style={len > 0 && len < MIN_JD_LENGTH ? { color: 'var(--danger)' } : undefined}>
        {len} characters{len < MIN_JD_LENGTH ? ` (at least ${MIN_JD_LENGTH} needed)` : ''}
      </span>
    </label>
  );
}
