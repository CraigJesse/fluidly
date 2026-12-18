import { Link } from 'react-router-dom'
import { useState } from 'react'
import { api } from '../api.js'
import { CompatPanel, DriveCard } from '../components.jsx'
import { fmtDate, fmtDateTime, fmtTime } from '../format.js'
import { useAction, useFetch, useMeta } from '../hooks.js'
import { BloodTag, DataState, Empty, Notice, StatusPill } from '../ui.jsx'

function Eligibility({ e }) {
  return (
    <div className="panel">
      <h3>Can I donate?</h3>
      {e.eligible ? (
        <>
          <p>
            <b style={{ color: 'var(--ok)' }}>Yes, you are eligible.</b>
          </p>
          <p className="small muted">
            {e.last_donation
              ? `Your last donation was on ${fmtDate(e.last_donation)}.`
              : 'You have not donated with us yet.'}
          </p>
        </>
      ) : (
        <>
          <p>
            <b>
              Not yet. {e.days_left} more day{e.days_left === 1 ? '' : 's'}.
            </b>
          </p>
          <p className="small muted">
            You can donate again on {fmtDate(e.next_eligible)}. Your body needs time to rebuild red cells.
          </p>
        </>
      )}
    </div>
  )
}

function CreditCard({ c }) {
  return (
    <div className="panel stack">
      <div className="row between">
        <h3 style={{ margin: 0 }}>Credits</h3>
        <span className="pill approved">{c.tier.name} tier</span>
      </div>
      <div className="stat">{c.balance}</div>
      <div className="bar" role="progressbar" aria-valuenow={c.tier.progress_pct} aria-valuemin="0" aria-valuemax="100">
        <i style={{ width: `${c.tier.progress_pct}%` }} />
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        {c.tier.next
          ? `${c.tier.next.points_needed} more points to reach ${c.tier.next.name}.`
          : 'You have reached the top tier.'}
        {c.tier.bonus_pct > 0 && ` Your tier adds ${c.tier.bonus_pct}% to each donation.`}
      </p>
      <Link to="/donor/rewards" className="small">
        Browse donor rewards
      </Link>
    </div>
  )
}

