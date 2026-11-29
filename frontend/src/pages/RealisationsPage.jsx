import { useState } from "react";
import { ClipboardList, Plus, Upload } from "lucide-react";
import { documentsApi, plansApi, realisationsApi } from "../api";
import { REALISATION_STATUS_OPTIONS } from "../constants/options";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { useInstitutions } from "../hooks/useInstitutions";
import { useListQuery } from "../hooks/useListQuery";
import { useSubmit } from "../hooks/useSubmit";
import DocumentUploadForm from "../components/forms/DocumentUploadForm";
import RealisationForm from "../components/forms/RealisationForm";
import RealisationCard from "../components/realisations/RealisationCard";
import { AsyncContent, Empty } from "../components/ui/Feedback";
import FilterBar from "../components/ui/FilterBar";
import Modal from "../components/ui/Modal";
import PageTitle from "../components/ui/PageTitle";
import Pagination from "../components/ui/Pagination";

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 6 }, (_, i) => ({ value: String(currentYear - i), label: String(currentYear - i) }));

export default function RealisationsPage() {
  const { isLoggedIn } = useAuth();
  const { institutions } = useInstitutions();
  const list = useListQuery({ year: "", status: "", mine: "" });
  const { data, loading, error, reload } = useAsync(
    () => realisationsApi.list({ ...list.query, limit: 12 }),
    [JSON.stringify(list.query), isLoggedIn],
  );
  // Daftar rencana untuk pilihan di form (hanya saat form dibuka).
  const [editing, setEditing] = useState(null);
  const plans = useAsync(() => (editing ? plansApi.list({ limit: 100 }) : Promise.resolve(null)), [Boolean(editing)]);
  const [uploadFor, setUploadFor] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [run] = useSubmit();

  async function save(values) {
    const isEdit = Boolean(editing?.id);
    const { ok } = await run(
      () => (isEdit ? realisationsApi.update(editing.id, values) : realisationsApi.create(values)),
      isEdit ? "Realisasi diperbarui." : "Realisasi ditambahkan. Sekarang Anda bisa mengunggah dokumennya.",
    );
    if (ok) {
      setEditing(null);
      reload();
    }
  }

  async function remove(r) {
    if (!window.confirm(`Hapus realisasi "${r.title}" beserta SEMUA dokumennya?`)) return;
    const { ok } = await run(() => realisationsApi.remove(r.id), "Realisasi dihapus.");
    if (ok) reload();
  }

  async function upload(formData) {
    const { ok } = await run(() => documentsApi.upload(formData), "Dokumen berhasil diunggah.");
    if (ok) {
      setUploadFor(null);
      setRefreshKey((k) => k + 1);
    }
  }

  const rows = data?.data || [];

  return (
    <>
      <PageTitle
        kicker="PELAKSANAAN"
        title="Realisasi Sosialisasi"
        desc="Informasi pelaksanaan kegiatan beserta undangan, materi, dokumentasi, notula, dan laporan."
        actions={isLoggedIn && (
          <button className="btn btn-primary btn-small" onClick={() => setEditing({})}>
            <Plus size={15} /> Tambah realisasi
          </button>
        )}
      />

      <div className="panel listing-panel filter-panel">
        <FilterBar
          search={list.search}
          onSearch={list.setSearch}
          filters={[
            { key: "year", label: "Tahun", value: list.filters.year, onChange: list.setFilter("year"), options: YEAR_OPTIONS },
            ...(isLoggedIn ? [{ key: "status", label: "Status", value: list.filters.status, onChange: list.setFilter("status"), options: REALISATION_STATUS_OPTIONS }] : []),
          ]}
        >
          {isLoggedIn && (
            <label className="checkbox-line">
              <input type="checkbox" checked={Boolean(list.filters.mine)} onChange={(e) => list.setFilter("mine")(e.target.checked ? "1" : "")} />
              Milik instansi saya
            </label>
          )}
        </FilterBar>
      </div>

      <AsyncContent loading={loading} error={error} onRetry={reload}>
        {rows.length ? (
          <section className="realisation-grid">
            {rows.map((r) => (
              <RealisationCard
                key={r.id}
                realisation={r}
                isLoggedIn={isLoggedIn}
                refreshKey={refreshKey}
                onEdit={setEditing}
                onDelete={remove}
                onUpload={setUploadFor}
              />
            ))}
          </section>
        ) : (
          <div className="panel empty-full">
            <Empty icon={ClipboardList} title="Belum ada realisasi" desc="Realisasi kegiatan yang dapat diakses akan ditampilkan di sini." />
          </div>
        )}
        <Pagination meta={data?.meta} onChange={list.setPage} />
      </AsyncContent>

      {editing && (
        <Modal wide title={editing.id ? "Ubah realisasi" : "Tambah realisasi"} onClose={() => setEditing(null)}>
          <RealisationForm
            initial={editing.id ? editing : null}
            plans={plans.data?.data || []}
            institutions={institutions}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {uploadFor && (
        <Modal wide icon={Upload} title="Unggah dokumen" desc={uploadFor.title} onClose={() => setUploadFor(null)}>
          <DocumentUploadForm realisationId={uploadFor.id} onSubmit={upload} onCancel={() => setUploadFor(null)} />
        </Modal>
      )}
    </>
  );
}
