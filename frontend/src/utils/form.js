/** Isi form dari data lama (untuk edit) dengan nilai default; null -> "" dan angka -> string. */
export function toFormValues(initial, defaults) {
  const values = {};
  for (const [key, def] of Object.entries(defaults)) {
    const v = initial?.[key];
    if (v === null || v === undefined) values[key] = def;
    else if (typeof v === "number" && typeof def === "string") values[key] = String(v);
    else values[key] = v;
  }
  return values;
}

export const idOrNull = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

/** Bangun FormData (untuk upload) dari objek. Nilai null/"" tidak dikirim. */
export function toFormData(values, file) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === "") continue;
    fd.append(key, typeof value === "object" ? JSON.stringify(value) : String(value));
  }
  if (file) fd.append("file", file);
  return fd;
}
