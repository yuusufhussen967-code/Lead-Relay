'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell, Field } from '@/components/AuthShell';
import { useAuth } from '@/lib/auth';

export default function CreateAccountForm() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await signUp(email, password, name);
      if (result.error) {
        setError(result.error);
      } else if (result.needsEmailConfirm) {
        setMessage('Check your email to verify your account, then sign in.');
      } else {
        setMessage('Account created. Redirecting…');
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
      title="Create your account"
      subtitle="Set up your business, then add your open leads."
      footer={
        <p>
          Already have an account?{' '}
          <a href="/sign-in" className="font-semibold text-brand-700 hover:text-brand-800">
            Sign in
          </a>
        </p>
      }
    >
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field
          label="Your name"
          name="name"
          type="text"
          value={name}
          placeholder="Sam Carter"
          autoComplete="name"
          onChange={(event) => setName(event.target.value)}
        />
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
          placeholder="At least 6 characters"
          autoComplete="new-password"
          onChange={(event) => setPassword(event.target.value)}
        />
        <button
          type="submit"
          disabled={busy || !name || !email || !password}
          className={`btn w-full ${busy || !name || !email || !password ? 'btn-disabled' : 'btn-primary'}`}
        >
          {busy ? 'Please wait…' : 'Create account'}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-message" role="status">{message}</p>}
        <p className="text-[11px] leading-relaxed text-ink-mute">
          By creating an account you agree to the{' '}
          <a href="/terms" className="underline hover:text-ink">terms</a> and{' '}
          <a href="/privacy" className="underline hover:text-ink">privacy policy</a>.
        </p>
      </form>
    </AuthShell>
  );
}
