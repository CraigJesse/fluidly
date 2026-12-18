import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Droplet, Mail } from 'lucide-react'
import { useAuth, useFetch, useMeta } from '../hooks.js'
import { BloodTag, DataState } from '../ui.jsx'
import { NewRequest } from './Requester.jsx'

export function AboutPage() {
  return (
    <section className="fluidly-story">
      <div className="story-title"><h1>Our story</h1></div>
      <div className="story-timeline">
        <article><h2>Who We Are?</h2><p>Fluidly is a web-based blood donation platform built to connect voluntary donors, patients, and partner blood banks in one streamlined digital ecosystem. When every minute matters, finding compatible blood should not require posting urgent pleas on social media and waiting anxiously for uncertain replies.</p></article>
        <div className="story-drop" aria-hidden="true"><span /><Droplet fill="currentColor" /></div>
        <article><h2>What We Do</h2><p>We bring blood availability, donation opportunities, and blood requests together so people can find the next practical step and coordinate with a blood bank.</p><p><Link className="btn" to="/donate">Find ways to donate</Link></p></article>
      </div>
    </section>
  )
}

export function ContactPage() {
  const [submitted, setSubmitted] = useState(false)
  function send(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const subject = encodeURIComponent(form.get('subject'))
    const body = encodeURIComponent(`From: ${form.get('name')} (${form.get('email')})\n\n${form.get('message')}`)
    window.location.href = `mailto:fluidly@gmail.com?subject=${subject}&body=${body}`
    setSubmitted(true)
  }
  return <section className="fluidly-contact page">
    <h1>Connect with us!</h1>
    <p className="contact-lead">Help us grow and improve by connecting with us. Reach us through our official channels and send us a message!</p>
    <div className="contact-grid">
      <div className="contact-links">
        <a href="mailto:fluidly@gmail.com"><Mail /> fluidly@gmail.com</a>
        <div><span className="contact-social-icon">f</span> Fluidly: Connecting Lives</div>
        <div><span className="contact-social-icon">◎</span> Fluidly: Connecting Lives</div>
      </div>
      <form className="panel contact-form" onSubmit={send}>
        <h2>Send us a message!</h2>
        <label>Name<input name="name" required /></label>
        <label>Email Address<input name="email" type="email" required /></label>
        <label>Subject<input name="subject" required /></label>
        <label>Message<textarea name="message" rows="5" required /></label>
        <button className="btn" type="submit">Open email</button>
        {submitted && <p className="small muted" role="status">Your email app should open with the message ready to send.</p>}
      </form>
    </div>
  </section>
}

export function DonatePage() {
  const state = useFetch('/bloodbanks')
  const meta = useMeta()
  const [filter, setFilter] = useState('bank')
  const banks = state.data?.banks || []
  const cards = banks.flatMap((bank) => (bank.stock || []).filter((s) => Number(s.units) > 0).map((s) => ({ bank, stock: s })))
  return <section className="fluidly-donate page">
    <header className="public-page-heading"><h1>Donate blood</h1><p>See current blood bank availability and choose where to help.</p></header>
    <div className="donate-filters" role="group" aria-label="Filter blood availability">
      {[['bank','Blood bank'],['individual','Individual']].map(([key,label]) => <button key={key} className={filter === key ? 'selected' : ''} onClick={() => setFilter(key)} type="button">{label}</button>)}
    </div>
    {filter === 'individual' ? <div className="empty">Individual donation requests are not available in the live system yet. Please check blood bank availability.</div> : <DataState state={state} rows={4}>
      {() => cards.length ? <div className="donation-grid">{cards.map(({bank,stock}) => <article className="donation-card" key={`${bank.location_id}-${stock.bloodtype_id}`}>
        <h2><Building2 size={18}/>{bank.location_name}</h2><div className="donation-blood"><Droplet fill="currentColor"/><BloodTag label={stock.label || meta?.blood_types?.find(t=>t.bloodtype_id===stock.bloodtype_id)?.label}/></div>
        <p>{stock.units} {Number(stock.units) === 1 ? 'unit' : 'units'} available{bank.city ? `, ${bank.city}` : ''}</p>
        <p className="compat-note">Live blood bank inventory</p><Link className="btn" to="/signin" state={{ from: '/donor/activity' }}>Donate</Link>
      </article>)}</div> : <div className="empty">No available inventory is listed right now.</div>}
    </DataState>}
  </section>
}

export function RequestLanding() {
  const { user } = useAuth()
  return <section className="fluidly-request page">
    <header className="public-page-heading"><h1>Submit a blood<br/>request form</h1><p>Fill in the request details. For a life-threatening emergency, contact the hospital or blood bank directly.</p></header>
    {user ? <div className="request-card"><h2>Request details</h2><NewRequest /></div> : <div className="request-card request-gate"><h2>Sign in to submit a request</h2><p>Your request will be sent directly to a partner blood bank.</p><Link className="btn" to="/signin" state={{from:'/request'}}>Sign in</Link><Link to="/signup">Create an account</Link></div>}
  </section>
}
