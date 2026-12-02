import apiClient from '../../../../core/api/apiClient';

const data = (r) => r.data;

/** Step 1 of Flow A: validates, parses and stores the file; returns { fileId, parsed, warnings, ... }. */
export function uploadResume(file) {
  const body = new FormData();
  body.append('file', file);
  return apiClient.post('/ats/resumes/upload', body).then(data);
}

export const checkUpload = (fileId, jobDescription) => apiClient.post('/ats/check', { fileId, jobDescription }).then(data);
export const checkResume = (resumeId, jobDescription) => apiClient.post(`/ats/check/resume/${resumeId}`, { jobDescription }).then(data);

export const listReports = (resumeId) => apiClient.get('/ats/reports', { params: resumeId ? { resumeId } : {} }).then(data);
export const getReport = (id) => apiClient.get(`/ats/reports/${id}`).then(data);
export const deleteReport = (id) => apiClient.delete(`/ats/reports/${id}`).then(data);
