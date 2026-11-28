import { useState } from "react";
import { Copy, KeyRound } from "lucide-react";
import Modal from "../ui/Modal";

/** Menampilkan password sementara SEKALI setelah akun dibuat / di-reset. */
export default function TemporaryPasswordModal({ user, password, onClose }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal icon={KeyRound} title="Password sementara" desc={`Untuk ${user.name} (${user.email})`} onClose={onClose}>
      <div className="temp-password">
        <code>{password}</code>
        <button className="btn btn-outline btn-small" onClick={copy}>
          <Copy size={13} /> {copied ? "Tersalin" : "Salin"}
        </button>
      </div>
      <div className="inline-warning">
        Password ini <strong>hanya ditampilkan sekali</strong>. Berikan langsung ke pegawai yang bersangkutan lewat jalur resmi.
        Saat login pertama, pengguna wajib menggantinya.
      </div>
      <button className="btn btn-primary btn-full" onClick={onClose}>Sudah saya catat</button>
    </Modal>
  );
}
