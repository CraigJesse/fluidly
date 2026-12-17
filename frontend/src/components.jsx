import { useDeferredValue, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errMsg } from './api.js'
import { dayNum, fmtDate, fmtTime, monthShort } from './format.js'
import { useAuth, useFetch, useMeta } from './hooks.js'
import { BloodTag, DataState, Empty, Notice } from './ui.jsx'

/** The blood board: live stock per type across all blood banks. Tap a type to filter the bank list. */
export function Board({ value, onChange }) {
  const state = useFetch('/availability')
  return (
    <DataState state={state} rows={2}>
      {({ types }) => {
        const max = Math.max(1, ...types.map((t) => t.units))
        return (
          <div className="board" role="group" aria-label="Blood available now, by type">
            {types.map((t) => (
              <button
                key={t.bloodtype_id}
                type="button"
                className={`slot ${t.units === 0 ? 'empty-slot' : ''}`}
                aria-pressed={value === t.bloodtype_id}
                onClick={() => onChange(value === t.bloodtype_id ? null : t.bloodtype_id)}
              >
                <BloodTag label={t.label} size="lg" />
                <span className="count">{t.units}</span>
                <span className="sub">
                  {t.units === 0
                    ? 'none in stock'
                    : `unit${t.units === 1 ? '' : 's'} in ${t.banks} bank${t.banks === 1 ? '' : 's'}`}
                </span>
                <i className="fill" style={{ width: `${(t.units / max) * 100}%` }} />
              </button>
            ))}
          </div>
        )
      }}
    </DataState>
  )
}

