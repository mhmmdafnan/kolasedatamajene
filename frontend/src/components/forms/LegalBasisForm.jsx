import { useState } from "react";
import { VISIBILITY_OPTIONS } from "../../constants/options";
import { safeExternalUrl } from "../../utils/format";
import { toFormData, toFormValues } from "../../utils/form";
import FileInput from "../ui/FileInput";
import { FormActions, Select, TextArea, TextInput } from "../ui/FormFields";

const DEFAULTS = {
  title: "",
  regulation_number: "",
  regulation_year: "",
  description: "",
  external_url: "",
  visibility: "public",
  is_active: true,
};

export default function LegalBasisForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => toFormValues(initial, DEFAULTS));
  const [file, setFile] = useState(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [urlError, setUrlError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.external_url && !safeExternalUrl(form.external_url)) {
      setUrlError("Tautan harus diawali http:// atau https://");
      return;
    }
    setUrlError("");
    setSubmitting(true);
    try {
      await onSubmit(toFormData({ ...form, is_active: String(form.is_active), remove_file: removeFile && !file ? "true" : "" }, file));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextInput label="Judul peraturan" span value={form.title} onChange={set("title")} required maxLength={255} placeholder="Undang-Undang tentang Statistik" />
        <TextInput label="Nomor peraturan" value={form.regulation_number} onChange={set("regulation_number")} maxLength={150} placeholder="UU No. 16" />
        <TextInput label="Tahun" type="number" min="1900" max="2200" value={form.regulation_year} onChange={set("regulation_year")} placeholder="1997" />
        <TextArea label="Keterangan" rows={2} value={form.description} onChange={set("description")} maxLength={5000} />
        <TextInput label="Tautan resmi (opsional)" span type="url" value={form.external_url} onChange={set("external_url")} placeholder="https://peraturan.go.id/..." hint={urlError || undefined} />
        <Select label="Visibilitas" value={form.visibility} onChange={set("visibility")} options={VISIBILITY_OPTIONS} />
        <label className="checkbox-line">
          <input type="checkbox" checked={Boolean(form.is_active)} onChange={(e) => set("is_active")(e.target.checked)} />
          Masih berlaku / ditampilkan
        </label>
        <FileInput label="File peraturan (opsional)" onChange={setFile} currentName={initial?.file_original_name} />
        {initial?.has_file && !file && (
          <label className="span-2 checkbox-line">
            <input type="checkbox" checked={removeFile} onChange={(e) => setRemoveFile(e.target.checked)} />
            Hapus file yang sekarang
          </label>
        )}
      </div>
      <FormActions submitting={submitting} submitLabel="Simpan dasar hukum" onCancel={onCancel} />
    </form>
  );
}
