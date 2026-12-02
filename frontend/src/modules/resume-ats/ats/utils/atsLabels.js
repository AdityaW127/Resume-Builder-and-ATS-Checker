export const MIN_JD_LENGTH = 50;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Overall score -> status used for colour (the score itself always comes from the backend). */
export const scoreStatus = (score) => (score >= 75 ? 'pass' : score >= 50 ? 'warning' : 'fail');
export const scoreLabel = (score) => (score >= 75 ? 'Strong match' : score >= 50 ? 'Fair match' : 'Needs work');

export const SEVERITY_LABEL = { CRITICAL: 'Critical', WARNING: 'Improve', INFO: 'Tip' };

export const KIND_LABEL = { skill: 'Skill', soft: 'Soft skill', term: 'Term' };

export const SOURCE_LABEL = { UPLOAD: 'Uploaded file', BUILDER: 'Resume Builder' };

export function validateFile(file) {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext !== 'pdf' && ext !== 'docx') return 'Unsupported file type. Choose a PDF or DOCX file.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_UPLOAD_BYTES) return 'This file is larger than 5 MB.';
  return '';
}
