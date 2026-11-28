import { useState } from "react";
import { INSTITUTION_TYPE_OPTIONS } from "../../constants/options";
import { emptyToNull } from "../../utils/format";
import { toFormValues } from "../../utils/form";
import { FormActions, Select, TextInput } from "../ui/FormFields";

const DEFAULTS = { name: "", short_name: "", type: "opd" };

export default function InstitutionForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => toFormValues(initial, DEFAULTS));
  const [submitting, setSubmitting] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(emptyToNull(form));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextInput label="Nama instansi" span value={form.name} onChange={set("name")} required maxLength={190} placeholder="Dinas Komunikasi dan Informatika Kab. Majene" />
        <TextInput label="Singkatan" value={form.short_name} onChange={set("short_name")} maxLength={50} placeholder="Diskominfo" />
        <Select label="Jenis" value={form.type} onChange={set("type")} options={INSTITUTION_TYPE_OPTIONS} />
      </div>
      <FormActions submitting={submitting} submitLabel="Simpan instansi" onCancel={onCancel} />
    </form>
  );
}
