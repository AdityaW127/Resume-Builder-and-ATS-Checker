import { Injectable } from '@nestjs/common';
import { round1 } from '../utils/text';
import {
  Analysis,
  BreakdownItem,
  CategoryScore,
  EducationAnalysis,
  ExperienceAnalysis,
  FormattingAnalysis,
  KeywordAnalysis,
  ScoreResult,
  SectionAnalysis,
  SkillsAnalysis,
} from '../ats.types';
import {
  CATEGORY,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CATEGORY_WEIGHTS,
  CategoryKey,
  EDUCATION_RULES,
  EXPERIENCE_RULES,
  FORMATTING_RULES,
  KEYWORD_RULES,
  SECTION_POINTS,
  SKILLS_RULES,
  STATUS_THRESHOLDS,
} from './scoring-rules';

interface Part {
  breakdown: BreakdownItem[];
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const item = (name: string, earned: number, max: number, note: string): BreakdownItem => ({
  name,
  earned: round1(earned),
  max,
  note,
});

/**
 * The ONLY place where analysis becomes points.
 * Pure and deterministic: no clock, no randomness, no I/O.
 * The frontend never computes or alters scores.
 */
@Injectable()
export class AtsScoreService {
  score(analysis: Analysis): ScoreResult {
    const parts: Record<CategoryKey, Part> = {
      keyword_match: this.keyword(analysis.keyword),
      section_completeness: this.sections(analysis.sections),
      skills_match: this.skills(analysis.skills),
      experience_quality: this.experience(analysis.experience),
      formatting: this.formatting(analysis.formatting),
      education: this.education(analysis.education),
    };

    const categories: CategoryScore[] = CATEGORY_ORDER.map((category) => {
      const max = CATEGORY_WEIGHTS[category];
      const raw = parts[category].breakdown.reduce((sum, b) => sum + b.earned, 0);
      const score = Math.round(clamp(raw, 0, max));
      const ratio = score / max;
      return {
        category,
        label: CATEGORY_LABELS[category],
        score,
        maxScore: max,
        status: ratio >= STATUS_THRESHOLDS.pass ? 'pass' : ratio >= STATUS_THRESHOLDS.warning ? 'warning' : 'fail',
        breakdown: parts[category].breakdown,
      };
    });

    const total = clamp(
      categories.reduce((sum, c) => sum + c.score, 0),
      0,
      100,
    );
    return { total, categories };
  }

  // ── Keyword Match (30) ────────────────────────────────────
  private keyword(a: KeywordAnalysis): Part {
    const max = CATEGORY_WEIGHTS[CATEGORY.KEYWORD];
    const w = (k: { kind: 'skill' | 'soft' | 'term'; importance?: string }) =>
      KEYWORD_RULES.weight[k.kind] * (k.importance === 'preferred' ? KEYWORD_RULES.preferredMultiplier : 1);
    const total = a.jdKeywords.reduce((s, k) => s + w(k), 0);
    const got = a.matched.reduce((s, k) => s + w(k), 0);
    if (total === 0) {
      return { breakdown: [item('Keywords matched', 0, max, 'No keywords could be extracted from the job description')] };
    }
    return {
      breakdown: [
        item('Keywords matched', (got / total) * max, max, `${a.matched.length} of ${a.jdKeywords.length} job description keywords found`),
      ],
    };
  }

  // ── Section Completeness (20) ─────────────────────────────
  private sections(a: SectionAnalysis): Part {
    return {
      breakdown: a.sections.map((s) => {
        const max = SECTION_POINTS[s.key];
        return item(s.label, s.credit * max, max, s.note);
      }),
    };
  }

  // ── Skills Match (20) ─────────────────────────────────────
  private skills(a: SkillsAnalysis): Part {
    const max = CATEGORY_WEIGHTS[CATEGORY.SKILLS];
    if (a.jdSkills.length === 0) {
      const share = clamp(a.resumeSkills.length / SKILLS_RULES.fallbackSkillTarget, 0, 1);
      return {
        breakdown: [
          item(
            'Skills listed',
            share * max,
            max,
            `Job description names no recognised skills; scored on the ${a.resumeSkills.length} skills listed (target ${SKILLS_RULES.fallbackSkillTarget})`,
          ),
        ],
      };
    }
    const preferred = new Set(a.preferredSkills ?? []);
    const wt = (n: string) => (preferred.has(n) ? SKILLS_RULES.preferredWeight : 1);
    const totalWeight = a.jdSkills.reduce((sum, n) => sum + wt(n), 0);
    const credit =
      a.inSkillsSection.reduce((sum, n) => sum + wt(n) * SKILLS_RULES.sectionCredit, 0) +
      a.textOnly.reduce((sum, n) => sum + wt(n) * SKILLS_RULES.textOnlyCredit, 0);
    return {
      breakdown: [
        item(
          'Required skills covered',
          (credit / totalWeight) * max,
          max,
          `${a.inSkillsSection.length} in Skills section, ${a.textOnly.length} only mentioned elsewhere, ${a.missing.length} missing (of ${a.jdSkills.length}; preferred skills count half)`,
        ),
      ],
    };
  }

