import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '../lib/api'
import { Button, Input } from '../components/ui'

export const Route = createFileRoute('/register')({
  component: RegisterPage,
})

function RegisterPage() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'ADMIN' as 'ADMIN' | 'DEVELOPER',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    try {
      await api.auth.register(formData)
      navigate({ to: '/login' })
    } catch (err: any) {
      setError(err.message || 'Registration failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="page-wrap px-4 py-16 flex items-center justify-center min-h-[calc(100vh-80px)]">
      <section className="island-shell w-full max-w-md rounded-[2.5rem] p-8 sm:p-12 rise-in relative overflow-hidden">
        <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.2),transparent_66%)]" />

        <header className="mb-10">
          <p className="island-kicker mb-2">Join the Team</p>
          <h1 className="display-title text-3xl font-bold text-[var(--ink)]">
            Create Account
          </h1>
          <p className="text-sm text-[var(--ink-soft)] mt-2">
            Simplify your project management today.
          </p>
        </header>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm italic">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-6">
          <div className="flex gap-2 p-1 bg-[var(--sand)] rounded-2xl border border-[var(--line)]">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, role: 'ADMIN' })}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                formData.role === 'ADMIN'
                  ? 'bg-white text-[var(--brand)] shadow-sm border border-[var(--line)]'
                  : 'text-[var(--ink-soft)]'
              }`}
            >
              ADMIN
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, role: 'DEVELOPER' })}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                formData.role === 'DEVELOPER'
                  ? 'bg-white text-[var(--brand)] shadow-sm border border-[var(--line)]'
                  : 'text-[var(--ink-soft)]'
              }`}
            >
              DEVELOPER
            </button>
          </div>

          <Input
            label="Full Name"
            placeholder="Alice Example"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="alice@example.com"
            required
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
          />

          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            required
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
          />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={isLoading}
          >
            Create Account
          </Button>

          <footer className="pt-4 text-center">
            <p className="text-sm text-[var(--ink-soft)]">
              Already have an account?{' '}
              <a href="/login" className="font-bold text-[var(--brand)]">
                Log In
              </a>
            </p>
          </footer>
        </form>
      </section>
    </main>
  )
}
