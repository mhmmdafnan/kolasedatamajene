import { useState } from "react";
import { KeyRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import PageTitle from "../components/ui/PageTitle";
import PasswordInput from "../components/ui/PasswordInput";

function passwordProblems(pw, { current, email }) {
  const problems = [];
  if (pw.length < 12) problems.push("minimal 12 karakter");
  if (new Blob([pw]).size > 72) problems.push("maksimal 72 karakter");
  if (current && pw === current) problems.push("harus berbeda dari password lama");
  const local = (email || "").split("@")[0].toLowerCase();
  if (local && pw.toLowerCase().includes(local)) problems.push("tidak boleh mengandung nama email");
  return problems;
}

export default function ChangePasswordPage({ forced = false, onDone }) {
  const { user, changePassword } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const problems = form.next ? passwordProblems(form.next, { current: form.current, email: user.email }) : [];
  const mismatch = form.confirm && form.next !== form.confirm;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (problems.length) return setError(`Password baru ${problems.join(", ")}.`);
    if (form.next !== form.confirm) return setError("Konfirmasi password tidak sama.");
    setSubmitting(true);
    try {
      await changePassword(form.current, form.next);
      toast.success("Password berhasil diganti.");
      setForm({ current: "", next: "", confirm: "" });
      onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageTitle
        kicker="AKUN"
        title={forced ? "Ganti password sementara" : "Ganti password"}
        desc={forced ? "Demi keamanan, ganti password sementara dari super admin sebelum memakai aplikasi." : "Gunakan password yang kuat dan tidak dipakai di aplikasi lain."}
      />
      <form className="panel editor-panel form-stack narrow-panel" onSubmit={handleSubmit}>
        {forced && (
          <div className="notice-panel">
            <KeyRound size={21} />
            <div>
              <strong>Wajib ganti password</strong>
              <p>Menu lain akan terbuka setelah password diganti.</p>
            </div>
          </div>
        )}
        {error && <div className="alert alert-error">{error}</div>}
        <label>
          Password saat ini
          <PasswordInput autoComplete="current-password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} required />
        </label>
        <label>
          Password baru
          <PasswordInput autoComplete="new-password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} required minLength={12} />
          {form.next && (
            <small className={problems.length ? "file-check bad" : "file-check ok"}>
              {problems.length ? `Password ${problems.join(", ")}.` : "Password memenuhi syarat."}
            </small>
          )}
        </label>
        <label>
          Ulangi password baru
          <PasswordInput autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
          {mismatch && <small className="file-check bad">Konfirmasi tidak sama.</small>}
        </label>
        <button className="btn btn-primary btn-full" disabled={submitting}>
          {submitting ? "Menyimpan…" : "Simpan password baru"}
        </button>
      </form>
    </>
  );
}
