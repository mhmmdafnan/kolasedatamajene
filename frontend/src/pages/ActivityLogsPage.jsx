import { useState } from "react";
import { History } from "lucide-react";
import { activityLogsApi } from "../api";
import { useAsync } from "../hooks/useAsync";
import { formatDateTime } from "../utils/format";
import { AsyncContent, Empty } from "../components/ui/Feedback";
import FilterBar from "../components/ui/FilterBar";
import PageTitle from "../components/ui/PageTitle";
import Pagination from "../components/ui/Pagination";

const ACTION_LABELS = {
  login: "Login",
  create: "Tambah",
  update: "Ubah",
  delete: "Hapus",
  upload: "Unggah",
  download: "Unduh",
  update_status: "Ubah status",
  change_password: "Ganti password",
  reset_password: "Reset password",
};
const ENTITY_OPTIONS = [
  ["plan", "Rencana"], ["realisation", "Realisasi"], ["document", "Dokumen"], ["team_sk", "SK Tim"],
  ["legal_basis", "Dasar hukum"], ["user", "Pengguna"], ["institution", "Instansi"], ["general_content", "Penjelasan umum"],
].map(([value, label]) => ({ value, label }));
const ACTION_OPTIONS = Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label }));

export default function ActivityLogsPage() {
  const [filters, setFilters] = useState({ entity_type: "", action: "" });
  const [page, setPage] = useState(1);
  const query = { ...filters, page };
  const { data, loading, error, reload } = useAsync(() => activityLogsApi.list(query), [JSON.stringify(query)]);
  const rows = data?.data || [];
  const setFilter = (key) => (value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); };

  return (
    <>
      <PageTitle kicker="ADMINISTRASI" title="Log Aktivitas" desc="Catatan siapa melakukan apa dan kapan, untuk keperluan audit." />
      <section className="panel listing-panel">
        <FilterBar
          filters={[
            { key: "entity_type", label: "Data", value: filters.entity_type, onChange: setFilter("entity_type"), options: ENTITY_OPTIONS },
            { key: "action", label: "Aksi", value: filters.action, onChange: setFilter("action"), options: ACTION_OPTIONS },
          ]}
        />
        <AsyncContent loading={loading} error={error} onRetry={reload}>
          {rows.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>WAKTU</th><th>PENGGUNA</th><th>AKSI</th><th>DATA</th><th>DETAIL</th><th>IP</th></tr></thead>
                <tbody>
                  {rows.map((l) => (
                    <tr key={l.id}>
                      <td>{formatDateTime(l.created_at)}</td>
                      <td><strong>{l.user_name || "—"}</strong><small>{l.user_email}</small></td>
                      <td>{ACTION_LABELS[l.action] || l.action}</td>
                      <td>{ENTITY_OPTIONS.find((o) => o.value === l.entity_type)?.label || l.entity_type} {l.entity_id ? `#${l.entity_id}` : ""}</td>
                      <td className="cell-wrap"><small>{l.details ? JSON.stringify(l.details) : "—"}</small></td>
                      <td>{l.ip_address || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty icon={History} title="Belum ada aktivitas" />
          )}
          <Pagination meta={data?.meta} onChange={setPage} />
        </AsyncContent>
      </section>
    </>
  );
}
