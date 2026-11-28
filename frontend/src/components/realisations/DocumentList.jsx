import { Download, Eye, FileText, Trash2 } from "lucide-react";
import { documentsApi } from "../../api";
import { documentTypeLabel } from "../../constants/options";
import { useToast } from "../../context/ToastContext";
import { formatBytes } from "../../utils/format";
import { VisibilityBadge } from "../ui/Badges";

const PREVIEWABLE = /^(application\/pdf|image\/)/;

export default function DocumentList({ documents, canEdit, showVisibility, onChanged }) {
  const toast = useToast();

  async function handle(action) {
    try {
      await action();
    } catch (err) {
      toast.error(err);
    }
  }

  async function remove(doc) {
    if (!window.confirm(`Hapus dokumen "${doc.original_name}"?`)) return;
    await handle(async () => {
      await documentsApi.remove(doc.id);
      toast.success("Dokumen dihapus.");
      onChanged?.();
    });
  }

  if (!documents.length) return <p className="muted-small">Belum ada dokumen.</p>;

  return (
    <ul className="doc-list">
      {documents.map((d) => (
        <li key={d.id}>
          <FileText size={15} />
          <div className="doc-info">
            <strong title={d.original_name}>{d.original_name}</strong>
            <small>
              {documentTypeLabel(d.document_type)} · {formatBytes(d.file_size)}
              {showVisibility && <> · <VisibilityBadge visibility={d.visibility} /></>}
            </small>
          </div>
          <div className="table-actions">
            {PREVIEWABLE.test(d.mime_type) && (
              <button className="icon-button" onClick={() => handle(() => documentsApi.preview(d))} aria-label="Lihat"><Eye size={15} /></button>
            )}
            <button className="icon-button" onClick={() => handle(() => documentsApi.download(d))} aria-label="Unduh"><Download size={15} /></button>
            {canEdit && (
              <button className="icon-button danger" onClick={() => remove(d)} aria-label="Hapus"><Trash2 size={15} /></button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
