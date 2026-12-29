import { cn } from '@/utils/format';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';

interface TabsProps {
  tabs: { id: string; label: string; icon?: ReactNode; content: ReactNode }[];
  defaultTab?: string;
  onChange?: (id: string) => void;
  variant?: 'underline' | 'pill';
  ariaLabel?: string;
}

export function Tabs({
  tabs,
  defaultTab,
  onChange,
  variant = 'underline',
  ariaLabel = 'Sections',
}: TabsProps) {
  const instanceId = useId();
  const [active, setActive] = useState(defaultTab ?? tabs[0]?.id);
  const [focused, setFocused] = useState<string | null>(null);

  const activeTab = tabs.find((t) => t.id === active) ?? tabs[0];

  const focusId = tabs.some((t) => t.id === focused)
    ? focused
    : activeTab?.id;

  const tabId = (id: string) =>
    `${instanceId}-tab-${encodeURIComponent(id)}`;

  const panelId = (id: string) =>
    `${instanceId}-panel-${encodeURIComponent(id)}`;

  const handle = (id: string) => {
    setActive(id);
    onChange?.(id);
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (tabs.length === 0) return;

    let nextIndex: number;

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (index + 1) % tabs.length;
        break;
      case 'ArrowLeft':
        nextIndex = (index - 1 + tabs.length) % tabs.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();

    const buttons =
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
        'button[role="tab"]',
      );

    buttons?.[nextIndex]?.focus();
  };

  return (
    <div className="min-w-0">
      <div
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="horizontal"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setFocused(null);
          }
        }}
        className={cn(
          'flex gap-1 overflow-x-auto scrollbar-thin',
          variant === 'underline'
            ? 'border-b border-ink-200 dark:border-ink-800'
            : 'rounded-xl bg-ink-100 p-1 dark:bg-ink-800'
        )}
      >
        {tabs.map((t, index) => {
          const selected = activeTab?.id === t.id;

          return (
            <button
              key={t.id}
              type="button"
              id={tabId(t.id)}
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(t.id)}
              tabIndex={focusId === t.id ? 0 : -1}
              onFocus={() => setFocused(t.id)}
              onClick={() => handle(t.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-600 focus-visible:ring-offset-0 dark:focus-visible:ring-primary-300',
                variant === 'underline'
                  ? cn(
                      'border-b-2 px-4 py-2.5 -mb-px',
                      selected
                        ? 'border-primary-600 text-primary-700 dark:border-primary-300 dark:text-primary-300'
                        : 'border-transparent text-ink-600 hover:text-ink-900 dark:text-ink-300 dark:hover:text-ink-100'
                    )
                  : cn(
                      'rounded-lg px-3.5 py-1.5',
                      selected
                        ? 'bg-white text-primary-700 shadow-sm dark:bg-ink-900 dark:text-primary-300'
                        : 'text-ink-600 hover:text-ink-900 dark:text-ink-300 dark:hover:text-ink-100'
                    )
              )}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
      </div>

      {tabs.map((t) => {
        const selected = activeTab?.id === t.id;

        return (
          <div
            key={t.id}
            id={panelId(t.id)}
            role="tabpanel"
            aria-labelledby={tabId(t.id)}
            hidden={!selected}
            tabIndex={selected ? 0 : -1}
            className="mt-4"
          >
            {selected ? t.content : null}
          </div>
        );
      })}
    </div>
  );
}
