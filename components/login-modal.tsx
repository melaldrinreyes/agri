"use client"

import React from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog"

type LoginModalProps = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onRequestOpenSignup?: () => void
}

export default function LoginModal({ open, onOpenChange, onRequestOpenSignup }: LoginModalProps) {
  const router = useRouter()

  const handleOpenChange = (next: boolean) => {
    if (onOpenChange) {
      onOpenChange(next)
      return
    }
    if (!next) router.push('/')
  }

  const dialogProps: any = typeof open === 'boolean'
    ? { open, onOpenChange: handleOpenChange }
    : { defaultOpen: true, onOpenChange: handleOpenChange }

  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState('')

  return (
    <Dialog {...dialogProps}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-2xl">Sign in to AgriSense</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">Enter your account credentials to continue.</DialogDescription>
        </DialogHeader>

        <form onSubmit={async (e) => {
          e.preventDefault()
          setError('')
          setLoading(true)
          try {
            const fd = new FormData()
            fd.append('email', email)
            fd.append('password', password)

            const res = await fetch('/api/auth/login', { method: 'POST', body: fd, credentials: 'same-origin', headers: { Accept: 'application/json' } })
            const body = await res.json().catch(() => ({}))
            if (res.status === 401) {
              setError(body?.error || 'Invalid email or password')
              setLoading(false)
              return
            }
            if (!res.ok) {
              setError(body?.error || 'Login failed')
              setLoading(false)
              return
            }
            // On success the server sets the auth cookie; redirect to provided path
            const redirectTo = body?.redirect || '/'
            window.location.href = redirectTo
          } catch (err: any) {
            setError(err?.message || 'Network error')
            setLoading(false)
          }
        }} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Email</label>
            <input
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none md:text-sm"
              placeholder="you@company.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Password</label>
            <input
              name="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none md:text-sm"
              placeholder="Your password"
            />
          </div>

          <div className="flex items-center justify-between">
            <div />
            <a className="text-sm text-primary hover:underline" href="#">
              Forgot password?
            </a>
          </div>

          {error ? <div className="text-sm text-destructive">{error}</div> : null}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
            <DialogClose className="inline-flex items-center justify-center rounded-md px-3 py-2 text-sm">Close</DialogClose>
          </div>
        </form>
        <div className="mt-4 text-center text-sm">
          <span className="text-muted-foreground">Don't have an account?</span>{' '}
          <button
            type="button"
            onClick={() => {
              if (typeof onRequestOpenSignup === 'function') onRequestOpenSignup()
              // close this dialog
              handleOpenChange(false)
            }}
            className="text-primary font-medium hover:underline ml-1"
          >
            Sign up
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
