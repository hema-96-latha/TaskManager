import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
}

export const Button = ({
  className = '',
  variant = 'primary',
  size = 'md',
  isLoading,
  children,
  disabled,
  ...props
}: ButtonProps) => {
  const baseStyles =
    'inline-flex items-center justify-center rounded-full font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--aqua)] focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]'

  const variants = {
    primary:
      'bg-[var(--brand)] text-white hover:bg-[var(--brand-dark)] shadow-md shadow-[rgba(255,106,0,0.2)]',
    secondary: 'bg-[var(--purple)] text-white hover:opacity-90',
    outline:
      'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--nav-ghost)]',
    ghost:
      'text-[var(--ink-soft)] hover:bg-[var(--nav-ghost)] hover:text-[var(--ink)]',
  }

  const sizes = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-6 py-2.5 text-sm',
    lg: 'px-8 py-3 text-base',
  }

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={isLoading || disabled}
      {...props}
    >
      {isLoading ? (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      ) : null}
      {children}
    </button>
  )
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Input = ({
  label,
  error,
  className = '',
  ...props
}: InputProps) => {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="island-kicker block ml-1 text-xs">{label}</label>
      )}
      <input
        className={`w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--ink)] placeholder-[var(--ink-soft)]/50 focus:border-[var(--aqua)] focus:outline-none focus:ring-4 focus:ring-[var(--aqua)]/10 transition-all ${className}`}
        {...props}
      />
      {error && (
        <p className="text-[11px] text-red-500 ml-1 font-medium italic">
          {error}
        </p>
      )}
    </div>
  )
}
