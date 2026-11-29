import { useState } from "react";
import { LogIn, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Modal from "../ui/Modal";
import PasswordInput from "../ui/PasswordInput";

export default function LoginModal({ onClose, onSuccess }) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(form.email.trim(), form.password);
      onSuccess?.(user);
    } catch (err) {
      setError(err.message);
      setForm((f) => ({ ...f, password: "" }));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal icon={ShieldCheck} title="Login internal" desc="Masuk menggunakan akun yang dibuat oleh super admin." onClose={onClose}>
      <form onSubmit={handleSubmit} className="form-stack">
        {error && <div className="alert alert-error">{error}</div>}
        <label>
          Email
          <input
            type="email"
            autoComplete="username"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            maxLength={190}
            placeholder="nama@instansi.go.id"
            autoFocus
          />
        </label>
        <label>
          Password
          <PasswordInput
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            placeholder="Masukkan password"
          />
        </label>
        <button className="btn btn-primary btn-full" type="submit" disabled={submitting}>
          <LogIn size={16} /> {submitting ? "Memproses…" : "Login"}
        </button>
      </form>
      <div className="modal-note">Tidak memiliki akun? Hubungi super admin pengelola aplikasi.</div>
    </Modal>
  );
}
