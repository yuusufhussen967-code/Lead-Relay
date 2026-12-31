'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell, Field } from '@/components/AuthShell';
import { useAuth } from '@/lib/auth';

export default function SignInForm() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await signIn(email, password);
      if (result.error) {
        setError(result.error);
      } else {
        setMessage('Signed in. Redirecting…');
        router.push('/app');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Use the same account you use in the LeadRelay mobile app."
      footer={
        <p>
          New here?{' '}
          <a href="/create-account" className="font-semibold text-brand-700 hover:text-brand-800">
            Create an account
          </a>
        </p>
      }
    >
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field
          label="Work email"
          name="email"
          type="email"
          value={email}
          placeholder="you@company.com"
          autoComplete="email"
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          value={password}
          placeholder="Your password"
          autoComplete="current-password"
          onChange={(event) => setPassword(event.target.value)}
        />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-[13px] text-ink-soft">
            <input type="checkbox" disabled className="h-4 w-4 rounded border-line" />
            Keep me signed in
          </label>
          <a href="/forgot-password" className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">
            Forgot password?
          </a>
        </div>
        <button
          type="submit"
          disabled={busy || !email || !password}
          className={`btn w-full ${busy || !email || !password ? 'btn-disabled' : 'btn-primary'}`}
        >
          {busy ? 'Please wait…' : 'Sign in'}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-message" role="status">{message}</p>}
      </form>
    </AuthShell>
  );
}