export function DonorDashboard() {
  const state = useFetch('/donor/dashboard')
  return (
    <DataState state={state} rows={3}>
      {(d) => (
        <div className="stack">
          <div className="row between">
            <div>
              <h1 style={{ fontSize: '2.2rem' }}>Hello, {d.donor.name.split(' ')[0]}</h1>
              <p className="muted">
                {d.stats.donations} donation{d.stats.donations === 1 ? '' : 's'} so far, {d.stats.units} unit
                {d.stats.units === 1 ? '' : 's'} of blood. Each unit can help up to three patients.
              </p>
            </div>
            <div className="row">
              <span className="small muted">Your type</span>
              <BloodTag label={d.donor.bloodtype} size="big" />
            </div>
          </div>
          <div className="grid three">
            <Eligibility e={d.eligibility} />
            <CreditCard c={d.credits} />
            <div className="panel stack">
              <h3>Need blood yourself?</h3>
              <p className="small muted" style={{ margin: 0 }}>
                Donors can file a request too, and pay with credits.
              </p>
              <div className="row">
                <Link className="btn small" to="/request/new">
                  Request blood
                </Link>
                <Link className="btn small ghost" to="/requests">
                  My requests
                </Link>
              </div>
            </div>
          </div>
          <div className="panel">
            <h2>Blood compatibility</h2>
            <CompatPanel compat={d.compatibility} label={d.donor.bloodtype} />
          </div>
          <div className="grid two">
            <div className="stack">
              <div className="row between">
                <h2 style={{ margin: 0 }}>Coming up</h2>
                <Link to="/donor/activity" className="small">
                  All activity
                </Link>
              </div>
              {d.upcoming.length === 0 ? (
                <Empty title="No upcoming donation">
                  Join a drive from the <Link to="/donor/activity">activity page</Link>.
                </Empty>
              ) : (
                d.upcoming.map((u) => (
                  <div key={u.drive_id} className="panel">
                    <b>{u.title}</b>
                    <div className="small muted">
                      {fmtDate(u.drive_date)}, {fmtTime(u.start_time)} · {u.venue}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="stack">
              <h2 style={{ margin: 0 }}>Recent donations</h2>
              {d.recent.length === 0 ? (
                <Empty title="No donations yet">Your first donation is recorded by the blood bank staff.</Empty>
              ) : (
                d.recent.map((r) => (
                  <div key={r.donation_id} className="panel row between">
                    <div>
                      <b>{fmtDate(r.donation_date)}</b>
                      <div className="small muted">{r.location_name}</div>
                    </div>
                    <StatusPill status={r.test_result} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </DataState>
  )
}

export function DonorActivity() {
  const state = useFetch('/donor/activity')
  const open = useFetch('/drives?when=upcoming')
  return (
    <div className="stack">
      <h1 style={{ fontSize: '2.2rem' }}>My donation activity</h1>
      <DataState state={state}>
        {(a) => (
          <>
            <div className="stack">
              <h2>Future donations</h2>
              {a.upcoming.length === 0 ? (
                <Empty title="Nothing planned">Pick a drive below.</Empty>
              ) : (
                <div className="grid two">
                  {a.upcoming.map((u) => (
                    <div key={u.drive_id} className="panel">
                      <b>{u.title}</b>
                      <div className="small muted">
                        {fmtDate(u.drive_date)}, {fmtTime(u.start_time)} to {fmtTime(u.end_time)}
                      </div>
                      <div className="small">
                        {u.location_name} · {u.venue}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="stack">
              <h2>Join a drive</h2>
              {!a.eligibility.eligible && (
                <p className="small muted">
                  You can donate again from {fmtDate(a.eligibility.next_eligible)}. Drives before that date cannot be
                  booked.
                </p>
              )}
              <DataState state={open} rows={1}>
                {({ drives }) =>
                  drives.length === 0 ? (
                    <Empty title="No upcoming drives" />
                  ) : (
                    <div className="grid two">
                      {drives.map((d) => (
                        <DriveCard
                          key={d.drive_id}
                          drive={d}
                          onChange={() => {
                            state.reload()
                            open.reload()
                          }}
                        />
                      ))}
                    </div>
                  )
                }
              </DataState>
            </div>
            <div className="stack">
              <h2>Past donations</h2>
              {a.past.length === 0 ? (
                <Empty title="No donations recorded yet" />
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>When</th>
                        <th>Where</th>
                        <th>Units</th>
                        <th>Lab test</th>
                        <th>Bag</th>
                      </tr>
                    </thead>
                    <tbody>
                      {a.past.map((p) => (
                        <tr key={p.donation_id}>
                          <td>{fmtDateTime(p.donation_date)}</td>
                          <td>
                            {p.location_name}
                            <div className="small muted">{p.address}</div>
                          </td>
                          <td>{p.units_donated}</td>
                          <td>
                            <StatusPill status={p.test_result} />
                          </td>
                          <td>{p.bags || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </DataState>
    </div>
  )
}

export function DonorCredits() {
  const state = useFetch('/donor/credits')
  const meta = useMeta()
  return (
    <div className="stack">
      <div className="row between"><h1 style={{ fontSize: '2.2rem' }}>Credits and tiers</h1><Link className="btn" to="/donor/rewards">Browse rewards</Link></div>
      <DataState state={state}>
        {(d) => (
          <>
            <div className="grid two">
              <CreditCard c={d.credits} />
              <div className="panel stack">
                <h3>How credits work</h3>
                <p className="small" style={{ margin: 0 }}>
                  Each unit you donate earns {meta?.rules.credits_per_unit} credits once the lab test passes. Higher
                  tiers add a bonus.
                </p>
                <p className="small" style={{ margin: 0 }}>
                  Spend {meta?.rules.credits_per_unit} credits per unit when you pay for a blood request. Spending never
                  lowers your tier, because tiers follow the points you have earned in total ({d.credits.lifetime}).
                </p>
              </div>
            </div>
            <div className="tiers">
              {d.tiers.map((t) => (
                <div key={t.tier_name} className={`tier ${t.tier_name === d.credits.tier.name ? 'now' : ''}`}>
                  <b>{t.tier_name}</b>
                  <div className="small muted">from {t.min_points} points</div>
                  <div className="small">{t.bonus_pct ? `+${t.bonus_pct}% per donation` : 'Base rate'}</div>
                </div>
              ))}
            </div>
            <h2>History</h2>
            {d.transactions.length === 0 ? (
              <Empty title="No credit activity yet" />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>What</th>
                      <th>Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.transactions.map((t) => (
                      <tr key={t.txn_id}>
                        <td>{fmtDateTime(t.created_at)}</td>
                        <td>{t.reason}</td>
                        <td style={{ fontWeight: 700, color: t.points > 0 ? 'var(--ok)' : 'var(--heme)' }}>
                          {t.points > 0 ? '+' : ''}
                          {t.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </DataState>
    </div>
  )
}

export function DonorRewards() {
  const state = useFetch('/donor/credits')
  const banks = useFetch('/bloodbanks')
  const [locationId, setLocationId] = useState('')
  const [message, setMessage] = useState('')
  const act = useAction()
  async function claim(reward) {
    setMessage('')
    const result = await act.run(async () => {
      const response = await api.post('/donor/reward-claims', { reward_id: reward.reward_id, location_id: Number(locationId) })
      return response.data
    })
    if (result) {
      setMessage(`Your claim code is ${result.claim_code}. Show it to staff at your selected blood bank within 30 days.`)
      state.reload()
    }
  }
  return <div className="stack">
    <div><h1 style={{ fontSize: '2.2rem' }}>Donor rewards</h1><p className="muted">Use credits for small thank-you gifts from participating blood banks. Donation is always voluntary; rewards have no cash value.</p></div>
    <DataState state={state}>
      {(d) => <>
        <div className="panel row between"><div><b>{d.credits.balance} credits</b><div className="small muted">{d.credits.tier.name} tier · {d.credits.lifetime} lifetime credits</div></div><Link className="btn quiet" to="/donor/credits">Credit history</Link></div>
        <DataState state={banks}>
          {({ banks: locations }) => <>
            <label className="field">Pick up at<select value={locationId} onChange={(e) => setLocationId(e.target.value)}><option value="">Choose a blood bank</option>{locations.map((bank) => <option key={bank.location_id} value={bank.location_id}>{bank.location_name} · {bank.city}</option>)}</select></label>
            <Notice kind="err">{act.error}</Notice><Notice>{message}</Notice>
            <div className="grid three">{d.rewards.map((reward) => {
              const tierIndex = d.tiers.findIndex((tier) => tier.tier_name === d.credits.tier.name)
              const requiredIndex = d.tiers.findIndex((tier) => tier.tier_name === reward.min_tier)
              const locked = tierIndex < requiredIndex
              const insufficient = d.credits.balance < reward.points_cost
              return <article className="panel stack" key={reward.reward_id}>
                <div className="row between"><h2 style={{ fontSize: '1.2rem' }}>{reward.name}</h2><span className="pill">{reward.min_tier}+</span></div>
                <p className="small muted">{reward.description}</p><b>{reward.points_cost} credits</b>
                <button className="btn" type="button" disabled={!locationId || locked || insufficient || act.busy} onClick={() => claim(reward)}>{locked ? `Reach ${reward.min_tier} tier` : insufficient ? 'Not enough credits' : 'Claim reward'}</button>
              </article>
            })}</div>
        </>}
        </DataState>
        <section className="stack"><h2>Your claim codes</h2>{d.claims.length === 0 ? <Empty title="No reward claims yet" /> : <div className="table-wrap"><table><thead><tr><th>Code</th><th>Reward</th><th>Pickup bank</th><th>Status</th><th>Expires</th></tr></thead><tbody>{d.claims.map((claim) => <tr key={claim.claim_id}><td><strong>{claim.claim_code}</strong></td><td>{claim.reward_name}<div className="small muted">{claim.points_spent} credits</div></td><td>{claim.location_name}</td><td><StatusPill status={claim.status} /></td><td>{claim.status === 'open' ? fmtDateTime(claim.expires_at) : '—'}</td></tr>)}</tbody></table></div>}</section>
      </>}
    </DataState>
  </div>
}
