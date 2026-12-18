import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { ROLE_LABEL, ageFrom, roleHome } from '../format.js'
import { useAction, useAuth, useForm, useMeta } from '../hooks.js'
import { Input, Notice, Select, Textarea, TypeOptions } from '../ui.jsx'

export function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [role, setRole] = useState(loc.state?.role || 'donor')
  const { values, bind } = useForm({ email: loc.state?.email || '', password: '' })
  const act = useAction()

  async function submit(e) {
    e.preventDefault()
    const user = await act.run(() => login(values.email, values.password, role))
    if (user) nav(loc.state?.from && user.role !== 'admin' ? loc.state.from : roleHome(user), { replace: true })
  }

  return (
    <section className="fluidly-auth">
      <div className="page">
        <h1 className="page-title page-title--hero">Log in to Fluidly</h1>
        <p className="page-note">New to Fluidly? <Link to="/signup">Create an account.</Link></p>
        <div className="panel stack" style={{ maxWidth: 460, margin: '1rem auto' }}>
          <Notice kind="ok">{loc.state?.created && 'Account created. Log in to continue.'}</Notice>
          <form className="stack" onSubmit={submit}>
            <div>
              <div className="small" style={{ fontWeight: 600, marginBottom: '.25rem' }}>
                I am logging in as
              </div>
              <div className="seg" role="group" aria-label="Account type">
                {['donor', 'patient', 'admin'].map((r) => (
                  <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)}>
                    {ROLE_LABEL[r]}
                  </button>
                ))}
              </div>
            </div>
            <Input label="Email" type="email" autoComplete="email" required {...bind('email')} />
            <Input label="Password" type="password" autoComplete="current-password" required {...bind('password')} />
            <Notice kind="err">{act.error}</Notice>
            <div className="form-actions">
              <button className="btn" disabled={act.busy}>
                {act.busy ? 'Logging in…' : 'Log in'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}

