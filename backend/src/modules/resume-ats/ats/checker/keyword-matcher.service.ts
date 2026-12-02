import { Injectable } from '@nestjs/common';
import { SKILL_DICTIONARY, DictionaryEntry } from '../data/skills-dictionary';
import { STOPWORDS } from '../data/stopwords';
import { Importance, JdKeyword } from '../ats.types';
import { KEYWORD_RULES } from '../scoring/scoring-rules';
import { containsTerm, indexOfTerm, normalizeForMatch } from '../utils/text';

const ENTRY_BY_NAME = new Map<string, DictionaryEntry>(SKILL_DICTIONARY.map((e) => [e.name, e]));

/** Every full dictionary term ("node.js", "problem-solving"...) — never re-counted as a general word. */
const DICTIONARY_TERMS = new Set<string>(SKILL_DICTIONARY.flatMap((e) => e.terms));
/** Every single word inside any dictionary term. */
const DICTIONARY_TOKENS = new Set<string>(
  SKILL_DICTIONARY.flatMap((e) => e.terms.flatMap((t) => t.split(/[^a-z0-9+#]+/).filter(Boolean))),
);

/**
 * "Knowing X implies knowing Y": a job asking for Y is satisfied when the resume shows any listed X.
 * Keys and values are dictionary display names.
 */
export const IMPLIED_BY: Record<string, string[]> = {
  'Version Control': ['Git', 'GitHub', 'GitLab', 'Bitbucket'],
  'Node.js': ['Express.js', 'NestJS'],
  JavaScript: ['TypeScript', 'React', 'Vue.js', 'Angular', 'Next.js', 'Node.js', 'Express.js', 'jQuery'],
  SQL: ['MySQL', 'PostgreSQL', 'SQL Server', 'Oracle', 'SQLite', 'PL/SQL'],
  CSS: ['Tailwind CSS', 'Bootstrap', 'SASS'],
  'Cloud Computing': ['AWS', 'Azure', 'GCP'],
  Agile: ['Scrum', 'Kanban'],
  'Unit Testing': ['Jest', 'JUnit', 'Pytest', 'Mockito'],
  'CI/CD': ['Jenkins', 'GitHub Actions', 'GitLab CI'],
  Algorithms: ['Data Structures'],
  NoSQL: ['MongoDB', 'DynamoDB', 'Cassandra', 'Redis'],
  DBMS: ['MySQL', 'PostgreSQL', 'SQL Server', 'Oracle', 'SQLite', 'MongoDB', 'SQL'],
  Authentication: ['JWT', 'OAuth'],
};

// ── job description structure: required vs preferred ─────────
const PREFERRED_LINE_RE = /\b(preferred|nice[- ]to[- ]have|good[- ]to[- ]have|bonus|desirable|optional|a plus|is a plus|are a plus|would be a plus|added advantage|an advantage)\b/i;
const PREFERRED_HEADING_RE = /^(?:preferred|nice[- ]to[- ]have|good[- ]to[- ]have|bonus|desirable|optional|additional|plus)\b|\b(?:preferred|nice[- ]to[- ]have|good[- ]to[- ]have)\s+(?:skills?|qualifications?|requirements?)\b/i;
const REQUIRED_HEADING_RE = /\b(required|requirements?|must[- ]have|mandatory|qualifications?|responsibilit\w*|key skills|technical skills|skills required|what you|about the role|job summary|soft skills|core skills)\b/i;

/** A short line without sentence punctuation that names a section ("Preferred Skills", "Requirements:"). */
function headingKind(raw: string): Importance | null {
  if (/[.!?]\s*$/.test(raw)) return null;
  const t = raw.trim().replace(/^[*\u2022\-\s]+/, '').replace(/[:\s]+$/, '');
  if (!t || t.length > 60 || t.split(/\s+/).length > 6) return null;
  if (PREFERRED_HEADING_RE.test(t)) return 'preferred';
  if (REQUIRED_HEADING_RE.test(t)) return 'required';
  return null;
}

function splitByImportance(jd: string): { required: string; preferred: string } {
  let current: Importance = 'required';
  const required: string[] = [];
  const preferred: string[] = [];
  for (const raw of jd.split(/\r?\n/)) {
    const heading = headingKind(raw);
    if (heading) {
      current = heading;
      continue;
    }
    // "…is a plus" inside a normal bullet marks just that bullet.
    // Only for a short, single-sentence bullet; a sentence boundary inside the line means it is a paragraph.
    const isBullet = raw.length <= 160 && !/[.!?]\s+\S/.test(raw);
    const target: Importance = isBullet && PREFERRED_LINE_RE.test(raw) ? 'preferred' : current;
    (target === 'preferred' ? preferred : required).push(raw);
  }
  return { required: required.join('\n'), preferred: preferred.join('\n') };
}

@Injectable()
export class KeywordMatcherService {
  /**
   * Job description -> keyword list.
   *  1. dictionary skills found in the JD (ordered by first appearance), tagged required / preferred
   *  2. up to N frequent plain words that are not dictionary skills (stopwords removed)
   * Pure function of the JD text.
   */
  extractJdKeywords(jobDescription: string): JdKeyword[] {
    const norm = normalizeForMatch(jobDescription);
    const parts = splitByImportance(jobDescription);
    const normRequired = normalizeForMatch(parts.required);
    const normPreferred = normalizeForMatch(parts.preferred);

    const found: { keyword: string; kind: 'skill' | 'soft'; index: number; importance: Importance }[] = [];
    for (const entry of SKILL_DICTIONARY) {
      const indexes = entry.terms.map((t) => indexOfTerm(norm, t)).filter((i) => i >= 0);
      if (!indexes.length) continue;
      const inRequired = entry.terms.some((t) => containsTerm(normRequired, t));
      const inPreferred = entry.terms.some((t) => containsTerm(normPreferred, t));
      found.push({
        keyword: entry.name,
        kind: entry.kind,
        index: Math.min(...indexes),
        importance: inRequired || !inPreferred ? 'required' : 'preferred',
      });
    }
    found.sort((a, b) => a.index - b.index || a.keyword.localeCompare(b.keyword));

    const counts = new Map<string, number>();
    for (const token of norm.match(/[a-z][a-z0-9+#]*(?:[.-][a-z0-9+#]+)*/g) ?? []) {
      // plain words only: no digits/dots ("node.js", "css3" are skills, never general words)
      if (token.length < 4 || !/^[a-z][a-z-]*[a-z]$/.test(token)) continue;
      if (STOPWORDS.has(token) || DICTIONARY_TOKENS.has(token) || DICTIONARY_TERMS.has(token)) continue;
      if (token.includes('-') && token.split('-').every((p) => STOPWORDS.has(p) || DICTIONARY_TOKENS.has(p))) continue;
      const stem = /^[a-z]+$/.test(token) && token.length > 4 && token.endsWith('s') && !/(ss|us|is)$/.test(token) ? token.slice(0, -1) : token;
      if (STOPWORDS.has(stem) || DICTIONARY_TOKENS.has(stem)) continue;
      counts.set(stem, (counts.get(stem) ?? 0) + 1);
    }
    const terms = [...counts.entries()]
      .filter(([, c]) => c >= KEYWORD_RULES.minTermOccurrences)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, KEYWORD_RULES.maxGeneralTerms)
      .map(([t]) => t);

    return [
      ...found.map((f) => ({ keyword: f.keyword, kind: f.kind as JdKeyword['kind'], importance: f.importance })),
      ...terms.map((t) => ({ keyword: t, kind: 'term' as const, importance: 'required' as Importance })),
    ];
  }

  /** Does the (already normalised) text show this dictionary skill — directly, or through a skill that implies it? */
  hasSkill(normText: string, name: string): boolean {
    const direct = (n: string) => (ENTRY_BY_NAME.get(n)?.terms ?? [n.toLowerCase()]).some((t) => containsTerm(normText, t));
    return direct(name) || (IMPLIED_BY[name] ?? []).some(direct);
  }

  has(normText: string, kw: JdKeyword): boolean {
    return kw.kind === 'term' ? containsTerm(normText, kw.keyword, true) : this.hasSkill(normText, kw.keyword);
  }

  match(keywords: JdKeyword[], normResumeText: string) {
    const matched: JdKeyword[] = [];
    const missing: JdKeyword[] = [];
    for (const k of keywords) (this.has(normResumeText, k) ? matched : missing).push(k);
    return { matched, missing };
  }
}
