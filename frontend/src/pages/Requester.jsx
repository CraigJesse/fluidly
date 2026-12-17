import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { BankSearch, CompatPanel } from '../components.jsx'
import { PAYMENT_LABEL, fmtDate, fmtDateTime } from '../format.js'
import { useAction, useAuth, useFetch, useForm, useMeta } from '../hooks.js'
import { BloodTag, DataState, Empty, Input, Notice, Select, StatusPill, Textarea, TypeOptions } from '../ui.jsx'

export function PatientHome() {
  const { user } = useAuth()
  const comp = useFetch(user.bloodtype_id ? `/compatibility/${user.bloodtype_id}` : null)
  const reqs = useFetch('/requests')
  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h1 style={{ fontSize: '2.2rem' }}>Hello, {user.name.split(' ')[0]}</h1>
          <p className="muted">Find compatible blood, send a request and track it here.</p>
        </div>
        <div className="row">
          <Link className="btn" to="/request/new">
            Request blood
          </Link>
          <Link className="btn ghost" to="/find">
            Find blood
          </Link>
        </div>
      </div>
      <div className="panel stack">
        <div className="row">
          <h2 style={{ margin: 0 }}>Your blood type</h2>
          <BloodTag label={comp.data?.type.label} size="big" />
        </div>
        {comp.data && <CompatPanel compat={comp.data} label={comp.data.type.label} mode="receive" />}
      </div>
      <h2>Latest requests</h2>
      <DataState state={reqs} rows={1}>
        {({ requests }) =>
          requests.length === 0 ? (
            <Empty title="No requests yet">When you send one, you can follow every step here.</Empty>
          ) : (
            <RequestList requests={requests.slice(0, 3)} />
          )
        }
      </DataState>
    </div>
  )
}

export function FindBlood() {
  const { user } = useAuth()
  const meta = useMeta()
  const [typeId, setTypeId] = useState(user?.bloodtype_id || null)
  const [compatible, setCompatible] = useState(true)
  const [q, setQ] = useState('')
  const comp = useFetch(typeId ? `/compatibility/${typeId}` : null)
  const label = meta?.blood_types.find((t) => t.bloodtype_id === typeId)?.label
  return (
    <div className="stack">
      <h1 style={{ fontSize: '2.2rem' }}>Find blood</h1>
      <p className="muted">
        Blood banks are sorted by how many matching units they hold right now. Compatible types are included by default.
      </p>
      {comp.data && (
        <div className="panel">
          <CompatPanel compat={comp.data} label={label} mode="receive" />
        </div>
      )}
      <BankSearch
        q={q}
        setQ={setQ}
        typeId={typeId}
        setTypeId={setTypeId}
        compatible={compatible}
        setCompatible={setCompatible}
        showRequest={user?.role !== 'admin'}
      />
    </div>
  )
}

