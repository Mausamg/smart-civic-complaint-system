import { useApp } from '@/context/AppContext';
import { cn } from '@/utils/format';
import { AlertTriangle,CheckCircle2,Info,X,XCircle } from 'lucide-react';

const config = {
  success: { icon: CheckCircle2, bg: 'bg-success-50 dark:bg-success-900', border: 'border-success-200 dark:border-success-700', text: 'text-success-800 dark:text-success-100', iconColor: 'text-success-600 dark:text-success-300' },
  error: { icon: XCircle, bg: 'bg-error-50 dark:bg-error-900', border: 'border-error-200 dark:border-error-700', text: 'text-error-800 dark:text-error-100', iconColor: 'text-error-600 dark:text-error-300' },
  warning: { icon: AlertTriangle, bg: 'bg-warning-50 dark:bg-warning-900', border: 'border-warning-200 dark:border-warning-700', text: 'text-warning-800 dark:text-warning-100', iconColor: 'text-warning-600 dark:text-warning-300' },
  info: { icon: Info, bg: 'bg-primary-50 dark:bg-primary-900', border: 'border-primary-200 dark:border-primary-700', text: 'text-primary-800 dark:text-primary-100', iconColor: 'text-primary-600 dark:text-primary-300' },
};

export function ToastContainer() {
  const { toasts, removeToast } = useApp();
  return (
    <div className="fixed bottom-4 right-4 z-[100] flex w-[calc(100%_-_2rem)] max-w-sm flex-col gap-2" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => {
        const c = config[t.type];
        const Icon = c.icon;
        return (
          <div
            key={t.id}
            className={cn('flex items-start gap-3 rounded-xl border p-3.5 shadow-float animate-slide-in-right', c.bg, c.border)}
            role="alert"
          >
            <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', c.iconColor)} aria-hidden />
            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <p className={cn('text-sm font-semibold', c.text)}>{t.title}</p>
              {t.message && <p className="mt-0.5 text-xs text-ink-600 dark:text-ink-100">{t.message}</p>}
            </div>
            <button onClick={() => removeToast(t.id)} className="shrink-0 text-ink-600 hover:text-ink-900 dark:text-ink-200 dark:hover:text-white" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
