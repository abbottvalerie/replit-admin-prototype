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
import { Fix8Logo, ModeSwitch, ThemeToggle } from './kit';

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
    <div className="flex h-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex items-start justify-between gap-2 px-5 pt-5 pb-4 border-b border-sidebar-border/80">
        <Link href="/" onClick={onNav} className="min-w-0" data-testid="link-brand">
          <Fix8Logo onDark size="md" />
          <span className="mt-1.5 block truncate font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#5CE6D8]/80">
            {coach.business || 'Untitled business'}
          </span>
        </Link>
        <ThemeToggle onDark compact className="mt-0.5 shrink-0" />
      </div>

      <nav className="flex flex-col gap-0.5 px-3 pt-4">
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
                active
                  ? 'bg-[#0B3E47] text-white'
                  : 'text-sidebar-foreground/75 hover:bg-white/5 hover:text-white',
              )}
            >
              <span
                className={cn(
                  'absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#00B8A5] transition-all duration-300',
                  active ? 'opacity-100' : 'opacity-0 -translate-x-1',
                )}
              />
              <n.icon className={cn('h-4 w-4', active ? 'text-[#5CE6D8]' : 'text-[#04A7C2]/80 group-hover:text-[#5CE6D8]')} />
              <span className="font-medium">{n.label}</span>
              {n.href === '/athletes' && (
                <span className={cn('ml-auto font-mono text-[10px]', active ? 'text-[#5CE6D8]' : 'text-sidebar-foreground/55')}>
                  {data.athletes.filter((a) => a.status !== 'removed').length}
                </span>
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
            loc.includes('feedback') ? 'text-[#5CE6D8] font-medium' : 'text-sidebar-foreground/65 hover:text-white',
          )}
        >
          <MessageSquareText className={cn('h-3.5 w-3.5 -ml-6', loc.includes('feedback') ? 'text-[#5CE6D8]' : 'text-[#04A7C2]/80')} /> Athlete feedback
        </Link>
      </nav>

      <div className="mt-auto px-3 pb-3 space-y-3">
        <div className="rounded-md border border-sidebar-border bg-black/15 p-3">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-sidebar-foreground/60">
            <span>Prototype</span>
            <span className={cn('h-1.5 w-1.5 rounded-full', mode === 'fresh' ? 'bg-[#F5A524]' : 'bg-[#22C55E]')} />
          </div>
          <ModeSwitch dark />
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <Link
              href="/welcome"
              onClick={onNav}
              data-testid="link-preview-welcome"
              className="flex items-center gap-1.5 rounded px-2 py-1.5 text-[11px] text-sidebar-foreground/80 hover:bg-[#0B3E47] hover:text-[#5CE6D8]"
            >
              <DoorOpen className="h-3.5 w-3.5 text-[#04A7C2]" /> Sign-up
            </Link>
            <Link
              href={inviteTarget ? `/invite/${inviteTarget.id}` : '/invite'}
              onClick={onNav}
              data-testid="link-preview-invite"
              className="flex items-center gap-1.5 rounded px-2 py-1.5 text-[11px] text-sidebar-foreground/80 hover:bg-[#0B3E47] hover:text-[#5CE6D8]"
            >
              <MailOpen className="h-3.5 w-3.5 text-[#04A7C2]" /> Invite
            </Link>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button data-testid="button-account-menu" className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left hover:bg-[#0B3E47]/70 transition-colors">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B3E47] ring-1 ring-[#04A7C2]/40 font-mono text-[11px] font-semibold text-[#5CE6D8]">
                {coach.name.split(' ').map((p) => p[0]).join('').slice(0, 2)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-white">{coach.name}</span>
                <span className="block truncate text-[11px] text-sidebar-foreground/60">{coach.email}</span>
              </span>
              <ChevronsUpDown className="h-4 w-4 text-[#04A7C2]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Account</DropdownMenuLabel>
            <DropdownMenuItem data-testid="menu-profile" onSelect={() => { onNav?.(); navigate('/profile'); }}>
              <UserCircle className="mr-2 h-4 w-4 text-teal-icon" /> Profile & business
            </DropdownMenuItem>
            <DropdownMenuItem data-testid="menu-billing" onSelect={() => { onNav?.(); navigate('/billing'); }}>
              <CreditCard className="mr-2 h-4 w-4 text-teal-icon" /> Billing · {data.trialDaysLeft} trial days
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem data-testid="menu-welcome" onSelect={() => { onNav?.(); navigate('/welcome'); }}>
              <DoorOpen className="mr-2 h-4 w-4 text-teal-icon" /> Preview sign-up welcome
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [loc] = useLocation();
  return (
    <div className="min-h-[100dvh] bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-[256px] md:block">
        <SidebarBody />
      </aside>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground md:hidden">
        <button data-testid="button-open-drawer" onClick={() => setOpen(true)} className="-ml-1 rounded p-1.5 text-[#5CE6D8] hover:bg-[#0B3E47]">
          <Menu className="h-5 w-5" />
        </button>
        <Fix8Logo onDark size="sm" />
        <div className="ml-auto">
          <ThemeToggle onDark compact />
        </div>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[272px] border-none p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody onNav={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <main className="md:pl-[256px]">
        <div key={loc} className="mx-auto max-w-[1180px] px-4 py-6 md:px-8 md:py-9">{children}</div>
      </main>
    </div>
  );
}
