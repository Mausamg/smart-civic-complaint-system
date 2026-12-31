import { AuthLayout } from '@/components/layout/AuthLayout';
import { Link } from 'react-router-dom';

export function ForgotPasswordPage() {
  return (
    <AuthLayout title="Password recovery unavailable" subtitle="CivicLink cannot send reset emails or reset passwords yet.">
      <Link to="/login" className="font-semibold underline">Back to sign in</Link>
    </AuthLayout>
  );
}
