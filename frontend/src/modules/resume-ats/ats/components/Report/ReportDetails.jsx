import { KIND_LABEL } from '../../utils/atsLabels';

const find = (report, key) => report.categories.find((c) => c.category === key);

function Chips({ items, className, empty = 'None' }) {
  if (!items?.length) return <span className="muted small">{empty}</span>;
  const label = (x) => (typeof x === 'string' ? x : `${x.keyword}${x.importance === 'preferred' ? ' (preferred)' : ''}`);
  return <div className="chips">{items.map((x, i) => <span key={i} className={`chip ${className}`}>{label(x)}</span>)}</div>;
}

/** "Where the points went": one row per scoring rule, taken from the backend's breakdown. */
export function BreakdownTable({ breakdown }) {
  if (!breakdown?.length) return null;
  return (
    <div className="table-wrap">
      <table className="table small">
        <thead><tr><th>Check</th><th>Points</th><th>Result</th></tr></thead>
        <tbody>
          {breakdown.map((b, i) => (
            <tr key={i}><td>{b.name}</td><td>{b.earned} / {b.max}</td><td className="muted">{b.note}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KeywordPanel({ report }) {
  const d = find(report, 'keyword_match')?.details;
  if (!d) return null;
  const group = (list, kind) => list.filter((k) => k.kind === kind);
  return (
    <div className="card">
      <h2>Keyword match <span className="muted small">({d.matchPercent}% of {d.totalKeywords} keywords)</span></h2>
      <h3>Matched ({d.matched.length})</h3>
      <Chips items={d.matched} className="chip-ok" empty="No keywords matched." />
      <h3 style={{ marginTop: 14 }}>Missing ({d.missing.length})</h3>
      <Chips items={d.missing} className="chip-miss" empty="Nothing missing." />
      {d.missing.some((k) => k.kind === 'term') && (
        <p className="muted small" style={{ marginTop: 10 }}>
          Missing "{KIND_LABEL.term.toLowerCase()}" keywords are general words the job description repeats ({group(d.missing, 'term').map((k) => k.keyword).join(', ')}). Use them only where they are true for you.
        </p>
      )}
    </div>
  );
}

export function SectionsPanel({ report }) {
  const d = find(report, 'section_completeness')?.details;
  if (!d) return null;
  return (
    <div className="card">
      <h2>Sections</h2>
      <div className="table-wrap">
        <table className="table small">
          <thead><tr><th>Section</th><th>Status</th><th>Points</th><th>Note</th></tr></thead>
          <tbody>
            {d.sections.map((s) => (
              <tr key={s.key}>
                <td>{s.label}</td>
                <td><span className={`badge badge-${s.status}`}>{s.status === 'complete' ? 'detected' : s.status === 'partial' ? 'weak' : 'missing'}</span></td>
                <td>{s.earned} / {s.max}</td>
                <td className="muted">{s.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SkillsPanel({ report }) {
  const d = find(report, 'skills_match')?.details;
  if (!d) return null;
  const preferred = new Set(d.preferredSkills ?? []);
  const mark = (names) => names.map((n) => ({ keyword: n, importance: preferred.has(n) ? 'preferred' : 'required' }));
  return (
    <div className="card">
      <h2>Skills analysis</h2>
      {d.jdSkills.length === 0 ? (
        <p className="muted">The job description names no recognised technical skills, so your listed skills were scored on their own ({d.resumeSkills.length} listed).</p>
      ) : (
        <>
          <h3>In your Skills section</h3>
          <Chips items={mark(d.matched)} className="chip-ok" />
          <h3 style={{ marginTop: 14 }}>Only mentioned elsewhere in the resume</h3>
          <Chips items={mark(d.textOnly)} className="chip-part" />
          <h3 style={{ marginTop: 14 }}>Not found</h3>
          <Chips items={mark(d.missing)} className="chip-miss" empty="Nothing missing." />
          <p className="muted small" style={{ marginTop: 10 }}>Skills the job lists as preferred (nice to have) count half.</p>
        </>
      )}
      <BreakdownTable breakdown={d.breakdown} />
    </div>
  );
}

function Facts({ rows }) {
  return (
    <div className="table-wrap" style={{ marginBottom: 12 }}>
      <table className="table small"><tbody>{rows.map(([k, v]) => <tr key={k}><td style={{ width: '45%' }} className="muted">{k}</td><td>{v}</td></tr>)}</tbody></table>
    </div>
  );
}

export function ExperiencePanel({ report }) {
  const d = find(report, 'experience_quality')?.details;
  if (!d) return null;
  return (
    <div className="card">
      <h2>Experience analysis</h2>
      <Facts rows={[
        ['Entries assessed from', d.usingProjectsFallback ? 'Projects (no work experience found)' : d.includesProjects ? `${d.entryCount} experience entr${d.entryCount === 1 ? 'y' : 'ies'} plus your project bullets` : `${d.entryCount} experience entr${d.entryCount === 1 ? 'y' : 'ies'}`],
        ['Bullet points / sentences', d.itemCount],
        ['With enough detail', d.detailedItems],
        ['Starting with an action verb', d.actionVerbItems],
        ['With numbers / measurable results', d.quantifiedItems],
        ['Total experience found', `${d.totalYears} years (as of ${d.asOf})`],
        ['Required by the job', d.requiredYears ? `${d.requiredYears}+ years` : 'Not stated'],
      ]} />
      <BreakdownTable breakdown={d.breakdown} />
    </div>
  );
}

export function FormattingPanel({ report }) {
  const d = find(report, 'formatting')?.details;
  if (!d) return null;
  return (
    <div className="card">
      <h2>Formatting analysis</h2>
      <Facts rows={[
        ['Word count', d.wordCount],
        ['Pages', d.pageCount ?? `about ${d.estimatedPages}`],
        ['Text readable', d.textExtractable ? 'Yes' : 'No'],
        ['Standard section headings found', d.standardHeadingCount],
        ['Bullet lines', d.bulletCount],
        ['Layout', d.multiColumnSuspected ? 'Possible columns/tables' : 'Single column'],
      ]} />
      <BreakdownTable breakdown={d.breakdown} />
    </div>
  );
}

export function EducationPanel({ report }) {
  const d = find(report, 'education')?.details;
  if (!d) return null;
  return (
    <div className="card">
      <h2>Education analysis</h2>
      <Facts rows={[
        ['Entries', d.entries.length ? d.entries.map((e) => [e.degree, e.institution].filter(Boolean).join(', ')).join(' · ') : 'None found'],
        ['Highest level recognised', d.highestLevel?.label ?? 'Not recognised'],
        ['Level required by the job', d.requiredLevel?.label ?? 'Not stated'],
      ]} />
      <BreakdownTable breakdown={d.breakdown} />
    </div>
  );
}