/** Blood bank list with details, search and the "where is my type available" filter. */
export function BankSearch({ q, setQ, typeId, setTypeId, compatible, setCompatible, showRequest = true }) {
  const meta = useMeta()
  const dq = useDeferredValue(q)
  const params = new URLSearchParams()
  if (dq.trim()) params.set('q', dq.trim())
  if (typeId) params.set('bloodtype_id', typeId)
  if (typeId && compatible) params.set('compatible', '1')
  const state = useFetch(`/bloodbanks?${params}`)
  const typeLabel = meta?.blood_types.find((t) => t.bloodtype_id === typeId)?.label

  return (
    <div className="stack">
      <div className="row">
        <label className="field" style={{ flex: '2 1 240px' }}>
          Search blood banks
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, street or city" />
        </label>
        <label className="field" style={{ flex: '1 1 140px' }}>
          Blood type needed
          <select value={typeId || ''} onChange={(e) => setTypeId(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Any type</option>
            {(meta?.blood_types || []).map((t) => (
              <option key={t.bloodtype_id} value={t.bloodtype_id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label
          className="row small"
          style={{ alignSelf: 'flex-end', paddingBottom: '.7rem', opacity: typeId ? 1 : 0.5 }}
        >
          <input
            type="checkbox"
            checked={compatible}
            disabled={!typeId}
            onChange={(e) => setCompatible(e.target.checked)}
          />
          Include compatible types
        </label>
      </div>
      <DataState state={state} rows={3}>
        {({ banks }) =>
          banks.length === 0 ? (
            <Empty title={typeId ? `No blood bank has ${typeLabel} right now` : 'No blood banks match your search'}>
              {typeId && !compatible
                ? 'Try including compatible types, or check back later.'
                : 'Try a different search.'}
            </Empty>
          ) : (
            <div className="grid two">
              {banks.map((b) => (
                <BankCard
                  key={b.location_id}
                  bank={b}
                  typeId={typeId}
                  typeLabel={typeLabel}
                  showRequest={showRequest}
                />
              ))}
            </div>
          )
        }
      </DataState>
    </div>
  )
}

function BankCard({ bank: b, typeId, typeLabel, showRequest }) {
  return (
    <article className="panel bank">
      <div>
        <h3>{b.location_name}</h3>
        <div className="small muted">
          {b.address}, {b.city}
        </div>
      </div>
      {b.description && (
        <p className="small" style={{ margin: 0 }}>
          {b.description}
        </p>
      )}
      <div className="small">
        <b>Hours:</b> {b.operating_hours || 'Call to confirm'}
        {b.contact_number && (
          <>
            {' '}
            · <b>Call:</b> {b.contact_number}
          </>
        )}
      </div>
      <div className="stockrow" aria-label="Units in stock by type">
        {b.stock.map((s) => (
          <span key={s.bloodtype_id} className={s.units ? (s.bloodtype_id === typeId ? 'hit' : 'has') : ''}>
            {s.label} {s.units}
          </span>
        ))}
      </div>
      {typeId && (
        <div className="small">
          <b>{b.exact_units}</b> unit{b.exact_units === 1 ? '' : 's'} of {typeLabel}, <b>{b.compatible_units}</b>{' '}
          compatible in total
        </div>
      )}
      {showRequest && (
        <div>
          <Link className="btn small" to={`/request/new?bank=${b.location_id}${typeId ? `&type=${typeId}` : ''}`}>
            Request blood here
          </Link>
        </div>
      )}
    </article>
  )
}

export function DriveCard({ drive: d, onChange }) {
  const { user } = useAuth()
  const [err, setErr] = useState(null)
  const past = new Date(`${d.drive_date}T23:59:59`) < new Date()
  const full = d.slots != null && d.signups >= d.slots && !d.signed_up

  async function toggle() {
    setErr(null)
    try {
      if (d.signed_up) await api.delete(`/drives/${d.drive_id}/signup`)
      else await api.post(`/drives/${d.drive_id}/signup`)
      onChange?.()
    } catch (e) {
      setErr(errMsg(e))
    }
  }

  return (
    <article className="panel drive">
      <div className="datebox" aria-label={fmtDate(d.drive_date)}>
        <b>{monthShort(d.drive_date)}</b>
        <span>{dayNum(d.drive_date)}</span>
      </div>
      <div className="stack" style={{ flex: 1 }}>
        <div>
          <h3 style={{ marginBottom: 0 }}>{d.title}</h3>
          <div className="small muted">
            {d.location_name} · {d.venue}
          </div>
        </div>
        {d.description && (
          <p className="small" style={{ margin: 0 }}>
            {d.description}
          </p>
        )}
        <div className="row small">
          <span>
            {fmtTime(d.start_time)} to {fmtTime(d.end_time)}
          </span>
          <span className="muted">
            {d.signups} signed up{d.slots != null && ` of ${d.slots} slots`}
          </span>
        </div>
        {!past && user?.role === 'donor' && (
          <div>
            <button
              type="button"
              className={`btn small ${d.signed_up ? 'quiet' : ''}`}
              onClick={toggle}
              disabled={full}
            >
              {d.signed_up ? 'Cancel my sign-up' : full ? 'Drive is full' : 'Sign me up'}
            </button>
          </div>
        )}
        {!past && !user && (
          <div className="small">
            <Link to="/login">Log in as a donor</Link> to sign up.
          </div>
        )}
        <Notice kind="err">{err}</Notice>
      </div>
    </article>
  )
}

export function DriveList({ when = 'upcoming', limit }) {
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q)
  const state = useFetch(`/drives?when=${when}${dq.trim() ? `&q=${encodeURIComponent(dq.trim())}` : ''}`)
  return (
    <div className="stack">
      <label className="field">
        Search donation activities
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Title, venue or blood bank"
        />
      </label>
      <DataState state={state} rows={2}>
        {({ drives }) => {
          const list = limit ? drives.slice(0, limit) : drives
          return list.length === 0 ? (
            <Empty title="No donation activities found">Blood banks post new drives here as they plan them.</Empty>
          ) : (
            <div className="grid two">
              {list.map((d) => (
                <DriveCard key={d.drive_id} drive={d} onChange={state.reload} />
              ))}
            </div>
          )
        }}
      </DataState>
    </div>
  )
}

export function NewsList() {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const dq = useDeferredValue(q)
  const params = new URLSearchParams()
  if (dq.trim()) params.set('q', dq.trim())
  if (cat) params.set('category', cat)
  const state = useFetch(`/news?${params}`)
  const cats = state.data?.categories || []
  return (
    <div className="stack">
      <div className="row">
        <label className="field" style={{ flex: '1 1 240px' }}>
          Search articles
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Eligibility, tips, myths"
          />
        </label>
        <div className="seg" role="group" aria-label="Category" style={{ alignSelf: 'flex-end' }}>
          <button type="button" aria-pressed={cat === ''} onClick={() => setCat('')}>
            All
          </button>
          {cats.map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <DataState state={state} rows={2}>
        {({ news }) =>
          news.length === 0 ? (
            <Empty title="No articles found" />
          ) : (
            <div className="grid three">
              {news.map((n) => (
                <article key={n.news_id} className="panel">
                  <div className="small muted">
                    {n.category} · {fmtDate(n.published_at)}
                  </div>
                  <h3>
                    <Link to={`/news/${n.news_id}`} style={{ color: 'inherit' }}>
                      {n.title}
                    </Link>
                  </h3>
                  <p className="small" style={{ margin: 0 }}>
                    {n.summary}
                  </p>
                </article>
              ))}
            </div>
          )
        }
      </DataState>
    </div>
  )
}

/** Who can give to / receive from a blood type, with the chemistry behind it. */
export function CompatPanel({ compat, label, mode = 'both' }) {
  if (!compat) return null
  return (
    <div className="stack">
      <div className="grid two">
        {mode !== 'receive' && (
          <div>
            <h3>{label} blood can go to</h3>
            <div className="row">
              {compat.can_donate_to.map((t) => (
                <BloodTag key={t.id} label={t.label} size="lg" />
              ))}
            </div>
          </div>
        )}
        {mode !== 'give' && (
          <div>
            <h3>{label} patients can receive from</h3>
            <div className="row">
              {compat.can_receive_from.map((t) => (
                <BloodTag key={t.id} label={t.label} size="lg" />
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="small muted">
        Red cells carry A and/or B sugar chains (antigens) and sometimes the Rh D protein. Plasma holds antibodies
        against whatever the person lacks, so a recipient can only take red cells that carry no antigen they have
        antibodies for. That is why O- fits everyone and AB+ receives from everyone.
      </p>
    </div>
  )
}