export function NewRequest() {
  const { user } = useAuth()
  const meta = useMeta()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const credits = useFetch(user.role === 'donor' ? '/donor/credits' : null)
  const { values, bind } = useForm({
    bloodtype_id: params.get('type') || user.bloodtype_id || '',
    units_needed: 1,
    location_id: params.get('bank') || '',
    payment_method: 'individual',
    organization_name: '',
    notes: '',
  })
  const banks = useFetch(
    values.bloodtype_id ? `/bloodbanks?bloodtype_id=${values.bloodtype_id}&compatible=1` : '/bloodbanks',
  )
  const all = useFetch('/bloodbanks')
  const act = useAction()
  const balance = credits.data?.credits.balance
  const cost = Number(values.units_needed || 0) * (meta?.rules.credits_per_unit || 100)

  async function submit(e) {
    e.preventDefault()
    const out = await act.run(
      async () =>
        (
          await api.post('/requests', {
            ...values,
            bloodtype_id: Number(values.bloodtype_id),
            units_needed: Number(values.units_needed),
            location_id: Number(values.location_id),
          })
        ).data,
    )
    if (out?.request_id) nav(`/requests/${out.request_id}`)
  }
  const stockOf = (id) => banks.data?.banks.find((b) => b.location_id === id)

  return (
    <div className="panel stack" style={{ maxWidth: 760, margin: '0 auto' }}>
      <h2>Request blood</h2>
      <form className="stack" onSubmit={submit}>
        <div className="form-grid">
          <Select label="Blood type needed" required {...bind('bloodtype_id')}>
            <TypeOptions types={meta?.blood_types} placeholder="Choose…" />
          </Select>
          <Input label="Units needed" type="number" min="1" max="10" required {...bind('units_needed')} />
          <Select label="Blood bank" required {...bind('location_id')}>
            <option value="">Choose…</option>
            {(all.data?.banks || []).map((b) => {
              const s = stockOf(b.location_id)
              return (
                <option key={b.location_id} value={b.location_id}>
                  {b.location_name}
                  {values.bloodtype_id ? ` (${s ? s.compatible_units : 0} compatible in stock)` : ''}
                </option>
              )
            })}
          </Select>
        </div>
        <fieldset style={{ border: '1.5px solid var(--line)', borderRadius: 8 }}>
          <legend className="small" style={{ fontWeight: 600 }}>
            How will you pay?
          </legend>
          <div className="stack">
            {['individual', 'organization', 'credits'].map((m) => (
              <label key={m} className="row" style={{ opacity: m === 'credits' && !user.donor_id ? 0.5 : 1 }}>
                <input
                  type="radio"
                  name="payment_method"
                  value={m}
                  checked={values.payment_method === m}
                  onChange={bind('payment_method').onChange}
                  disabled={m === 'credits' && !user.donor_id}
                />
                <span>
                  {PAYMENT_LABEL[m]}
                  {m === 'credits' && balance != null && (
                    <span className="muted small">
                      {' '}
                      ({cost} needed, you have {balance})
                    </span>
                  )}
                  {m === 'individual' && <span className="muted small"> (you pay at the blood bank counter)</span>}
                </span>
              </label>
            ))}
            {values.payment_method === 'organization' && (
              <Input label="Hospital or blood bank paying" required {...bind('organization_name')} />
            )}
          </div>
        </fieldset>
        <Textarea
          label="Notes for the blood bank"
          hint="optional: patient condition, ward, urgency"
          {...bind('notes')}
        />
        <Notice kind="err">{act.error}</Notice>
        <div className="row">
          <button className="btn" disabled={act.busy}>
            {act.busy ? 'Sending…' : 'Send request'}
          </button>
          <Link to="/find">Check availability first</Link>
        </div>
      </form>
    </div>
  )
}

function RequestList({ requests }) {
  return (
    <div className="stack">
      {requests.map((r) => (
        <Link
          key={r.request_id}
          to={`/requests/${r.request_id}`}
          className="panel row between"
          style={{ color: 'inherit', textDecoration: 'none' }}
        >
          <div className="row">
            <BloodTag label={r.bloodtype} size="lg" />
            <div>
              <b>
                {r.units_needed} unit{r.units_needed === 1 ? '' : 's'} at {r.location_name}
              </b>
              <div className="small muted">
                Request #{r.request_id} · {fmtDate(r.request_date)}
              </div>
            </div>
          </div>
          <StatusPill status={r.status} />
        </Link>
      ))}
    </div>
  )
}

export function MyRequests() {
  const state = useFetch('/requests')
  return (
    <div className="stack">
      <div className="row between">
        <h1 style={{ fontSize: '2.2rem' }}>My requests</h1>
        <Link className="btn" to="/request/new">
          New request
        </Link>
      </div>
      <DataState state={state}>
        {({ requests }) =>
          requests.length === 0 ? (
            <Empty title="No requests yet">Send your first request and track it here.</Empty>
          ) : (
            <RequestList requests={requests} />
          )
        }
      </DataState>
    </div>
  )
}

