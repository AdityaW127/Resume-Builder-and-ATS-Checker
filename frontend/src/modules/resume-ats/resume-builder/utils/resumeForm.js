/**
 * Field definitions drive both the form UI and the API payloads, so adding a field is a one-line change.
 * type: text | textarea | date | checkbox | select | url | email
 */
export const PERSONAL_FIELDS = [
  { name: 'fullName', label: 'Full name', type: 'text' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'text' },
  { name: 'location', label: 'Location', type: 'text', placeholder: 'City, State' },
  { name: 'linkedinUrl', label: 'LinkedIn URL', type: 'url', placeholder: 'https://linkedin.com/in/…' },
  { name: 'githubUrl', label: 'GitHub URL', type: 'url', placeholder: 'https://github.com/…' },
  { name: 'summary', label: 'Professional summary', type: 'textarea', wide: true },
];

export const SKILL_TYPES = ['TECHNICAL', 'SOFT', 'LANGUAGE', 'TOOL', 'OTHER'];

export const SECTIONS = {
  education: {
    label: 'Education',
    item: 'education entry',
    title: (e) => [e.degree, e.institution].filter(Boolean).join(' – '),
    fields: [
      { name: 'institution', label: 'Institution', type: 'text', required: true },
      { name: 'degree', label: 'Degree', type: 'text', required: true, placeholder: 'B.Tech' },
      { name: 'field', label: 'Field of study', type: 'text' },
      { name: 'startDate', label: 'Start date', type: 'date' },
      { name: 'endDate', label: 'End date', type: 'date' },
      { name: 'description', label: 'Details (CGPA, honours…)', type: 'textarea', wide: true },
    ],
  },
  experience: {
    label: 'Experience',
    item: 'experience entry',
    title: (e) => [e.position, e.company].filter(Boolean).join(' – '),
    fields: [
      { name: 'company', label: 'Company', type: 'text', required: true },
      { name: 'position', label: 'Position', type: 'text', required: true },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'startDate', label: 'Start date', type: 'date' },
      { name: 'endDate', label: 'End date', type: 'date', disabledWhen: (e) => e.isCurrent },
      { name: 'isCurrent', label: 'I currently work here', type: 'checkbox' },
      { name: 'description', label: 'Description (one bullet per line)', type: 'textarea', wide: true },
    ],
  },
  projects: {
    label: 'Projects',
    item: 'project',
    title: (e) => e.name,
    fields: [
      { name: 'name', label: 'Project name', type: 'text', required: true },
      { name: 'technologies', label: 'Technologies', type: 'text', placeholder: 'NestJS, React, PostgreSQL' },
      { name: 'projectUrl', label: 'Project URL', type: 'url', placeholder: 'https://…' },
      { name: 'description', label: 'Description (one bullet per line)', type: 'textarea', wide: true },
    ],
  },
  skills: {
    label: 'Skills',
    item: 'skill',
    title: (e) => e.skillName,
    fields: [
      { name: 'skillName', label: 'Skill', type: 'text', required: true },
      { name: 'skillType', label: 'Type', type: 'select', options: SKILL_TYPES },
    ],
  },
  certifications: {
    label: 'Certifications',
    item: 'certification',
    title: (e) => e.name,
    fields: [
      { name: 'name', label: 'Certification', type: 'text', required: true },
      { name: 'issuer', label: 'Issuer', type: 'text' },
      { name: 'issueDate', label: 'Issue date', type: 'date' },
      { name: 'credentialUrl', label: 'Credential URL', type: 'url', placeholder: 'https://…' },
    ],
  },
};

export const SECTION_KEYS = Object.keys(SECTIONS);

let counter = 0;
export const newKey = () => `k${++counter}`;

export function blankEntry(section) {
  const entry = { _key: newKey() };
  for (const f of SECTIONS[section].fields) entry[f.name] = f.type === 'checkbox' ? false : f.type === 'select' ? f.options[0] : '';
  return entry;
}

const toInput = (f, value) => {
  if (f.type === 'checkbox') return !!value;
  if (value == null) return f.type === 'select' ? f.options[0] : '';
  return f.type === 'date' ? String(value).slice(0, 10) : String(value);
};

/** API resume -> editable form state. */
export function toFormState(resume) {
  const sections = {};
  for (const key of SECTION_KEYS) {
    sections[key] = (resume[key] ?? []).map((row) => {
      const e = { _key: newKey(), id: row.id };
      for (const f of SECTIONS[key].fields) e[f.name] = toInput(f, row[f.name]);
      return e;
    });
  }
  const personal = {};
  for (const f of PERSONAL_FIELDS) personal[f.name] = toInput(f, resume[f.name]);
  return { title: resume.title, templateId: resume.templateId, personal, sections };
}

/** One server row -> form values (used to detect whether an entry actually changed). */
export function rowToValues(section, row) {
  const e = {};
  for (const f of SECTIONS[section].fields) e[f.name] = toInput(f, row[f.name]);
  return e;
}

/** Form values -> API payload. Empty optional strings become null so the backend can validate/clear them. */
export function toPayload(fields, values) {
  const out = {};
  for (const f of fields) {
    const v = values[f.name];
    if (f.type === 'checkbox') out[f.name] = !!v;
    else {
      const s = typeof v === 'string' ? v.trim() : v;
      out[f.name] = s === '' || s == null ? (f.required ? '' : null) : s;
    }
  }
  if (out.isCurrent) out.endDate = null;
  return out;
}

/** Returns a list of human-readable problems found before calling the API. */
export function validateForm(state) {
  const problems = [];
  if (!state.title.trim()) problems.push('Resume title is required.');
  for (const key of SECTION_KEYS) {
    const { label, fields } = SECTIONS[key];
    state.sections[key].forEach((entry, i) => {
      for (const f of fields.filter((x) => x.required)) {
        if (!String(entry[f.name] ?? '').trim()) problems.push(`${label} #${i + 1}: ${f.label} is required.`);
      }
      if (entry.startDate && entry.endDate && !entry.isCurrent && entry.endDate < entry.startDate) {
        problems.push(`${label} #${i + 1}: end date cannot be before start date.`);
      }
    });
  }
  return problems;
}
