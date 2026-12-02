/**
 * ALL scoring constants live here. The score is a pure function of (analysis, these rules):
 * same resume + same job description => same score.
 */
export const CATEGORY = {
  KEYWORD: 'keyword_match',
  SECTIONS: 'section_completeness',
  SKILLS: 'skills_match',
  EXPERIENCE: 'experience_quality',
  FORMATTING: 'formatting',
  EDUCATION: 'education',
} as const;

export type CategoryKey = (typeof CATEGORY)[keyof typeof CATEGORY];

/** Display / storage order of categories. */
export const CATEGORY_ORDER: CategoryKey[] = [
  CATEGORY.KEYWORD,
  CATEGORY.SECTIONS,
  CATEGORY.SKILLS,
  CATEGORY.EXPERIENCE,
  CATEGORY.FORMATTING,
  CATEGORY.EDUCATION,
];

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  keyword_match: 'Keyword Match',
  section_completeness: 'Section Completeness',
  skills_match: 'Skills Match',
  experience_quality: 'Experience Quality',
  formatting: 'Formatting',
  education: 'Education',
};

/** Spec section 18 — must total 100. */
export const CATEGORY_WEIGHTS: Record<CategoryKey, number> = {
  keyword_match: 30,
  section_completeness: 20,
  skills_match: 20,
  experience_quality: 15,
  formatting: 10,
  education: 5,
};

/** ratio >= pass => "pass"; ratio >= warning => "warning"; otherwise "fail". */
export const STATUS_THRESHOLDS = { pass: 0.75, warning: 0.4 };

export const KEYWORD_RULES = {
  weight: { skill: 1, soft: 0.5, term: 0.5 },
  maxGeneralTerms: 10, // non-dictionary words taken from the JD
  minTermOccurrences: 2, // a general word must appear this often in the JD
  preferredMultiplier: 0.5, // keywords only listed under "Preferred / Nice to have" count half
};

/** Points per section; must total CATEGORY_WEIGHTS.section_completeness (20). */
export const SECTION_POINTS = {
  personal_info: 4,
  education: 4,
  experience: 5,
  skills: 4,
  projects: 2,
  certifications: 1,
};
export const SECTION_RULES = {
  fullSkillCount: 5, // skills needed for full credit in the Skills section
  minDescriptionWords: 10, // an experience entry needs this much text to count as detailed
};

export const SKILLS_RULES = {
  sectionCredit: 1, // JD skill listed in the Skills section
  textOnlyCredit: 0.5, // JD skill only mentioned elsewhere in the resume
  fallbackSkillTarget: 8, // JD names no known skills: score by how many skills the resume lists
  preferredWeight: 0.5, // preferred (nice-to-have) skills count half
};

/** Points per sub-rule; must total CATEGORY_WEIGHTS.experience_quality (15). */
export const EXPERIENCE_RULES = {
  points: { detail: 4, actionVerbs: 3, quantified: 3, years: 5 },
  minItems: 3, // denominators never go below this, so one great bullet can't max the score
  actionVerbTargetRatio: 0.6,
  quantifiedTarget: 3,
  detailMinWords: 10,
  noRequirementYearsCredit: 1, // JD states no years requirement and resume has experience
  projectsFallbackYearsCredit: 0.5, // no work experience, but projects exist
  poolProjectsBelow: 6, // fewer experience bullets than this: project bullets are assessed together with them
};

/** Points per sub-rule; must total CATEGORY_WEIGHTS.formatting (10). */
export const FORMATTING_RULES = {
  points: { text: 3, length: 2, headings: 2, layout: 2, bullets: 1 },
  minWords: 150,
  maxPages: 2,
  wordsPerPage: 500, // used to estimate pages when the file has no page count (DOCX / builder)
  maxSpecialCharRatio: 0.05,
  multiColumnLineRatio: 0.25,
  headingsFull: 4,
  headingsPartial: 2,
  bulletsFull: 3,
};

/** Points per sub-rule; must total CATEGORY_WEIGHTS.education (5). */
export const EDUCATION_RULES = {
  points: { entry: 2, completeness: 1, level: 2 },
};

export const MAX_SUGGESTIONS = 20;
