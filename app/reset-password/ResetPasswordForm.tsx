'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const type = searchParams.get('type');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [ready, setReady] = useState(!type || type === 'recovery');

  useEffect(() => {
    if (!type || type === 'recovery') {
      setReady(true);
    } else {
      setError('Invalid reset link.');
      setReady(false);
    }
  }, [type]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (!supabase) { setError('Auth is not configured.'); return; }
      const { error: updater } = await supabase.auth.updateUser({ password });
      if (updater) throw updater;
      setMessage('Your password has been updated. Signing you in…');
      router.push('/sign-in');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <div className="flex-1 container-page flex justify-center py-14 sm:py-20">
          <div className="w-full max-w-md">
            <div className="card p-6 sm:p-8">
              <h1 className="text-2xl font-bold tracking-tight">Reset your password</h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{error}</p>
              <div className="mt-6 border-t border-line pt-5 text-sm text-ink-soft">
                <a href="/sign-in" className="font-semibold text-brand-700 hover:text-brand-800">
                  Back to sign in
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="flex-1 container-page flex justify-center py-14 sm:py-20">
        <div className="w-full max-w-md">
          <div className="card p-6 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight">Choose a new password</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Enter your new password below. It must be at least 6 characters.
            </p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="field">
                <span>New password</span>
                <input
                  type="password"
                  value={password}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <div className="field">
                <span>Confirm password</span>
                <input
                  type="password"
                  value={confirm}
                  placeholder="Repeat your new password"
                  autoComplete="new-password"
                  onChange={(event) => setConfirm(event.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={busy || !password || !confirm}
                className={`btn w-full ${busy || !password || !confirm ? 'btn-disabled' : 'btn-primary'}`}
              >
                {busy ? 'Please wait…' : 'Update password'}
              </button>
              {error && <p className="form-error" role="alert">{error}</p>}
              {message && <p className="form-message" role="status">{message}</p>}
            </form>

            <div className="mt-6 border-t border-line pt-5 text-sm text-ink-soft">
              <a href="/sign-in" className="font-semibold text-brand-700 hover:text-brand-800">
                Back to sign in
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
