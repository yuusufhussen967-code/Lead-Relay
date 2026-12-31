import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordForm } from './ResetPasswordForm';

export const metadata: Metadata = { title: 'Reset your password' };

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordLoading />}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="flex-1 container-page flex justify-center py-14 sm:py-20">
        <div className="w-full max-w-md">
          <div className="card p-6 sm:p-8">
            <div className="brandmark inline-flex">L</div>
            <p className="mt-4 text-sm text-ink-soft">Loading…</p>
          </div>
        </div>
      </div>
    </div>
  );
}
