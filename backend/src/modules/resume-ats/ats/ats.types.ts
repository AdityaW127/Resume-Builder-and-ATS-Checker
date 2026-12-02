import { ResumeData } from '../resume/resume-data';
import { CategoryKey } from './scoring/scoring-rules';

export type ResumeSectionKey = 'personal_info' | 'education' | 'experience' | 'skills' | 'projects' | 'certifications';
export type HeadingKey = 'summary' | 'education' | 'experience' | 'projects' | 'skills' | 'certifications' | 'other';

/** Everything the checker needs about one resume, regardless of where it came from. */
export interface AnalysisInput {
  source: 'upload' | 'builder';
  sourceName: string;
  data: ResumeData;
  text: string; // full plain text (raw text for uploads, rendered text for builder resumes)
  pageCount: number | null;
  headings: HeadingKey[]; // section headings detected (uploads) / non-empty sections (builder)
  educationText?: string; // raw text of the Education section (uploads only), used as a fallback for degree detection
}

export type KeywordKind = 'skill' | 'soft' | 'term';
export type Importance = 'required' | 'preferred';
export interface JdKeyword {
  keyword: string;
  kind: KeywordKind;
  importance: Importance; // 'preferred' when the job description lists it under Preferred / Nice to have
}

export interface KeywordAnalysis {
  jdKeywords: JdKeyword[];
  matched: JdKeyword[];
  missing: JdKeyword[];
}

export interface SectionState {
  key: ResumeSectionKey;
  label: string;
  /** 0..1 share of the section's points earned (decided here, converted to points by the scoring engine) */
  credit: number;
  status: 'complete' | 'partial' | 'missing';
  note: string;
}
export interface SectionAnalysis {
  sections: SectionState[];
}

export interface SkillsAnalysis {
  jdSkills: string[];
  inSkillsSection: string[];
  textOnly: string[];
  missing: string[];
  resumeSkills: string[];
  preferredSkills: string[]; // subset of jdSkills that the job only lists as preferred
}

export interface ExperienceAnalysis {
  entryCount: number;
  usingProjectsFallback: boolean;
  includesProjects: boolean; // project bullets were assessed together with a thin experience section
  itemCount: number;
  detailedItems: number;
  actionVerbItems: number;
  quantifiedItems: number;
  totalYears: number;
  requiredYears: number | null;
  asOf: string;
}

export interface FormattingAnalysis {
  source: 'upload' | 'builder';
  wordCount: number;
  pageCount: number | null;
  estimatedPages: number;
  textExtractable: boolean;
  specialCharRatio: number;
  multiColumnSuspected: boolean;
  standardHeadingCount: number;
  bulletCount: number;
  hasEmail: boolean;
  hasPhone: boolean;
}

export interface EducationAnalysis {
  entries: { institution: string; degree: string }[];
  hasEntry: boolean;
  complete: boolean; // at least one entry with institution AND degree
  hasDates: boolean;
  highestLevel: { rank: number; label: string } | null;
  requiredLevel: { rank: number; label: string } | null;
}

export interface Analysis {
  keyword: KeywordAnalysis;
  sections: SectionAnalysis;
  skills: SkillsAnalysis;
  experience: ExperienceAnalysis;
  formatting: FormattingAnalysis;
  education: EducationAnalysis;
}

export type Severity = 'INFO' | 'WARNING' | 'CRITICAL';
export interface SuggestionItem {
  category: CategoryKey;
  message: string;
  severity: Severity;
}

export interface BreakdownItem {
  name: string;
  earned: number;
  max: number;
  note: string;
}

export interface CategoryScore {
  category: CategoryKey;
  label: string;
  score: number; // integer
  maxScore: number;
  status: 'pass' | 'warning' | 'fail';
  breakdown: BreakdownItem[];
}

export interface ScoreResult {
  total: number;
  categories: CategoryScore[];
}
