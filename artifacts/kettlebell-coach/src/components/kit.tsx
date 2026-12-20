import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import { useStore, type Mode } from '@/lib/store';
import type { Effort, VersionStatus, AthleteStatus } from '@/lib/types';

export function BellMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M10 13 C10 6 22 6 22 13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M7 20.5 C7 14.5 11 12 16 12 C21 12 25 14.5 25 20.5 C25 25 22 28 16 28 C10 28 7 25 7 20.5 Z" fill="currentColor" />
      <rect x="11" y="26.5" width="10" height="2" rx="1" fill="currentColor" />
    </svg>
  );
}

export function PageHeader({ eyebrow, title, children, sub }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b-2 border-foreground/90 pb-4 mb-6 rise">
      <div>
        {eyebrow && <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1">{eyebrow}</div>}
        <h1 className="font-display text-4xl md:text-5xl font-bold uppercase leading-[0.9]">{title}</h1>
        {sub && <p className="text-sm text-muted-foreground mt-2 max-w-xl">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, dense }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; dense?: boolean }) {
  return (
    <section className={cn('bg-card border border-card-border rounded-md shadow-[0_1px_0_hsl(var(--border))]', className)}>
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
  draft: 'border-dashed border-foreground/40 text-foreground/80 bg-transparent',
  published: 'bg-[hsl(152_38%_30%)] text-[hsl(42_30%_96%)] border-transparent',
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
  active: 'bg-[hsl(152_38%_30%/.12)] text-[hsl(152_45%_24%)]',
  invited: 'bg-accent/25 text-[hsl(38_70%_28%)]',
  removed: 'bg-muted text-muted-foreground',
};
export function AthletePill({ status }: { status: AthleteStatus }) {
  return <span className={cn('inline-flex rounded-sm px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-wider', athleteTone[status])}>{status}</span>;
}

const effortTone: Record<Effort, string> = {
  Easy: 'bg-[hsl(152_38%_30%)] text-[hsl(42_30%_96%)]',
  Moderate: 'bg-accent text-accent-foreground',
  Hard: 'bg-destructive text-destructive-foreground',
};
export function EffortPill({ effort }: { effort: Effort }) {
  return <span className={cn('inline-flex w-[74px] justify-center rounded-sm px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-wider', effortTone[effort])}>{effort}</span>;
}

export function Avatar({ first, last, size = 'md', muted }: { first: string; last: string; size?: 'sm' | 'md' | 'lg'; muted?: boolean }) {
  const s = size === 'sm' ? 'h-7 w-7 text-[11px]' : size === 'lg' ? 'h-14 w-14 text-lg' : 'h-9 w-9 text-xs';
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-mono font-semibold', s, muted ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground')}>
      {(first[0] ?? '') + (last[0] ?? '')}
    </span>
  );
}

export function EmptyState({ title, body, action, icon }: { title: string; body: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-md border-2 border-dashed border-foreground/20 ledger-lines px-6 py-14 text-center rise">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-card border border-border text-foreground/70">
        {icon ?? <BellMark className="h-7 w-7" />}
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
    <div className={cn('grid grid-cols-2 rounded-md p-0.5 text-[11px] font-mono uppercase tracking-wider', dark ? 'bg-black/30' : 'bg-muted', className)}>
      {opts.map((o) => (
        <button
          key={o.v}
          data-testid={`toggle-mode-${o.v}`}
          onClick={() => setMode(o.v)}
          className={cn(
            'rounded-[5px] px-2 py-1.5 transition-all duration-200',
            mode === o.v
              ? 'bg-accent text-accent-foreground shadow-sm'
              : dark
                ? 'text-sidebar-foreground/70 hover:text-sidebar-foreground'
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
    <div className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg bg-sidebar p-1.5 pl-3 text-sidebar-foreground shadow-xl">
      <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-widest text-sidebar-foreground/60">Prototype</span>
      <ModeSwitch dark className="w-[260px]" />
      <Link href="/" data-testid="link-back-to-app" className="rounded-md px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-sidebar-accent">
        App
      </Link>
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'accent' }) {
  return (
    <div className={cn('rounded-md border border-card-border px-4 py-3', tone === 'accent' ? 'bg-accent text-accent-foreground border-transparent' : 'bg-card')}>
      <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] opacity-70">{label}</div>
      <div className="font-display text-4xl font-bold leading-none mt-1">{value}</div>
      {sub && <div className="text-xs mt-1 opacity-75">{sub}</div>}
    </div>
  );
}

export const fmtDate = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' });
export const daysAgoLabel = (n: number) => (n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`);
export function weekOfProgram(startDate: string) {
  const diff = Math.floor((Date.now() - new Date(startDate + 'T00:00:00').getTime()) / 86400000);
  return diff < 0 ? 0 : Math.floor(diff / 7) + 1;
}
