import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ meta, onChange }) {
  if (!meta || meta.total_pages <= 1) return null;
  const { page, total_pages: totalPages, total } = meta;
  return (
    <div className="pagination">
      <span className="muted-small">
        Halaman {page} dari {totalPages} · {total} data
      </span>
      <div className="pagination-buttons">
        <button className="btn btn-outline btn-small" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={14} /> Sebelumnya
        </button>
        <button className="btn btn-outline btn-small" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
          Berikutnya <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
