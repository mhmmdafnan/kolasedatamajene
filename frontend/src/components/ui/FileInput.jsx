import { useRef, useState } from "react";
import { CheckCircle2, ShieldAlert, Upload } from "lucide-react";
import { ACCEPT_ATTR, ALLOWED_TEXT, MAX_UPLOAD_MB, validateUploadFile } from "../../utils/fileValidation";
import { formatBytes } from "../../utils/format";

/**
 * Input file dengan validasi keamanan sebelum diunggah.
 * onChange(file) dipanggil dengan file yang LOLOS validasi, atau null jika ditolak/dikosongkan.
 */
export default function FileInput({ label = "Pilih file", required = false, onChange, currentName }) {
  const inputRef = useRef(null);
  const [state, setState] = useState({ status: "idle", file: null, error: "" });

  async function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) {
      setState({ status: "idle", file: null, error: "" });
      onChange(null);
      return;
    }
    setState({ status: "checking", file, error: "" });
    const result = await validateUploadFile(file);
    if (!result.ok) {
      // Kosongkan input supaya file yang ditolak tidak ikut terkirim.
      if (inputRef.current) inputRef.current.value = "";
      setState({ status: "invalid", file: null, error: result.error });
      onChange(null);
      return;
    }
    setState({ status: "valid", file, error: "" });
    onChange(file);
  }

  return (
    <div className="span-2 file-field">
      <span className="file-field-label">{label}</span>
      <label className={`file-drop ${state.status}`}>
        <Upload size={18} />
        <span>
          <strong>{state.file ? state.file.name : "Klik untuk memilih file"}</strong>
          <small>
            {ALLOWED_TEXT} · Maks {MAX_UPLOAD_MB} MB
            {currentName && !state.file ? ` · File saat ini: ${currentName}` : ""}
          </small>
        </span>
        <input ref={inputRef} type="file" accept={ACCEPT_ATTR} onChange={handleChange} required={required} />
      </label>
      {state.status === "checking" && <div className="file-check">Memeriksa file…</div>}
      {state.status === "valid" && (
        <div className="file-check ok">
          <CheckCircle2 size={14} /> Lolos pemeriksaan · {formatBytes(state.file.size)}
        </div>
      )}
      {state.status === "invalid" && (
        <div className="file-check bad">
          <ShieldAlert size={14} /> {state.error}
        </div>
      )}
    </div>
  );
}
