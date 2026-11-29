import { useState } from "react";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { plansApi } from "../api";
import { PLAN_STATUS_OPTIONS } from "../constants/options";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { useInstitutions } from "../hooks/useInstitutions";
import { useListQuery } from "../hooks/useListQuery";
import { useSubmit } from "../hooks/useSubmit";
import { formatDate } from "../utils/format";
import PlanForm from "../components/forms/PlanForm";
import { StatusBadge, VisibilityBadge } from "../components/ui/Badges";
import { AsyncContent, Empty } from "../components/ui/Feedback";
import FilterBar from "../components/ui/FilterBar";
import Modal from "../components/ui/Modal";
import PageTitle from "../components/ui/PageTitle";
import Pagination from "../components/ui/Pagination";

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 6 }, (_, i) => ({ value: String(currentYear + 1 - i), label: String(currentYear + 1 - i) }));

export default function PlansPage() {
  const { isLoggedIn } = useAuth();
  const { institutions } = useInstitutions();
  const list = useListQuery({ year: "", status: "", mine: "" });
  const { data, loading, error, reload } = useAsync(() => plansApi.list(list.query), [JSON.stringify(list.query), isLoggedIn]);
  const [editing, setEditing] = useState(null); // null = tertutup, {} = tambah, {..plan} = ubah
  const [run] = useSubmit();

  const rows = data?.data || [];

  async function save(values) {
    const isEdit = Boolean(editing?.id);
    const { ok } = await run(
      () => (isEdit ? plansApi.update(editing.id, values) : plansApi.create(values)),
      isEdit ? "Rencana diperbarui." : "Rencana ditambahkan.",
    );
    if (ok) {
      setEditing(null);
      reload();
    }
  }

  async function remove(plan) {
    if (!window.confirm(`Hapus rencana "${plan.title}"?`)) return;
    const { ok } = await run(() => plansApi.remove(plan.id), "Rencana dihapus.");
    if (ok) reload();
  }

  return (
    <>
      <PageTitle
        kicker="PERENCANAAN"
        title="Rencana Sosialisasi"
        desc="Daftar rencana kegiatan sosialisasi statistik."
        actions={isLoggedIn && (
          <button className="btn btn-primary btn-small" onClick={() => setEditing({})}>
            <Plus size={15} /> Tambah rencana
          </button>
        )}
      />

      <section className="panel listing-panel">
        <FilterBar
          search={list.search}
          onSearch={list.setSearch}
          filters={[
            { key: "year", label: "Tahun", value: list.filters.year, onChange: list.setFilter("year"), options: YEAR_OPTIONS },
            { key: "status", label: "Status", value: list.filters.status, onChange: list.setFilter("status"), options: PLAN_STATUS_OPTIONS },
          ]}
        >
          {isLoggedIn && (
            <label className="checkbox-line">
              <input type="checkbox" checked={Boolean(list.filters.mine)} onChange={(e) => list.setFilter("mine")(e.target.checked ? "1" : "")} />
              Milik instansi saya
            </label>
          )}
        </FilterBar>

        <AsyncContent loading={loading} error={error} onRetry={reload}>
          {rows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>KEGIATAN</th>
                    <th>INSTANSI SASARAN</th>
                    <th>JADWAL</th>
                    <th>STATUS</th>
                    {isLoggedIn && <th>PEMILIK</th>}
                    {isLoggedIn && <th>AKSI</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id}>
                      <td className="cell-wrap">
                        <strong>{p.title}</strong>
                        <small>{p.year} · {p.objective || "Tanpa uraian tujuan"}</small>
                      </td>
                      <td>{p.target_institution_name || "—"}</td>
                      <td>{formatDate(p.planned_date)}</td>
                      <td>
                        <StatusBadge status={p.status} />
                        {isLoggedIn && <VisibilityBadge visibility={p.visibility} />}
                      </td>
                      {isLoggedIn && <td>{p.owner_institution_name || "—"}</td>}
                      {isLoggedIn && (
                        <td>
                          {p.can_edit ? (
                            <div className="table-actions">
                              <button className="btn btn-outline btn-small" onClick={() => setEditing(p)} aria-label="Ubah"><Pencil size={13} /></button>
                              <button className="btn btn-danger btn-small" onClick={() => remove(p)} aria-label="Hapus"><Trash2 size={13} /></button>
                            </div>
                          ) : (
                            <span className="muted-small">Instansi lain</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty
              icon={CalendarDays}
              title="Belum ada rencana"
              desc={isLoggedIn ? "Klik “Tambah rencana” untuk menambahkan rencana pertama." : "Belum ada rencana yang dipublikasikan."}
            />
          )}
          <Pagination meta={data?.meta} onChange={list.setPage} />
        </AsyncContent>
      </section>

      {editing && (
        <Modal wide title={editing.id ? "Ubah rencana" : "Tambah rencana"} onClose={() => setEditing(null)}>
          <PlanForm initial={editing.id ? editing : null} institutions={institutions} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
