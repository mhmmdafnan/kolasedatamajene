import { useState } from "react";
import { idOrNull, toFormValues } from "../../utils/form";
import { FormActions, Select, TextInput, institutionOptions } from "../ui/FormFields";

const DEFAULTS = { name: "", email: "", role: "internal", institution_id: "" };
const ROLE_OPTIONS = [
  { value: "internal", label: "Internal (BPS / OPD)" },
  { value: "super_admin", label: "Super Admin" },
];

export default function UserForm({ initial, institutions, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => toFormValues(initial, DEFAULTS));
  const [submitting, setSubmitting] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({ ...form, email: form.email.trim().toLowerCase(), institution_id: idOrNull(form.institution_id) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextInput label="Nama lengkap" span value={form.name} onChange={set("name")} required maxLength={150} />
        <TextInput label="Email" span type="email" value={form.email} onChange={set("email")} required maxLength={190} placeholder="nama@instansi.go.id" autoComplete="off" />
        <Select label="Role" value={form.role} onChange={set("role")} options={ROLE_OPTIONS} />
        <Select
          label="Instansi"
          value={form.institution_id}
          onChange={set("institution_id")}
          options={institutionOptions(institutions)}
          placeholder="— Pilih instansi —"
          required={form.role === "internal"}
        />
      </div>
      <FormActions
        note={initial ? "" : "Password sementara dibuat otomatis oleh sistem."}
        submitting={submitting}
        submitLabel={initial ? "Simpan perubahan" : "Buat akun"}
        onCancel={onCancel}
      />
    </form>
  );
}
