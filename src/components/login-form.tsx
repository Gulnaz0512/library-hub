'use client';

import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useState } from 'react';

export function LoginForm() {
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  return <form action="/api/v1/auth/sign-in" method="post" className="stack" onSubmit={() => setSubmitting(true)}>
    <label>Email address<input name="email" type="email" autoComplete="username" placeholder="you@example.com" required maxLength={254} /></label>
    <label htmlFor="password">Password</label>
    <div className="password-field">
      <input name="password" id="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required maxLength={256} />
      <button className="icon-button" type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
    <button className="button primary" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}<ArrowRight size={17} /></button>
  </form>;
}
