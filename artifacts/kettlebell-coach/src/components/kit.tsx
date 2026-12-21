import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore, type Mode } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { ATHLETE_STATUS_LABEL, type Effort, type VersionStatus, type AthleteStatus } from '@/lib/types';

/** Fix8 kettlebell mark: teal kettlebell silhouette with a crisp white tick */
export function BellMark({ className, variant = 'brand' }: { className?: string; variant?: 'brand' | 'light' }) {
  const fill = variant === 'light' ? '#04A7C2' : '#00B8A5';
  const handle = variant === 'light' ? '#5CE6D8' : '#04A7C2';
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden>
      {/* Kettlebell handle */}
      <path
        d="M11.5 14.5 C11.5 6.8 24.5 6.8 24.5 14.5"
        fill="none"
        stroke={handle}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* Kettlebell body */}
      <path
        d="M7.5 22.2 C7.5 15.6 11.8 12.8 18 12.8 C24.2 12.8 28.5 15.6 28.5 22.2 C28.5 27.6 24.6 31.2 18 31.2 C11.4 31.2 7.5 27.6 7.5 22.2 Z"
        fill={fill}
      />
      {/* Crisp white tick inside bell */}
      <path
        d="M13.2 22.3 L16.6 25.6 L23.2 18.6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Fix8 full logo lockup: teal kettlebell with white tick + "Fix8" wordmark */
export function Fix8Logo({ onDark = false, size = 'md', className }: { onDark?: boolean; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const iconClass = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-8 w-8';
  const textClass = size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl';
  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <BellMark className={iconClass} variant={onDark ? 'light' : 'brand'} />
      <span className={cn('font-display font-extrabold tracking-tight leading-none', textClass, onDark ? 'text-white' : 'text-[#01262C] dark:text-[#F4F7F8]')}>
        Fix<span className={onDark ? 'text-[#5CE6D8]' : 'text-[#04A7C2] dark:text-[#5CE6D8]'}>8</span>
      </span>
    </span>
  );
}

export function ThemeToggle({ onDark = false, compact = false, className }: { onDark?: boolean; compact?: boolean; className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        data-testid="button-theme-toggle"
        title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors',
          onDark
            ? 'border-sidebar-border bg-white/5 text-[#5CE6D8] hover:bg-sidebar-accent'
            : 'border-border bg-card text-teal-ink hover:bg-accent',
          className,
        )}
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggleTheme}
      data-testid="button-theme-toggle"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider transition-colors',
        onDark
          ? 'border-sidebar-border bg-white/5 text-sidebar-foreground hover:bg-sidebar-accent hover:text-[#5CE6D8]'
          : 'border-border bg-card text-foreground hover:bg-accent hover:text-selected-foreground',
        className,
      )}
    >
      {isDark ? <Sun className="h-3.5 w-3.5 text-[#5CE6D8]" /> : <Moon className="h-3.5 w-3.5 text-[#04A7C2]" />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}

export function PageHeader({ eyebrow, title, children, sub }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-border pb-4 mb-6 rise">
      <div>
        {eyebrow && <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-teal-ink mb-1">{eyebrow}</div>}
        <h1 className="font-display text-4xl md:text-5xl font-bold uppercase leading-[0.92] text-foreground">{title}</h1>
        {sub && <p className="text-sm text-muted-foreground mt-2 max-w-xl">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, dense }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; dense?: boolean }) {
  return (
    <section className={cn('bg-card border border-card-border rounded-lg card-soft', className)}>
      {title && (
        <header className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-border">
          <h2 className="font-display text-lg font-semibold uppercase tracking-wide">{title}</h2>
          {action}
        </header>
      )}
      <div className={dense ? '' : 'p-4'}>{children}</div>
    </section>
  );
}

const versionTone: Record<VersionStatus, string> = {
  draft: 'border-dashed border-foreground/35 text-foreground/80 bg-transparent',
  published: 'bg-[#22C55E]/15 text-[#15803D] dark:bg-[#22C55E]/20 dark:text-[#22C55E] border-[#22C55E]/35',
  archived: 'bg-muted text-muted-foreground border-transparent line-through decoration-1',
};
export function VersionPill({ status, number }: { status: VersionStatus; number?: number }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-wider', versionTone[status])}>
      {number !== undefined && <b className="font-semibold no-underline">v{number}</b>}
      {status}
    </span>
  );
}

const athleteTone: Record<AthleteStatus, string> = {
  active: 'bg-[#22C55E]/15 text-[#15803D] dark:bg-[#22C55E]/20 dark:text-[#22C55E]',
  invited: 'bg-[#F5A524]/20 text-[#9A5B00] dark:bg-[#F5A524]/20 dark:text-[#F5A524]',
  pending: 'bg-[#04A7C2]/15 text-[#02515E] dark:bg-[#04A7C2]/20 dark:text-[#5CE6D8]',
  removed: 'bg-muted text-muted-foreground',
};
export function AthletePill({ status }: { status: AthleteStatus }) {
  return <span className={cn('inline-flex rounded-sm px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-wider', athleteTone[status])}>{ATHLETE_STATUS_LABEL[status]}</span>;
}

