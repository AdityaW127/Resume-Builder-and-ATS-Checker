import { formatMonthYear, formatRange } from '../../../shared/utils/format.js';

const BULLET = /^[\u2022\u25CF\u25AA*\-\u2013]\s+/;

/** Splits a description into bullet lines (same rule the PDF templates use on the backend). */
export function lines(text) {
  return (text ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.replace(BULLET, ''));
}

export function Description({ text }) {
  const items = lines(text);
  if (!items.length) return null;
  if (items.length === 1) return <div>{items[0]}</div>;
  return <ul>{items.map((l, i) => <li key={i}>{l}</li>)}</ul>;
}

export function contactLine(r) {
  return [r.email, r.phone, r.location, r.linkedinUrl, r.githubUrl].filter(Boolean).join('  |  ');
}

/** Renders every section of a resume. `Heading` is supplied by each template so headings can look different. */
export function ResumeBody({ resume: r, Heading }) {
  return (
    <>
      {r.summary?.trim() && (
        <div className="p-section"><Heading>Summary</Heading><div>{r.summary}</div></div>
      )}
      {r.experience?.length > 0 && (
        <div className="p-section">
          <Heading>Experience</Heading>
          {r.experience.map((e) => (
            <div key={e.id} style={{ marginBottom: 8 }}>
              <div className="p-title"><span>{e.position || e.company}</span><span className="p-date">{formatRange(e.startDate, e.endDate, e.isCurrent)}</span></div>
              <div className="p-sub">{[e.position ? e.company : '', e.location].filter(Boolean).join(', ')}</div>
              <Description text={e.description} />
            </div>
          ))}
        </div>
      )}
      {r.projects?.length > 0 && (
        <div className="p-section">
          <Heading>Projects</Heading>
          {r.projects.map((p) => (
            <div key={p.id} style={{ marginBottom: 8 }}>
              <div className="p-title"><span>{p.name}</span><span className="p-date">{p.projectUrl}</span></div>
              {p.technologies && <div className="p-sub">Technologies: {p.technologies}</div>}
              <Description text={p.description} />
            </div>
          ))}
        </div>
      )}
      {r.education?.length > 0 && (
        <div className="p-section">
          <Heading>Education</Heading>
          {r.education.map((e) => (
            <div key={e.id} style={{ marginBottom: 6 }}>
              <div className="p-title"><span>{[e.degree, e.field].filter(Boolean).join(' in ')}</span><span className="p-date">{formatRange(e.startDate, e.endDate)}</span></div>
              <div className="p-sub">{e.institution}</div>
              <Description text={e.description} />
            </div>
          ))}
        </div>
      )}
      {r.skills?.length > 0 && (
        <div className="p-section"><Heading>Skills</Heading><SkillsBlock skills={r.skills} /></div>
      )}
      {r.certifications?.length > 0 && (
        <div className="p-section">
          <Heading>Certifications</Heading>
          {r.certifications.map((c) => (
            <div key={c.id} style={{ marginBottom: 4 }}>
              <div className="p-title"><span>{c.name}</span><span className="p-date">{formatMonthYear(c.issueDate)}</span></div>
              {c.issuer && <div className="p-sub">{c.issuer}</div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

const SKILL_LABEL = { TECHNICAL: 'Technical', SOFT: 'Soft Skills', LANGUAGE: 'Languages', TOOL: 'Tools', OTHER: 'Other' };

function SkillsBlock({ skills }) {
  const groups = {};
  skills.forEach((s) => { (groups[s.skillType || 'TECHNICAL'] ||= []).push(s.skillName); });
  const keys = Object.keys(groups);
  return keys.map((k) => (
    <div key={k}>{keys.length > 1 && <strong>{SKILL_LABEL[k] ?? k}: </strong>}{groups[k].join(', ')}</div>
  ));
}
