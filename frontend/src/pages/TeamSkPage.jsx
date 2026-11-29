import { useState } from "react";
import { ChevronDown, ChevronUp, Download, Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import { teamSkApi } from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useAsync } from "../hooks/useAsync";
import { useInstitutions } from "../hooks/useInstitutions";
import { useSubmit } from "../hooks/useSubmit";
import { formatDate } from "../utils/format";
import TeamSkForm from "../components/forms/TeamSkForm";
import { AsyncContent, Empty } from "../components/ui/Feedback";
import Modal from "../components/ui/Modal";
import PageTitle from "../components/ui/PageTitle";

function SkCard({ sk, isSuperAdmin, onEdit, onDelete }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const detail = useAsync(() => (open ? teamSkApi.get(sk.id) : Promise.resolve(null)), [open, sk.id, sk.updated_at]);
  const members = detail.data?.data?.members || [];

  const fileAction = (fn) => fn(sk).catch((err) => toast.error(err));

  return (
    <article className="panel sk-card">
      <div className="sk-head">
        <div>
          <span className="section-kicker">{sk.document_number}</span>
          <h3>{sk.title}</h3>
          <p className="muted-small">
            Ditetapkan {formatDate(sk.sk_date, "—")} · Berlaku {formatDate(sk.valid_from, "—")} s.d. {formatDate(sk.valid_until, "seterusnya")}
          </p>
        </div>
        <span className={`status status-${sk.is_valid ? "green" : "gray"}`}><i />{sk.is_valid ? "Berlaku" : "Tidak berlaku"}</span>
      </div>

      <div className="button-row">
        {sk.has_file && (
          <>
            <button className="btn btn-outline btn-small" onClick={() => fileAction(teamSkApi.preview)}><Eye size={13} /> Lihat SK</button>
            <button className="btn btn-outline btn-small" onClick={() => fileAction(teamSkApi.download)}><Download size={13} /> Unduh</button>
          </>
        )}
        <button className="btn btn-outline btn-small" onClick={() => setOpen((o) => !o)}>
          {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />} Anggota ({sk.member_count})
        </button>
        {isSuperAdmin && (
          <>
            <button className="btn btn-outline btn-small" onClick={() => onEdit(sk)}><Pencil size={13} /> Ubah</button>
            <button className="btn btn-danger btn-small" onClick={() => onDelete(sk)}><Trash2 size={13} /></button>
          </>
        )}
      </div>

      {open && (
        <AsyncContent loading={detail.loading} error={detail.error} onRetry={detail.reload}>
          {members.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>NO</th><th>NAMA</th><th>NIP</th><th>JABATAN DALAM TIM</th><th>INSTANSI</th></tr></thead>
                <tbody>
                  {members.map((m, i) => (
                    <tr key={m.id}>
                      <td>{i + 1}</td>
                      <td><strong>{m.name}</strong></td>
                      <td>{m.nip || "—"}</td>
                      <td>{m.position}</td>
                      <td>{m.institution_name || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted-small">Belum ada anggota tercatat.</p>
          )}
        </AsyncContent>
      )}
    </article>
  );
}

export default function TeamSkPage() {
  const { isSuperAdmin } = useAuth();
  const { institutions } = useInstitutions();
  const { data, loading, error, reload } = useAsync(() => teamSkApi.list(), []);
  const [editing, setEditing] = useState(null);
  const [run] = useSubmit();

  async function openEdit(sk) {
    // Ambil detail (beserta anggota) sebelum form dibuka.
    const { ok, result } = await run(() => teamSkApi.get(sk.id));
    if (ok) setEditing(result.data);
  }

  async function save(formData) {
    const isEdit = Boolean(editing?.id);
    const { ok } = await run(
      () => (isEdit ? teamSkApi.update(editing.id, formData) : teamSkApi.create(formData)),
      isEdit ? "SK diperbarui." : "SK ditambahkan.",
    );
    if (ok) {
      setEditing(null);
      reload();
    }
  }

  async function remove(sk) {
    if (!window.confirm(`Hapus SK "${sk.document_number}" beserta daftar anggota dan filenya?`)) return;
    const { ok } = await run(() => teamSkApi.remove(sk.id), "SK dihapus.");
    if (ok) reload();
  }

  const rows = data?.data || [];

  return (
    <>
      <PageTitle
        kicker="INFORMASI INTERNAL"
        title="Informasi Tim & SK"
        desc="Tim sosialisasi statistik dan surat keputusan penetapannya. Hanya untuk pengguna yang login."
        actions={isSuperAdmin && (
          <button className="btn btn-primary btn-small" onClick={() => setEditing({})}>
            <Plus size={15} /> Tambah SK
          </button>
        )}
      />
      <AsyncContent loading={loading} error={error} onRetry={reload}>
        {rows.length ? (
          <div className="stack">
            {rows.map((sk) => (
              <SkCard key={sk.id} sk={sk} isSuperAdmin={isSuperAdmin} onEdit={openEdit} onDelete={remove} />
            ))}
          </div>
        ) : (
          <div className="panel empty-full">
            <Empty icon={Users} title="Belum ada SK tim" desc={isSuperAdmin ? "Klik “Tambah SK” untuk mencatat SK tim sosialisasi." : "SK tim belum diinput oleh super admin."} />
          </div>
        )}
      </AsyncContent>

      {editing && (
        <Modal wide title={editing.id ? "Ubah SK tim" : "Tambah SK tim"} onClose={() => setEditing(null)}>
          <TeamSkForm initial={editing.id ? editing : null} institutions={institutions} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
