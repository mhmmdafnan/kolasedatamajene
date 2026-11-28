import { http } from "./client";

/** Kumpulan fungsi CRUD standar untuk satu endpoint, misal createResource("/plans"). */
export function createResource(base) {
  return {
    list: (query) => http.get(base, query),
    get: (id) => http.get(`${base}/${id}`),
    create: (body) => http.post(base, body),
    update: (id, body) => http.put(`${base}/${id}`, body),
    remove: (id) => http.delete(`${base}/${id}`),
  };
}
