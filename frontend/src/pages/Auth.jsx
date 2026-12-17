import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { ROLE_LABEL, ageFrom, roleHome } from '../format.js'
import { useAction, useAuth, useForm, useMeta } from '../hooks.js'
import { Input, Notice, Select, Textarea, TypeOptions } from '../ui.jsx'

function AuthSwitch({ active }) {
  const nav = useNavigate()
  return (
    <div className="seg" role="group" aria-label="Log in or sign up">
      <button type="button" aria-pressed={active === 'login'} onClick={() => nav('/login')}>Log in</button>
      <button type="button" aria-pressed={active === 'signup'} onClick={() => nav('/signup')}>Sign up</button>
    </div>
  )
}

export function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [role, setRole] = useState('donor')
  const { values, bind } = useForm({ email: loc.state?.email || '', password: '' })
  const act = useAction()

  async function submit(e) {
    e.preventDefault()
    const user = await act.run(() => login(values.email, values.password, role))
    if (user) nav(loc.state?.from && user.role !== 'admin' ? loc.state.from : roleHome(user), { replace: true })
  }

  return (
    <div className="panel stack" style={{ maxWidth: 460, margin: '1rem auto' }}>
      <AuthSwitch active="login" />
      <h2>Log in</h2>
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
        <button className="btn" disabled={act.busy}>
          {act.busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="small muted">
        New here? <Link to="/signup">Create an account</Link>. One account works as both donor and patient.
      </p>
    </div>
  )
}

export function Signup() {
  const meta = useMeta()
  const nav = useNavigate()
  const { values, bind, set } = useForm({
    name: '',
    birthday: '',
    sex: '',
    email: '',
    contact_number: '',
    bloodtype_id: '',
    address: '',
    illness_history: '',
    password: '',
  })
  const act = useAction()
  const age = values.birthday ? ageFrom(values.birthday) : null

  async function submit(e) {
    e.preventDefault()
    const ok = await act.run(async () => {
      await api.post('/auth/signup', { ...values, bloodtype_id: Number(values.bloodtype_id) })
      return true
    })
    if (ok) nav('/login', { state: { created: true, email: values.email } })
  }

  return (
    <div className="panel stack" style={{ maxWidth: 720, margin: '1rem auto' }}>
      <AuthSwitch active="signup" />
      <h2>Create your account</h2>
      <p className="muted small">
        The same account lets you donate, request blood and use your credits. Your illness history is only seen by blood
        bank staff.
      </p>
      <form className="stack" onSubmit={submit}>
        <div className="form-grid">
          <Input label="Full name" required {...bind('name')} />
          <Input
            label="Birthday"
            type="date"
            required
            max={new Date().toISOString().slice(0, 10)}
            hint={age != null && age >= 0 ? `Age ${age}` : ''}
            {...bind('birthday')}
          />
          <Select label="Sex" required {...bind('sex')}>
            <option value="">Choose…</option>
            <option>Female</option>
            <option>Male</option>
          </Select>
          <Select label="Blood type" required {...bind('bloodtype_id')}>
            <TypeOptions types={meta?.blood_types} placeholder="Choose…" />
          </Select>
          <Input label="Email" type="email" required autoComplete="email" {...bind('email')} />
          <Input
            label="Contact number"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{0,11}"
            maxLength={11}
            required
            placeholder="09171234567"
            {...bind('contact_number')}
            onChange={(e) => set('contact_number', e.target.value.replace(/\D/g, '').slice(0, 11))}
          />
          <Input
            label="Password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            hint="at least 8 characters"
            {...bind('password')}
          />
          <Input label="Address" hint="optional" {...bind('address')} />
        </div>
        <Textarea
          label="Illness history"
          hint="optional, e.g. asthma, hepatitis, recent surgery"
          {...bind('illness_history')}
        />
        <Notice kind="err">{act.error}</Notice>
        <div className="row">
          <button className="btn" disabled={act.busy}>
            {act.busy ? 'Creating…' : 'Create account'}
          </button>
          <Link to="/login">I already have an account</Link>
        </div>
      </form>
    </div>
  )
}
