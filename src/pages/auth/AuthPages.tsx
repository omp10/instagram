import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BRAND } from '../../constants/brand'
import { DEMO_CREDENTIALS } from '../../data/seed'
import { authService } from '../../services'
import { useAuth } from '../../store/auth'
import { Wordmark } from '../../components/ui/Logo'
import { Spinner } from '../../components/ui/Spinner'

function Field({ label, type = 'text', value, onChange, name, autoComplete }: { label: string; type?: string; value: string; onChange: (v: string) => void; name: string; autoComplete?: string }) {
  const [show, setShow] = useState(false)
  const isPw = type === 'password'
  return (
    <label className="relative mb-1.5 flex h-[38px] w-full items-center rounded-[3px] border border-line bg-surface text-xs focus-within:border-fg-3">
      <span className={`pointer-events-none absolute left-2 origin-left text-fg-2 transition-transform ${value ? 'top-1 scale-[.83]' : 'top-[11px]'}`}>{label}</span>
      <input
        name={name}
        autoComplete={autoComplete}
        type={isPw && !show ? 'password' : isPw ? 'text' : type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-full w-full px-2 ${value ? 'pt-3.5 text-xs' : ''}`}
        aria-label={label}
      />
      {isPw && value && (
        <button type="button" className="mr-2 text-sm font-semibold text-fg hover:text-fg-2" onClick={() => setShow((s) => !s)}>
          {show ? 'Hide' : 'Show'}
        </button>
      )}
    </label>
  )
}

function Or() {
  return (
    <div className="my-4 flex w-full items-center gap-4 text-[13px] font-semibold text-fg-2">
      <span className="h-px flex-1 bg-line" />
      OR
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

function Box({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mb-2.5 flex w-full flex-col items-center px-10 sm:border sm:border-line ${className}`}>{children}</div>
}

function Footer() {
  return (
    <footer className="mt-auto px-4 pt-12 pb-8 text-center text-xs text-fg-2">
      <div className="mb-3 flex flex-wrap justify-center gap-x-4 gap-y-1">
        {['About', 'Blog', 'Jobs', 'Help', 'API', 'Privacy', 'Terms', 'Locations', BRAND.name + ' Lite', 'Contact'].map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
      <div>English · © {new Date().getFullYear()} {BRAND.name}</div>
    </footer>
  )
}

/** Phone mockup with a crossfading collage of demo shots (desktop only). */
function PhoneShowcase() {
  const shots = ['/demo/posts/p3.jpg', '/demo/posts/p9.jpg', '/demo/posts/p17.jpg', '/demo/posts/p26.jpg']
  return (
    <div className="relative mr-8 hidden h-[580px] w-[380px] shrink-0 md:block" aria-hidden>
      <div className="absolute top-6 left-0 h-[520px] w-[250px] -rotate-6 overflow-hidden rounded-[36px] border-[10px] border-[#111] bg-black shadow-xl">
        <img src="/demo/posts/p12.jpg" className="h-full w-full object-cover opacity-90" />
      </div>
      <div className="absolute top-0 right-0 h-[560px] w-[270px] overflow-hidden rounded-[40px] border-[11px] border-[#111] bg-black shadow-2xl">
        {shots.map((s, i) => (
          <img key={s} src={s} className="absolute inset-0 h-full w-full object-cover" style={{ animation: `shot 12s ${i * 3}s infinite`, opacity: i ? 0 : 1 }} />
        ))}
        <div className="absolute inset-x-0 top-0 flex h-14 items-center bg-gradient-to-b from-black/50 px-4 pt-2">
          <Wordmark size={24} className="!text-white" />
        </div>
      </div>
      <style>{`@keyframes shot{0%,25%{opacity:1}30%,95%{opacity:0}100%{opacity:1}}`}</style>
    </div>
  )
}

export function LoginPage() {
  const nav = useNavigate()
  const load = useAuth((s) => s.load)
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e?: FormEvent, creds?: { id: string; pw: string }) => {
    e?.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await authService.login(creds?.id ?? id, creds?.pw ?? pw)
      await load()
      nav('/', { replace: true })
    } catch (ex) {
      setErr((ex as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const ok = id.length > 0 && pw.length >= 6
  return (
    <div className="flex min-h-full flex-col">
      <main className="mx-auto flex w-full max-w-[935px] flex-1 items-center justify-center pt-8 sm:pt-12">
        <PhoneShowcase />
        <div className="flex w-full max-w-[350px] flex-col items-center">
          <Box className="pt-10 pb-5">
            <Wordmark size={52} className="mb-9" />
            <form className="w-full" onSubmit={submit}>
              <Field name="username" autoComplete="username" label="Phone number, username, or email" value={id} onChange={setId} />
              <Field name="password" autoComplete="current-password" label="Password" type="password" value={pw} onChange={setPw} />
              <button disabled={!ok || busy} className="mt-2.5 flex h-8 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70">
                {busy ? <Spinner size={18} className="!text-white" /> : 'Log in'}
              </button>
            </form>
            <Or />
            <button
              className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-link"
              onClick={() => submit(undefined, { id: DEMO_CREDENTIALS.email, pw: DEMO_CREDENTIALS.password })}
            >
              <span className="brand-gradient h-4 w-4 rounded" />
              Log in with the demo account
            </button>
            {err && <p className="mt-4 text-center text-sm text-like">{err}</p>}
            <button className="mt-4 text-xs text-link" onClick={() => setErr(`Demo password: ${DEMO_CREDENTIALS.password}`)}>Forgot password?</button>
          </Box>
          <Box className="py-5 text-sm">
            <p>
              Don't have an account? <Link to="/accounts/emailsignup" className="font-semibold text-primary">Sign up</Link>
            </p>
          </Box>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export function SignupPage() {
  const nav = useNavigate()
  const load = useAuth((s) => s.load)
  const [f, setF] = useState({ email: '', fullName: '', username: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }))
  const ok = f.email.includes('@') && f.fullName && f.username.length >= 3 && f.password.length >= 6
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await authService.signup(f)
      await load()
      nav('/', { replace: true })
    } catch (ex) {
      setErr((ex as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const demo = async () => {
    await authService.login(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password)
    await load()
    nav('/', { replace: true })
  }
  return (
    <div className="flex min-h-full flex-col">
      <main className="mx-auto flex w-full max-w-[350px] flex-1 flex-col items-center pt-3 sm:pt-12">
        <Box className="pt-10 pb-6">
          <Wordmark size={52} className="mb-3" />
          <p className="mb-4 text-center text-base font-semibold text-fg-2">{BRAND.tagline}</p>
          <button onClick={demo} className="flex h-8 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-white hover:bg-primary-hover">
            Try the demo account
          </button>
          <Or />
          <form className="w-full" onSubmit={submit}>
            <Field name="email" autoComplete="email" label="Mobile Number or Email" value={f.email} onChange={set('email')} />
            <Field name="fullName" autoComplete="name" label="Full Name" value={f.fullName} onChange={set('fullName')} />
            <Field name="username" autoComplete="username" label="Username" value={f.username} onChange={(v) => set('username')(v.toLowerCase().replace(/\s/g, ''))} />
            <Field name="password" autoComplete="new-password" label="Password" type="password" value={f.password} onChange={set('password')} />
            <p className="my-3 text-center text-xs text-fg-2">
              People who use our service may have uploaded your contact information to {BRAND.name}. This is a demo — nothing leaves your browser.
            </p>
            <p className="mb-4 text-center text-xs text-fg-2">By signing up, you agree to our Terms, Privacy Policy and Cookies Policy.</p>
            <button disabled={!ok || busy} className="flex h-8 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70">
              {busy ? <Spinner size={18} className="!text-white" /> : 'Sign up'}
            </button>
            {err && <p className="mt-4 text-center text-sm text-like">{err}</p>}
          </form>
        </Box>
        <Box className="py-5 text-sm">
          <p>
            Have an account? <Link to="/accounts/login" className="font-semibold text-primary">Log in</Link>
          </p>
        </Box>
      </main>
      <Footer />
    </div>
  )
}
