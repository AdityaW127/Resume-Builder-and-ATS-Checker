import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import {
  CertificationData,
  EducationData,
  ExperienceData,
  ProjectData,
  ResumeData,
  SkillData,
} from '../../resume/resume-data';
import { isActionVerb } from '../data/action-verbs';
import { HeadingKey } from '../ats.types';
import { findSingleYear, isBulletLine, parseDateRange, stripBullet, wordCount } from '../utils/text';
import { DocxParserService } from './docx-parser.service';
import { UploadType } from './file-validator';
import { PdfParserService } from './pdf-parser.service';

export interface ParsedResume {
  data: ResumeData;
  text: string;
  pageCount: number | null;
  headings: HeadingKey[];
  warnings: string[];
  educationText: string; // raw Education section text (fallback for degree detection)
}

// ── heading dictionary ───────────────────────────────────────
const HEADINGS: Record<Exclude<HeadingKey, 'other'>, string[]> = {
  summary: ['summary', 'professional summary', 'career summary', 'executive summary', 'objective', 'career objective', 'profile', 'professional profile', 'about me', 'about'],
  education: ['education', 'educational qualifications', 'educational qualification', 'academic background', 'academics', 'academic qualifications', 'qualifications', 'education and training', 'academic details'],
  experience: ['experience', 'work experience', 'professional experience', 'employment history', 'work history', 'employment', 'internship', 'internships', 'internship experience', 'career history', 'relevant experience', 'industry experience'],
  projects: ['projects', 'academic projects', 'personal projects', 'key projects', 'project experience', 'selected projects', 'project work', 'technical projects'],
  skills: ['skills', 'technical skills', 'core competencies', 'key skills', 'skills and tools', 'technical proficiency', 'technologies', 'tools and technologies', 'areas of expertise', 'skills summary', 'it skills', 'skill set', 'technical skill set'],
  certifications: ['certifications', 'certification', 'certificates', 'licenses and certifications', 'certifications and courses', 'courses', 'training', 'online courses', 'professional certifications', 'courses and certifications'],
};
const OTHER_HEADINGS = ['hobbies', 'interests', 'languages', 'references', 'declaration', 'personal details', 'personal information', 'extracurricular activities', 'extracurricular', 'volunteer experience', 'volunteering', 'publications', 'achievements', 'awards', 'accomplishments', 'awards and achievements', 'positions of responsibility', 'activities'];

const INLINE_HEADING_RE = /^(skills|technical skills|key skills|core competencies|skill set)\s*:\s*(.+)$/i;

function headingKeyOf(line: string): HeadingKey | null {
  const t = line.trim();
  if (!t || t.length > 45) return null;
  const norm = t.replace(/[^A-Za-z&\s]/g, ' ').replace(/&/g, ' and ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!norm || norm.split(' ').length > 5) return null;
  for (const key of Object.keys(HEADINGS) as (keyof typeof HEADINGS)[]) {
    if (HEADINGS[key].includes(norm)) return key;
  }
  return OTHER_HEADINGS.includes(norm) ? 'other' : null;
}

// ── regexes ──────────────────────────────────────────────────
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.|[a-z]{2,3}\.)?linkedin\.com\/[^\s|,;)]+/i;
const GITHUB_RE = /(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|,;)]+/i;
const URL_RE = /(?:https?:\/\/|www\.)[^\s|,;)]+/i;
const LOCATION_RE = /^[A-Z][A-Za-z.\s]+,\s*[A-Z][A-Za-z.\s]+(?:,\s*[A-Za-z.\s]+)?$/;