const effortTone: Record<Effort, string> = {
  Easy: 'bg-[#22C55E] text-[#01262C] font-semibold',
  Moderate: 'bg-[#F5A524] text-[#01262C] font-semibold',
  Hard: 'bg-destructive text-white font-semibold',
};
export function EffortPill({ effort }: { effort: Effort }) {
  return <span className={cn('inline-flex w-[74px] justify-center rounded-sm px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-wider', effortTone[effort])}>{effort}</span>;
}

export function Avatar({ first, last, size = 'md', muted }: { first: string; last: string; size?: 'sm' | 'md' | 'lg'; muted?: boolean }) {
  const s = size === 'sm' ? 'h-7 w-7 text-[11px]' : size === 'lg' ? 'h-14 w-14 text-lg' : 'h-9 w-9 text-xs';
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-mono font-semibold',
        s,
        muted ? 'bg-muted text-muted-foreground' : 'bg-[#02515E] text-white dark:bg-[#0B3E47] dark:text-[#5CE6D8] dark:ring-1 dark:ring-[#04A7C2]/35',
      )}
    >
      {(first[0] ?? '') + (last[0] ?? '')}
    </span>
  );
}

export function EmptyState({ title, body, action, icon }: { title: string; body: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-lg border-2 border-dashed border-border ledger-lines px-6 py-14 text-center rise">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-card border border-card-border text-teal-icon card-soft">
        {icon ?? <BellMark className="h-8 w-8" />}
      </div>
      <h3 className="font-display text-2xl font-bold uppercase">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-6 flex justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ModeSwitch({ dark, className }: { dark?: boolean; className?: string }) {
  const { mode, setMode } = useStore();
  const opts: { v: Mode; label: string }[] = [
    { v: 'populated', label: "Sam's workspace" },
    { v: 'fresh', label: 'Brand-new coach' },
  ];
  return (
    <div className={cn('grid grid-cols-2 rounded-md p-0.5 text-[11px] font-mono uppercase tracking-wider', dark ? 'bg-black/35 border border-sidebar-border' : 'bg-muted', className)}>
      {opts.map((o) => (
        <button
          key={o.v}
          data-testid={`toggle-mode-${o.v}`}
          onClick={() => setMode(o.v)}
          className={cn(
            'rounded-[5px] px-2 py-1.5 transition-all duration-200',
            mode === o.v
              ? dark
                ? 'bg-[#0B3E47] text-[#5CE6D8] ring-1 ring-[#04A7C2]/50 shadow-sm'
                : 'bg-selected text-selected-foreground ring-1 ring-[#04A7C2]/30 shadow-sm'
              : dark
                ? 'text-sidebar-foreground/70 hover:text-white'
                : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function StandaloneBar() {
  return (
    <div className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-sidebar-border bg-[#01262C] dark:bg-[#0F181A] p-1.5 pl-3 text-sidebar-foreground shadow-xl">
      <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-widest text-[#5CE6D8]/80">Prototype</span>
      <ModeSwitch dark className="w-[240px] sm:w-[260px]" />
      <ThemeToggle onDark compact />
      <Link href="/" data-testid="link-back-to-app" className="rounded-md px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-white hover:bg-[#0B3E47] hover:text-[#5CE6D8]">
        App
      </Link>
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'accent' }) {
  return (
    <div
      className={cn(
        'rounded-lg border px-4 py-3 card-soft',
        tone === 'accent'
          ? 'bg-[#01262C] dark:bg-[#0B3E47] text-white border-[#123037] dark:border-[#04A7C2]/40'
          : 'bg-card border-card-border text-card-foreground',
      )}
    >
      <div className={cn('font-mono text-[10.5px] uppercase tracking-[0.16em]', tone === 'accent' ? 'text-[#5CE6D8]' : 'text-muted-foreground')}>{label}</div>
      <div className="font-display text-4xl font-bold leading-none mt-1">{value}</div>
      {sub && <div className={cn('text-xs mt-1', tone === 'accent' ? 'text-[#5CE6D8]/90' : 'text-muted-foreground')}>{sub}</div>}
    </div>
  );
}

export const fmtDate = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' });
export const daysAgoLabel = (n: number) => (n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`);
export function weekOfProgram(startDate: string) {
  const diff = Math.floor((Date.now() - new Date(startDate + 'T00:00:00').getTime()) / 86400000);
  return diff < 0 ? 0 : Math.floor(diff / 7) + 1;
}
