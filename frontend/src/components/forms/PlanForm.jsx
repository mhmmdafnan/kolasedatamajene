import { useState } from "react";
import { PLAN_STATUS_OPTIONS, VISIBILITY_OPTIONS } from "../../constants/options";
import { emptyToNull } from "../../utils/format";
import { idOrNull, toFormValues } from "../../utils/form";
import { FormActions, Select, TextArea, TextInput, institutionOptions } from "../ui/FormFields";

const DEFAULTS = {
  year: String(new Date().getFullYear()),
  title: "",
  target_institution_id: "",
  objective: "",
  topic: "",
  planned_date: "",
  responsible_person: "",
  status: "planned",
  visibility: "public",
};

export default function PlanForm({ initial, institutions, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => toFormValues(initial, DEFAULTS));
  const [submitting, setSubmitting] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        ...emptyToNull(form),
        year: Number(form.year),
        target_institution_id: idOrNull(form.target_institution_id),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextInput label="Nama kegiatan" span value={form.title} onChange={set("title")} required maxLength={255} placeholder="Contoh: Sosialisasi Statistik Sektoral" />
        <Select label="Instansi sasaran" value={form.target_institution_id} onChange={set("target_institution_id")} options={institutionOptions(institutions)} placeholder="— Pilih instansi —" />
        <TextInput label="Penanggung jawab" value={form.responsible_person} onChange={set("responsible_person")} maxLength={150} placeholder="Nama penanggung jawab" />
        <TextInput label="Tahun" type="number" min="2000" max="2200" value={form.year} onChange={set("year")} required />
        <TextInput label="Tanggal rencana" type="date" value={form.planned_date} onChange={set("planned_date")} />
        <Select label="Status" value={form.status} onChange={set("status")} options={PLAN_STATUS_OPTIONS} />
        <Select label="Visibilitas" value={form.visibility} onChange={set("visibility")} options={VISIBILITY_OPTIONS} />
        <TextArea label="Tujuan" rows={2} value={form.objective} onChange={set("objective")} maxLength={10000} placeholder="Tujuan sosialisasi" />
        <TextArea label="Topik/materi" rows={2} value={form.topic} onChange={set("topic")} maxLength={10000} placeholder="Topik utama sosialisasi" />
      </div>
      <FormActions note="Status draf tidak tampil untuk publik." submitting={submitting} submitLabel="Simpan rencana" onCancel={onCancel} />
    </form>
  );
}
