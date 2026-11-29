import { useState } from "react";
import { Building2, Pencil, Plus, Power } from "lucide-react";
import { institutionsApi } from "../api";
import { INSTITUTION_TYPE_OPTIONS, labelOf } from "../constants/options";
import { useAsync } from "../hooks/useAsync";
import { useSubmit } from "../hooks/useSubmit";
import InstitutionForm from "../components/forms/InstitutionForm";
import { ActiveBadge } from "../components/ui/Badges";
import { AsyncContent, Empty } from "../components/ui/Feedback";
import Modal from "../components/ui/Modal";
import PageTitle from "../components/ui/PageTitle";

export default function InstitutionsPage() {
  const { data, loading, error, reload } = useAsync(() => institutionsApi.list({ all: 1 }), []);
  const [editing, setEditing] = useState(null);
  const [run] = useSubmit();

  async function save(values) {
    const isEdit = Boolean(editing?.id);
    const { ok } = await run(
      () => (isEdit ? institutionsApi.update(editing.id, values) : institutionsApi.create(values)),
      isEdit ? "Instansi diperbarui." : "Instansi ditambahkan.",
    );
    if (ok) {
      setEditing(null);
      reload();
    }
  }

  async function toggle(i) {
    if (i.is_active && !window.confirm(`Nonaktifkan ${i.name}? Instansi tidak akan muncul lagi di pilihan form.`)) return;
    const { ok } = await run(() => institutionsApi.setStatus(i.id, !i.is_active), "Status instansi diperbarui.");
    if (ok) reload();
  }

  const rows = data?.data || [];

  return (
    <>
      <PageTitle
        kicker="ADMINISTRASI"
        title="Instansi"
        desc="Daftar BPS dan OPD yang dipakai untuk akun pengguna dan sasaran sosialisasi."
        actions={(
          <button className="btn btn-primary btn-small" onClick={() => setEditing({})}>
            <Plus size={15} /> Tambah instansi
          </button>
        )}
      />
      <section className="panel listing-panel">
        <AsyncContent loading={loading} error={error} onRetry={reload}>
          {rows.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>NAMA</th><th>SINGKATAN</th><th>JENIS</th><th>STATUS</th><th>AKSI</th></tr></thead>
                <tbody>
                  {rows.map((i) => (
                    <tr key={i.id}>
                      <td><strong>{i.name}</strong></td>
                      <td>{i.short_name || "—"}</td>
                      <td>{labelOf(INSTITUTION_TYPE_OPTIONS, i.type)}</td>
                      <td><ActiveBadge active={Boolean(i.is_active)} /></td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-outline btn-small" onClick={() => setEditing(i)} aria-label="Ubah"><Pencil size={13} /></button>
                          <button className={`btn btn-small ${i.is_active ? "btn-danger" : "btn-outline"}`} onClick={() => toggle(i)} aria-label={i.is_active ? "Nonaktifkan" : "Aktifkan"}><Power size={13} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty icon={Building2} title="Belum ada instansi" desc="Tambahkan BPS dan OPD terlebih dahulu." />
          )}
        </AsyncContent>
      </section>

      {editing && (
        <Modal title={editing.id ? "Ubah instansi" : "Tambah instansi"} onClose={() => setEditing(null)}>
          <InstitutionForm initial={editing.id ? editing : null} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
