/** Komponen input kecil supaya form lebih ringkas dan seragam. */

export function Field({ label, span = false, hint, children }) {
  return (
    <label className={span ? "span-2" : undefined}>
      {label}
      {children}
      {hint && <small className="file-help">{hint}</small>}
    </label>
  );
}

export function TextInput({ label, span, hint, value, onChange, ...props }) {
  return (
    <Field label={label} span={span} hint={hint}>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props} />
    </Field>
  );
}

export function TextArea({ label, span = true, hint, value, onChange, rows = 3, ...props }) {
  return (
    <Field label={label} span={span} hint={hint}>
      <textarea rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props} />
    </Field>
  );
}

export function Select({ label, span, hint, value, onChange, options, placeholder, ...props }) {
  return (
    <Field label={label} span={span} hint={hint}>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function FormActions({ note, submitting, submitLabel = "Simpan", onCancel }) {
  return (
    <div className="editor-actions">
      <span className="muted-small">{note}</span>
      <div className="button-row">
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={submitting}>
            Batal
          </button>
        )}
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? "Menyimpan…" : submitLabel}
        </button>
      </div>
    </div>
  );
}

export const institutionOptions = (institutions) =>
  institutions.map((i) => ({ value: String(i.id), label: i.short_name ? `${i.name} (${i.short_name})` : i.name }));
