import { Analysis, ScoreResult } from '../ats.types';
import { CategoryKey } from '../scoring/scoring-rules';

/** Per-category detail blobs stored with each report section (what the report page shows beyond the numbers). */
export function buildDetails(analysis: Analysis, score: ScoreResult): Record<CategoryKey, Record<string, unknown>> {
  const breakdown = (key: CategoryKey) => score.categories.find((c) => c.category === key)!.breakdown;
  const sectionBreakdown = breakdown('section_completeness');
  const sections = analysis.sections.sections;

  return {
    keyword_match: {
      matched: analysis.keyword.matched,
      missing: analysis.keyword.missing,
      totalKeywords: analysis.keyword.jdKeywords.length,
      matchPercent: analysis.keyword.jdKeywords.length
        ? Math.round((analysis.keyword.matched.length / analysis.keyword.jdKeywords.length) * 100)
        : 0,
      breakdown: breakdown('keyword_match'),
    },
    section_completeness: {
      sections: sections.map((s, i) => ({
        key: s.key,
        label: s.label,
        status: s.status,
        note: s.note,
        earned: sectionBreakdown[i]?.earned ?? 0,
        max: sectionBreakdown[i]?.max ?? 0,
      })),
      detected: sections.filter((s) => s.status !== 'missing').map((s) => s.label),
      weak: sections.filter((s) => s.status === 'partial').map((s) => s.label),
      missing: sections.filter((s) => s.status === 'missing').map((s) => s.label),
      breakdown: sectionBreakdown,
    },
    skills_match: {
      jdSkills: analysis.skills.jdSkills,
      matched: analysis.skills.inSkillsSection,
      textOnly: analysis.skills.textOnly,
      missing: analysis.skills.missing,
      resumeSkills: analysis.skills.resumeSkills,
      preferredSkills: analysis.skills.preferredSkills,
      breakdown: breakdown('skills_match'),
    },
    experience_quality: { ...analysis.experience, breakdown: breakdown('experience_quality') },
    formatting: { ...analysis.formatting, breakdown: breakdown('formatting') },
    education: { ...analysis.education, breakdown: breakdown('education') },
  };
}
