import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useRef } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button, Input } from '../components/ui'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [authMode, setAuthMode] = useState<'otp' | 'password'>('otp')
  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [countdown, setCountdown] = useState(0)

  // -- Start 60s resend countdown --------------------------------------------
  const startCountdown = () => {
    setCountdown(60)
    const id = setInterval(() =>
      setCountdown((c) => { if (c <= 1) { clearInterval(id); return 0 } return c - 1 }), 1000)
  }

  // -- Step 1: send OTP to email ---------------------------------------------
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    try {
      await api.auth.requestOtp(email)
      setStep('otp')
      startCountdown()
      setTimeout(() => inputRefs.current[0]?.focus(), 100)
    } catch (err: any) {
      setError(err.message || 'Could not send OTP. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    try {
      const response = await api.auth.login({ email, password })
      const user = response.data.user
      login(user, response.data.tokens)
      navigate({ to: user.role === 'ADMIN' ? '/admin' : '/developer' })
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.')
    } finally {
      setIsLoading(false)
    }
  }

  // -- Step 2: verify OTP & login --------------------------------------------
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    const otp = digits.join('')
    if (otp.length !== 6) { setError('Enter all 6 digits.'); return }
    setIsLoading(true)
    setError('')
    try {
      const response = await api.auth.verifyOtp(email, otp)
      const user = response.data.user
      login(user, response.data.tokens)
      navigate({ to: user.role === 'ADMIN' ? '/admin' : '/developer' })
    } catch (err: any) {
      setError(err.message || 'Invalid or expired OTP.')
      setDigits(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    } finally {
      setIsLoading(false)
    }
  }

  // -- Resend OTP ------------------------------------------------------------
  const handleResend = async () => {
    if (countdown > 0 || isLoading) return
    setIsLoading(true)
    setError('')
    try {
      await api.auth.requestOtp(email)
      setDigits(['', '', '', '', '', ''])
      startCountdown()
      inputRefs.current[0]?.focus()
    } catch (err: any) {
      setError(err.message || 'Failed to resend OTP.')
    } finally {
      setIsLoading(false)
    }
  }

  // -- OTP digit handlers ----------------------------------------------------
  const handleDigitChange = (i: number, value: string) => {
    const d = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]; next[i] = d; setDigits(next)
    if (d && i < 5) inputRefs.current[i + 1]?.focus()
  }
  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) inputRefs.current[i - 1]?.focus()
  }
  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted) {
      const next = pasted.split('').concat(Array(6).fill('')).slice(0, 6)
      setDigits(next)
      inputRefs.current[Math.min(pasted.length, 5)]?.focus()
    }
    e.preventDefault()
  }

  return (
    <main className="page-wrap px-4 py-16 flex items-center justify-center min-h-[calc(100vh-80px)]">
      <section className="island-shell w-full max-w-md rounded-[2.5rem] p-8 sm:p-12 rise-in relative overflow-hidden">

        {/* Glow blob */}
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(47,106,74,0.15),transparent_66%)] pointer-events-none" />

        {/* Mode toggle */}
        <div className="flex items-center justify-center mb-6">
          <div className="flex gap-2 bg-[var(--nav-ghost)] p-1 rounded-full">
            <button
              type="button"
              className={`px-3 py-1.5 rounded-full text-sm font-semibold ${authMode === 'otp' ? 'bg-[var(--brand)] text-white' : 'text-[var(--ink)]'}`}
              onClick={() => {
                setAuthMode('otp')
                setStep('email')
                setError('')
                setPassword('')
                setDigits(['', '', '', '', '', ''])
              }}
            >
              OTP Login
            </button>
            <button
              type="button"
              className={`px-3 py-1.5 rounded-full text-sm font-semibold ${authMode === 'password' ? 'bg-[var(--brand)] text-white' : 'text-[var(--ink)]'}`}
              onClick={() => {
                setAuthMode('password')
                setError('')
                setIsLoading(false)
              }}
            >
              Password Login
            </button>
          </div>
        </div>

        {/* Progress bar for OTP */}
        {authMode === 'otp' && (
          <div className="flex gap-2 mb-8">
            <div className="h-1 flex-1 rounded-full bg-[var(--aqua)] transition-all" />
            <div className={`h-1 flex-1 rounded-full transition-all duration-500 ${step === 'otp' ? 'bg-[var(--aqua)]' : 'bg-[var(--line)]'}`} />
          </div>
        )}

        {authMode === 'password' ? (
          <>
            <header className="mb-8">
              <p className="island-kicker mb-2">Password Login</p>
              <h1 className="display-title text-3xl font-bold text-[var(--ink)]">
                Welcome back
              </h1>
              <p className="text-sm text-[var(--ink-soft)] mt-2">
                Sign in with your email and password.
              </p>
            </header>

            {error && (
              <div className="mb-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm italic">
                {error}
              </div>
            )}

            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="alice@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Password"
                type="password"
                placeholder="********"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
                Sign In
              </Button>
            </form>

            <footer className="pt-6 text-center">
              <p className="text-sm text-[var(--ink-soft)]">
                Prefer an OTP?{' '}
                <button
                  type="button"
                  className="font-bold text-[var(--brand)] underline"
                  onClick={() => setAuthMode('otp')}
                >
                  Use code login
                </button>
              </p>
            </footer>
          </>
        ) : step === 'email' ? (
          /* -------------- STEP 1: Email -------------- */
          <>
            <header className="mb-8">
              <p className="island-kicker mb-2">Step 1 of 2</p>
              <h1 className="display-title text-3xl font-bold text-[var(--ink)]">
                Enter Your Email
              </h1>
              <p className="text-sm text-[var(--ink-soft)] mt-2">
                We'll send a one-time code to verify your identity.
              </p>
            </header>

            {error && (
              <div className="mb-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm italic">
                {error}
              </div>
            )}

            <form onSubmit={handleSendOtp} className="space-y-5">
              <Input
                label="Email Address"
                type="email"
                placeholder="alice@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
                Send OTP -
              </Button>
            </form>

            <footer className="pt-6 text-center">
              <p className="text-sm text-[var(--ink-soft)]">
                No account?{' '}
                <a href="/register" className="font-bold text-[var(--brand)]">
                  Create One
                </a>
              </p>
            </footer>
          </>
        ) : (
          /* -------------- STEP 2: OTP -------------- */
          <>
            <header className="mb-8 text-center">
              {/* Shield icon */}
              <div className="inline-flex items-center justify-center h-14 w-14 rounded-[1.2rem] bg-[var(--aqua)]/10 border border-[var(--aqua)]/20 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-[var(--brand)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
              </div>
              <p className="island-kicker mb-2">Step 2 of 2</p>
              <h1 className="display-title text-2xl font-bold text-[var(--ink)]">
                Verify Your OTP
              </h1>
              <p className="text-sm text-[var(--ink-soft)] mt-2">
                Code sent to{' '}
                <span className="font-bold text-[var(--brand)]">{email}</span>
              </p>
            </header>

            {error && (
              <div className="mb-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm italic text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-8">
              {/* 6 digit boxes */}
              <div
                className="flex items-center justify-center gap-2 sm:gap-3"
                onPaste={handlePaste}
              >
                {digits.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => { inputRefs.current[i] = el }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    className="h-14 w-11 sm:w-12 rounded-2xl border-2 bg-[var(--surface)] text-center text-xl sm:text-2xl font-black text-[var(--ink)] focus:outline-none focus:ring-4 focus:ring-[var(--aqua)]/15 transition-all"
                    style={{
                      borderColor: digit ? 'var(--aqua)' : 'var(--line)',
                    }}
                  />
                ))}
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                isLoading={isLoading}
                disabled={digits.join('').length !== 6}
              >
                Verify & Access
              </Button>
            </form>

            {/* Resend & back */}
            <div className="mt-6 space-y-3 text-center">
              <p className="text-sm text-[var(--ink-soft)]">
                Didn&apos;t receive the code?{' '}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={countdown > 0 || isLoading}
                  className="font-bold text-[var(--brand)] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                </button>
              </p>
              <button
                type="button"
                onClick={() => { setStep('email'); setError(''); setDigits(['','','','','','']) }}
                className="text-xs text-[var(--ink-soft)] hover:text-[var(--brand)] transition-colors"
              >
                - Change email
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  )
}


