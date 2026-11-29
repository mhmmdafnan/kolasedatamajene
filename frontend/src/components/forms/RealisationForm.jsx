import { useState } from "react";
import { REALISATION_STATUS_OPTIONS, VISIBILITY_OPTIONS } from "../../constants/options";
import { emptyToNull } from "../../utils/format";
import { idOrNull, toFormValues } from "../../utils/form";
import { FormActions, Select, TextArea, TextInput, institutionOptions } from "../ui/FormFields";

const DEFAULTS = {
  plan_id: "",
  title: "",
  target_institution_id: "",
  actual_date: "",
  location: "",
  description: "",
  results: "",
  status: "draft",
  visibility: "public",
};

export default function RealisationForm({ initial, plans, institutions, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => toFormValues(initial, DEFAULTS));
  const [submitting, setSubmitting] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const planOptions = plans.map((p) => ({ value: String(p.id), label: `${p.year} — ${p.title}` }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        ...emptyToNull(form),
        plan_id: idOrNull(form.plan_id),
        target_institution_id: idOrNull(form.target_institution_id),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextInput label="Nama kegiatan" span value={form.title} onChange={set("title")} required maxLength={255} placeholder="Nama kegiatan aktual" />
        <Select label="Terkait rencana" span value={form.plan_id} onChange={set("plan_id")} options={planOptions} placeholder="Kegiatan insidental / tanpa rencana" />
        <Select
          label="Instansi sasaran"
          value={form.target_institution_id}
          onChange={set("target_institution_id")}
          options={institutionOptions(institutions)}
          placeholder={form.plan_id ? "— Ikuti rencana —" : "— Pilih instansi —"}
        />
        <TextInput label="Tanggal pelaksanaan" type="date" value={form.actual_date} onChange={set("actual_date")} required={form.status === "published"} />
        <TextInput label="Lokasi" span value={form.location} onChange={set("location")} maxLength={255} placeholder="Lokasi kegiatan" />
        <TextArea label="Uraian pelaksanaan" rows={2} value={form.description} onChange={set("description")} maxLength={20000} placeholder="Ringkasan kegiatan" />
        <TextArea label="Hasil sosialisasi" rows={2} value={form.results} onChange={set("results")} maxLength={20000} placeholder="Hasil atau tindak lanjut" />
        <Select label="Status" value={form.status} onChange={set("status")} options={REALISATION_STATUS_OPTIONS} />
        <Select label="Visibilitas" value={form.visibility} onChange={set("visibility")} options={VISIBILITY_OPTIONS} />
      </div>
      <FormActions note="Dokumen diunggah setelah realisasi disimpan." submitting={submitting} submitLabel="Simpan realisasi" onCancel={onCancel} />
    </form>
  );
}
