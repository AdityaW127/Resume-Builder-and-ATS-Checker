import { Injectable } from '@nestjs/common';
import { AnalysisInput, FormattingAnalysis } from '../ats.types';
import { FORMATTING_RULES } from '../scoring/scoring-rules';
import { isBulletLine, wordCount } from '../utils/text';
import { descriptionItems } from '../utils/resume-text';

// Anything outside normal Latin text, typographic punctuation, currency signs and bullet glyphs counts as "unusual".
const UNUSUAL_RE = /[^\x20-\x7E\n\r\t\u00A0\u00C0-\u024F\u2018-\u201D\u2013\u2014\u2022\u2023\u2043\u2219\u00B7\u25A0-\u25FF\uF000-\uF0FF\u20B9\u20AC\u00A3]/g;

/** Measures layout/readability signals. Reports facts only — the scoring engine decides what they are worth. */
@Injectable()
export class FormattingCheckerService {
  analyze(input: AnalysisInput): FormattingAnalysis {
    const isUpload = input.source === 'upload';
    const text = input.text;
    const words = wordCount(text);
    const nonSpace = text.replace(/\s+/g, '');

    const lines = text.split('\n').filter((l) => l.trim());
    let multiColumn = false;
    let bulletCount: number;
    let specialCharRatio = 0;
    let textExtractable = true;

    if (isUpload) {
      textExtractable = nonSpace.length >= 200;
      specialCharRatio = nonSpace.length ? (nonSpace.match(UNUSUAL_RE)?.length ?? 0) / nonSpace.length : 0;
      const gapLines = lines.filter((l) => /\S( {3,}|\t)\S/.test(l)).length;
      multiColumn = lines.length >= 10 && gapLines / lines.length > FORMATTING_RULES.multiColumnLineRatio;
      bulletCount = lines.filter(isBulletLine).length;
    } else {
      // Builder resumes render multi-line descriptions as bullets in every template.
      const descs = [...input.data.experience.map((e) => e.description), ...input.data.projects.map((p) => p.description)];
      bulletCount = descs.reduce((n, d) => {
        const items = descriptionItems(d);
        return n + (items.length > 1 ? items.length : 0);
      }, 0);
    }

    return {
      source: input.source,
      wordCount: words,
      pageCount: input.pageCount,
      estimatedPages: Math.max(1, Math.ceil(words / FORMATTING_RULES.wordsPerPage)),
      textExtractable,
      specialCharRatio: Math.round(specialCharRatio * 1000) / 1000,
      multiColumnSuspected: multiColumn,
      standardHeadingCount: input.headings.filter((h) => h !== 'other').length,
      bulletCount,
      hasEmail: !!input.data.personal.email,
      hasPhone: !!input.data.personal.phone,
    };
  }
}
