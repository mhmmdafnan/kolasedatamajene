import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({ title, desc, icon: Icon, wide = false, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <button className="modal-close icon-button" onClick={onClose} aria-label="Tutup">
          <X size={18} />
        </button>
        {Icon && (
          <div className="modal-icon">
            <Icon size={24} />
          </div>
        )}
        {title && <h2>{title}</h2>}
        {desc && <p>{desc}</p>}
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
