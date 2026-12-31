import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { useApp } from '@/context/AppContext';
import { cn } from '@/utils/format';
import { Globe, Lock, Palette, ShieldCheck, User } from 'lucide-react';
import { Link } from 'react-router-dom';

export function ProfileSettingsPage({ linkPrefix = '/citizen' }: { linkPrefix?: string }) {
  const { user, theme, toggleTheme, lang, setLang, logout } = useApp();

  if (!user) return null;

  const tabs = [
    {
      id: 'profile',
      label: 'Profile',
      icon: <User className="h-4 w-4" />,
      content: (
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            {user.avatar && <img src={user.avatar} alt="" className="h-16 w-16 rounded-full object-cover" />}
            <div>
              <h3 className="text-lg font-semibold text-ink-900 dark:text-ink-100">{user.name}</h3>
              <p className="text-sm text-ink-500">{user.email}</p>
              <span className="mt-1 inline-block rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary-700 dark:bg-primary-950/40 dark:text-primary-300">{user.role}</span>
            </div>
          </div>
          <p>Profile details are read-only.</p>
          <Link className="underline" to={linkPrefix + '/notifications'}>View notifications</Link>
        </div>
      ),
    },
    {
      id: 'security',
      label: 'Security',
      icon: <Lock className="h-4 w-4" />,
      content: (
        <div className="space-y-5">
          <ChangePasswordForm />
          <hr className="border-ink-200 dark:border-ink-700" />
          <p>Signing out here leaves other tabs and devices signed in.</p>
          <Button type="button" variant="outline" onClick={logout}>Sign out of this tab</Button>
        </div>
      ),
    },
    {
      id: 'appearance',
      label: 'Appearance',
      icon: <Palette className="h-4 w-4" />,
      content: (
        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-ink-900 dark:text-ink-100">Theme</h3>
            <p className="mt-0.5 text-xs text-ink-500">Choose your preferred appearance.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button onClick={() => theme !== 'light' && toggleTheme()} className={cn('rounded-xl border-2 p-4 text-left transition', theme === 'light' ? 'border-primary-500 bg-primary-50/40' : 'border-ink-200 dark:border-ink-700')}>
                <div className="mb-2 flex h-16 rounded-lg bg-gradient-to-br from-white to-ink-100" />
                <p className="text-sm font-medium text-ink-900 dark:text-ink-100">Light</p>
              </button>
              <button onClick={() => theme !== 'dark' && toggleTheme()} className={cn('rounded-xl border-2 p-4 text-left transition', theme === 'dark' ? 'border-primary-500 bg-primary-50/40' : 'border-ink-200 dark:border-ink-700')}>
                <div className="mb-2 flex h-16 rounded-lg bg-gradient-to-br from-ink-800 to-ink-950" />
                <p className="text-sm font-medium text-ink-900 dark:text-ink-100">Dark</p>
              </button>
            </div>
          </div>
          <div className="border-t border-ink-100 pt-5 dark:border-ink-800">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-900 dark:text-ink-100"><Globe className="h-4 w-4" /> Language</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {[
                { code: 'en', label: 'English' },
                { code: 'ne', label: 'नेपाली' },
              ].map((l) => (
                <button key={l.code} onClick={() => setLang(l.code as 'en' | 'ne')} className={cn('rounded-xl border-2 p-3 text-sm font-medium transition', lang === l.code ? 'border-primary-500 bg-primary-50/40 text-primary-700' : 'border-ink-200 text-ink-600 dark:border-ink-700')}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-sm">Language selection applies to this session only. The interface stays in English.</p>
        </div>
      ),
    },
    {
      id: 'privacy',
      label: 'Privacy',
      icon: <ShieldCheck className="h-4 w-4" />,
      content: (
        <div className="space-y-5">
          {user.role === 'citizen' && (
            <p>Manage public map consent separately for each complaint in{' '}
              <Link className="underline" to="/citizen/complaints">My Complaints</Link>.
            </p>
          )}
          <p>Data export and account deletion are currently unavailable.</p>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Profile & Settings" subtitle="View your details and adjust appearance." breadcrumbs={[{ label: 'Dashboard', to: `${linkPrefix}/dashboard` }, { label: 'Profile' }]} />
      <Card className="p-5">
        <Tabs tabs={tabs} defaultTab="profile" variant="pill" />
      </Card>
    </div>
  );
}
