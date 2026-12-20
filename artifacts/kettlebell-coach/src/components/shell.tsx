import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Home, Users, Layers, CreditCard, Menu, ChevronsUpDown, UserCircle, MessageSquareText, DoorOpen, MailOpen } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { BellMark, ModeSwitch } from './kit';

const NAV = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/athletes', label: 'Athletes', icon: Users },
  { href: '/programs', label: 'Programs', icon: Layers },
  { href: '/billing', label: 'Billing', icon: CreditCard },
];

function isActive(loc: string, href: string) {
  if (href === '/') return loc === '/';
  if (href === '/athletes') return loc.startsWith('/athletes') || loc.startsWith('/feedback');
  return loc.startsWith(href);
}

function SidebarBody({ onNav }: { onNav?: () => void }) {
  const [loc, navigate] = useLocation();
  const { data, mode } = useStore();
  const { coach } = data;
  const inviteTarget = data.athletes.find((a) => a.status === 'invited');
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <Link href="/" onClick={onNav} className="flex items-center gap-2.5 px-5 pt-6 pb-5" data-testid="link-brand">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-accent-foreground">
          <BellMark className="h-5 w-5" />
        </span>
        <span className="leading-none">
          <span className="block font-display text-lg font-bold uppercase tracking-wide text-sidebar-accent-foreground truncate max-w-[150px]">
            {coach.business || 'Untitled business'}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/50">Coach workspace</span>
        </span>
      </Link>

      <nav className="flex flex-col gap-0.5 px-3">
        {NAV.map((n) => {
          const active = isActive(loc, n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              onClick={onNav}
              data-testid={`link-nav-${n.label.toLowerCase()}`}
              className={cn(
                'group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )}
            >
              <span className={cn('absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-accent transition-all duration-300', active ? 'opacity-100' : 'opacity-0 -translate-x-1')} />
              <n.icon className="h-4 w-4" />
              <span className="font-medium">{n.label}</span>
              {n.href === '/athletes' && (
                <span className="ml-auto font-mono text-[10px] text-sidebar-foreground/50">{data.athletes.filter((a) => a.status !== 'removed').length}</span>
              )}
            </Link>
          );
        })}
        <Link
          href="/feedback"
          onClick={onNav}
          data-testid="link-nav-feedback"
          className={cn(
            'mt-1 flex items-center gap-3 rounded-md px-3 py-1.5 pl-10 text-xs transition-colors',
            loc.includes('feedback') ? 'text-accent' : 'text-sidebar-foreground/55 hover:text-sidebar-accent-foreground',
          )}
        >
          <MessageSquareText className="h-3.5 w-3.5 -ml-6" /> Athlete feedback
        </Link>
      </nav>

      <div className="mt-auto px-3 pb-3 space-y-3">
        <div className="rounded-md border border-sidebar-border p-3">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-sidebar-foreground/50">
            <span>Prototype</span>
            <span className={cn('h-1.5 w-1.5 rounded-full', mode === 'fresh' ? 'bg-accent' : 'bg-[hsl(152_45%_45%)]')} />
          </div>
          <ModeSwitch dark />
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <Link href="/welcome" onClick={onNav} data-testid="link-preview-welcome" className="flex items-center gap-1.5 rounded px-2 py-1.5 text-[11px] text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
              <DoorOpen className="h-3.5 w-3.5" /> Sign-up
            </Link>
            <Link href={inviteTarget ? `/invite/${inviteTarget.id}` : '/invite'} onClick={onNav} data-testid="link-preview-invite" className="flex items-center gap-1.5 rounded px-2 py-1.5 text-[11px] text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
              <MailOpen className="h-3.5 w-3.5" /> Invite
            </Link>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button data-testid="button-account-menu" className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left hover:bg-sidebar-accent transition-colors">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sidebar-accent font-mono text-[11px] font-semibold text-accent">
                {coach.name.split(' ').map((p) => p[0]).join('').slice(0, 2)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-sidebar-accent-foreground">{coach.name}</span>
                <span className="block truncate text-[11px] text-sidebar-foreground/50">{coach.email}</span>
              </span>
              <ChevronsUpDown className="h-4 w-4 text-sidebar-foreground/50" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Account</DropdownMenuLabel>
            <DropdownMenuItem data-testid="menu-profile" onSelect={() => { onNav?.(); navigate('/profile'); }}>
              <UserCircle className="mr-2 h-4 w-4" /> Profile & business
            </DropdownMenuItem>
            <DropdownMenuItem data-testid="menu-billing" onSelect={() => { onNav?.(); navigate('/billing'); }}>
              <CreditCard className="mr-2 h-4 w-4" /> Billing · {data.trialDaysLeft} trial days
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-testid="menu-welcome" onSelect={() => { onNav?.(); navigate('/welcome'); }}>
              <DoorOpen className="mr-2 h-4 w-4" /> Preview sign-up welcome
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { data } = useStore();
  const [loc] = useLocation();
  return (
    <div className="chalk-grain min-h-[100dvh] bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] md:block">
        <SidebarBody />
      </aside>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground md:hidden">
        <button data-testid="button-open-drawer" onClick={() => setOpen(true)} className="-ml-1 rounded p-1.5 hover:bg-sidebar-accent">
          <Menu className="h-5 w-5" />
        </button>
        <span className="flex h-7 w-7 items-center justify-center rounded bg-accent text-accent-foreground">
          <BellMark className="h-4 w-4" />
        </span>
        <span className="truncate font-display text-base font-bold uppercase tracking-wide text-sidebar-accent-foreground">
          {data.coach.business || 'Untitled business'}
        </span>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[272px] border-none p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody onNav={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <main className="md:pl-[248px]">
        <div key={loc} className="mx-auto max-w-[1180px] px-4 py-6 md:px-8 md:py-9">{children}</div>
      </main>
    </div>
  );
}
