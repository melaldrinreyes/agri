"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { validatePassword } from '@/lib/password'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog"

type SignupModalProps = {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onRequestOpenLogin?: () => void
}

export default function SignupModal({ open, onOpenChange, onRequestOpenLogin }: SignupModalProps) {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pwErrors, setPwErrors] = useState<string[]>([])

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

  return (
    <Dialog {...dialogProps}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-2xl">Create an account</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">Create a new AgriSense account to get started.</DialogDescription>
        </DialogHeader>

        <form method="post" action="/api/auth/signup" className="mt-4 space-y-4" onSubmit={(e) => {
          const { valid, errors } = validatePassword(password, email)
          if (!valid || password !== confirm) {
            e.preventDefault()
            const combined = [...errors]
            if (password !== confirm) combined.push('Passwords do not match')
            setPwErrors(combined)
          }
        }}>
          <input type="hidden" name="role" value="farmer" />
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Full name</label>
            <input
              name="name"
              type="text"
              required
              className="file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none md:text-sm"
              placeholder="Jane Doe"
            />
          </div>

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
              onChange={(e) => {
                setPassword(e.target.value)
                const { valid, errors } = validatePassword(e.target.value, email)
                setPwErrors(valid ? [] : errors)
              }}
              className="file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none md:text-sm"
              placeholder="Create a password"
            />
            {pwErrors.length > 0 ? (
              <ul className="mt-2 text-sm text-rose-600 space-y-1">
                {pwErrors.map((err) => <li key={err}>• {err}</li>)}
              </ul>
            ) : password ? (
              <div className="mt-2 text-sm text-green-600">Strong password</div>
            ) : null}
          </div>

          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Confirm password</label>
            <input
              name="confirm"
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none md:text-sm"
              placeholder="Repeat your password"
            />
            {confirm && confirm !== password ? (
              <div className="mt-2 text-sm text-rose-600">Passwords do not match</div>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center justify-center w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
            >
              Create account
            </button>
            <DialogClose className="inline-flex items-center justify-center rounded-md px-3 py-2 text-sm">Close</DialogClose>
          </div>
        </form>

        <div className="mt-4 text-center text-sm">
          <span className="text-muted-foreground">Already have an account?</span>{' '}
          <button
            type="button"
            onClick={() => {
              if (typeof onRequestOpenLogin === 'function') onRequestOpenLogin()
              handleOpenChange(false)
            }}
            className="text-primary font-medium hover:underline ml-1"
          >
            Sign in
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
