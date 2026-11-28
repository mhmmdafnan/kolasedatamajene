import { useState } from "react";
import { ChevronDown, ChevronUp, ClipboardList, FileText, MapPin, Pencil, Trash2, Upload, Users } from "lucide-react";
import { realisationsApi } from "../../api";
import { useAsync } from "../../hooks/useAsync";
import { formatDate } from "../../utils/format";
import { StatusBadge, VisibilityBadge } from "../ui/Badges";
import { AsyncContent } from "../ui/Feedback";
import DocumentList from "./DocumentList";

export default function RealisationCard({ realisation: r, isLoggedIn, onEdit, onDelete, onUpload, refreshKey }) {
  const [open, setOpen] = useState(false);
  // Dokumen dimuat saat kartu dibuka (bukan semua sekaligus).
  const detail = useAsync(() => (open ? realisationsApi.get(r.id) : Promise.resolve(null)), [open, r.id, refreshKey]);
  const documents = detail.data?.data?.documents || [];

  return (
    <article className="panel real-card">
      <div className="real-card-top">
        <div className="real-icon"><ClipboardList size={20} /></div>
        <div className="badge-row">
          <StatusBadge status={r.status} />
          {isLoggedIn && <VisibilityBadge visibility={r.visibility} />}
        </div>
      </div>
      <span className="real-date">{formatDate(r.actual_date)}</span>
      <h3>{r.title}</h3>
      <p className="pre-line">{r.description || "Belum ada uraian pelaksanaan."}</p>
      <div className="real-meta">
        <span><Users size={14} />{r.target_institution_name || "Instansi tidak dicantumkan"}</span>
        <span><FileText size={14} />{r.plan_title || "Kegiatan insidental"}</span>
        {r.location && <span><MapPin size={14} />{r.location}</span>}
      </div>
      {r.results && (
        <div className="real-results">
          <strong>Hasil:</strong> <span className="pre-line">{r.results}</span>
        </div>
      )}

      <button className="text-link docs-toggle" onClick={() => setOpen((o) => !o)}>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />} {open ? "Sembunyikan dokumen" : "Lihat dokumen"}
      </button>
      {open && (
        <div className="real-docs">
          <AsyncContent loading={detail.loading} error={detail.error} onRetry={detail.reload}>
            <DocumentList documents={documents} canEdit={r.can_edit} showVisibility={isLoggedIn} onChanged={detail.reload} />
          </AsyncContent>
        </div>
      )}

      <div className="real-card-footer">
        {r.can_edit ? (
          <div className="button-row">
            <button className="btn btn-primary btn-small" onClick={() => { setOpen(true); onUpload(r); }}>
              <Upload size={13} /> Unggah dokumen
            </button>
            <button className="btn btn-outline btn-small" onClick={() => onEdit(r)}><Pencil size={13} /> Ubah</button>
            <button className="btn btn-danger btn-small" onClick={() => onDelete(r)}><Trash2 size={13} /></button>
          </div>
        ) : (
          <span className="muted-small">{isLoggedIn && r.owner_institution_name ? `Dikelola ${r.owner_institution_name}` : "Informasi kegiatan"}</span>
        )}
      </div>
    </article>
  );
}
