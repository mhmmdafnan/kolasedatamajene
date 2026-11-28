import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback((type, message) => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-2), { id, type, message }]);
    if (type === "success") setTimeout(() => dismiss(id), 4000);
  }, [dismiss]);

  const value = useMemo(() => ({
    success: (msg) => push("success", msg),
    error: (msgOrErr) => push("error", msgOrErr?.message || String(msgOrErr)),
    clear: () => setToasts([]),
  }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`alert alert-${t.type === "error" ? "error" : "success"}`}>
            {t.message}
            <button onClick={() => dismiss(t.id)} aria-label="Tutup pesan">
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam <ToastProvider>.");
  return ctx;
}
