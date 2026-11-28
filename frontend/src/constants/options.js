export const ROLE_LABELS = {
  public: "Publik",
  internal: "Internal",
  super_admin: "Super Admin",
};

export const STATUS_BADGES = {
  draft: ["Draf", "gray"],
  planned: ["Direncanakan", "blue"],
  completed: ["Selesai", "green"],
  cancelled: ["Dibatalkan", "red"],
  published: ["Dipublikasikan", "green"],
};

export const PLAN_STATUS_OPTIONS = [
  { value: "draft", label: "Draf" },
  { value: "planned", label: "Direncanakan" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

export const REALISATION_STATUS_OPTIONS = [
  { value: "draft", label: "Draf" },
  { value: "published", label: "Dipublikasikan" },
];

export const VISIBILITY_OPTIONS = [
  { value: "public", label: "Publik (semua orang)" },
  { value: "internal", label: "Internal (wajib login)" },
];

export const DOCUMENT_TYPE_OPTIONS = [
  { value: "invitation", label: "Undangan" },
  { value: "material", label: "Materi" },
  { value: "documentation", label: "Dokumentasi" },
  { value: "minutes", label: "Notula" },
  { value: "report", label: "Laporan" },
  { value: "other", label: "Lainnya" },
];

export const INSTITUTION_TYPE_OPTIONS = [
  { value: "bps", label: "BPS" },
  { value: "opd", label: "OPD" },
  { value: "lainnya", label: "Lainnya" },
];

export const labelOf = (options, value, fallback = "—") =>
  options.find((o) => o.value === value)?.label ?? fallback;

export const documentTypeLabel = (type) => labelOf(DOCUMENT_TYPE_OPTIONS, type, "Dokumen");
