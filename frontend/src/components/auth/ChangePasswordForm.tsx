import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/services/apiClient';
import { changePassword } from '@/services/authService';

export function ChangePasswordForm() {
  const { accessToken, user, addToast, logout } = useApp();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !accessToken) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const current = String(fields.get('currentPassword') ?? '');
    const next = String(fields.get('newPassword') ?? '');

    if (next !== fields.get('confirmation')) {
      setError('The new passwords do not match.');
      return;
    }
    if (next === current) {
      setError('Choose a different new password.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await changePassword(accessToken, current, next);
    } catch (reason) {
      setSaving(false);
      if (reason instanceof ApiError && reason.status === 429) {
        setError('Too many attempts. Wait a minute before trying again.');
      } else if (reason instanceof ApiError && reason.status === 400) {
        setError(reason.message);
      } else if (reason instanceof ApiError && reason.status === 401) {
        addToast({ type: 'error', title: 'Session expired. Sign in again.' });
      } else {
        setError('Unable to confirm the change. Check your connection and sign in again.');
      }
      return;
    }

    form.reset();
    logout();
    addToast({ type: 'success', title: 'Password changed. Sign in with your new password.' });
    navigate('/login', { replace: true });
  }

  return (
    <form onSubmit={submit} className="max-w-lg space-y-4" aria-label="Change password">
      <h3 className="text-lg font-semibold">Change password</h3>
      <p className="text-sm text-ink-600 dark:text-ink-300">
        Changing your password signs you out on all devices.
      </p>
      <input type="text" hidden readOnly autoComplete="username" value={user?.email ?? ''} />
      <Input label="Current password" name="currentPassword" isPassword required
        autoComplete="current-password" disabled={saving} />
      <Input label="New password" name="newPassword" isPassword required
        minLength={8} maxLength={256} autoComplete="new-password" disabled={saving}
        hint="Use 8–256 characters including uppercase and lowercase letters, a number and a symbol." />
      <Input label="Confirm new password" name="confirmation" isPassword required
        autoComplete="new-password" disabled={saving} />
      {error && <p role="alert" className="text-sm text-error-700 dark:text-error-300">{error}</p>}
      <Button type="submit" loading={saving} disabled={!accessToken}>
        {saving ? 'Changing password…' : 'Change password'}
      </Button>
    </form>
  );
}
