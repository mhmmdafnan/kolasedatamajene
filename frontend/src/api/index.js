// Satu pintu untuk semua pemanggilan API. Detail endpoint: backend/API.md
import { downloadFile, http, previewFile } from "./client";
import { createResource } from "./resource";

export const authApi = {
  me: () => http.get("/auth/me"),
  login: (email, password) => http.post("/auth/login", { email, password }),
  logout: () => http.post("/auth/logout"),
  changePassword: (current_password, new_password) =>
    http.post("/auth/change-password", { current_password, new_password }),
};

export const dashboardApi = {
  get: (year) => http.get("/dashboard", { year }),
};

export const contentApi = {
  getGeneral: () => http.get("/content/general"),
  updateGeneral: (body) => http.put("/content/general", body),
};

export const institutionsApi = {
  ...createResource("/institutions"),
  setStatus: (id, is_active) => http.patch(`/institutions/${id}/status`, { is_active }),
};

export const usersApi = {
  ...createResource("/users"),
  setStatus: (id, is_active) => http.patch(`/users/${id}/status`, { is_active }),
  resetPassword: (id) => http.post(`/users/${id}/reset-password`),
};

export const plansApi = createResource("/plans");
export const realisationsApi = createResource("/realisations");

export const teamSkApi = {
  ...createResource("/team-sk"),
  download: (sk) => downloadFile(`/team-sk/${sk.id}/file`, sk.file_original_name),
  preview: (sk) => previewFile(`/team-sk/${sk.id}/file`, sk.file_original_name),
};

export const legalBasesApi = {
  ...createResource("/legal-bases"),
  download: (lb) => downloadFile(`/legal-bases/${lb.id}/file`, lb.file_original_name),
  preview: (lb) => previewFile(`/legal-bases/${lb.id}/file`, lb.file_original_name),
};

export const documentsApi = {
  list: (query) => http.get("/documents", query),
  upload: (formData) => http.post("/documents", formData),
  update: (id, body) => http.patch(`/documents/${id}`, body),
  remove: (id) => http.delete(`/documents/${id}`),
  download: (doc) => downloadFile(`/documents/${doc.id}/download`, doc.original_name),
  preview: (doc) => previewFile(`/documents/${doc.id}/download`, doc.original_name),
};

export const activityLogsApi = {
  list: (query) => http.get("/activity-logs", query),
};

export const statsApi = {
  visit: (page, new_visitor) => http.post("/stats/visit", { page, new_visitor }),
  publicSummary: () => http.get("/stats/public"),
  institution: (query) => http.get("/stats/institution", query),
  overview: (year) => http.get("/stats/overview", { year }),
  exportXlsx: (year) => downloadFile(`/stats/export?year=${year}`, `statistik-penggunaan-${year}.xlsx`),
};
