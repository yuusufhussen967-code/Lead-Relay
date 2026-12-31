'use client';

import { useState, FormEvent } from 'react';
import { AuthShell, Field } from '@/components/AuthShell';
import { useAuth } from '@/lib/auth';

export default function ForgotPasswordForm() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await resetPassword(email);
      if (result.error) {
        setError(result.error);
      } else {
        setMessage('If an account exists for that email, a password reset link is on its way.');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your work email. We will send a reset link when email delivery is connected."
      footer={
        <p>
          Remembered it?{' '}
          <a href="/sign-in" className="font-semibold text-brand-700 hover:text-brand-800">
            Back to sign in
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
        <button
          type="submit"
          disabled={busy || !email}
          className={`btn w-full ${busy || !email ? 'btn-disabled' : 'btn-primary'}`}
        >
          {busy ? 'Please wait…' : 'Send reset link'}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-message" role="status">{message}</p>}
      </form>
    </AuthShell>
  );
}
