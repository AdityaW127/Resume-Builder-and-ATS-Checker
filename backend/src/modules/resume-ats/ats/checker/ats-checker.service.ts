import { Injectable } from '@nestjs/common';
import { ResumeData } from '../../resume/resume-data';
import { isActionVerb } from '../data/action-verbs';
import {
  Analysis,
  AnalysisInput,
  EducationAnalysis,
  ExperienceAnalysis,
  JdKeyword,
  SkillsAnalysis,
  Severity,
  SuggestionItem,
} from '../ats.types';
import { CATEGORY, EXPERIENCE_RULES, FORMATTING_RULES, MAX_SUGGESTIONS, SECTION_RULES } from '../scoring/scoring-rules';
import { degreeRanks, levelOf } from '../utils/degree';
import { descriptionItems } from '../utils/resume-text';
import { normalizeForMatch, round1, wordCount, ymFromIso } from '../utils/text';
import { FormattingCheckerService } from './formatting-checker.service';
import { KeywordMatcherService } from './keyword-matcher.service';
import { SectionCheckerService } from './section-checker.service';

const QUANTIFIED_RE = /%|[$\u20B9\u20AC\u00A3]\s?\d|\d\s?(?:x|k|m|\+)(?![a-z])|(?<![\d.])(?!(?:19|20)\d{2}(?!\d))\d{2,}/i;
// First number of "3+ years of experience", "2-4 years experience", "0-1 years of experience" (the lower bound).
const REQUIRED_YEARS_RE = /(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)(?:\s+of)?(?:\s+[a-z+#./-]+){0,4}?\s+(?:experience|exp)\b/;

@Injectable()
export class AtsCheckerService {
  constructor(
    private readonly keywords: KeywordMatcherService,
    private readonly sections: SectionCheckerService,
    private readonly formatting: FormattingCheckerService,
  ) {}

  /** Runs every analysis. `asOf` is the reference date for ongoing jobs (it is stored in the report). */
  analyze(input: AnalysisInput, jobDescription: string, asOf: Date): Analysis {
    const normResume = normalizeForMatch(input.text);
    const jdKeywords = this.keywords.extractJdKeywords(jobDescription);
    const { matched, missing } = this.keywords.match(jdKeywords, normResume);

    return {
      keyword: { jdKeywords, matched, missing },
      sections: this.sections.analyze(input.data, input.educationText),
      skills: this.analyzeSkills(input.data, jdKeywords.filter((k) => k.kind === 'skill'), normResume),
      experience: this.analyzeExperience(input.data, jobDescription, asOf),
      formatting: this.formatting.analyze(input),
      education: this.analyzeEducation(input.data, jobDescription, input.educationText),
    };
  }

  // ── Skills ─────────────────────────────────────────────────
  private analyzeSkills(data: ResumeData, skillKeywords: JdKeyword[], normResume: string): SkillsAnalysis {
    const jdSkills = skillKeywords.map((k) => k.keyword);
    const preferredSkills = skillKeywords.filter((k) => k.importance === 'preferred').map((k) => k.keyword);
    const resumeSkills = data.skills.map((s) => s.skillName);
    const normSkills = normalizeForMatch(resumeSkills.join(' , '));
    const inSkillsSection: string[] = [];
    const textOnly: string[] = [];
    const missing: string[] = [];
    for (const name of jdSkills) {
      if (this.keywords.hasSkill(normSkills, name)) inSkillsSection.push(name);
      else if (this.keywords.hasSkill(normResume, name)) textOnly.push(name);
      else missing.push(name);
    }
    return { jdSkills, inSkillsSection, textOnly, missing, resumeSkills, preferredSkills };
  }

  // ── Experience ─────────────────────────────────────────────
  private analyzeExperience(data: ResumeData, jobDescription: string, asOf: Date): ExperienceAnalysis {
    const experienceItems = data.experience.flatMap((e) => descriptionItems(e.description));
    const projectItems = data.projects.flatMap((p) => descriptionItems(p.description));

    // No work bullets at all: judge projects instead. Only a few work bullets (typical for freshers
    // with one internship): judge them together with the project bullets, which are the real evidence.
    const usingProjectsFallback = experienceItems.length === 0 && projectItems.length > 0;
    const includesProjects =
      experienceItems.length > 0 && experienceItems.length < EXPERIENCE_RULES.poolProjectsBelow && projectItems.length > 0;
    const items = usingProjectsFallback ? projectItems : includesProjects ? [...experienceItems, ...projectItems] : experienceItems;

    const detailedItems = items.filter((i) => wordCount(i) >= EXPERIENCE_RULES.detailMinWords).length;
    const actionVerbItems = items.filter((i) => isActionVerb(i.split(/\s+/)[0] ?? '')).length;
    const quantifiedItems = items.filter((i) => QUANTIFIED_RE.test(i)).length;

    // "0-1 years" (fresher roles) means NO minimum, not "1 year".
    const req = REQUIRED_YEARS_RE.exec(normalizeForMatch(jobDescription));
    const minYears = req ? Number(req[1]) : 0;
    const requiredYears = minYears >= 1 ? Math.min(20, minYears) : null;

    return {
      entryCount: data.experience.length,
      usingProjectsFallback,
      includesProjects,
      itemCount: items.length,
      detailedItems,
      actionVerbItems,
      quantifiedItems,
      totalYears: this.totalYears(data, asOf),
      requiredYears,
      asOf: asOf.toISOString().slice(0, 10),
    };
  }

  /** Union of all experience date ranges in years (overlapping jobs are not double counted). */
  private totalYears(data: ResumeData, asOf: Date): number {
    const now = { y: asOf.getUTCFullYear(), m: asOf.getUTCMonth() + 1 };
    const idx = (ym: { y: number; m: number }) => ym.y * 12 + ym.m;
    const ranges: [number, number][] = [];
    for (const e of data.experience) {
      const start = ymFromIso(e.startDate);
      if (!start) continue;
      const end = e.isCurrent ? now : ymFromIso(e.endDate);
      if (!end || idx(end) < idx(start)) continue;
      ranges.push([idx(start), idx(end)]);
    }
    ranges.sort((a, b) => a[0] - b[0]);
    let months = 0;
    let curStart = -1;
    let curEnd = -1;
    for (const [s, e] of ranges) {
      if (curEnd < 0 || s > curEnd) {
        if (curEnd >= 0) months += curEnd - curStart + 1;
        curStart = s;
        curEnd = e;
      } else curEnd = Math.max(curEnd, e);
    }
    if (curEnd >= 0) months += curEnd - curStart + 1;
    return round1(months / 12);
  }

  // ── Education ──────────────────────────────────────────────
  private analyzeEducation(data: ResumeData, jobDescription: string, educationText?: string): EducationAnalysis {
    const entries = data.education.map((e) => ({ institution: e.institution ?? '', degree: e.degree ?? '' }));
    const hasDates = data.education.some((e) => e.startDate || e.endDate);

    // Degree level comes from the parsed degree fields AND, as a safety net, the raw Education text,
    // so one parsing miss cannot hide a degree that is plainly written on the resume.
    const parsedRanks = data.education.flatMap((e) => degreeRanks(`${e.degree ?? ''} ${e.field ?? ''}`));
    const textRanks = degreeRanks(educationText ?? '');
    const resumeRanks = [...parsedRanks, ...textRanks];
    const highest = resumeRanks.length ? Math.max(...resumeRanks) : 0;

    const complete =
      data.education.some((e) => e.institution?.trim() && e.degree?.trim()) ||
      (data.education.some((e) => e.institution?.trim()) && textRanks.length > 0);

    // When a JD says "Bachelor's or Master's", the lower level satisfies it.
    const jdRanks = degreeRanks(jobDescription).filter((r) => r >= 2);
    const required = jdRanks.length ? Math.min(...jdRanks) : 0;

    return {
      entries,
      hasEntry: data.education.length > 0,
      complete,
      hasDates,
      highestLevel: highest ? levelOf(highest) : null,
      requiredLevel: required ? levelOf(required) : null,
    };
  }

  // ── Rule-based suggestions ─────────────────────────────────
  buildSuggestions(a: Analysis): SuggestionItem[] {
    const out: SuggestionItem[] = [];
    const add = (category: SuggestionItem['category'], severity: Severity, message: string) => out.push({ category, severity, message });
    const list = (xs: string[], n = 8) => xs.slice(0, n).join(', ') + (xs.length > n ? ` and ${xs.length - n} more` : '');

    // Keywords
    const kw = a.keyword;
    if (kw.jdKeywords.length === 0) {
      add(CATEGORY.KEYWORD, 'WARNING', 'No keywords could be extracted from the job description. Paste the full description, including the requirements section.');
    } else {
      const requiredAll = kw.jdKeywords.filter((k) => k.importance !== 'preferred');
      const requiredMissing = kw.missing.filter((k) => k.importance !== 'preferred');
      const ratio = requiredAll.length ? (requiredAll.length - requiredMissing.length) / requiredAll.length : 1;
      const missSkills = requiredMissing.filter((k) => k.kind === 'skill').map((k) => k.keyword);
      const missSoft = requiredMissing.filter((k) => k.kind === 'soft').map((k) => k.keyword);
      const missTerms = requiredMissing.filter((k) => k.kind === 'term').map((k) => k.keyword);
      const missPreferred = kw.missing.filter((k) => k.importance === 'preferred' && k.kind !== 'term').map((k) => k.keyword);
      if (missSkills.length) add(CATEGORY.KEYWORD, ratio < 0.4 ? 'CRITICAL' : 'WARNING', `Add these required skills if you genuinely have them: ${list(missSkills)}.`);
      if (missSoft.length) add(CATEGORY.KEYWORD, 'INFO', `The job description also stresses: ${list(missSoft)}. Show them through your bullet points.`);
      if (missPreferred.length) add(CATEGORY.KEYWORD, 'INFO', `Nice-to-have skills the job mentions (not required, so they count less): ${list(missPreferred)}.`);
      if (missTerms.length) add(CATEGORY.KEYWORD, 'INFO', `Words the job description repeats that your resume does not use: ${list(missTerms)}. Use them only where they are true.`);
    }

    // Sections
    const sec = (key: string) => a.sections.sections.find((s) => s.key === key)!;
    if (sec('personal_info').status !== 'complete') add(CATEGORY.SECTIONS, sec('personal_info').status === 'missing' ? 'CRITICAL' : 'WARNING', `Personal information: ${sec('personal_info').note}.`);
    if (sec('experience').status === 'missing') add(CATEGORY.SECTIONS, 'CRITICAL', 'Add an Experience section (internships and part-time work count). If you have none, strengthen the Projects section.');
    else if (sec('experience').status === 'partial') add(CATEGORY.SECTIONS, 'WARNING', 'Add a short description (at least a sentence or two) to each experience entry.');
    if (sec('education').status === 'missing') add(CATEGORY.SECTIONS, 'CRITICAL', 'Add an Education section with institution, degree and dates.');
    else if (sec('education').status === 'partial') add(CATEGORY.SECTIONS, 'WARNING', 'Your education entry is missing the institution or the degree name.');
    if (sec('skills').status === 'missing') add(CATEGORY.SECTIONS, 'CRITICAL', 'Add a Skills section — ATS systems search it first.');
    else if (sec('skills').status === 'partial') add(CATEGORY.SECTIONS, 'WARNING', `List at least ${SECTION_RULES.fullSkillCount} relevant skills in your Skills section.`);
    if (sec('projects').status === 'missing') add(CATEGORY.SECTIONS, 'INFO', 'Add a Projects section to show hands-on work.');
    else if (sec('projects').status === 'partial') add(CATEGORY.SECTIONS, 'INFO', 'Describe what each project does and which technologies you used.');
    if (sec('certifications').status === 'missing') add(CATEGORY.SECTIONS, 'INFO', 'Add relevant certifications or courses if you have any.');

    // Skills (the full list of missing skills is already given under Keywords; do not repeat it)
    const sk = a.skills;
    if (sk.textOnly.length) add(CATEGORY.SKILLS, 'INFO', `You mention ${list(sk.textOnly)} in your resume but not in the Skills section. List them there too.`);
    const preferred = new Set(sk.preferredSkills);
    const requiredMissingCount = sk.missing.filter((n) => !preferred.has(n)).length;
    if (requiredMissingCount > 0 && sk.jdSkills.length) {
      add(CATEGORY.SKILLS, 'WARNING', `${requiredMissingCount} required skill${requiredMissingCount === 1 ? ' is' : 's are'} not in your resume at all (listed under Keywords). Add the ones you have to your Skills section.`);
    }

    // Experience
    const ex = a.experience;
    if (ex.itemCount > 0) {
      if (ex.quantifiedItems < EXPERIENCE_RULES.quantifiedTarget) add(CATEGORY.EXPERIENCE, 'WARNING', 'Add measurable results (percentages, counts, time or cost saved) to at least three bullet points.');
      if (ex.actionVerbItems / ex.itemCount < EXPERIENCE_RULES.actionVerbTargetRatio) add(CATEGORY.EXPERIENCE, 'WARNING', 'Start bullet points with strong action verbs such as "Built", "Designed", "Reduced" or "Led".');
      if (ex.detailedItems / ex.itemCount < 0.5) add(CATEGORY.EXPERIENCE, 'INFO', `Expand short bullet points to at least ${EXPERIENCE_RULES.detailMinWords} words, saying what you did, how, and the outcome.`);
    }
    if (ex.requiredYears !== null && ex.totalYears < ex.requiredYears) {
      add(CATEGORY.EXPERIENCE, 'WARNING', `The job asks for ${ex.requiredYears}+ years of experience; your resume shows about ${ex.totalYears}. Make sure all relevant roles and internships (with dates) are listed.`);
    }
    if (ex.usingProjectsFallback) add(CATEGORY.EXPERIENCE, 'INFO', 'No work experience was found, so projects were assessed instead. Internships, freelance work or open-source contributions help here.');

    // Formatting
    const f = a.formatting;
    if (!f.textExtractable) add(CATEGORY.FORMATTING, 'CRITICAL', 'Very little text could be read from this file. Export a text-based PDF or DOCX instead of a scanned image.');
    if (f.specialCharRatio > FORMATTING_RULES.maxSpecialCharRatio) add(CATEGORY.FORMATTING, 'WARNING', 'Many unusual symbols were found. Replace icons and decorative characters with plain text.');
    if (f.multiColumnSuspected) add(CATEGORY.FORMATTING, 'WARNING', 'The layout looks like columns or tables, which many ATS parsers read out of order. Use a single-column layout.');
    if (f.wordCount < FORMATTING_RULES.minWords) add(CATEGORY.FORMATTING, 'WARNING', `The resume is very short (${f.wordCount} words). Add detail to your experience, projects and skills.`);
    const pages = f.pageCount ?? f.estimatedPages;
    if (pages > FORMATTING_RULES.maxPages) add(CATEGORY.FORMATTING, 'WARNING', `The resume runs to about ${pages} pages. Keep it to ${FORMATTING_RULES.maxPages} pages or fewer.`);
    if (f.standardHeadingCount < FORMATTING_RULES.headingsFull) add(CATEGORY.FORMATTING, 'WARNING', 'Use standard headings (Education, Experience, Projects, Skills, Certifications) so ATS software can find each section.');
    if (f.bulletCount < FORMATTING_RULES.bulletsFull) add(CATEGORY.FORMATTING, 'INFO', 'Use bullet points to list responsibilities and achievements.');

    // Education
    const ed = a.education;
    if (ed.requiredLevel && (!ed.highestLevel || ed.highestLevel.rank < ed.requiredLevel.rank)) {
      add(CATEGORY.EDUCATION, 'WARNING', `The job asks for a ${ed.requiredLevel.label}${ed.highestLevel ? `; your highest recognised level is ${ed.highestLevel.label}` : ''}. Spell out your degree name clearly (e.g. "Bachelor of Technology").`);
    }
    if (ed.hasEntry && !ed.hasDates) add(CATEGORY.EDUCATION, 'INFO', 'Add start/end or graduation dates to your education entry.');

    const rank: Record<Severity, number> = { CRITICAL: 0, WARNING: 1, INFO: 2 };
    return out.map((s, i) => ({ s, i })).sort((x, y) => rank[x.s.severity] - rank[y.s.severity] || x.i - y.i).map((x) => x.s).slice(0, MAX_SUGGESTIONS);
  }
}
