import { Injectable } from '@nestjs/common';
import { ResumeData } from '../../resume/resume-data';
import { SectionAnalysis, SectionState } from '../ats.types';
import { SECTION_RULES } from '../scoring/scoring-rules';
import { degreeRanks } from '../utils/degree';
import { wordCount } from '../utils/text';

const status = (credit: number): SectionState['status'] => (credit >= 1 ? 'complete' : credit > 0 ? 'partial' : 'missing');

/** Checks the six standard sections and decides how complete each one is (0..1). Points are assigned by the scoring engine. */
@Injectable()
export class SectionCheckerService {
  analyze(data: ResumeData, educationText?: string): SectionAnalysis {
    const p = data.personal;
    const personalChecks = [
      { ok: !!p.fullName?.trim(), missing: 'name' },
      { ok: !!p.email?.trim(), missing: 'email' },
      { ok: !!p.phone?.trim(), missing: 'phone number' },
      { ok: !!(p.location?.trim() || p.linkedinUrl?.trim() || p.githubUrl?.trim()), missing: 'location or LinkedIn/GitHub link' },
    ];
    const personalCredit = personalChecks.filter((c) => c.ok).length / personalChecks.length;
    const personalMissing = personalChecks.filter((c) => !c.ok).map((c) => c.missing);

    // A parsing miss must not erase a degree that is plainly written in the Education section.
    const edComplete =
      data.education.some((e) => e.institution?.trim() && e.degree?.trim()) ||
      (data.education.some((e) => e.institution?.trim()) && degreeRanks(educationText ?? '').length > 0);
    const edCredit = edComplete ? 1 : data.education.length ? 0.5 : 0;

    const expDetailed = data.experience.some(
      (e) => (e.company?.trim() || e.position?.trim()) && wordCount(e.description ?? '') >= SECTION_RULES.minDescriptionWords,
    );
    const expCredit = expDetailed ? 1 : data.experience.length ? 0.5 : 0;

    const skillCount = data.skills.length;
    const skillCredit = skillCount >= SECTION_RULES.fullSkillCount ? 1 : skillCount > 0 ? 0.5 : 0;

    const projComplete = data.projects.some((x) => x.name?.trim() && wordCount(x.description ?? '') >= 5);
    const projCredit = projComplete ? 1 : data.projects.length ? 0.5 : 0;

    const certCredit = data.certifications.length ? 1 : 0;

    const mk = (key: SectionState['key'], label: string, credit: number, note: string): SectionState => ({
      key,
      label,
      credit,
      status: status(credit),
      note,
    });

    return {
      sections: [
        mk('personal_info', 'Personal Information', personalCredit, personalMissing.length ? `Missing: ${personalMissing.join(', ')}` : 'Name, email, phone and location/profile link present'),
        mk('education', 'Education', edCredit, edComplete ? 'Institution and degree present' : data.education.length ? 'Entry found but institution or degree is missing' : 'No education section found'),
        mk('experience', 'Experience', expCredit, expDetailed ? 'Experience with descriptions present' : data.experience.length ? 'Entries found but descriptions are missing or too short' : 'No experience section found'),
        mk('skills', 'Skills', skillCredit, skillCount >= SECTION_RULES.fullSkillCount ? `${skillCount} skills listed` : skillCount ? `Only ${skillCount} skills listed (aim for ${SECTION_RULES.fullSkillCount}+)` : 'No skills section found'),
        mk('projects', 'Projects', projCredit, projComplete ? 'Projects with descriptions present' : data.projects.length ? 'Projects found but descriptions are missing or short' : 'No projects section found'),
        mk('certifications', 'Certifications', certCredit, certCredit ? `${data.certifications.length} certification(s) listed` : 'No certifications section found'),
      ],
    };
  }
}