const GPA_RE = /\b(?:cgpa|gpa|percentage|grade|marks)\b\s*[:\-]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?|\s*%)?/i;
const INSTITUTION_RE = /\b(university|college|institute|school|academy|polytechnic|iit|nit|iiit|vidyalaya|vidyapeeth|vishwavidyalaya)\b/i;
const DEGREE_I = /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?sc\.?|m\.?\s?sc\.?|bca|mca|bba|mba|b\.?\s?com|m\.?\s?com|bachelor(?:'s)?|master(?:'s)?|ph\.?\s?d|doctorate|diploma|associate degree|hsc|ssc|higher secondary|secondary school|high school|12th|10th|intermediate)\b/i;
const DEGREE_CS = /\b(?:B\.?E|M\.?E|B\.?A|M\.?A|B\.?S|M\.?S)\b\.?/;
const isDegree = (s: string) => DEGREE_I.test(s) || DEGREE_CS.test(s);

const TITLE_RE = /\b(engineer|developer|intern|internship|analyst|manager|designer|consultant|lead|architect|administrator|trainee|associate|scientist|tester|qa|programmer|specialist|officer|executive|coordinator|director|head|assistant|technician|researcher|freelancer|trainer|sde)\b/i;
const COMPANY_RE = /\b(inc|ltd|llc|pvt|private|limited|technologies|technology|solutions|systems|labs|corp|corporation|company|consulting|bank|infotech|softech|studios|studio|networks|enterprises|ventures)\b\.?/i;
const SEP_RE = /\s*[|\u2022\u00B7]\s*|\s+[-\u2013\u2014@]\s+|\s+at\s+/i;
const TRIM_EDGE_RE = /^[\s|,\-\u2013\u2014(]+|[\s|,\-\u2013\u2014)]+$/g;


/** Joins wrapped continuation lines onto their bullet so "one bullet = one item", then strips bullet markers. */
function mergeWrapped(lines: string[]): string[] {
  const items: string[] = [];
  let prevTerminal = true;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const text = stripBullet(line);
    if (!text) continue;
    if (isBulletLine(line) || items.length === 0 || (prevTerminal && /^[A-Z0-9]/.test(text))) {
      items.push(text);
    } else {
      items[items.length - 1] += ' ' + text;
    }
    prevTerminal = /[.!?:]$/.test(text);
  }
  return items;
}

@Injectable()
export class ResumeParserService {
  constructor(
    private readonly pdf: PdfParserService,
    private readonly docx: DocxParserService,
  ) {}

  /** File bytes -> text -> structured resume. Parsing failures surface as 422, never a crash. */
  async parseFile(buffer: Buffer, type: UploadType): Promise<ParsedResume> {
    let text: string;
    let pageCount: number | null = null;
    let links: string[] = [];
    if (type === 'pdf') {
      const r = await this.pdf.extract(buffer);
      text = r.text;
      pageCount = r.pageCount;
      links = r.links;
    } else {
      text = (await this.docx.extract(buffer)).text;
    }

    if (text.replace(/\s+/g, '').length < 100) {
      throw new UnprocessableEntityException(
        'No readable text found in this file. If it is a scanned image or a design-tool export, save it as a text-based PDF or DOCX.',
      );
    }
    const parsed = this.parse(text);
    this.applyLinks(parsed, links);
    return { ...parsed, pageCount };
  }

  /** Fills LinkedIn / GitHub / email from PDF link annotations when the visible text only says "LinkedIn" or "GitHub". */
  private applyLinks(parsed: Omit<ParsedResume, 'pageCount'>, links: string[]) {
    const p = parsed.data.personal;
    const shortest = (re: RegExp) => links.filter((l) => re.test(l)).sort((a, b) => a.length - b.length)[0];
    if (!p.linkedinUrl) p.linkedinUrl = shortest(/linkedin\.com/i) ?? null;
    if (!p.githubUrl) p.githubUrl = shortest(/github\.com/i) ?? null;
    if (!p.email) {
      const mail = links.find((l) => /^mailto:/i.test(l));
      if (mail) p.email = mail.replace(/^mailto:/i, '').split('?')[0];
    }
    if (p.email) parsed.warnings = parsed.warnings.filter((w) => w !== 'No email address found.');
  }

