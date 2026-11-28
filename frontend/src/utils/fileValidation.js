/**
 * Validasi file SEBELUM diunggah.
 *
 * Penting: validasi di browser hanya lapisan pertama (bisa dilewati orang yang
 * mengirim request langsung ke API). Pemeriksaan yang sama dan lebih ketat tetap
 * dilakukan di backend (backend/src/services/storage.js).
 */

export const MAX_UPLOAD_MB = Number(import.meta.env?.VITE_MAX_UPLOAD_MB || 15);

const OFFICE = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

/** Ekstensi yang diizinkan -> MIME yang wajar + jenis isi file (magic bytes). */
export const ALLOWED_TYPES = {
  pdf: { mimes: ["application/pdf"], kind: "pdf" },
  jpg: { mimes: ["image/jpeg"], kind: "jpeg" },
  jpeg: { mimes: ["image/jpeg"], kind: "jpeg" },
  png: { mimes: ["image/png"], kind: "png" },
  webp: { mimes: ["image/webp"], kind: "webp" },
  docx: { mimes: [OFFICE.docx], kind: "zip" },
  pptx: { mimes: [OFFICE.pptx], kind: "zip" },
  xlsx: { mimes: [OFFICE.xlsx], kind: "zip" },
};

export const ACCEPT_ATTR = Object.keys(ALLOWED_TYPES).map((e) => `.${e}`).join(",");
export const ALLOWED_TEXT = "PDF, JPG, PNG, WEBP, DOCX, PPTX, XLSX";

// Ekstensi yang bisa dieksekusi/berisi skrip. Ditolak walau tersembunyi di tengah nama,
// contoh: "laporan.php.pdf" atau "undangan.pdf.exe".
const DANGEROUS_EXTENSIONS = new Set([
  "exe", "msi", "bat", "cmd", "com", "scr", "pif", "cpl", "dll", "sys", "lnk", "hta", "reg",
  "js", "mjs", "jse", "vbs", "vbe", "wsf", "wsh", "ps1", "psm1", "sh", "bash", "py", "pl", "rb",
  "php", "php3", "php4", "php5", "phtml", "phar", "asp", "aspx", "jsp", "cgi",
  "html", "htm", "xhtml", "shtml", "svg", "xml", "swf", "jar", "apk", "app", "iso", "img",
  "docm", "dotm", "xlsm", "xltm", "xlam", "pptm", "potm", "ppsm",
]);

const MAGIC_CHECKS = {
  pdf: (b) => ascii(b, 0, 5) === "%PDF-",
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v),
  webp: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP",
  zip: (b) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04,
};

// Pola konten aktif (skrip/makro/objek tertanam) yang tidak dibutuhkan dokumen kantor biasa.
// Aturan yang sama dipakai di backend (services/storage.js).
export const ACTIVE_CONTENT = {
  // /JS hanya jika diikuti pemisah, supaya nama font seperti "/JSABCD+Arial" tidak ikut tertolak.
  pdf: /\/(?:JavaScript|JS(?=[\s(<[/])|Launch|EmbeddedFile|RichMedia|XFA)/,
  zip: /vbaProject\.bin|vbaData\.xml|activeX|oleObject/,
};

function ascii(bytes, start, end) {
  return String.fromCharCode(...bytes.slice(start, end));
}

const latin1 = (bytes) => new TextDecoder("latin1").decode(bytes);

async function readBytes(file, length) {
  const blob = length ? file.slice(0, length) : file;
  return new Uint8Array(await blob.arrayBuffer());
}

/** Cek nama file. Mengembalikan pesan error atau null. */
export function checkFileName(name) {
  const raw = String(name || "");
  if (!raw.trim()) return "Nama file tidak valid.";
  if (raw.length > 200) return "Nama file terlalu panjang (maksimal 200 karakter).";
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f<>:"/\\|?*]/.test(raw)) return "Nama file mengandung karakter yang tidak diizinkan.";
  if (/^\./.test(raw)) return "Nama file tidak boleh diawali titik.";

  const parts = raw.toLowerCase().split(".");
  if (parts.length < 2) return `File harus memiliki ekstensi (${ALLOWED_TEXT}).`;
  const ext = parts[parts.length - 1];
  if (parts.slice(1).some((p) => DANGEROUS_EXTENSIONS.has(p.trim()))) {
    return "Nama file mengandung ekstensi berbahaya (misal .exe, .php, .js, .html). File ditolak.";
  }
  if (!ALLOWED_TYPES[ext]) return `Format .${ext} tidak diizinkan. Gunakan ${ALLOWED_TEXT}.`;
  return null;
}

/**
 * Validasi lengkap. Mengembalikan { ok: true } atau { ok: false, error }.
 */
export async function validateUploadFile(file, { maxMb = MAX_UPLOAD_MB } = {}) {
  if (!file) return { ok: false, error: "Pilih file terlebih dahulu." };

  const nameError = checkFileName(file.name);
  if (nameError) return { ok: false, error: nameError };

  if (file.size === 0) return { ok: false, error: "File kosong (0 byte)." };
  if (file.size > maxMb * 1024 * 1024) return { ok: false, error: `Ukuran file maksimal ${maxMb} MB.` };

  const ext = file.name.toLowerCase().split(".").pop();
  const rule = ALLOWED_TYPES[ext];

  // MIME dari browser bisa kosong untuk file Office; jika ada, harus cocok dengan ekstensi.
  if (file.type && !rule.mimes.includes(file.type)) {
    return { ok: false, error: `Isi file tidak sesuai dengan ekstensi .${ext}.` };
  }

  let bytes;
  try {
    bytes = await readBytes(file);
  } catch {
    return { ok: false, error: "File tidak dapat dibaca." };
  }

  // Cek isi file yang sebenarnya, supaya file .exe yang di-rename jadi .pdf tertolak.
  if (!MAGIC_CHECKS[rule.kind](bytes)) {
    return { ok: false, error: `Isi file bukan ${ext.toUpperCase()} yang valid. Mungkin file rusak atau sudah diganti namanya.` };
  }

  const pattern = ACTIVE_CONTENT[rule.kind];
  if (pattern && pattern.test(latin1(bytes))) {
    return {
      ok: false,
      error: rule.kind === "pdf"
        ? "PDF ini berisi JavaScript, aksi otomatis, atau file tersisip, sehingga ditolak demi keamanan. Simpan ulang sebagai PDF biasa (Print → Save as PDF) lalu unggah lagi."
        : "Dokumen Office ini berisi makro atau objek tersisip, sehingga ditolak demi keamanan. Simpan ulang sebagai .docx/.xlsx/.pptx biasa tanpa makro.",
    };
  }

  return { ok: true };
}
