import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { accountAction, accountError } from '@/services/authService';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

export function RequestLinkPage({ verify = false }: { verify?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || sent) return;
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    if (!email) return setError('Enter your email address.');
    setBusy(true);
    setError('');
    try {
      await accountAction(verify ? 'resend-verification' : 'forgot-password', { email });
      setSent(true);
    } catch (reason) {
      setError(accountError(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={verify ? 'Resend verification email' : 'Forgot your password?'}
      subtitle={verify ? 'Enter the email you used to register.' : 'Enter your verified CivicLink email address.'}>
      <div className="space-y-5 text-sm">
        {sent ? (
          <div role="status" className="space-y-3 rounded-xl bg-primary-50 p-4 text-ink-800 dark:bg-ink-800 dark:text-ink-100">
            <p>If the account is eligible, check your inbox and spam folder for a link. It expires in 30 minutes.</p>
            <button type="button" className="font-semibold underline" onClick={() => setSent(false)}>
              Try another email
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <Input label="Email address" name="email" type="email" autoComplete="email"
              required maxLength={256} disabled={busy} placeholder="you@example.com" />
            {error && <p role="alert" className="text-error-600">{error}</p>}
            <Button type="submit" fullWidth size="lg" loading={busy}>
              {busy ? 'Requesting link…' : verify ? 'Send verification link' : 'Send reset link'}
            </Button>
          </form>
        )}
        {!verify && <Link className="block font-medium underline" to="/resend-verification">Need to verify your email?</Link>}
        <Link className="block font-semibold underline" to="/login">Back to sign in</Link>
      </div>
    </AuthLayout>
  );
}
