import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useRef } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui'

export const Route = createFileRoute('/verify-otp')({
  component: VerifyOtpPage,
})

function VerifyOtpPage() {
  const navigate = useNavigate()
  const { pendingOtpEmail, setPendingOtpEmail, login } = useAuth()

  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState('')

  // Redirect to login if no pending email
  if (!pendingOtpEmail) {
    navigate({ to: '/login' })
    return null
  }

  const handleDigitChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[index] = digit
    setDigits(next)
    if (digit && index < 5) inputRefs.current[index + 1]?.focus()
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length > 0) {
      const next = pasted.split('').concat(Array(6).fill('')).slice(0, 6)
      setDigits(next)
      inputRefs.current[Math.min(pasted.length, 5)]?.focus()
    }
    e.preventDefault()
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    const otp = digits.join('')
    if (otp.length !== 6) { setError('Enter all 6 digits.'); return }
    setIsVerifying(true)
    setError('')
    try {
      const response = await api.auth.verifyOtp(pendingOtpEmail, otp)
      const user = response.data.user
      login(user, response.data.tokens)
      setPendingOtpEmail(null)
      navigate({ to: user.role === 'ADMIN' ? '/admin' : '/developer' })
    } catch (err: any) {
      setError(err.message || 'Invalid OTP. Try again.')
      setDigits(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <main className="page-wrap px-4 py-16 flex items-center justify-center min-h-[calc(100vh-80px)]">
      <section className="island-shell w-full max-w-md rounded-[2.5rem] p-8 sm:p-12 rise-in relative overflow-hidden">
        <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.18),transparent_66%)]" />
        <header className="mb-10 text-center">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-[1.2rem] bg-[var(--aqua)]/10 border border-[var(--aqua)]/20 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-[var(--brand)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
          </div>
          <p className="island-kicker mb-2">Verification</p>
          <h1 className="display-title text-3xl font-bold text-[var(--ink)]">Enter OTP</h1>
          <p className="text-sm text-[var(--ink-soft)] mt-2">
            Code sent to <span className="font-bold text-[var(--brand)]">{pendingOtpEmail}</span>
          </p>
        </header>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm italic text-center">{error}</div>
        )}

        <form onSubmit={handleVerify} className="space-y-8">
          <div className="flex items-center justify-center gap-3" onPaste={handlePaste}>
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
                className="h-14 w-12 rounded-2xl border-2 border-[var(--line)] bg-[var(--surface)] text-center text-2xl font-black text-[var(--ink)] focus:border-[var(--aqua)] focus:outline-none focus:ring-4 focus:ring-[var(--aqua)]/15 transition-all"
                style={{ borderColor: digit ? 'var(--aqua)' : undefined }}
              />
            ))}
          </div>
          <Button type="submit" className="w-full" size="lg" isLoading={isVerifying} disabled={digits.join('').length !== 6}>
            Verify & Sign In
          </Button>
        </form>

        <div className="mt-6 text-center">
          <a href="/login" className="text-xs text-[var(--ink-soft)] hover:text-[var(--brand)] transition-colors">← Back to Login</a>
        </div>
      </section>
    </main>
  )
}
