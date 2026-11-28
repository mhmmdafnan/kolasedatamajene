import { useState } from "react";
import { DOCUMENT_TYPE_OPTIONS, VISIBILITY_OPTIONS } from "../../constants/options";
import { toFormData } from "../../utils/form";
import FileInput from "../ui/FileInput";
import { Select } from "../ui/FormFields";

export default function DocumentUploadForm({ realisationId, onSubmit, onCancel }) {
  const [form, setForm] = useState({ document_type: "documentation", visibility: "internal" });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) return; // tombol sudah nonaktif, ini jaga-jaga
    setSubmitting(true);
    try {
      await onSubmit(toFormData({ ...form, realisation_id: realisationId }, file));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form-grid">
      <Select label="Jenis dokumen" value={form.document_type} onChange={set("document_type")} options={DOCUMENT_TYPE_OPTIONS} />
      <Select label="Visibilitas" value={form.visibility} onChange={set("visibility")} options={VISIBILITY_OPTIONS} />
      <FileInput required onChange={setFile} />
      {form.visibility === "public" && (
        <div className="span-2 inline-warning">
          Dokumen publik bisa diunduh siapa saja tanpa login. Pastikan tidak ada data pribadi (NIK, nomor HP, tanda tangan) di dalamnya.
        </div>
      )}
      <div className="span-2">
        <div className="editor-actions">
          <span className="muted-small">File diperiksa ulang oleh server sebelum disimpan.</span>
          <div className="button-row">
            <button type="button" className="btn btn-outline" onClick={onCancel} disabled={submitting}>Batal</button>
            <button className="btn btn-primary" type="submit" disabled={submitting || !file}>
              {submitting ? "Mengunggah…" : "Unggah dokumen"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
