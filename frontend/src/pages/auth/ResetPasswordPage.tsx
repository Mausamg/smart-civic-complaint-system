import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { accountAction, accountError } from '@/services/authService';
import { useApp } from '@/context/AppContext';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';

export function AccountLinkPage({ verify = false }: { verify?: boolean }) {
  const { hash } = useLocation();
  const { user, logout } = useApp();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const params = new URLSearchParams(hash.slice(1));
  const userId = params.get('userId') ?? '';
  const token = params.get('token') ?? '';
  const valid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(userId)
    && params.getAll('userId').length === 1 && params.getAll('token').length === 1
    && token.length > 0 && token.length <= 2048 && !/\s/.test(token);

  useEffect(() => {
    if (hash && window.location.hash === hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
  }, [hash]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy || done) return;
    const fields = new FormData(event.currentTarget);
    const newPassword = String(fields.get('newPassword') ?? '');
    if (!verify && (newPassword.length < 8 || newPassword.length > 256))
      return setError('Use 8 to 256 characters.');
    if (!verify && newPassword !== fields.get('confirmation'))
      return setError('The passwords do not match.');

    setBusy(true);
    setError('');
    try {
      if (verify) {
        await accountAction('confirm-email', { userId, token });
      } else {
        await accountAction('reset-password', { userId, token, newPassword });
        if (user?.id.toLowerCase() === userId.toLowerCase()) logout();
      }
      setDone(true);
    } catch (reason) {
      setError(accountError(reason));
    } finally {
      setBusy(false);
    }
  }

  const title = verify ? 'Verify your email' : 'Reset your password';
  return (
    <AuthLayout title={title} subtitle={done ? 'All done.' : 'Email links expire after 30 minutes.'}>
      <div className="space-y-5 text-sm">
        {done ? (
          <p role="status">{verify ? 'Your email is verified.' : 'Password reset. Sign in with your new password.'}</p>
        ) : !valid ? (
          <p role="alert">This link is incomplete. Reopen the original email or request a new link.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {verify ? <p>Confirm that you requested this email for your CivicLink account.</p> : (
              <>
                <Input label="New password" name="newPassword" isPassword required disabled={busy}
                  minLength={8} maxLength={256} autoComplete="new-password"
                  hint="Use 8–256 characters with uppercase and lowercase letters, a number and a symbol." />
                <Input label="Confirm new password" name="confirmation" isPassword required
                  maxLength={256} autoComplete="new-password" disabled={busy} />
              </>
            )}
            {error && <p role="alert" className="text-error-600">{error}</p>}
            <Button type="submit" fullWidth size="lg" loading={busy}>
              {busy ? 'Submitting…' : title}
            </Button>
          </form>
        )}
        {!done && <Link className="block font-medium underline" to={verify ? '/resend-verification' : '/forgot-password'}>
          Request a new link
        </Link>}
        <Link className="block font-semibold underline" to="/login">{user ? 'Go to dashboard' : 'Sign in'}</Link>
      </div>
    </AuthLayout>
  );
}
