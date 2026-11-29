import { useState } from "react";
import { Pencil } from "lucide-react";
import { contentApi } from "../api";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { useSubmit } from "../hooks/useSubmit";
import { formatDateTime } from "../utils/format";
import PageTitle from "../components/ui/PageTitle";
import { AsyncContent } from "../components/ui/Feedback";
import { FormActions, TextArea, TextInput } from "../components/ui/FormFields";

function GeneralForm({ content, onSaved, onCancel }) {
  const [form, setForm] = useState({ title: content.title, body: content.body });
  const [run, busy] = useSubmit();

  async function handleSubmit(e) {
    e.preventDefault();
    const { ok } = await run(() => contentApi.updateGeneral(form), "Penjelasan umum diperbarui.");
    if (ok) onSaved();
  }

  return (
    <form className="panel editor-panel" onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextInput label="Judul" span value={form.title} onChange={(v) => setForm({ ...form, title: v })} required maxLength={255} />
        <TextArea label="Isi penjelasan" rows={12} value={form.body} onChange={(v) => setForm({ ...form, body: v })} required />
      </div>
      <FormActions note="Teks ditampilkan apa adanya (tanpa HTML)." submitting={busy} submitLabel="Simpan informasi" onCancel={onCancel} />
    </form>
  );
}

export default function GeneralPage() {
  const { isSuperAdmin } = useAuth();
  const [editing, setEditing] = useState(false);
  const { data, loading, error, reload } = useAsync(() => contentApi.getGeneral(), []);
  const content = data?.data;

  return (
    <>
      <PageTitle
        kicker="TENTANG PORTAL"
        title={content?.title || "Penjelasan Umum"}
        desc="Informasi mengenai tujuan dan ruang lingkup sosialisasi statistik."
        actions={isSuperAdmin && !editing && content && (
          <button className="btn btn-outline btn-small" onClick={() => setEditing(true)}>
            <Pencil size={14} /> Ubah
          </button>
        )}
      />
      <AsyncContent loading={loading} error={error} onRetry={reload}>
        {content && (editing ? (
          <GeneralForm content={content} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); }} />
        ) : (
          <article className="panel prose-panel">
            {/* Ditampilkan sebagai teks biasa: aman dari penyisipan HTML/skrip. */}
            <p className="pre-line">{content.body}</p>
            {content.updated_at && <small className="muted-small">Terakhir diperbarui {formatDateTime(content.updated_at)}</small>}
          </article>
        ))}
      </AsyncContent>
    </>
  );
}