export function Signup() {
  const meta = useMeta()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [accountType, setAccountType] = useState('donor')
  const { values, bind } = useForm({ first: '', middle: '', last: '', suffix: '', birthday: '', sex: '', email: '', secondaryEmail: '', contact_number: '', secondaryPhone: '', bloodtype_id: '', province: '', city: '', zip: '', barangay: '', street: '', height: '', weight: '', recentIssues: '', illness_history: '', password: '', passwordConfirmation: '', civilStatus: '' })
  const act = useAction()
  const [showPassword, setShowPassword] = useState(false)
  const age = values.birthday ? ageFrom(values.birthday) : null

  async function submit(e) {
    e.preventDefault()
    if (step < 3) { setStep(step + 1); return }
    if (values.password !== values.passwordConfirmation) {
      window.alert('Please make sure both passwords match.')
      return
    }
    const name = [values.first, values.middle, values.last, values.suffix].filter(Boolean).join(' ')
    const address = [values.street, values.barangay, values.city, values.province, values.zip].filter(Boolean).join(', ')
    const ok = await act.run(async () => {
      const healthNotes = values.recentIssues === 'Yes' && values.illness_history ? `Recent health issues: ${values.illness_history}` : ''
      await api.post('/auth/signup', { ...values, name, address, illness_history: healthNotes, bloodtype_id: Number(values.bloodtype_id) })
      return true
    })
    if (ok) nav('/login', { state: { created: true, email: values.email, role: accountType } })
  }

  return (
    <section className="fluidly-auth wizard-page"><div className="wizard-wrap">
      <h1 className="page-title">Let's set-up your <em>profile</em></h1>
      <p className="page-subtitle">Provide the necessary data to continue using fluidly.</p>
      <div className="wizard-progress" aria-label={`Step ${step + 1} of 4`}>{[0,1,2,3].map(n=><span key={n} className={n<=step?'done':''}/>)}</div>
      <form className="wizard-form" onSubmit={submit}>
        {step===0 && <section><h2>Type of Account</h2><p className="wizard-help">What kind of Account do you want to set up for?</p><div className="wizard-choice"><button type="button" className={accountType==='donor'?'chosen':''} onClick={()=>setAccountType('donor')}>As Donor</button><button type="button" className={accountType==='patient'?'chosen':''} onClick={()=>setAccountType('patient')}>As Patient/Requester</button></div></section>}
        {step===1 && <section><h2>Personal Details</h2><p className="wizard-help">Name</p><div className="wizard-grid four"><Input label="First name" required {...bind('first')}/><Input label="Middle Name" {...bind('middle')}/><Input label="Last Name" required {...bind('last')}/><Input label="Suffix (optional)" {...bind('suffix')}/><Input label="Birthday" type="date" required max={new Date().toISOString().slice(0,10)} hint={age != null && age>=0?`Age ${age}`:''} {...bind('birthday')}/><Select label="Gender" required {...bind('sex')}><option value="">Select</option><option>Female</option><option>Male</option></Select><Select label="Blood type" required {...bind('bloodtype_id')}><TypeOptions types={meta?.blood_types} placeholder="Select"/></Select><Select label="Civil Status" {...bind('civilStatus')}><option value="">Select (optional)</option><option>Single</option><option>Married</option><option>Widowed</option><option>Divorced</option><option>Separated</option></Select></div></section>}
        {step===2 && <section><h2>Health Details</h2><p className="wizard-help">Blood donation eligibility is confirmed by blood bank staff during screening. These details do not guarantee eligibility.</p><p className="wizard-help">Body Mass Index</p><div className="wizard-grid three"><Input label="Height (cm)" type="number" min="1" {...bind('height')}/><Input label="Weight (kg)" type="number" min="1" {...bind('weight')}/><Input label="BMI" readOnly value={values.height&&values.weight?(Number(values.weight)/((Number(values.height)/100)**2)).toFixed(1):''}/></div><p className="wizard-help">Health History</p><div className="wizard-grid two"><Select label="Are you cleared to donate blood?" required {...bind('cleared')}><option value="">Select</option><option>Yes</option><option>No</option></Select><Select label="Have you had any recent medical/health issues?" required {...bind('recentIssues')}><option value="">Select</option><option>No</option><option>Yes</option></Select></div>{values.recentIssues==='Yes'&&<Textarea label="If yes, kindly list them down" required {...bind('illness_history')}/>}</section>}
        {step===3 && <section><h2>Contact and Address Details</h2><p className="wizard-help">Current Address</p><div className="wizard-grid four"><Input label="Province/Region" required {...bind('province')}/><Input label="City/Municipality" required {...bind('city')}/><Input label="Postal/Zip Code" required inputMode="numeric" pattern="[0-9]+" {...bind('zip')}/><Input label="Barangay" required {...bind('barangay')}/><Input wrapperClassName="span-all" label="Street Line Address" required {...bind('street')}/></div><h3>Contact details</h3><div className="wizard-grid two"><Input label="Phone Number (Primary Contact)" type="tel" required inputMode="numeric" pattern="[0-9]{11}" maxLength={11} minLength={11} title="Enter exactly 11 digits." placeholder="09171234567" value={values.contact_number} onChange={(e) => bind('contact_number').onChange({target:{value:e.target.value.replace(/\D/g,'').slice(0,11)}})}/><Input label="Phone Number (Secondary Contact, optional)" type="tel" inputMode="numeric" pattern="[0-9]{11}" maxLength={11} minLength={11} title="Enter exactly 11 digits if provided." value={values.secondaryPhone} onChange={(e) => bind('secondaryPhone').onChange({target:{value:e.target.value.replace(/\D/g,'').slice(0,11)}})}/><Input label="Email Address (Primary Contact)" type="email" required autoComplete="email" {...bind('email')}/><Input label="Email Address (Secondary Contact, optional)" type="email" {...bind('secondaryEmail')}/><div className="password-field"><Input label="Password" type={showPassword ? 'text' : 'password'} minLength={8} required autoComplete="new-password" {...bind('password')}/><button type="button" className="btn quiet small" onClick={() => setShowPassword((show) => !show)} aria-pressed={showPassword}>{showPassword ? 'Hide password' : 'Show password'}</button></div><Input label="Confirm password" type={showPassword ? 'text' : 'password'} minLength={8} required autoComplete="new-password" {...bind('passwordConfirmation')}/></div></section>}
        <Notice kind="err">{act.error}</Notice>
        <div className="wizard-actions">{step>0&&<button type="button" className="btn quiet" onClick={()=>{act.clear();setStep(step-1)}}>Back</button>}<button className="btn" disabled={act.busy}>{act.busy?'Saving…':step===3?'Save Profile':'Next'}</button></div>
      </form><p className="page-note">Already have an account? <Link to="/login">Login.</Link></p>
    </div></section>
  )
}
