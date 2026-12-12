import { BookOpen, LibraryBig, ShieldCheck } from 'lucide-react';
import { LoginForm } from '@/components/login-form';
import { verifiedStaff } from '@/lib/auth/guard';
import { ApiError } from '@/lib/api/errors';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function Login({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { notice } = await searchParams;
  let state = '';
  try { await verifiedStaff(true); }
  catch (error) { state = error instanceof ApiError ? error.code : 'AUTH_UNAVAILABLE'; }
  if (!state) redirect('/dashboard');

  const denied = state === 'STAFF_REQUIRED';
  const alert = state === 'SETUP_REQUIRED' ? 'Supabase is not configured. Follow the setup steps in the project README.'
    : notice === 'unavailable' || state === 'AUTH_UNAVAILABLE' ? 'Sign-in verification is temporarily unavailable.'
    : notice === 'credentials' ? 'Check your email address and password and try again.' : '';

  return <main className="login-layout">
    <section className="login-aside">
      <div className="brand"><span className="brand-icon"><LibraryBig size={21} /></span><span>LibraryHub</span></div>
      <div className="login-illustration" aria-hidden="true"><BookOpen strokeWidth={0.8} /></div>
      <div className="login-intro"><h1>The library<br />{' '}workspace.</h1><p>Manage physical copies, borrowers, and circulation in one place.</p></div>
    </section>
    <section className="login-main">
      <div className="login-card">
        <span className="login-mark"><ShieldCheck size={25} /></span>
        <h2>{denied ? 'Access denied' : 'Staff sign in'}</h2>
        <p className="muted">{denied ? 'Your account does not have librarian access.' : 'Use your librarian account to open the workspace.'}</p>
        {alert && <p className="message error" role="alert">{alert}</p>}
        {denied ? <form action="/api/v1/auth/sign-out" method="post"><button className="button primary">Sign out</button></form> : <LoginForm />}
      </div>
    </section>
  </main>;
}