  /** Plain text -> structured resume. Deterministic, heuristic, no scoring. */
  parse(rawText: string): Omit<ParsedResume, 'pageCount'> {
    const warnings: string[] = [];
    const lines = rawText
      .replace(/\r/g, '')
      .split('\n')
      .map((l) => l.replace(/[ \t\u00A0]+/g, ' ').trim());

    // 1. split into blocks by heading
    const blocks: { key: HeadingKey | 'header'; lines: string[] }[] = [{ key: 'header', lines: [] }];
    for (const line of lines) {
      const inline = INLINE_HEADING_RE.exec(line);
      if (inline) {
        blocks.push({ key: 'skills', lines: [inline[2]] });
        continue;
      }
      const key = headingKeyOf(line);
      if (key) blocks.push({ key, lines: [] });
      else blocks[blocks.length - 1].lines.push(line);
    }
    const section = (k: HeadingKey) => blocks.filter((b) => b.key === k).flatMap((b) => b.lines);
    const headings = [...new Set(blocks.filter((b) => b.key !== 'header' && b.key !== 'other').map((b) => b.key as HeadingKey))];

    if (headings.length === 0) warnings.push('No standard section headings (Education, Experience, Skills...) were detected.');

    // 2. personal info
    const headerLines = blocks[0].lines.filter(Boolean).slice(0, 15);
    const personal = this.parsePersonal(headerLines, rawText);
    const summary = section('summary').filter(Boolean).join(' ').trim();
    if (summary) personal.summary = summary;
    if (!personal.email) warnings.push('No email address found.');
    if (!personal.phone) warnings.push('No phone number found.');

    // 3. sections
    const data: ResumeData = {
      personal,
      education: this.parseEducation(section('education')),
      experience: this.parseExperience(section('experience')),
      projects: this.parseProjects(section('projects')),
      skills: this.parseSkills(section('skills')),
      certifications: this.parseCertifications(section('certifications')),
    };
    return { data, text: rawText, headings, warnings, educationText: section('education').join('\n') };
  }

  // ── personal ───────────────────────────────────────────────
  private parsePersonal(headerLines: string[], fullText: string) {
    const head = headerLines.join('\n');
    const pick = (re: RegExp) => re.exec(head)?.[0] ?? re.exec(fullText)?.[0] ?? null;

    const email = pick(EMAIL_RE);
    const linkedin = pick(LINKEDIN_RE);
    const github = pick(GITHUB_RE);

    const stripped = head.replace(EMAIL_RE, ' ').replace(URL_RE, ' ');
    let phone: string | null = null;
    for (const m of stripped.matchAll(/\+?\d[\d\s().-]{8,16}\d/g)) {
      const digits = m[0].replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 13) {
        phone = m[0].trim();
        break;
      }
    }
    if (!phone) {
      const rest = fullText.replace(EMAIL_RE, ' ').replace(URL_RE, ' ');
      for (const m of rest.matchAll(/\+\d[\d\s().-]{8,16}\d/g)) {
        const digits = m[0].replace(/\D/g, '');
        if (digits.length >= 10 && digits.length <= 13) {
          phone = m[0].trim();
          break;
        }
      }
    }

    let fullName: string | null = null;
    for (const line of headerLines) {
      const words = line.split(/\s+/);
      if (
        /^[A-Za-z][A-Za-z.'\- ]{1,48}$/.test(line) &&
        words.length >= 1 &&
        words.length <= 5 &&
        !/^(resume|curriculum vitae|cv|biodata)$/i.test(line)
      ) {
        fullName = line;
        break;
      }
    }

    let location: string | null = null;
    for (const line of headerLines) {
      for (const part of line.split(/\s*[|\u2022\u00B7]\s*/)) {
        const p = part.trim();
        if (p && p !== fullName && p.length <= 50 && !p.includes('@') && !/\d{5,}/.test(p) && !/linkedin|github|http/i.test(p) && LOCATION_RE.test(p)) {
          location = p;
          break;
        }
      }
      if (location) break;
    }

    return {
      fullName,
      email,
      phone,
      location,
      linkedinUrl: linkedin,
      githubUrl: github,
      summary: null as string | null,
    };
  }

