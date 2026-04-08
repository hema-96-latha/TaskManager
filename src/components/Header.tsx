import { Link, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { Button } from './ui'
import ThemeToggle from './ThemeToggle'

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  const links = useMemo(() => {
    if (!isAuthenticated) {
      return [
        { to: '/', label: 'Home', icon: HomeIcon },
        { to: '/login', label: 'Login', icon: LockIcon },
      ]
    }
    if (user?.role === 'ADMIN') {
      return [
        { to: '/admin', label: 'Dashboard', icon: DashboardIcon },
        { to: '/tasks', label: 'Tasks', icon: ListIcon },
        { to: '/projects', label: 'Projects', icon: FolderIcon },
        { to: '/users', label: 'Users', icon: UsersIcon },
      ]
    }
    return [
      { to: '/developer', label: 'Dashboard', icon: DashboardIcon },
      { to: '/tasks', label: 'Tasks', icon: ListIcon },
      { to: '/projects', label: 'Projects', icon: FolderIcon },
    ]
  }, [isAuthenticated, user])

  const handleLogout = async () => {
    setLoggingOut(true)
    await logout()
    navigate({ to: '/login' })
    setLoggingOut(false)
  }

  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-logo">TM</span>
        Task Miller
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {links.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="sidebar-link"
            activeProps={{ className: 'sidebar-link is-active' }}
          >
            <span className="sidebar-icon">
              <Icon />
            </span>
            {label}
          </Link>
        ))}
      </nav>

      <div style={{ marginTop: 'auto', display: 'grid', gap: '12px' }}>
        {isAuthenticated && (
          <div className="text-sm font-semibold text-[var(--ink-soft)] leading-tight">
            <div className="text-[11px] uppercase tracking-wide text-[var(--kicker)]">
              Signed in
            </div>
            <div className="text-[var(--ink)] truncate max-w-[140px]">{user?.name}</div>
            <div className="text-[10px] text-[var(--ink-soft)] truncate max-w-[140px]">{user?.email}</div>
            <div className="text-[11px] text-[var(--brand)] font-black mt-0.5">{user?.role}</div>
          </div>
        )}
        {isAuthenticated ? (
          <Button
            size="sm"
            variant="outline"
            onClick={handleLogout}
            isLoading={loggingOut}
          >
            Logout
          </Button>
        ) : (
          <Link to="/login">
            <Button size="sm" className="w-full">
              Login
            </Button>
          </Link>
        )}
        <ThemeToggle />
      </div>
    </aside>
  )
}

function DashboardIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 13h7V4H4v9Zm0 7h7v-5H4v5Zm9 0h7V11h-7v9Zm0-18v5h7V2h-7Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ListIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function FolderIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M3 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function UsersIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M16 11a4 4 0 1 0-8 0M5 21v-1a4 4 0 0 1 4-4h2m0 0h2a4 4 0 0 1 4 4v1M12 16c1.657 0 3-1.79 3-4s-1.343-4-3-4-3 1.79-3 4 1.343 4 3 4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function HomeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="m3 12 9-9 9 9M5 10v10h4v-6h6v6h4V10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M7 10V7a5 5 0 0 1 10 0v3m-9 0h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}
