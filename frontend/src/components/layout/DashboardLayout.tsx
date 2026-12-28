import { useApp } from '@/context/AppContext';
import {
  ANNOUNCEMENTS_CHANGED_EVENT,
  getUnreadAnnouncementCount,
} from '@/services/announcementService';
import {
  getMyNotifications,
  NOTIFICATIONS_CHANGED_EVENT,
  type NotificationApiResponse,
} from '@/services/notificationService';
import type { UserRole } from '@/types';
import { cn } from '@/utils/format';
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  FileEdit,
  FilePlus2,
  HelpCircle,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Map as MapIcon,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,Search,
  Settings,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState,type ReactNode } from 'react';
import { Link,NavLink,Outlet,useLocation,useNavigate } from 'react-router-dom';
import { Logo } from './Logo';

function ProfileAvatar({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState(false);
  const imageSrc = src?.trim();
  const initials = name.trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase() || '?';

  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-100 text-[11px] font-semibold leading-none text-primary-700 dark:bg-primary-950/40 dark:text-primary-300"
    >
      {imageSrc && !failed ? (
        <img
          src={imageSrc}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : initials}
    </span>
  );
}

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  badge?: number;
}

const navByRole: Record<UserRole, { section: string; items: NavItem[] }[]> = {
  citizen: [
    {
      section: 'Main',
      items: [
        { label: 'Dashboard', to: '/citizen/dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px]" /> },
        { label: 'Report Complaint', to: '/citizen/report', icon: <FilePlus2 className="h-[18px] w-[18px]" /> },
        { label: 'My Complaints', to: '/citizen/complaints', icon: <ListTodo className="h-[18px] w-[18px]" /> },
        { label: 'Complaint Map', to: '/citizen/map', icon: <MapIcon className="h-[18px] w-[18px]" /> },
        { label: 'Saved Drafts', to: '/citizen/drafts', icon: <FileEdit className="h-[18px] w-[18px]" /> },
      ],
    },
    {
      section: 'Activity',
      items: [
        { label: 'Notifications', to: '/citizen/notifications', icon: <Bell className="h-[18px] w-[18px]" />, badge: 4 },
        { label: 'Announcements', to: '/citizen/announcements', icon: <Megaphone className="h-[18px] w-[18px]" /> },
        { label: 'Feedback', to: '/citizen/feedback', icon: <MessageSquare className="h-[18px] w-[18px]" /> },
      ],
    },
    {
      section: 'Account',
      items: [
        { label: 'Profile', to: '/citizen/profile', icon: <User className="h-[18px] w-[18px]" /> },
        { label: 'Settings', to: '/citizen/settings', icon: <Settings className="h-[18px] w-[18px]" /> },
        { label: 'Help & Support', to: '/citizen/help', icon: <HelpCircle className="h-[18px] w-[18px]" /> },
      ],
    },
  ],
  staff: [
    {
      section: 'Main',
      items: [
        { label: 'Dashboard', to: '/staff/dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px]" /> },
        { label: 'Assigned Complaints', to: '/staff/assigned', icon: <ListTodo className="h-[18px] w-[18px]" /> },
        { label: 'Complaint Queue', to: '/staff/queue', icon: <FilePlus2 className="h-[18px] w-[18px]" /> },
        { label: 'Map View', to: '/staff/map', icon: <MapIcon className="h-[18px] w-[18px]" /> },
        { label: 'Calendar', to: '/staff/calendar', icon: <FileEdit className="h-[18px] w-[18px]" /> },
        { label: 'Messages', to: '/staff/messages', icon: <MessageSquare className="h-[18px] w-[18px]" /> },
      ],
    },
    {
      section: 'Activity',
      items: [
        { label: 'Notifications', to: '/staff/notifications', icon: <Bell className="h-[18px] w-[18px]" />, badge: 4 },
        { label: 'Reports', to: '/staff/reports', icon: <FileEdit className="h-[18px] w-[18px]" /> },
      ],
    },
    {
      section: 'Account',
      items: [
        { label: 'Profile', to: '/staff/profile', icon: <User className="h-[18px] w-[18px]" /> },
        { label: 'Settings', to: '/staff/settings', icon: <Settings className="h-[18px] w-[18px]" /> },
      ],
    },
  ],
  admin: [
    {
      section: 'Main',
      items: [
        { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px]" /> },
        { label: 'Complaints', to: '/admin/complaints', icon: <ListTodo className="h-[18px] w-[18px]" /> },
        { label: 'Assignment', to: '/admin/assignment', icon: <FilePlus2 className="h-[18px] w-[18px]" /> },
        { label: 'Internal Complaint Map', to: '/admin/internal-map', icon: <MapIcon className="h-[18px] w-[18px]" /> },
        { label: 'Public Map', to: '/admin/map', icon: <MapIcon className="h-[18px] w-[18px]" /> },
      ],
    },
    {
      section: 'Management',
      items: [
        { label: 'Departments', to: '/admin/departments', icon: <ShieldCheck className="h-[18px] w-[18px]" /> },
        { label: 'Staff', to: '/admin/staff', icon: <User className="h-[18px] w-[18px]" /> },
        { label: 'Announcements', to: '/admin/announcements', icon: <Megaphone className="h-[18px] w-[18px]" /> },
        { label: 'Analytics', to: '/admin/analytics', icon: <FileEdit className="h-[18px] w-[18px]" /> },
        { label: 'Escalations', to: '/admin/escalations', icon: <AlertTriangle className="h-[18px] w-[18px]" /> },
      ],
    },
    {
      section: 'System',
      items: [
        { label: 'Settings', to: '/admin/settings', icon: <Settings className="h-[18px] w-[18px]" /> },
        { label: 'Help & Support', to: '/admin/help', icon: <HelpCircle className="h-[18px] w-[18px]" /> },
      ],
    },
  ],
};

const roleLabel: Record<UserRole, string> = {
  citizen: 'Citizen Portal',
  staff: 'Staff Console',
  admin: 'Admin Console',
};

const mobileNavByRole: Record<UserRole, NavItem[]> = {
  citizen: [
    { label: 'Home', to: '/citizen/dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: 'Report', to: '/citizen/report', icon: <FilePlus2 className="h-5 w-5" /> },
    { label: 'Complaints', to: '/citizen/complaints', icon: <ListTodo className="h-5 w-5" /> },
    { label: 'Map', to: '/citizen/map', icon: <MapIcon className="h-5 w-5" /> },
    { label: 'Alerts', to: '/citizen/notifications', icon: <Bell className="h-5 w-5" /> },
  ],
  staff: [
    { label: 'Home', to: '/staff/dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: 'Assigned', to: '/staff/assigned', icon: <ListTodo className="h-5 w-5" /> },
    { label: 'Queue', to: '/staff/queue', icon: <FilePlus2 className="h-5 w-5" /> },
    { label: 'Map', to: '/staff/map', icon: <MapIcon className="h-5 w-5" /> },
    { label: 'Alerts', to: '/staff/notifications', icon: <Bell className="h-5 w-5" /> },
  ],
  admin: [
    { label: 'Home', to: '/admin/dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: 'Complaints', to: '/admin/complaints', icon: <ListTodo className="h-5 w-5" /> },
    { label: 'Assign', to: '/admin/assignment', icon: <FilePlus2 className="h-5 w-5" /> },
    { label: 'Dept', to: '/admin/departments', icon: <ShieldCheck className="h-5 w-5" /> },
    { label: 'Alerts', to: '/admin/notifications', icon: <Bell className="h-5 w-5" /> },
  ],
};

export function DashboardLayout({ children }: { children?: ReactNode }) {
  const { user, role, logout, theme, toggleTheme, accessToken } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [staffNotifications, setStaffNotifications] =
    useState<NotificationApiResponse[]>([]);

  const [unreadAnnouncements, setUnreadAnnouncements] =
    useState(0);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!role || !accessToken) {
      setStaffNotifications([]);
      return;
    }

    let cancelled = false;
    let latestRequest = 0;

    const refreshStaffNotifications = () => {
      const requestId = ++latestRequest;

      getMyNotifications(accessToken)
        .then((data) => {
          if (!cancelled && requestId === latestRequest) {
            setStaffNotifications(data);
          }
        })
        .catch(() => {
          if (!cancelled && requestId === latestRequest) {
            setStaffNotifications([]);
          }
        });
    };

    refreshStaffNotifications();

    // Automatically check for new notifications every 30 seconds.
    // Pause polling while the browser tab is hidden.
    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshStaffNotifications();
      }
    }, 30000);

    // Refresh immediately when the staff member returns to the tab.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshStaffNotifications();
      }
    };

    window.addEventListener(
      NOTIFICATIONS_CHANGED_EVENT,
      refreshStaffNotifications
    );

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    return () => {
      cancelled = true;

      window.clearInterval(pollId);

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

      window.removeEventListener(
        NOTIFICATIONS_CHANGED_EVENT,
        refreshStaffNotifications
      );
    };
  }, [role, accessToken]);



  useEffect(() => {
    if (role !== 'citizen' || !accessToken) {
      setUnreadAnnouncements(0);
      return;
    }

    let cancelled = false;
    let requestId = 0;

    const refreshAnnouncements = () => {
      const currentRequest = ++requestId;

      getUnreadAnnouncementCount(accessToken)
        .then((count) => {
          if (!cancelled && currentRequest === requestId) {
            setUnreadAnnouncements(count);
          }
        })
        .catch(() => {
          if (!cancelled && currentRequest === requestId) {
            setUnreadAnnouncements(0);
          }
        });
    };

    // Fetch immediately on citizen login.
    refreshAnnouncements();

    // Check for newly published notices every 30 seconds.
    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshAnnouncements();
      }
    }, 30000);

    // Update immediately after an announcement is read.
    window.addEventListener(
      ANNOUNCEMENTS_CHANGED_EVENT,
      refreshAnnouncements
    );

    // Refresh when returning to the browser tab.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshAnnouncements();
      }
    };

    document.addEventListener(
      'visibilitychange',
      onVisibilityChange
    );

    return () => {
      cancelled = true;
      window.clearInterval(pollId);

      window.removeEventListener(
        ANNOUNCEMENTS_CHANGED_EVENT,
        refreshAnnouncements
      );

      document.removeEventListener(
        'visibilitychange',
        onVisibilityChange
      );
    };
  }, [role, accessToken]);

  if (!role || !user) return null;
  const unread = staffNotifications.filter(
    (n) => !n.isRead
  ).length;

  const unreadCitizenReplies = role === 'staff'
    ? staffNotifications.filter(
        (n) =>
          !n.isRead &&
          n.title === 'New citizen reply' &&
          n.complaintId !== null
      ).length
    : 0;

  const sections = role === 'staff' || role === 'citizen'
    ? navByRole[role].map((section) => ({
        ...section,
        items: section.items.map((item) =>
          item.to === `/${role}/notifications`
            ? { ...item, badge: unread }
            : item.to === '/citizen/announcements'
              ? { ...item, badge: unreadAnnouncements }
              : item.to === '/staff/messages'
                ? { ...item, badge: unreadCitizenReplies }
                : item
        ),
      }))
    : navByRole[role];

  const mobileNav = mobileNavByRole[role];
  const notifPrefix = `/${role}`;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-ink-50 dark:bg-ink-950">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-ink-200 bg-white lg:flex lg:flex-col dark:border-ink-800 dark:bg-ink-900">
        <div className="flex h-16 items-center border-b border-ink-100 px-5 dark:border-ink-800">
          <Link to="/" aria-label="Home">
            <Logo />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">{roleLabel[role]}</p>
          {sections.map((s) => (
            <div key={s.section} className="mb-4">
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{s.section}</p>
              <nav className="space-y-0.5">
                {s.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                        isActive
                          ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300'
                          : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900 dark:text-ink-300 dark:hover:bg-ink-800'
                      )
                    }
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="flex-1 truncate">{item.label}</span>
                    {typeof item.badge === 'number' &&
                      item.badge > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-error-500 px-1.5 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}
        </div>
        <div className="border-t border-ink-100 p-3 dark:border-ink-800">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-error-700 dark:text-error-300 transition hover:bg-error-50 dark:hover:bg-error-900/40"
          >
            <LogOut className="h-[18px] w-[18px]" /> Logout
          </button>
        </div>
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-float dark:bg-ink-900 flex flex-col animate-slide-in-right">
            <div className="flex h-16 items-center justify-between border-b border-ink-100 px-5 dark:border-ink-800">
              <Logo />
              <button onClick={() => setMobileNavOpen(false)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
              {sections.map((s) => (
                <div key={s.section} className="mb-4">
                  <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-400">{s.section}</p>
                  {s.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                          isActive ? 'bg-primary-50 text-primary-700' : 'text-ink-600 hover:bg-ink-100'
                        )
                      }
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {item.badge && <span className="rounded-full bg-error-500 px-1.5 text-[10px] font-bold text-white">{item.badge}</span>}
                    </NavLink>
                  ))}
                </div>
              ))}
            </div>
            <div className="border-t border-ink-100 p-3 dark:border-ink-800">
              <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-error-600 hover:bg-error-50">
                <LogOut className="h-[18px] w-[18px]" /> Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-ink-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-ink-800 dark:bg-ink-900/90">
          <button
            onClick={() => setMobileNavOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100 lg:hidden dark:text-ink-300 dark:hover:bg-ink-800"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="relative hidden flex-1 max-w-md sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              placeholder="Search complaints, tracking ID…"
              className="input-base h-9 pl-10"
              aria-label="Search"
            />
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-error-500 ring-2 ring-white dark:ring-ink-900" />}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} aria-hidden />
                  <div className="absolute right-0 z-20 mt-2 w-80 rounded-2xl border border-ink-200 bg-white shadow-float dark:border-ink-700 dark:bg-ink-900">
                    <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3 dark:border-ink-800">
                      <p className="text-sm font-semibold text-ink-900 dark:text-ink-100">Notifications</p>
                      {unread > 0 ? (
                        <span className="rounded-full bg-error-500 px-1.5 text-[10px] font-bold text-white">
                          {unread} new
                        </span>
                      ) : (
                        <span className="text-xs text-ink-600 dark:text-ink-300">
                          All caught up
                        </span>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto scrollbar-thin">
                      {staffNotifications.length === 0 ? (
                        <p className="px-4 py-5 text-center text-xs text-ink-600 dark:text-ink-300">
                          No notifications yet.
                        </p>
                      ) : (
                        staffNotifications.slice(0, 5).map((n) => (
                          <Link
                            key={n.id}
                            to={`${notifPrefix}/notifications`}
                            onClick={() => setNotifOpen(false)}
                            className={cn(
                              'flex gap-3 border-b border-ink-50 px-4 py-3 last:border-0 hover:bg-ink-50 dark:border-ink-800/50 dark:hover:bg-ink-800/50',
                              !n.isRead && 'bg-primary-50/40 dark:bg-primary-950/20'
                            )}
                          >
                            {!n.isRead && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-500" />
                            )}

                            <div className="min-w-0">
                              <p className="text-sm font-medium text-ink-900 dark:text-ink-100">
                                {n.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-xs text-ink-600 dark:text-ink-300">
                                {n.message}
                              </p>
                              <p className="mt-1 text-[10px] text-ink-600 dark:text-ink-300">
                                {new Date(n.createdAtUtc).toLocaleString()}
                              </p>
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                    <Link to={`${notifPrefix}/notifications`} onClick={() => setNotifOpen(false)} className="block border-t border-ink-100 px-4 py-2.5 text-center text-xs font-medium text-primary-700 dark:text-primary-300 hover:bg-ink-50 dark:border-ink-800 dark:hover:bg-ink-800">
                      View all notifications
                    </Link>
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setProfileOpen((o) => !o)}
                className="flex h-9 items-center gap-2 rounded-lg pl-1.5 pr-2 hover:bg-ink-100 dark:hover:bg-ink-800"
                aria-haspopup="true"
                aria-label={`${user.name} account menu`}
                aria-expanded={profileOpen}
              >
                <ProfileAvatar key={user.avatar ?? ''} name={user.name} src={user.avatar} />
                <span className="hidden text-sm font-medium text-ink-700 sm:block dark:text-ink-200">{user.name.split(' ')[0]}</span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-ink-400 sm:block" />
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} aria-hidden />
                  <div className="absolute right-0 z-20 mt-2 w-56 rounded-2xl border border-ink-200 bg-white p-1.5 shadow-float dark:border-ink-700 dark:bg-ink-900">
                    <div className="border-b border-ink-100 px-3 py-2.5 dark:border-ink-800">
                      <p className="text-sm font-semibold text-ink-900 dark:text-ink-100">{user.name}</p>
                      <p className="truncate text-xs text-ink-500">{user.email}</p>
                      <span className="mt-1.5 inline-block rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary-700 dark:bg-primary-950/40 dark:text-primary-300">{role}</span>
                    </div>
                    <Link to={`${notifPrefix}/profile`} onClick={() => setProfileOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-ink-800">My Profile</Link>
                    <Link to={`${notifPrefix}/settings`} onClick={() => setProfileOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-ink-800">Settings</Link>
                    <button onClick={handleLogout} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-error-700 dark:text-error-300 hover:bg-error-50 dark:hover:bg-error-900/40">Logout</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-8" key={location.pathname}>
          {children ?? <Outlet />}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-ink-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden dark:border-ink-800 dark:bg-ink-900/95" aria-label="Mobile bottom navigation">
        {mobileNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition',
                isActive ? 'text-primary-600' : 'text-ink-400'
              )
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