  // ── skills ─────────────────────────────────────────────────
  private parseSkills(lines: string[]): SkillData[] {
    const out: SkillData[] = [];
    const seen = new Set<string>();
    for (const raw of lines) {
      let line = stripBullet(raw);
      if (!line) continue;
      let skillType = 'TECHNICAL';
      const colon = line.indexOf(':');
      if (colon > 0 && colon < 40) {
        const label = line.slice(0, colon).toLowerCase();
        if (label.includes('soft')) skillType = 'SOFT';
        else if (label.includes('tool')) skillType = 'TOOL';
        line = line.slice(colon + 1);
      }
      if (line.length > 200 && !/[,;|]/.test(line)) continue; // prose, not a list
      for (const part of line.replace(/[()]/g, ',').split(/[,;|\u2022\u00B7\u25CF\u25AA]/)) {
        const name = part.trim().replace(/[.:]+$/, '').trim();
        if (!name || name.length > 40 || name.split(/\s+/).length > 5) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ skillName: name, skillType });
      }
    }
    return out;
  }

  // ── education ──────────────────────────────────────────────
  private parseEducation(lines: string[]): EducationData[] {
    const entries: EducationData[] = [];
    let cur: EducationData | null = null;
    const push = () => {
      if (cur && (cur.institution || cur.degree)) entries.push(cur);
      cur = null;
    };

    for (const raw of lines) {
      const line = stripBullet(raw);
      if (!line) continue;
      const range = parseDateRange(line);
      let text = range ? line.replace(range.matched, ' ') : line;
      // Remove only the "CGPA: 8.97" fragment: the same line usually also holds the degree ("B.Tech. in X    CGPA: 8.97").
      const gpa = GPA_RE.exec(text);
      if (gpa) text = text.replace(gpa[0], ' ');
      text = text.replace(TRIM_EDGE_RE, '').replace(/\s+/g, ' ').trim();

      const parts = text.split(/\s*[|\u2022\u00B7]\s*|\s+[-\u2013\u2014]\s+|,\s*/).map((p) => p.trim()).filter(Boolean);
      const instPart = parts.find((p) => INSTITUTION_RE.test(p));
      const degPart = parts.find((p) => isDegree(p));

      if (instPart && cur?.institution) push();
      else if (degPart && cur?.degree) push();
      if (!cur) cur = { institution: '', degree: '', field: null, startDate: null, endDate: null, description: null };

      if (instPart && !cur.institution) cur.institution = instPart;
      if (degPart && !cur.degree) {
        const m = /^(.*?)\s+in\s+(.+)$/i.exec(degPart);
        const paren = /^(.*?)\s*\((.+)\)$/.exec(degPart);
        if (m) {
          cur.degree = m[1].trim();
          cur.field = m[2].trim();
        } else if (paren && !/\d/.test(paren[2])) {
          cur.degree = paren[1].trim();
          cur.field = paren[2].trim();
        } else {
          cur.degree = degPart;
        }
      }
      if (range) {
        cur.startDate = range.start;
        cur.endDate = range.isCurrent ? null : range.end;
      } else if (!cur.endDate) {
        const y = findSingleYear(text);
        if (y) cur.endDate = y;
      }
      if (gpa && cur) cur.description = [cur.description, gpa[0].trim()].filter(Boolean).join(' ');
    }
    push();
    return entries;
  }

  // ── experience ─────────────────────────────────────────────
  private parseExperience(lines: string[]): ExperienceData[] {
    const L = lines.map((l) => l.trim());
    const dateIdx: number[] = [];
    L.forEach((l, i) => {
      if (l && !isBulletLine(l) && l.length <= 140 && parseDateRange(l)) dateIdx.push(i);
    });

    if (dateIdx.length === 0) {
      const body = L.filter(Boolean);
      if (!body.length) return [];
      return [{ company: '', position: '', location: null, startDate: null, endDate: null, isCurrent: false, description: mergeWrapped(body).join('\n') }];
    }

    interface Header { start: number; idx: number; remainder: string; headerLines: string[]; trailing: string | null }
    const headers: Header[] = [];
    dateIdx.forEach((idx, k) => {
      const range = parseDateRange(L[idx])!;
      const remainder = L[idx].replace(range.matched, ' ').replace(TRIM_EDGE_RE, '').replace(/\s+/g, ' ').trim();
      const complete = !!remainder && SEP_RE.test(remainder);
      let need = complete ? 0 : remainder ? 1 : 2;
      const lowerBound = k > 0 ? dateIdx[k - 1] + 1 : 0;
      const headerLines: string[] = [];
      let start = idx;
      let j = idx - 1;
      let blanks = 0;
      while (need > 0 && j >= lowerBound) {
        const l = L[j];
        if (!l) {
          if (++blanks > 1) break;
          j--;
          continue;
        }
        if (isBulletLine(l) || l.length > 90 || /[.!?]$/.test(l)) break;
        headerLines.unshift(l);
        start = j;
        need--;
        j--;
      }
      // Layout like "Software Engineer   Jan 2023 - Jul 2023" followed by "Infosys Technologies, Pune":
      // if only one of company/title is known, the next short non-bullet line completes the header.
      const known = [...headerLines, remainder].filter(Boolean).flatMap((p) => p.split(SEP_RE)).map((p) => p.trim()).filter(Boolean);
      const hasCompany = known.some((p) => COMPANY_RE.test(p));
      const hasTitle = known.some((p) => TITLE_RE.test(p));
      const next = L[idx + 1] ?? '';
      let trailing: string | null = null;
      if (
        next &&
        (hasCompany !== hasTitle || known.length < 2) &&
        !isBulletLine(next) &&
        next.length <= 80 &&
        !/[.!?]$/.test(next) &&
        !parseDateRange(next) &&
        !isActionVerb(next.split(/\s+/)[0] ?? '')
      ) {
        trailing = next;
      }
      headers.push({ start, idx, remainder, headerLines, trailing });
    });

    return headers.map((h, k): ExperienceData => {
      const range = parseDateRange(L[h.idx])!;
      const endOfBody = k + 1 < headers.length ? headers[k + 1].start : L.length;
      const description = mergeWrapped(L.slice(h.idx + 1 + (h.trailing ? 1 : 0), endOfBody)).join('\n');

      const parts = [...h.headerLines, h.remainder, h.trailing ?? '']
        .filter(Boolean)
        .flatMap((p) => p.split(SEP_RE))
        .map((p) => p.trim())
        .filter(Boolean);

      let position = '';
      let company = '';
      let location = '';
      for (const part of parts) {
        if (!company && COMPANY_RE.test(part)) company = part;
        else if (!position && TITLE_RE.test(part)) position = part;
        else if (!location && (LOCATION_RE.test(part) || /^(remote|hybrid|on-?site)$/i.test(part))) location = part;
        else if (!company) company = part;
        else if (!position) position = part;
        else if (!location) location = part;
      }
      const m = /^(.*\S),\s*([A-Z][A-Za-z.]+(?:\s[A-Z][A-Za-z.]+)?)$/.exec(company);
      if (m && !COMPANY_RE.test(m[2]) && !location) {
        company = m[1];
        location = m[2];
      }

      return {
        company,
        position,
        location: location || null,
        startDate: range.start,
        endDate: range.isCurrent ? null : range.end,
        isCurrent: range.isCurrent,
        description: description || null,
      };
    });
  }

  // ── projects ───────────────────────────────────────────────
  private parseProjects(lines: string[]): ProjectData[] {
    const TECH_LINE = /^(tech(?:nologies)?(?:\s+used)?(?:\s+stack)?|tech\s*stack|stack|tools|built\s+with)\s*[:\-]\s*(.+)$/i;
    interface Draft { name: string; tech: string | null; url: string | null; desc: string[] }
    const drafts: Draft[] = [];
    let cur: Draft | null = null;
    let prevBlank = true;
    let prevBullet = false;
    let prevPeriod = false;

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) {
        prevBlank = true;
        continue;
      }
      const bullet = isBulletLine(line);
      const text = stripBullet(line);
      const techMatch = TECH_LINE.exec(text);

      if (techMatch && cur) {
        cur.tech = techMatch[2].trim();
      } else if (bullet && cur) {
        cur.desc.push(line);
      } else {
        const looksLikeTitle = !bullet && text.length <= 100 && !/[.!?]$/.test(text);
        const startsNew = !cur || (looksLikeTitle && (prevBlank || prevBullet || (cur.desc.length > 0 && prevPeriod)));
        if (startsNew && looksLikeTitle) {
          const noUrl = text.replace(URL_RE, ' ').replace(/\s+/g, ' ').trim();
          const split = noUrl.split(/\s*[|]\s*|\s+[-\u2013\u2014]\s+/);
          let name = split[0].trim();
          let tech: string | null = null;
          if (split.length > 1) {
            const rest = split.slice(1).join(', ').trim();
            if (rest && !/[.!?]$/.test(rest) && rest.split(/\s+/).length <= 12) tech = rest;
            else name = noUrl;
          }
          cur = { name, tech, url: URL_RE.exec(text)?.[0] ?? null, desc: [] };
          drafts.push(cur);
        } else if (cur) {
          cur.desc.push(line);
          const u = URL_RE.exec(text)?.[0];
          if (u && !cur.url) cur.url = u;
        } else {
          cur = { name: text.slice(0, 100), tech: null, url: null, desc: [] };
          drafts.push(cur);
        }
      }
      prevBlank = false;
      prevBullet = bullet;
      prevPeriod = /[.!?]$/.test(text);
    }

    return drafts
      .filter((d) => d.name)
      .map((d) => ({
        name: d.name,
        description: mergeWrapped(d.desc).join('\n') || null,
        technologies: d.tech,
        projectUrl: d.url,
      }));
  }

  // ── certifications ─────────────────────────────────────────
  private parseCertifications(lines: string[]): CertificationData[] {
    const CERT_WORD = /\b(certified|certification|certificate|course|specialization|professional|associate|developer|fundamentals|practitioner|diploma|training|badge|bootcamp)\b/i;
    const DATE_ONLY = /^\(?(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\)?$/i;
    const out: CertificationData[] = [];
    for (const raw of lines) {
      const text = stripBullet(raw);
      if (text.length < 3 || wordCount(text) > 25) continue;
      const prev = out[out.length - 1];

      if (DATE_ONLY.test(text) || /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?$/i.test(text)) {
        if (prev && !prev.issueDate) prev.issueDate = findSingleYear(text);
        continue;
      }
      if (prev && !prev.issuer && wordCount(text) <= 4 && !CERT_WORD.test(text) && !findSingleYear(text)) {
        prev.issuer = text;
        continue;
      }

      const issueDate = findSingleYear(text);
      const clean = text
        .replace(/\(?\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\b\)?/gi, '')
        .replace(TRIM_EDGE_RE, '')
        .trim();
      let name = clean;
      let issuer: string | null = null;
      const by = /^(.*?)\s+(?:by|from|-|\u2013|\u2014|\|)\s+(.+)$/i.exec(clean);
      if (by) {
        name = by[1].trim();
        issuer = by[2].trim();
      }
      if (name) out.push({ name, issuer, issueDate, credentialUrl: URL_RE.exec(text)?.[0] ?? null });
      if (out.length >= 15) break;
    }
    return out;
  }
}