  // ── Experience Quality (15) ───────────────────────────────
  private experience(a: ExperienceAnalysis): Part {
    const P = EXPERIENCE_RULES.points;
    const denom = Math.max(a.itemCount, EXPERIENCE_RULES.minItems);
    const src = a.usingProjectsFallback ? 'project' : a.includesProjects ? 'experience/project' : 'experience';

    const detail = a.itemCount ? clamp(a.detailedItems / denom, 0, 1) * P.detail : 0;
    const verbs = a.itemCount ? clamp(a.actionVerbItems / denom / EXPERIENCE_RULES.actionVerbTargetRatio, 0, 1) * P.actionVerbs : 0;
    const quant = clamp(a.quantifiedItems / EXPERIENCE_RULES.quantifiedTarget, 0, 1) * P.quantified;

    let years = 0;
    let yearsNote: string;
    if (a.usingProjectsFallback) {
      years = a.requiredYears === null && a.itemCount ? P.years * EXPERIENCE_RULES.projectsFallbackYearsCredit : 0;
      yearsNote = a.requiredYears === null ? 'No work experience listed; projects used instead' : `Job asks for ${a.requiredYears}+ years; no work experience listed`;
    } else if (a.entryCount === 0) {
      yearsNote = 'No experience or projects listed';
    } else if (a.requiredYears !== null) {
      years = clamp(a.totalYears / a.requiredYears, 0, 1) * P.years;
      yearsNote = `${a.totalYears} years found vs ${a.requiredYears}+ required`;
    } else {
      years = P.years * EXPERIENCE_RULES.noRequirementYearsCredit;
      yearsNote = `${a.totalYears} years found; job states no minimum`;
    }

    return {
      breakdown: [
        item('Descriptive bullets', detail, P.detail, `${a.detailedItems} of ${a.itemCount} ${src} lines have enough detail`),
        item('Action verbs', verbs, P.actionVerbs, `${a.actionVerbItems} of ${a.itemCount} ${src} lines start with an action verb`),
        item('Quantified results', quant, P.quantified, `${a.quantifiedItems} lines contain numbers/metrics (target ${EXPERIENCE_RULES.quantifiedTarget})`),
        item('Years of experience', years, P.years, yearsNote),
      ],
    };
  }

  // ── Formatting (10) ───────────────────────────────────────
  private formatting(a: FormattingAnalysis): Part {
    const P = FORMATTING_RULES.points;

    let text = P.text;
    let textNote = 'Text extracts cleanly';
    if (!a.textExtractable) {
      text = 0;
      textNote = 'Little or no text could be extracted (scanned or image-based file?)';
    } else if (a.specialCharRatio > FORMATTING_RULES.maxSpecialCharRatio * 2) {
      text = 0;
      textNote = `Many unusual characters (${Math.round(a.specialCharRatio * 100)}%)`;
    } else if (a.specialCharRatio > FORMATTING_RULES.maxSpecialCharRatio) {
      text = P.text / 2;
      textNote = `Some unusual characters (${Math.round(a.specialCharRatio * 100)}%)`;
    }

    const pages = a.pageCount ?? a.estimatedPages;
    let length = P.length;
    let lengthNote = `${a.wordCount} words, ~${pages} page(s)`;
    if (a.wordCount < FORMATTING_RULES.minWords) {
      length = 0;
      lengthNote = `Too short (${a.wordCount} words)`;
    } else if (pages > FORMATTING_RULES.maxPages + 1) {
      length = 0;
      lengthNote = `Too long (${pages} pages)`;
    } else if (pages > FORMATTING_RULES.maxPages) {
      length = P.length / 2;
      lengthNote = `Slightly long (${pages} pages)`;
    }

    const headings =
      a.standardHeadingCount >= FORMATTING_RULES.headingsFull
        ? P.headings
        : a.standardHeadingCount >= FORMATTING_RULES.headingsPartial
          ? P.headings / 2
          : 0;

    const layout = a.multiColumnSuspected ? 0 : P.layout;
    const bullets =
      a.bulletCount >= FORMATTING_RULES.bulletsFull ? P.bullets : a.bulletCount >= 1 ? P.bullets / 2 : 0;

    return {
      breakdown: [
        item('Readable text', text, P.text, textNote),
        item('Length', length, P.length, lengthNote),
        item('Standard section headings', headings, P.headings, `${a.standardHeadingCount} standard headings detected`),
        item('Simple layout', layout, P.layout, a.multiColumnSuspected ? 'Possible columns/tables that ATS may misread' : 'Single-column layout'),
        item('Bullet points', bullets, P.bullets, `${a.bulletCount} bullet lines`),
      ],
    };
  }

  // ── Education (5) ─────────────────────────────────────────
  private education(a: EducationAnalysis): Part {
    const P = EDUCATION_RULES.points;
    const entry = a.hasEntry ? P.entry : 0;
    const completeness = a.complete ? (a.hasDates ? P.completeness : P.completeness / 2) : 0;

    let level = 0;
    let levelNote: string;
    if (!a.hasEntry) {
      levelNote = 'No education listed';
    } else if (a.requiredLevel === null) {
      level = P.level;
      levelNote = 'Job states no degree requirement';
    } else if (a.highestLevel && a.highestLevel.rank >= a.requiredLevel.rank) {
      level = P.level;
      levelNote = `${a.highestLevel.label} meets the required ${a.requiredLevel.label}`;
    } else if (a.highestLevel) {
      level = P.level / 2;
      levelNote = `${a.highestLevel.label} found; job asks for ${a.requiredLevel.label}`;
    } else {
      levelNote = `Degree level not recognised; job asks for ${a.requiredLevel.label}`;
    }

    return {
      breakdown: [
        item('Education listed', entry, P.entry, a.hasEntry ? `${a.entries.length} entr${a.entries.length === 1 ? 'y' : 'ies'}` : 'No education entry found'),
        item('Entry completeness', completeness, P.completeness, a.complete ? (a.hasDates ? 'Institution, degree and dates present' : 'Dates missing') : 'Institution and/or degree missing'),
        item('Degree level', level, P.level, levelNote),
      ],
    };
  }
}
