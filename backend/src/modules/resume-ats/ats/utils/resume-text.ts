import { ResumeData } from '../../resume/resume-data';
import { HeadingKey } from '../ats.types';
import { stripBullet, wordCount } from './text';

/** Flattens a structured (builder) resume into plain text so it can be keyword-matched like an upload. */
export function buildResumeText(data: ResumeData): string {
  const p = data.personal;
  const lines: (string | null | undefined)[] = [p.fullName, p.email, p.phone, p.location, p.linkedinUrl, p.githubUrl, p.summary];
  for (const e of data.education) lines.push(e.degree, e.field, e.institution, e.description);
  for (const e of data.experience) lines.push(e.position, e.company, e.location, e.description);
  for (const pr of data.projects) lines.push(pr.name, pr.technologies, pr.description);
  if (data.skills.length) lines.push(data.skills.map((s) => s.skillName).join(', '));
  for (const c of data.certifications) lines.push(c.name, c.issuer);
  return lines.filter((l): l is string => !!l && l.trim().length > 0).join('\n');
}

/** Which standard sections a builder resume actually has content in. */
export function builderHeadings(data: ResumeData): HeadingKey[] {
  const out: HeadingKey[] = [];
  if (data.personal.summary?.trim()) out.push('summary');
  if (data.education.length) out.push('education');
  if (data.experience.length) out.push('experience');
  if (data.projects.length) out.push('projects');
  if (data.skills.length) out.push('skills');
  if (data.certifications.length) out.push('certifications');
  return out;
}

/** Splits a description into individual bullet-like items (one per line, or per sentence for a single long paragraph). */
export function descriptionItems(desc?: string | null): string[] {
  const lines = (desc ?? '').split(/\r?\n/).map(stripBullet).filter(Boolean);
  const items: string[] = [];
  for (const l of lines) {
    if (lines.length === 1 && l.length > 160) items.push(...l.split(/(?<=[.!?])\s+/));
    else items.push(l);
  }
  return items.map((s) => s.trim()).filter((s) => wordCount(s) >= 3);
}
