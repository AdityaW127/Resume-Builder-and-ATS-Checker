import apiClient from '../../../../core/api/apiClient';

const data = (r) => r.data;

export const listResumes = () => apiClient.get('/resumes').then(data);
export const getResume = (id) => apiClient.get(`/resumes/${id}`).then(data);
export const createResume = (payload) => apiClient.post('/resumes', payload).then(data);
export const updateResume = (id, payload) => apiClient.patch(`/resumes/${id}`, payload).then(data);
export const deleteResume = (id) => apiClient.delete(`/resumes/${id}`).then(data);

export const createVersion = (id) => apiClient.post(`/resumes/${id}/versions`).then(data);

export const addEntry = (id, section, payload) => apiClient.post(`/resumes/${id}/${section}`, payload).then(data);
export const updateEntry = (id, section, entryId, payload) => apiClient.patch(`/resumes/${id}/${section}/${entryId}`, payload).then(data);
export const deleteEntry = (id, section, entryId) => apiClient.delete(`/resumes/${id}/${section}/${entryId}`).then(data);
export const reorderEntries = (id, section, ids) => apiClient.patch(`/resumes/${id}/${section}/reorder`, { ids }).then(data);

/** Returns the PDF as a Blob. */
export const exportResume = (id, templateId) =>
  apiClient.post(`/resumes/${id}/export`, templateId ? { templateId } : {}, { responseType: 'blob' }).then(data);
