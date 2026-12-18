import { useDeferredValue, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { PAYMENT_LABEL, fmtDate, fmtDateTime, fmtTime, today } from '../format.js'
import { useAction, useAuth, useFetch, useForm, useMeta } from '../hooks.js'
import { MessageThread } from './Requester.jsx'
import { BloodTag, DataState, Empty, Input, Notice, Select, StatusPill, Textarea, TypeOptions } from '../ui.jsx'

const H1 = ({ children }) => <h1 style={{ fontSize: '2.2rem' }}>{children}</h1>

export function AdminAccounts() {
  const state = useFetch('/admin/accounts')
  return <div className="stack">
    <H1>Accounts</H1>
    <p className="muted">Registered account details. Passwords are shown as plain text. Medical history is not displayed.</p>
    <DataState state={state}>
      {({ accounts }) => accounts.length === 0 ? <Empty title="No accounts yet" /> : <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Password</th><th>Account</th><th>Account details</th><th>Created</th></tr></thead>
        <tbody>{accounts.map((account) => <tr key={account.user_id}>
          <td>{account.name || '—'} <span className="small muted">#{account.user_id}</span></td>
          <td>{account.email}</td><td>{account.password}</td><td>{account.account_type}</td>
          <td>{[account.bloodtype && `Blood type ${account.bloodtype}`, account.contact_number, account.address].filter(Boolean).join(' · ') || 'No profile details'}</td>
          <td>{fmtDateTime(account.created_at)}</td>
        </tr>)}</tbody>
      </table></div>}
    </DataState>
  </div>
}

// ---------------- dashboard ----------------
export function AdminDatabase() {
  const [table, setTable] = useState('users')
  const state = useFetch(`/admin/database?table=${table}`)
  return <div className="stack">
    <h1>Database</h1>
    <p className="muted">Read-only view, first 500 rows per table.</p>
    <DataState state={state}>
      {(d) => <>
        <label>Table{' '}
          <select value={table} onChange={(e) => setTable(e.target.value)}>
            {d.tables.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        {d.rows.length === 0 ? <p>This table is empty.</p> : <div className="table-wrap"><table>
          <thead><tr>{d.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{d.rows.map((r, i) => <tr key={i}>{d.columns.map((c) => <td key={c}>{r[c] ?? 'NULL'}</td>)}</tr>)}</tbody>
        </table></div>}
      </>}
    </DataState>
  </div>
}

export function AdminDashboard() {
  const state = useFetch('/admin/summary')
  return (
    <div className="stack">
      <DataState state={state} rows={3}>
        {(s) => {
          const max = Math.max(4, ...s.stock.by_type.map((t) => t.units))
          return (
            <>
              <H1>{s.location.location_name}</H1>
              {s.low_stock.length > 0 && (
                <Notice kind="err">
                  Low stock (fewer than {s.thresholds.low_stock_units} units): {s.low_stock.join(', ')}. Consider
                  scheduling a drive.
                </Notice>
              )}
              <div className="grid three">
                <div className="panel">
                  <div className="stat">{s.stock.total}</div>units in stock
                  <div className="small muted">{s.stock.reserved} reserved for approved requests</div>
                </div>
                <div className="panel">
                  <div className="stat">{s.requests.pending + s.requests.unavailable}</div>requests to review
                  <div className="small muted">
                    {s.requests.pending} pending, {s.requests.unavailable} without stock, {s.requests.approved} awaiting
                    pickup
                  </div>
                </div>
                <div className="panel">
                  <div className="stat">{s.donations_this_month.donations}</div>donations this month
                  <div className="small muted">
                    {s.donations_this_month.units} units from {s.donations_this_month.donors} donors,{' '}
                    {s.failed_tests_this_month} failed tests
                  </div>
                </div>
                <div className="panel">
                  <div className="stat" style={{ color: s.stock.expiring_soon ? 'var(--heme)' : undefined }}>
                    {s.stock.expiring_soon}
                  </div>
                  expiring within {s.thresholds.expiring_days} days
                  <div className="small muted">{s.stock.expired} expired bags to discard</div>
                </div>
                <div className="panel">
                  <div className="stat">{s.requests.fulfilled_this_month}</div>requests fulfilled this month
                </div>
                <div className="panel">
                  <div className="stat">{s.upcoming_drives}</div>upcoming drives
                </div>
                <Link className="panel" to="/admin/reward-claims">
                  <div className="stat">{s.reward_claims_waiting}</div>reward claims waiting for pickup
                </Link>
              </div>
              <div className="panel stack">
                <h2>Stock by blood type</h2>
                {s.stock.by_type.map((t) => (
                  <div key={t.bloodtype_id} className="row" style={{ flexWrap: 'nowrap' }}>
                    <div style={{ width: 64 }}>
                      <BloodTag label={t.label} />
                    </div>
                    <div className="bar" style={{ flex: 1 }}>
                      <i style={{ width: `${(t.units / max) * 100}%` }} />
                    </div>
                    <div style={{ width: 120, whiteSpace: 'nowrap' }} className={t.low ? 'low' : ''}>
                      {t.units} unit{t.units === 1 ? '' : 's'}
                      {t.low ? ' (low)' : ''}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )
        }}
      </DataState>
    </div>
  )
}

export function AdminRewardClaims() {
  const [q, setQ] = useState('')
  const state = useFetch(`/admin/reward-claims?status=open&q=${encodeURIComponent(q.trim())}`)
  const act = useAction()
  async function resolve(id, action) {
    if (action === 'cancel' && !window.confirm('Cancel this claim and refund the donor credits?')) return
    if (await act.run(async () => { await api.post(`/admin/reward-claims/${id}/${action}`); return true })) state.reload()
  }
  return <div className="stack">
    <H1>Reward claims</H1>
    <p className="muted">Check the claim code and donor name before handing over the reward. Cancelling a claim refunds the credits.</p>
    <Input label="Search claim code or donor" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
    <Notice kind="err">{act.error}</Notice>
    <DataState state={state}>{({ claims }) => claims.length === 0 ? <Empty title="No open reward claims" /> : <div className="table-wrap"><table>
      <thead><tr><th>Code</th><th>Donor</th><th>Reward</th><th>Credits</th><th>Expires</th><th>Actions</th></tr></thead>
      <tbody>{claims.map((claim) => <tr key={claim.claim_id}>
        <td><strong>{claim.claim_code}</strong></td><td>{claim.donor_name}<div className="small muted">{claim.donor_email}</div></td>
        <td>{claim.reward_name}</td><td>{claim.points_spent}</td><td>{fmtDateTime(claim.expires_at)}</td>
        <td><div className="row"><button className="btn small" type="button" disabled={act.busy} onClick={() => resolve(claim.claim_id, 'fulfill')}>Handed over</button><button className="btn small quiet" type="button" disabled={act.busy} onClick={() => resolve(claim.claim_id, 'cancel')}>Cancel and refund</button></div></td>
      </tr>)}</tbody>
    </table></div>}</DataState>
  </div>
}

// ---------------- inventory ----------------
export function AdminInventory() {
  const meta = useMeta()
  const { values, bind } = useForm({ status: 'available', bloodtype_id: '', q: '' })
  const dq = useDeferredValue(values.q)
  const params = new URLSearchParams({ status: values.status })
  if (values.bloodtype_id) params.set('bloodtype_id', values.bloodtype_id)
  if (dq.trim()) params.set('q', dq.trim())
  const state = useFetch(`/admin/inventory?${params}`)
  const act = useAction()
  async function discard(bag) {
    if (!window.confirm(`Discard bag ${bag}? This cannot be undone.`)) return
    if (
      await act.run(async () => {
        await api.post(`/admin/inventory/${bag}/discard`)
        return true
      })
    )
      state.reload()
  }
  return (
    <div className="stack">
      <H1>Blood inventory</H1>
      <div className="row">
        <div style={{ flex: '1 1 160px' }}>
          <Select label="Status" {...bind('status')}>
            {['available', 'reserved', 'released', 'expired', 'discarded', 'all'].map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? 'All statuses' : s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Select>
        </div>
        <div style={{ flex: '1 1 140px' }}>
          <Select label="Blood type" {...bind('bloodtype_id')}>
            <TypeOptions types={meta?.blood_types} placeholder="Any type" />
          </Select>
        </div>
        <div style={{ flex: '2 1 220px' }}>
          <Input label="Search" type="search" placeholder="Bag number or donor name" {...bind('q')} />
        </div>
      </div>
      <Notice kind="err">{act.error}</Notice>
      <DataState state={state}>
        {({ units }) =>
          units.length === 0 ? (
            <Empty title="No bags match" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bag</th>
                    <th>Type</th>
                    <th>Donor</th>
                    <th>Collected</th>
                    <th>Expires</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {units.map((u) => (
                    <tr key={u.bag_number}>
                      <td>
                        <code>{u.bag_number}</code>
                      </td>
                      <td>
                        <BloodTag label={u.bloodtype} />
                      </td>
                      <td>{u.donor_name}</td>
                      <td>{fmtDate(u.collected_date)}</td>
                      <td>
                        {fmtDate(u.expiry_date)}
                        {u.status === 'available' && (
                          <div className={`small ${u.days_left <= 7 ? 'low' : 'muted'}`}>
                            {u.days_left} day{u.days_left === 1 ? '' : 's'} left
                          </div>
                        )}
                      </td>
                      <td>
                        <StatusPill status={u.status} />
                      </td>
                      <td>
                        {['available', 'expired'].includes(u.status) && (
                          <button className="btn quiet small" onClick={() => discard(u.bag_number)}>
                            Discard
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </DataState>
    </div>
  )
}

// ---------------- requests ----------------
function RequestCard({ r, onDone }) {
  const act = useAction()
  const [mode, setMode] = useState(null) // 'reject' | 'cancel' | 'chat'
  const { values, bind, reset } = useForm({ note: '' })
  const post = async (action, body = {}) => {
    if (await act.run(async () => (await api.post(`/admin/requests/${r.request_id}/${action}`, body)).data)) {
      setMode(null)
      reset()
      onDone()
    }
  }
  const open = ['pending', 'unavailable'].includes(r.status)
  return (
    <article className="panel stack">
      <div className="row between">
        <div className="row">
          <BloodTag label={r.bloodtype} size="lg" />
          <div>
            <b>
              {r.units_needed} unit{r.units_needed === 1 ? '' : 's'}, request #{r.request_id}
            </b>
            <div className="small muted">{fmtDateTime(r.request_date)}</div>
          </div>
        </div>
        <StatusPill status={r.status} />
      </div>
      <div className="grid two small">
        <div>
          <b>{r.requester_name}</b> ({r.requester_type === 'donor' ? 'donor' : 'patient'}), {r.age}, {r.sex}, type{' '}
          <BloodTag label={r.requester_bloodtype} />
          <div>
            {r.contact_number}
            {r.email && ` · ${r.email}`}
          </div>
          <div className="muted">Illness history: {r.illness_history || 'none given'}</div>
          {r.notes && <div>Notes: {r.notes}</div>}
        </div>
        <div>
          <div>
            {PAYMENT_LABEL[r.payment_method]}
            {r.organization_name && `: ${r.organization_name}`} <StatusPill status={r.payment_status} />
          </div>
          {r.stock_now != null && (
            <div className={r.stock_now >= r.units_needed ? '' : 'low'}>
              {r.stock_now} compatible unit{r.stock_now === 1 ? '' : 's'} in stock
            </div>
          )}
          {r.bags.length > 0 && (
            <div className="bags" style={{ marginTop: '.3rem' }}>
              {r.bags.map((b) => (
                <code key={b.bag_number}>{b.bag_number}</code>
              ))}
            </div>
          )}
          {r.admin_note && <div className="muted">Note: {r.admin_note}</div>}
        </div>
      </div>
      <Notice kind="err">{act.error}</Notice>
      <div className="row">
        {open && (
          <button className="btn small" disabled={act.busy} onClick={() => post('approve')}>
            Approve and reserve blood
          </button>
        )}
        {open && (
          <button className="btn ghost small" onClick={() => setMode(mode === 'reject' ? null : 'reject')}>
            Reject
          </button>
        )}
        {r.status === 'approved' && (
          <button className="btn small" disabled={act.busy} onClick={() => post('release')}>
            Release to requester
          </button>
        )}
        {r.status === 'approved' && (
          <button className="btn ghost small" onClick={() => setMode(mode === 'cancel' ? null : 'cancel')}>
            Cancel and free bags
          </button>
        )}
        <button className="btn quiet small" onClick={() => setMode(mode === 'chat' ? null : 'chat')}>
          Messages
        </button>
      </div>
      {(mode === 'reject' || mode === 'cancel') && (
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 260px' }}>
            <Input
              label={mode === 'reject' ? 'Reason (the requester will see it)' : 'Reason (optional)'}
              {...bind('note')}
            />
          </div>
          <button className="btn small" disabled={act.busy} onClick={() => post(mode, { note: values.note })}>
            Confirm {mode}
          </button>
        </div>
      )}
      {mode === 'chat' && <MessageThread requestId={r.request_id} />}
    </article>
  )
}

export function AdminRequests() {
  const [status, setStatus] = useState('open')
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q)
  const state = useFetch(`/admin/requests?status=${status}${dq.trim() ? `&q=${encodeURIComponent(dq.trim())}` : ''}`)
  const filters = [
    ['open', 'To handle'],
    ['fulfilled', 'Fulfilled'],
    ['rejected', 'Rejected'],
    ['cancelled', 'Cancelled'],
    ['all', 'All'],
  ]
  return (
    <div className="stack">
      <H1>Patient requests</H1>
      <div className="row">
        <div className="seg" role="group" aria-label="Request status">
          {filters.map(([v, l]) => (
            <button key={v} aria-pressed={status === v} onClick={() => setStatus(v)}>
              {l}
            </button>
          ))}
        </div>
        <div style={{ flex: '1 1 220px' }}>
          <Input
            label="Search"
            type="search"
            placeholder="Requester name or request number"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <DataState state={state}>
        {({ requests }) =>
          requests.length === 0 ? (
            <Empty title="Nothing here">
              {status === 'open' ? 'All caught up. New requests show up here.' : 'No requests with this status.'}
            </Empty>
          ) : (
            requests.map((r) => <RequestCard key={r.request_id} r={r} onDone={state.reload} />)
          )
        }
      </DataState>
    </div>
  )
}

// ---------------- donors + donations ----------------
function RegisterDonor({ onCreated }) {
  const meta = useMeta()
  const { values, bind } = useForm({
    name: '',
    birthday: '',
    sex: '',
    bloodtype_id: '',
    contact_number: '',
    email: '',
    address: '',
    illness_history: '',
  })
  const act = useAction()
  async function submit(e) {
    e.preventDefault()
    const out = await act.run(
      async () => (await api.post('/admin/donors', { ...values, bloodtype_id: Number(values.bloodtype_id) })).data,
    )
    if (out) onCreated(out.donor)
  }
  return (
    <form className="stack" onSubmit={submit}>
      <div className="form-grid">
        <Input label="Full name" required {...bind('name')} />
        <Input label="Birthday" type="date" required max={today()} {...bind('birthday')} />
        <Select label="Sex" required {...bind('sex')}>
          <option value="">Choose…</option>
          <option>Female</option>
          <option>Male</option>
        </Select>
        <Select label="Blood type" required {...bind('bloodtype_id')}>
          <TypeOptions types={meta?.blood_types} placeholder="Choose…" />
        </Select>
        <Input label="Contact number" required {...bind('contact_number')} />
        <Input label="Email" type="email" hint="optional, links a later sign-up" {...bind('email')} />
        <Input label="Address" {...bind('address')} />
      </div>
      <Textarea label="Illness history" {...bind('illness_history')} />
      <Notice kind="err">{act.error}</Notice>
      <button className="btn" disabled={act.busy}>
        Register donor
      </button>
    </form>
  )
}

function RecordDonation({ donor, onDone, onBack }) {
  const { values, bind } = useForm({ units_donated: 1, test_result: 'passed', notes: '' })
  const act = useAction()
  const e = donor.eligibility
  const blocked = !donor.age_ok || !e.eligible
  async function submit(ev) {
    ev.preventDefault()
    const out = await act.run(
      async () =>
        (
          await api.post('/admin/donations', {
            donor_id: donor.donor_id,
            ...values,
            units_donated: Number(values.units_donated),
          })
        ).data,
    )
    if (out) onDone(out)
  }
  return (
    <form className="stack" onSubmit={submit}>
      <div className="row between">
        <div className="row">
          <BloodTag label={donor.bloodtype} size="big" />
          <div>
            <b>{donor.name}</b> (donor #{donor.donor_id})
            <div className="small muted">
              {donor.age}, {donor.sex} · {donor.contact_number}
              {donor.has_account ? ' · has an online account' : ''}
            </div>
          </div>
        </div>
        <button type="button" className="btn quiet small" onClick={onBack}>
          Choose another donor
        </button>
      </div>
      <div className="small">Illness history: {donor.illness_history || 'none given'}</div>
      {!donor.age_ok && <Notice kind="err">Donors must be between 16 and 65. This donor is {donor.age}.</Notice>}
      {donor.age_ok && !e.eligible && (
        <Notice kind="err">Not eligible yet. Next donation allowed on {fmtDate(e.next_eligible)}.</Notice>
      )}
      <div className="form-grid">
        <Select label="Units collected" {...bind('units_donated')}>
          <option value="1">1 unit</option>
          <option value="2">2 units</option>
        </Select>
        <Select label="Chemistry test result" {...bind('test_result')}>
          <option value="passed">Passed: store in blood bank</option>
          <option value="failed">Failed: do not store</option>
        </Select>
      </div>
      <Input label="Notes" hint="optional" {...bind('notes')} />
      <Notice kind="err">{act.error}</Notice>
      <button className="btn" disabled={act.busy || blocked}>
        Record donation
      </button>
    </form>
  )
}

export function AdminDonations() {
  const [mode, setMode] = useState('search') // search | register
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q)
  const [donor, setDonor] = useState(null)
  const [result, setResult] = useState(null)
  const found = useFetch(donor ? null : `/admin/donors?q=${encodeURIComponent(dq.trim())}`)
  const [rq, setRq] = useState('')
  const [rr, setRr] = useState('')
  const drq = useDeferredValue(rq)
  const records = useFetch(
    `/admin/donations?${new URLSearchParams({ ...(drq.trim() && { q: drq.trim() }), ...(rr && { result: rr }) })}`,
  )

  return (
    <div className="stack">
      <H1>Donations</H1>
      <div className="panel stack">
        <div className="row between">
          <h2 style={{ margin: 0 }}>Record a donation</h2>
          <div className="seg" role="group" aria-label="Donor">
            <button
              aria-pressed={mode === 'search'}
              onClick={() => {
                setMode('search')
                setDonor(null)
              }}
            >
              Existing donor
            </button>
            <button
              aria-pressed={mode === 'register'}
              onClick={() => {
                setMode('register')
                setDonor(null)
              }}
            >
              First-time donor
            </button>
          </div>
        </div>
        {result && (
          <Notice kind={result.test_result === 'passed' ? 'ok' : 'info'}>
            {result.test_result === 'passed' ? (
              <>
                Saved. {result.donor} donated; bag{result.bags.length > 1 ? 's' : ''} {result.bags.join(', ')} added to
                stock. {result.credits.points} credits awarded
                {result.credits.tier_up ? `, and they reached ${result.credits.tier} tier!` : '.'}
              </>
            ) : (
              <>Saved. The test failed, so nothing was stored and no credits were awarded for {result.donor}.</>
            )}
          </Notice>
        )}
        {donor ? (
          <RecordDonation
            donor={donor}
            onBack={() => setDonor(null)}
            onDone={(r) => {
              setResult(r)
              setDonor(null)
              records.reload()
            }}
          />
        ) : mode === 'register' ? (
          <RegisterDonor
            onCreated={(d) => {
              setDonor(d)
              setMode('search')
            }}
          />
        ) : (
          <>
            <Input
              label="Find a donor"
              type="search"
              placeholder="Donor ID, name, email or contact number"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setResult(null)
              }}
            />
            <DataState state={found} rows={1}>
              {({ donors }) =>
                donors.length === 0 ? (
                  <Empty title="No donor found">Use "First-time donor" to register them.</Empty>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Name</th>
                          <th>Type</th>
                          <th>Contact</th>
                          <th>Eligibility</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {donors.map((d) => (
                          <tr key={d.donor_id}>
                            <td>{d.donor_id}</td>
                            <td>
                              {d.name}
                              <div className="small muted">
                                {d.age}, {d.sex}
                              </div>
                            </td>
                            <td>
                              <BloodTag label={d.bloodtype} />
                            </td>
                            <td>{d.contact_number}</td>
                            <td>
                              {!d.age_ok ? (
                                <span className="low">Age {d.age}</span>
                              ) : d.eligibility.eligible ? (
                                <span style={{ color: 'var(--ok)' }}>Eligible</span>
                              ) : (
                                <span className="muted">From {fmtDate(d.eligibility.next_eligible)}</span>
                              )}
                            </td>
                            <td>
                              <button
                                className="btn small"
                                onClick={() => {
                                  setDonor(d)
                                  setResult(null)
                                }}
                              >
                                Select
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              }
            </DataState>
          </>
        )}
      </div>

      <div className="stack">
        <h2>Donation records</h2>
        <div className="row">
          <div style={{ flex: '2 1 240px' }}>
            <Input
              label="Search"
              type="search"
              placeholder="Donor name, donor ID or bag number"
              value={rq}
              onChange={(e) => setRq(e.target.value)}
            />
          </div>
          <div style={{ flex: '1 1 160px' }}>
            <Select label="Lab test" value={rr} onChange={(e) => setRr(e.target.value)}>
              <option value="">All results</option>
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
            </Select>
          </div>
        </div>
        <DataState state={records}>
          {({ donations }) =>
            donations.length === 0 ? (
              <Empty title="No donations recorded" />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Donor</th>
                      <th>Type</th>
                      <th>Contact</th>
                      <th>Units</th>
                      <th>Test</th>
                      <th>Bags taken</th>
                    </tr>
                  </thead>
                  <tbody>
                    {donations.map((d) => (
                      <tr key={d.donation_id}>
                        <td>{fmtDateTime(d.donation_date)}</td>
                        <td>
                          {d.donor_name} <span className="muted small">#{d.donor_id}</span>
                          <div className="small muted">
                            {d.age}, {d.sex}
                          </div>
                        </td>
                        <td>
                          <BloodTag label={d.bloodtype} />
                        </td>
                        <td>{d.contact_number}</td>
                        <td>{d.units_donated}</td>
                        <td>
                          <StatusPill status={d.test_result} />
                        </td>
                        <td>
                          {d.bags || '—'}
                          {d.notes && <div className="small muted">{d.notes}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </DataState>
      </div>
    </div>
  )
}

// ---------------- drives ----------------
const EMPTY_DRIVE = {
  title: '',
  description: '',
  venue: '',
  drive_date: '',
  start_time: '09:00',
  end_time: '15:00',
  slots: '',
}

export function AdminDrives() {
  const { user } = useAuth()
  const state = useFetch(`/drives?when=all&location_id=${user.location.location_id}`)
  const { values, bind, setValues, reset } = useForm(EMPTY_DRIVE)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const signups = useFetch(viewing ? `/admin/drives/${viewing}/signups` : null)
  const act = useAction()

  async function save(e) {
    e.preventDefault()
    const ok = await act.run(async () => {
      if (editing) await api.put(`/admin/drives/${editing}`, values)
      else await api.post('/admin/drives', values)
      return true
    })
    if (ok) {
      reset()
      setEditing(null)
      state.reload()
    }
  }
  async function remove(id) {
    if (!window.confirm('Delete this drive and its sign-ups?')) return
    if (
      await act.run(async () => {
        await api.delete(`/admin/drives/${id}`)
        return true
      })
    )
      state.reload()
  }
  const edit = (d) => {
    setEditing(d.drive_id)
    setValues({
      title: d.title,
      description: d.description || '',
      venue: d.venue,
      drive_date: d.drive_date,
      start_time: d.start_time.slice(0, 5),
      end_time: d.end_time.slice(0, 5),
      slots: d.slots ?? '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="stack">
      <H1>Donation activities</H1>
      <form className="panel stack" onSubmit={save}>
        <h2 style={{ margin: 0 }}>{editing ? 'Edit drive' : 'Post a new drive'}</h2>
        <div className="form-grid">
          <Input label="Title" required {...bind('title')} />
          <Input label="Venue" required {...bind('venue')} />
          <Input label="Date" type="date" required {...bind('drive_date')} />
          <Input label="Starts" type="time" required {...bind('start_time')} />
          <Input label="Ends" type="time" required {...bind('end_time')} />
          <Input label="Slots" type="number" min="1" hint="optional" {...bind('slots')} />
        </div>
        <Textarea label="Description" hint="optional" {...bind('description')} />
        <Notice kind="err">{act.error}</Notice>
        <div className="row">
          <button className="btn" disabled={act.busy}>
            {editing ? 'Save changes' : 'Post drive'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn quiet"
              onClick={() => {
                reset()
                setEditing(null)
              }}
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>
      <DataState state={state}>
        {({ drives }) =>
          drives.length === 0 ? (
            <Empty title="No drives yet" />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Drive</th>
                    <th>Sign-ups</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {drives.map((d) => (
                    <tr key={d.drive_id}>
                      <td>
                        {fmtDate(d.drive_date)}
                        <div className="small muted">
                          {fmtTime(d.start_time)} to {fmtTime(d.end_time)}
                        </div>
                      </td>
                      <td>
                        <b>{d.title}</b>
                        <div className="small muted">{d.venue}</div>
                      </td>
                      <td>
                        {d.signups}
                        {d.slots != null && ` / ${d.slots}`}
                      </td>
                      <td className="row">
                        <button
                          className="btn quiet small"
                          onClick={() => setViewing(viewing === d.drive_id ? null : d.drive_id)}
                        >
                          Who signed up
                        </button>
                        <button className="btn quiet small" onClick={() => edit(d)}>
                          Edit
                        </button>
                        <button className="btn ghost small" onClick={() => remove(d.drive_id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </DataState>
      {viewing && (
        <div className="panel stack">
          <h3>Sign-ups</h3>
          <DataState state={signups} rows={1}>
            {({ signups: list }) =>
              list.length === 0 ? (
                <p className="muted small">Nobody yet.</p>
              ) : (
                list.map((s) => (
                  <div key={s.donor_id} className="row">
                    <BloodTag label={s.bloodtype} />
                    <span>{s.name}</span>
                    <span className="muted small">{s.contact_number}</span>
                  </div>
                ))
              )
            }
          </DataState>
        </div>
      )}
    </div>
  )
}

// ---------------- news + blood bank details ----------------
function BankDetails() {
  const state = useFetch('/admin/bloodbank')
  const { values, bind, setValues } = useForm({
    location_name: '',
    address: '',
    city: '',
    contact_number: '',
    email: '',
    operating_hours: '',
    description: '',
  })
  const [loaded, setLoaded] = useState(false)
  const act = useAction()
  if (state.data && !loaded) {
    setLoaded(true)
    setValues(Object.fromEntries(Object.entries(state.data).map(([k, v]) => [k, v ?? ''])))
  }
  async function save(e) {
    e.preventDefault()
    await act.run(async () => {
      await api.put('/admin/bloodbank', values)
      return 'Saved'
    })
  }
  return (
    <form className="panel stack" onSubmit={save}>
      <h2 style={{ margin: 0 }}>Our blood bank details</h2>
      <p className="small muted" style={{ margin: 0 }}>
        This is what donors and patients see on the home page.
      </p>
      <div className="form-grid">
        <Input label="Name" required {...bind('location_name')} />
        <Input label="Address" required {...bind('address')} />
        <Input label="City" required {...bind('city')} />
        <Input label="Contact number" {...bind('contact_number')} />
        <Input label="Email" type="email" {...bind('email')} />
        <Input label="Operating hours" {...bind('operating_hours')} />
      </div>
      <Textarea label="Short description" {...bind('description')} />
      <Notice kind="err">{act.error}</Notice>
      <Notice kind="ok">{act.done}</Notice>
      <div>
        <button className="btn" disabled={act.busy}>
          Save details
        </button>
      </div>
    </form>
  )
}

export function AdminContent() {
  const state = useFetch('/news')
  const { values, bind, reset } = useForm({ title: '', summary: '', body: '', category: 'news' })
  const act = useAction()
  async function post(e) {
    e.preventDefault()
    if (
      await act.run(async () => {
        await api.post('/admin/news', values)
        return true
      })
    ) {
      reset()
      state.reload()
    }
  }
  async function remove(id) {
    if (!window.confirm('Delete this article?')) return
    if (
      await act.run(async () => {
        await api.delete(`/admin/news/${id}`)
        return true
      })
    )
      state.reload()
  }
  return (
    <div className="stack">
      <H1>Details and news</H1>
      <BankDetails />
      <form className="panel stack" onSubmit={post}>
        <h2 style={{ margin: 0 }}>Publish blood information</h2>
        <div className="form-grid">
          <Input label="Title" required {...bind('title')} />
          <Select label="Category" {...bind('category')}>
            {['news', 'tips', 'eligibility', 'myths'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </div>
        <Input label="Summary" required maxLength={300} {...bind('summary')} />
        <Textarea label="Article" required minLength={10} {...bind('body')} />
        <Notice kind="err">{act.error}</Notice>
        <div>
          <button className="btn" disabled={act.busy}>
            Publish
          </button>
        </div>
      </form>
      <DataState state={state} rows={1}>
        {({ news }) => (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Published</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {news.map((n) => (
                  <tr key={n.news_id}>
                    <td>{fmtDate(n.published_at)}</td>
                    <td>{n.title}</td>
                    <td>{n.category}</td>
                    <td>
                      <button className="btn ghost small" onClick={() => remove(n.news_id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataState>
    </div>
  )
}