export function MessageThread({ requestId }) {
  const state = useFetch(`/requests/${requestId}/messages`)
  const { values, bind, reset } = useForm({ body: '' })
  const act = useAction()
  async function send(e) {
    e.preventDefault()
    const ok = await act.run(async () => {
      await api.post(`/requests/${requestId}/messages`, values)
      return true
    })
    if (ok) {
      reset()
      state.reload()
    }
  }
  return (
    <div className="stack">
      <DataState state={state} rows={1}>
        {({ messages }) =>
          messages.length === 0 ? (
            <p className="small muted">No messages yet. Ask the blood bank anything about this request.</p>
          ) : (
            <div className="msgs">
              {messages.map((m) => (
                <div key={m.message_id} className={`msg ${m.mine ? 'mine' : ''}`}>
                  {m.body}
                  <div className="small muted">
                    {m.sender_role === 'admin' ? 'Blood bank' : 'Requester'} · {fmtDateTime(m.created_at)}
                  </div>
                </div>
              ))}
            </div>
          )
        }
      </DataState>
      <form className="row" onSubmit={send} style={{ alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 240px' }}>
          <Input label="Message" required maxLength={1000} {...bind('body')} />
        </div>
        <button className="btn" disabled={act.busy}>
          Send
        </button>
      </form>
      <Notice kind="err">{act.error}</Notice>
    </div>
  )
}

export function RequestDetail() {
  const { id } = useParams()
  const state = useFetch(`/requests/${id}`)
  const act = useAction()
  async function cancel() {
    if (!window.confirm('Cancel this request?')) return
    const ok = await act.run(async () => {
      await api.post(`/requests/${id}/cancel`)
      return true
    })
    if (ok) state.reload()
  }
  return (
    <div className="stack">
      <Link to="/requests">All requests</Link>
      <DataState state={state}>
        {({ request: r }) => (
          <>
            <div className="row between">
              <div className="row">
                <BloodTag label={r.bloodtype} size="big" />
                <div>
                  <h1 style={{ fontSize: '1.9rem', margin: 0 }}>
                    {r.units_needed} unit{r.units_needed === 1 ? '' : 's'} at {r.location_name}
                  </h1>
                  <div className="small muted">
                    Request #{r.request_id} · sent {fmtDateTime(r.request_date)}
                  </div>
                </div>
              </div>
              <StatusPill status={r.status} />
            </div>
            <div className="grid two">
              <div className="panel stack">
                <h3>Where it stands</h3>
                <ol className="timeline">
                  {r.timeline.map((t, i) => (
                    <li key={i}>
                      <StatusPill status={t.status} />
                      <div>{t.note}</div>
                      <div className="small muted">{fmtDateTime(t.changed_at)}</div>
                    </li>
                  ))}
                </ol>
                {['pending', 'unavailable'].includes(r.status) && (
                  <div>
                    <button className="btn quiet small" onClick={cancel} disabled={act.busy}>
                      Cancel request
                    </button>
                  </div>
                )}
                <Notice kind="err">{act.error}</Notice>
              </div>
              <div className="stack">
                <div className="panel stack">
                  <h3>Payment</h3>
                  <div>
                    {PAYMENT_LABEL[r.payment_method]}
                    {r.organization_name && `: ${r.organization_name}`} <StatusPill status={r.payment_status} />
                  </div>
                  {r.credits_charged > 0 && <div className="small muted">{r.credits_charged} credits charged</div>}
                  {r.payment_method !== 'credits' && r.payment_status === 'unpaid' && (
                    <div className="small muted">Payment is collected by the blood bank when you pick up.</div>
                  )}
                </div>
                {r.bags.length > 0 && (
                  <div className="panel stack">
                    <h3>Your blood bags</h3>
                    <div className="bags">
                      {r.bags.map((b) => (
                        <code key={b.bag_number}>
                          {b.bag_number} · {b.bloodtype}
                        </code>
                      ))}
                    </div>
                    <div className="small muted">
                      {r.status === 'approved'
                        ? `Reserved for you. Contact the blood bank${r.location_contact ? `: ${r.location_contact}` : ''}.`
                        : 'Released to you.'}
                    </div>
                  </div>
                )}
                {r.admin_note && <Notice>Blood bank note: {r.admin_note}</Notice>}
                {r.reviewed_at && <div className="small muted">Last reviewed {fmtDate(r.reviewed_at)}</div>}
              </div>
            </div>
            <div className="panel stack">
              <h3>Talk to the blood bank</h3>
              <MessageThread requestId={r.request_id} />
            </div>
          </>
        )}
      </DataState>
    </div>
  )
}
