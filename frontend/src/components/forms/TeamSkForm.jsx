import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { emptyToNull } from "../../utils/format";
import { idOrNull, toFormData, toFormValues } from "../../utils/form";
import FileInput from "../ui/FileInput";
import { FormActions, TextInput, institutionOptions } from "../ui/FormFields";

const DEFAULTS = { document_number: "", title: "", sk_date: "", valid_from: "", valid_until: "" };
const EMPTY_MEMBER = { name: "", nip: "", position: "", institution_id: "" };

export default function TeamSkForm({ initial, institutions, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => toFormValues(initial, DEFAULTS));
  const [members, setMembers] = useState(() =>
    (initial?.members || []).map((m) => toFormValues(m, EMPTY_MEMBER)),
  );
  const [file, setFile] = useState(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const setMember = (idx, key, value) =>
    setMembers((list) => list.map((m, i) => (i === idx ? { ...m, [key]: value } : m)));
  const removeMember = (idx) => setMembers((list) => list.filter((_, i) => i !== idx));
  const moveMember = (idx, dir) =>
    setMembers((list) => {
      const next = [...list];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return list;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanMembers = members
      .filter((m) => m.name.trim() || m.position.trim())
      .map((m) => ({ ...emptyToNull(m), institution_id: idOrNull(m.institution_id) }));
    setSubmitting(true);
    try {
      await onSubmit(toFormData({ ...form, members: cleanMembers, remove_file: removeFile && !file ? "true" : "" }, file));
    } finally {
      setSubmitting(false);
    }
  }

  const instOptions = institutionOptions(institutions);

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextInput label="Nomor SK" value={form.document_number} onChange={set("document_number")} required maxLength={150} placeholder="Contoh: 12/BPS/7605/2026" />
        <TextInput label="Tanggal SK" type="date" value={form.sk_date} onChange={set("sk_date")} />
        <TextInput label="Judul SK" span value={form.title} onChange={set("title")} required maxLength={255} placeholder="Tim Sosialisasi Statistik Sektoral" />
        <TextInput label="Berlaku mulai" type="date" value={form.valid_from} onChange={set("valid_from")} />
        <TextInput label="Berlaku sampai" type="date" value={form.valid_until} onChange={set("valid_until")} min={form.valid_from || undefined} />
        <FileInput label="File SK (opsional)" onChange={setFile} currentName={initial?.file_original_name} />
        {initial?.has_file && !file && (
          <label className="span-2 checkbox-line">
            <input type="checkbox" checked={removeFile} onChange={(e) => setRemoveFile(e.target.checked)} />
            Hapus file SK yang sekarang
          </label>
        )}
      </div>

      <div className="members-editor">
        <div className="members-head">
          <strong>Anggota tim ({members.length})</strong>
          <button type="button" className="btn btn-outline btn-small" onClick={() => setMembers((l) => [...l, { ...EMPTY_MEMBER }])}>
            <Plus size={14} /> Tambah anggota
          </button>
        </div>
        {members.length === 0 && <p className="muted-small">Belum ada anggota. Klik “Tambah anggota”.</p>}
        {members.map((m, idx) => (
          <div className="member-row" key={idx}>
            <span className="member-no">{idx + 1}</span>
            <input aria-label="Nama" placeholder="Nama" value={m.name} onChange={(e) => setMember(idx, "name", e.target.value)} required maxLength={150} />
            <input aria-label="NIP" placeholder="NIP" value={m.nip} onChange={(e) => setMember(idx, "nip", e.target.value.replace(/[^\d ]/g, ""))} maxLength={30} inputMode="numeric" />
            <input aria-label="Jabatan dalam tim" placeholder="Jabatan dalam tim" value={m.position} onChange={(e) => setMember(idx, "position", e.target.value)} required maxLength={150} />
            <select aria-label="Instansi" value={m.institution_id} onChange={(e) => setMember(idx, "institution_id", e.target.value)}>
              <option value="">— Instansi —</option>
              {instOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div className="member-actions">
              <button type="button" className="icon-button" onClick={() => moveMember(idx, -1)} aria-label="Naikkan">↑</button>
              <button type="button" className="icon-button" onClick={() => moveMember(idx, 1)} aria-label="Turunkan">↓</button>
              <button type="button" className="icon-button danger" onClick={() => removeMember(idx)} aria-label="Hapus anggota">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <FormActions note="SK hanya dapat dilihat pengguna yang login." submitting={submitting} submitLabel="Simpan SK" onCancel={onCancel} />
    </form>
  );
}
