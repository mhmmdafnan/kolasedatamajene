import { useState } from "react";
import { KeyRound, Pencil, Plus, Power, UserCog } from "lucide-react";
import { usersApi } from "../api";
import { ROLE_LABELS } from "../constants/options";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { useInstitutions } from "../hooks/useInstitutions";
import { useListQuery } from "../hooks/useListQuery";
import { useSubmit } from "../hooks/useSubmit";
import { formatDateTime } from "../utils/format";
import TemporaryPasswordModal from "../components/auth/TemporaryPasswordModal";
import UserForm from "../components/forms/UserForm";
import { ActiveBadge } from "../components/ui/Badges";
import { AsyncContent, Empty } from "../components/ui/Feedback";
import FilterBar from "../components/ui/FilterBar";
import { institutionOptions } from "../components/ui/FormFields";
import Modal from "../components/ui/Modal";
import PageTitle from "../components/ui/PageTitle";
import Pagination from "../components/ui/Pagination";

const ROLE_OPTIONS = [
  { value: "internal", label: "Internal" },
  { value: "super_admin", label: "Super Admin" },
];

export default function UsersPage() {
  const { user: me } = useAuth();
  const { institutions } = useInstitutions();
  const list = useListQuery({ role: "", institution_id: "" });
  const { data, loading, error, reload } = useAsync(() => usersApi.list(list.query), [JSON.stringify(list.query)]);
  const [editing, setEditing] = useState(null);
  const [tempPassword, setTempPassword] = useState(null);
  const [run] = useSubmit();

  async function save(values) {
    const isEdit = Boolean(editing?.id);
    const { ok, result } = await run(
      () => (isEdit ? usersApi.update(editing.id, values) : usersApi.create(values)),
      isEdit ? "Data pengguna diperbarui." : "Akun berhasil dibuat.",
    );
    if (!ok) return;
    setEditing(null);
    reload();
    if (result.temporary_password) setTempPassword({ user: result.data, password: result.temporary_password });
  }

  async function toggleActive(u) {
    const action = u.is_active ? "Nonaktifkan" : "Aktifkan";
    if (!window.confirm(`${action} akun ${u.name}?`)) return;
    const { ok } = await run(() => usersApi.setStatus(u.id, !u.is_active), `Akun ${u.is_active ? "dinonaktifkan" : "diaktifkan"}.`);
    if (ok) reload();
  }

  async function resetPassword(u) {
    if (!window.confirm(`Reset password ${u.name}? Semua sesi login akun ini akan keluar.`)) return;
    const { ok, result } = await run(() => usersApi.resetPassword(u.id), "Password di-reset.");
    if (ok) {
      reload();
      setTempPassword({ user: result.data, password: result.temporary_password });
    }
  }

  const rows = data?.data || [];

  return (
    <>
      <PageTitle
        kicker="ADMINISTRASI"
        title="Pengguna"
        desc="Kelola akun pegawai BPS dan OPD. Akun hanya dibuat oleh super admin."
        actions={(
          <button className="btn btn-primary btn-small" onClick={() => setEditing({})}>
            <Plus size={15} /> Tambah pengguna
          </button>
        )}
      />
      <section className="panel listing-panel">
        <FilterBar
          search={list.search}
          onSearch={list.setSearch}
          filters={[
            { key: "role", label: "Role", value: list.filters.role, onChange: list.setFilter("role"), options: ROLE_OPTIONS },
            { key: "institution_id", label: "Instansi", value: list.filters.institution_id, onChange: list.setFilter("institution_id"), options: institutionOptions(institutions) },
          ]}
        />
        <AsyncContent loading={loading} error={error} onRetry={reload}>
          {rows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>NAMA</th><th>ROLE</th><th>INSTANSI</th><th>STATUS</th><th>LOGIN TERAKHIR</th><th>AKSI</th></tr>
                </thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong><small>{u.email}</small></td>
                      <td>{ROLE_LABELS[u.role]}</td>
                      <td>{u.institution_name || "—"}</td>
                      <td>
                        <ActiveBadge active={u.is_active} />
                        {u.must_change_password && <small className="muted-small">Belum ganti password</small>}
                      </td>
                      <td>{u.last_login_at ? formatDateTime(u.last_login_at) : "Belum pernah"}</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-outline btn-small" onClick={() => setEditing(u)} aria-label="Ubah" title="Ubah"><Pencil size={13} /></button>
                          {u.id !== me.id && (
                            <>
                              <button className="btn btn-outline btn-small" onClick={() => resetPassword(u)} aria-label="Reset password" title="Reset password"><KeyRound size={13} /></button>
                              <button className={`btn btn-small ${u.is_active ? "btn-danger" : "btn-outline"}`} onClick={() => toggleActive(u)} aria-label={u.is_active ? "Nonaktifkan" : "Aktifkan"} title={u.is_active ? "Nonaktifkan" : "Aktifkan"}><Power size={13} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty icon={UserCog} title="Belum ada pengguna" desc="Tambahkan akun untuk pegawai BPS dan OPD." />
          )}
          <Pagination meta={data?.meta} onChange={list.setPage} />
        </AsyncContent>
      </section>

      {editing && (
        <Modal wide title={editing.id ? "Ubah pengguna" : "Tambah pengguna"} onClose={() => setEditing(null)}>
          {!institutions.length && <div className="inline-warning">Belum ada instansi. Tambahkan dulu di menu Instansi.</div>}
          <UserForm initial={editing.id ? editing : null} institutions={institutions} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {tempPassword && <TemporaryPasswordModal {...tempPassword} onClose={() => setTempPassword(null)} />}
    </>
  );
}
