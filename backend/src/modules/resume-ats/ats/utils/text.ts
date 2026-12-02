/** Pure text helpers shared by the parser and the checkers. No I/O, no randomness, no clock. */

const BULLET_CHARS = '\\u2022\\u2023\\u25A0-\\u25FF\\u2043\\u2219\\uF000-\\uF0FF*\\-\\u2013\\u2014\\u00B7\\u00BB\\u2713\\u27A2\\u27A4';
export const BULLET_PREFIX_RE = new RegExp(`^[${BULLET_CHARS}]\\s*`);
export const BULLET_START_RE = new RegExp(`^[${BULLET_CHARS}]\\s+|^[\\u2022\\u2023\\u25A0-\\u25FF\\uF000-\\uF0FF\\u00B7]`);

export function isBulletLine(line: string): boolean {
  return BULLET_START_RE.test(line.trim());
}

export function stripBullet(line: string): string {
  return line.trim().replace(BULLET_PREFIX_RE, '').trim();
}

/** Lowercase, normalise quotes/dashes/whitespace. Newlines become spaces so phrases split across lines still match. */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const regexCache = new Map<string, RegExp>();

/** Whole-term regex: "java" must not match inside "javascript", "c++" and ".net" are handled. */
export function termRegex(term: string, allowPlural = false): RegExp {
  const key = `${allowPlural ? 'p' : 's'}:${term}`;
  let re = regexCache.get(key);
  if (!re) {
    re = new RegExp(`(?<![a-z0-9+#])${escapeRegex(term)}${allowPlural ? '(?:s|es)?' : ''}(?![a-z0-9+#])`);
    regexCache.set(key, re);
  }
  return re;
}

/** Index of the first occurrence of `term` in already-normalised text, or -1. */
export function indexOfTerm(normText: string, term: string, allowPlural = false): number {
  return normText.search(termRegex(term, allowPlural));
}

export function containsTerm(normText: string, term: string, allowPlural = false): boolean {
  return indexOfTerm(normText, term, allowPlural) >= 0;
}

export function wordCount(s: string): number {
  return (s.match(/[A-Za-z0-9\u00C0-\u024F][A-Za-z0-9\u00C0-\u024F'+#.\-/]*/g) ?? []).length;
}

// ── dates ─────────────────────────────────────────────────

const MONTH_INDEX: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DATE = `(?:${MONTH}\\.?,?\\s+\\d{4}|\\d{1,2}\\s*[/.-]\\s*\\d{4}|\\d{4})`;
const PRESENT = '(?:present|current|currently|now|ongoing|till\\s+date|to\\s+date|today)';

export const DATE_RANGE_RE = new RegExp(`(${DATE})\\s*(?:-|\\u2013|\\u2014|to|until|till)\\s*(${DATE}|${PRESENT})`, 'i');
const SINGLE_YEAR_RE = /\b(?:19|20)\d{2}\b/;

export interface YearMonth {
  y: number;
  m: number;
}

/** "Jan 2022" | "01/2022" | "2022" -> YearMonth. Bare years map to January (start) or December (end). */
export function parseYearMonth(token: string, edge: 'start' | 'end'): YearMonth | null {
  const t = token.trim().toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ');
  let m = new RegExp(`^(${MONTH})\\s+(\\d{4})$`).exec(t);
  if (m) {
    const key = m[1].slice(0, 4) === 'sept' ? 'sept' : m[1].slice(0, 3);
    return { y: Number(m[2]), m: MONTH_INDEX[key] ?? 1 };
  }
  m = /^(\d{1,2})\s*[/-]\s*(\d{4})$/.exec(t);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12) return { y: Number(m[2]), m: Number(m[1]) };
  m = /^(\d{4})$/.exec(t);
  if (m) return { y: Number(m[1]), m: edge === 'start' ? 1 : 12 };
  return null;
}

export const toIso = (ym: YearMonth | null): string | null =>
  ym ? `${ym.y}-${String(ym.m).padStart(2, '0')}-01` : null;

export interface ParsedRange {
  start: string | null;
  end: string | null;
  isCurrent: boolean;
  matched: string;
}

export function parseDateRange(line: string): ParsedRange | null {
  const m = DATE_RANGE_RE.exec(line);
  if (!m) return null;
  const start = parseYearMonth(m[1], 'start');
  const endRaw = m[2];
  const isCurrent = new RegExp(`^${PRESENT}$`, 'i').test(endRaw.trim());
  const end = isCurrent ? null : parseYearMonth(endRaw, 'end');
  if (!start || (!isCurrent && !end)) return null;
  return { start: toIso(start), end: toIso(end), isCurrent, matched: m[0] };
}

export function findSingleYear(line: string): string | null {
  const m = SINGLE_YEAR_RE.exec(line);
  return m ? `${m[0]}-01-01` : null;
}

export function monthsBetween(a: YearMonth, b: YearMonth): number {
  return b.y * 12 + b.m - (a.y * 12 + a.m) + 1;
}

export function ymFromIso(iso?: string | null): YearMonth | null {
  const m = /^(\d{4})-(\d{2})/.exec(iso ?? '');
  return m ? { y: Number(m[1]), m: Number(m[2]) } : null;
}

export const round1 = (n: number) => Math.round(n * 10) / 10;
