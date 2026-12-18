import { STATUS_LABEL } from './format.js'

export function BloodTag({ label, size }) {
  if (!label) return null
  const group = label.replace(/[+-]/, '')
  return (
    <span className={`tag tag-${group} ${size || ''}`} title={`Blood type ${label}`}>
      {label}
    </span>
  )
}

export function StatusPill({ status }) {
  return <span className={`pill ${status}`}>{STATUS_LABEL[status] || status}</span>
}

export function Notice({ kind = 'info', children }) {
  if (!children) return null
  return (
    <div className={`notice ${kind}`} role={kind === 'err' ? 'alert' : 'status'}>
      {children}
    </div>
  )
}

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children}
    </div>
  )
}

export function Loading({ rows = 2 }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton" />
      ))}
    </div>
  )
}

export function Input({ label, hint, wrapperClassName, ...props }) {
  return (
    <label className={`field${wrapperClassName ? ` ${wrapperClassName}` : ''}`}>
      {label}
      {hint && <span className="hint">{hint}</span>}
      <input {...props} />
    </label>
  )
}

export function Select({ label, hint, children, ...props }) {
  return (
    <label className="field">
      {label}
      {hint && <span className="hint">{hint}</span>}
      <select {...props}>{children}</select>
    </label>
  )
}

export function Textarea({ label, hint, ...props }) {
  return (
    <label className="field">
      {label}
      {hint && <span className="hint">{hint}</span>}
      <textarea {...props} />
    </label>
  )
}

export function TypeOptions({ types, placeholder }) {
  return (
    <>
      {placeholder && <option value="">{placeholder}</option>}
      {(types || []).map((t) => (
        <option key={t.bloodtype_id} value={t.bloodtype_id}>
          {t.label}
        </option>
      ))}
    </>
  )
}

export function DataState({ state, children, rows }) {
  if (state.error) return <Notice kind="err">{state.error}</Notice>
  if (!state.data) return <Loading rows={rows} />
  return children(state.data)
}
