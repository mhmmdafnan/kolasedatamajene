export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:4000/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Komponen (misal AuthContext) bisa mendengarkan masalah sesi: 401 / wajib ganti password.
const authListeners = new Set();
export function onAuthProblem(listener) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

const DEFAULT_MESSAGES = {
  401: "Sesi Anda berakhir. Silakan login kembali.",
  403: "Anda tidak memiliki akses untuk tindakan ini.",
  404: "Data tidak ditemukan.",
  413: "File terlalu besar.",
  429: "Terlalu banyak permintaan. Coba lagi beberapa saat lagi.",
};

function buildUrl(path, query) {
  const url = new URL(API_URL + path);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "" && value !== false) {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url;
}

async function rawFetch(url, options) {
  try {
    return await fetch(url, { credentials: "include", ...options });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi atau pastikan backend berjalan.", 0, "NETWORK");
  }
}

async function toApiError(response) {
  const payload = await response.json().catch(() => ({}));
  const err = new ApiError(
    payload.error || DEFAULT_MESSAGES[response.status] || "Terjadi kesalahan. Coba lagi.",
    response.status,
    payload.code,
  );
  if (response.status === 401 || err.code === "PASSWORD_CHANGE_REQUIRED") {
    authListeners.forEach((fn) => fn(err));
  }
  return err;
}

export async function request(path, { method = "GET", body, query, signal } = {}) {
  const isForm = body instanceof FormData;
  const response = await rawFetch(buildUrl(path, query), {
    method,
    signal,
    headers: body !== undefined && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
  if (!response.ok) throw await toApiError(response);
  return response.json().catch(() => ({}));
}

export const http = {
  get: (path, query) => request(path, { query }),
  post: (path, body) => request(path, { method: "POST", body }),
  put: (path, body) => request(path, { method: "PUT", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  delete: (path) => request(path, { method: "DELETE" }),
};

async function fetchBlob(path, query) {
  const response = await rawFetch(buildUrl(path, query));
  if (!response.ok) throw await toApiError(response);
  return response.blob();
}

/** Unduh file lewat API (cookie login ikut terkirim). */
export async function downloadFile(path, filename) {
  const blob = await fetchBlob(path);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "dokumen";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const PREVIEWABLE = /^(application\/pdf|image\/(png|jpeg|webp))$/;

/** Buka pratinjau PDF/gambar di tab baru. Jenis lain otomatis diunduh. */
export async function previewFile(path, filename) {
  const blob = await fetchBlob(path, { inline: 1 });
  if (!PREVIEWABLE.test(blob.type)) {
    return downloadFile(path, filename);
  }
  const url = URL.createObjectURL(blob);
  // Catatan: opsi "noopener" membuat window.open selalu mengembalikan null,
  // jadi opener diputus manual setelah tab terbuka.
  const win = window.open(url, "_blank");
  if (win) win.opener = null;
  if (!win) {
    // Popup diblokir browser -> unduh saja.
    URL.revokeObjectURL(url);
    return downloadFile(path, filename);
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
