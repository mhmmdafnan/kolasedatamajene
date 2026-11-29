import { useState } from "react";
import { Download, ExternalLink, Eye, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { legalBasesApi } from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useAsync } from "../hooks/useAsync";
import { useListQuery } from "../hooks/useListQuery";
import { useSubmit } from "../hooks/useSubmit";
import { safeExternalUrl } from "../utils/format";
import LegalBasisForm from "../components/forms/LegalBasisForm";
import { ActiveBadge, VisibilityBadge } from "../components/ui/Badges";
import { AsyncContent, Empty } from "../components/ui/Feedback";
import FilterBar from "../components/ui/FilterBar";
import Modal from "../components/ui/Modal";
import PageTitle from "../components/ui/PageTitle";

export default function LegalBasesPage() {
  const { isLoggedIn, isSuperAdmin } = useAuth();
  const toast = useToast();
  const list = useListQuery({});
  const { data, loading, error, reload } = useAsync(() => legalBasesApi.list({ q: list.query.q }), [list.query.q, isLoggedIn]);
  const [editing, setEditing] = useState(null);
  const [run] = useSubmit();

  async function save(formData) {
    const isEdit = Boolean(editing?.id);
    const { ok } = await run(
      () => (isEdit ? legalBasesApi.update(editing.id, formData) : legalBasesApi.create(formData)),
      isEdit ? "Dasar hukum diperbarui." : "Dasar hukum ditambahkan.",
    );
    if (ok) {
      setEditing(null);
      reload();
    }
  }

  async function remove(lb) {
    if (!window.confirm(`Hapus "${lb.title}"?`)) return;
    const { ok } = await run(() => legalBasesApi.remove(lb.id), "Dasar hukum dihapus.");
    if (ok) reload();
  }

  const rows = data?.data || [];

  return (
    <>
      <PageTitle
        kicker="REGULASI"
        title="Dasar Hukum"
        desc="Peraturan yang menjadi landasan penyelenggaraan dan sosialisasi statistik."
        actions={isSuperAdmin && (
          <button className="btn btn-primary btn-small" onClick={() => setEditing({})}>
            <Plus size={15} /> Tambah dasar hukum
          </button>
        )}
      />
      <section className="panel listing-panel">
        <FilterBar search={list.search} onSearch={list.setSearch} />
        <AsyncContent loading={loading} error={error} onRetry={reload}>
          {rows.length ? (
            <ul className="legal-list">
              {rows.map((lb) => {
                const link = lb.external_url ? safeExternalUrl(lb.external_url) : null;
                return (
                  <li key={lb.id}>
                    <div className="legal-icon"><FileText size={18} /></div>
                    <div className="legal-body">
                      <strong>{lb.title}</strong>
                      <small>
                        {[lb.regulation_number, lb.regulation_year].filter(Boolean).join(" · ") || "Tanpa nomor"}
                      </small>
                      {lb.description && <p className="pre-line">{lb.description}</p>}
                      {isLoggedIn && (
                        <div className="badge-row">
                          <VisibilityBadge visibility={lb.visibility} />
                          {!lb.is_active && <ActiveBadge active={false} />}
                        </div>
                      )}
                    </div>
                    <div className="table-actions">
                      {lb.has_file && (
                        <>
                          <button className="icon-button" aria-label="Lihat" onClick={() => legalBasesApi.preview(lb).catch(toast.error)}><Eye size={15} /></button>
                          <button className="icon-button" aria-label="Unduh" onClick={() => legalBasesApi.download(lb).catch(toast.error)}><Download size={15} /></button>
                        </>
                      )}
                      {link && (
                        <a className="icon-button" href={link} target="_blank" rel="noopener noreferrer" aria-label="Buka tautan resmi"><ExternalLink size={15} /></a>
                      )}
                      {isSuperAdmin && (
                        <>
                          <button className="icon-button" aria-label="Ubah" onClick={() => setEditing(lb)}><Pencil size={15} /></button>
                          <button className="icon-button danger" aria-label="Hapus" onClick={() => remove(lb)}><Trash2 size={15} /></button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={FileText} title="Belum ada dasar hukum" desc="Daftar peraturan akan tampil di sini." />
          )}
        </AsyncContent>
      </section>

      {editing && (
        <Modal wide title={editing.id ? "Ubah dasar hukum" : "Tambah dasar hukum"} onClose={() => setEditing(null)}>
          <LegalBasisForm initial={editing.id ? editing : null} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
