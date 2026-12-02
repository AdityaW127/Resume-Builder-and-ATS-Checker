/**
 * Plain, database-agnostic shape of a structured resume.
 * Used by: PDF templates (export) and the ATS engine (both Flow A parsed uploads and Flow B builder resumes).
 * Dates are ISO strings ("YYYY-MM-DD") or null.
 */
export interface PersonalData {
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  summary?: string | null;
}

export interface EducationData {
  institution: string;
  degree: string;
  field?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
}

export interface ExperienceData {
  company: string;
  position: string;
  location?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isCurrent: boolean;
  description?: string | null;
}

export interface ProjectData {
  name: string;
  description?: string | null;
  technologies?: string | null;
  projectUrl?: string | null;
}

export interface SkillData {
  skillName: string;
  skillType?: string | null;
}

export interface CertificationData {
  name: string;
  issuer?: string | null;
  issueDate?: string | null;
  credentialUrl?: string | null;
}

export interface ResumeData {
  personal: PersonalData;
  education: EducationData[];
  experience: ExperienceData[];
  projects: ProjectData[];
  skills: SkillData[];
  certifications: CertificationData[];
}

const iso = (d: unknown): string | null => (d instanceof Date ? d.toISOString().slice(0, 10) : null);

/** Maps a Prisma resume (with its relations included) to ResumeData. Sections are expected pre-ordered. */
export function toResumeData(r: any): ResumeData {
  return {
    personal: {
      fullName: r.fullName,
      email: r.email,
      phone: r.phone,
      location: r.location,
      linkedinUrl: r.linkedinUrl,
      githubUrl: r.githubUrl,
      summary: r.summary,
    },
    education: (r.education ?? []).map((e: any) => ({
      institution: e.institution,
      degree: e.degree,
      field: e.field,
      startDate: iso(e.startDate),
      endDate: iso(e.endDate),
      description: e.description,
    })),
    experience: (r.experience ?? []).map((e: any) => ({
      company: e.company,
      position: e.position,
      location: e.location,
      startDate: iso(e.startDate),
      endDate: iso(e.endDate),
      isCurrent: !!e.isCurrent,
      description: e.description,
    })),
    projects: (r.projects ?? []).map((p: any) => ({
      name: p.name,
      description: p.description,
      technologies: p.technologies,
      projectUrl: p.projectUrl,
    })),
    skills: (r.skills ?? []).map((s: any) => ({ skillName: s.skillName, skillType: s.skillType })),
    certifications: (r.certifications ?? []).map((c: any) => ({
      name: c.name,
      issuer: c.issuer,
      issueDate: iso(c.issueDate),
      credentialUrl: c.credentialUrl,
    })),
  };
}
