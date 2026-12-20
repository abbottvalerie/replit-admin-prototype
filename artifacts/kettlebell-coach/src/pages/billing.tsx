import { Link } from 'wouter';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { PageHeader, Panel } from '@/components/kit';

const INCLUDED = 5;
const BASE = 29;
const EXTRA = 8;
const TRIAL = 14;

export default function BillingPage() {
  const { data } = useStore();
  const { toast } = useToast();
  const seats = data.athletes.filter((a) => a.status !== 'removed');
  const active = seats.filter((a) => a.status === 'active').length;
  const extra = Math.max(0, seats.length - INCLUDED);
  const total = BASE + extra * EXTRA;
  const left = data.trialDaysLeft;

  return (
    <>
      <PageHeader eyebrow="Plan & seats" title="Billing" sub="Prototype only — no payments are processed." />
      <div className="mb-6 overflow-hidden rounded-md bg-sidebar text-sidebar-foreground rise">
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-sidebar-foreground/60">Free trial</div>
            <div className="font-display text-6xl font-bold uppercase leading-none text-sidebar-accent-foreground" data-testid="text-trial-days">{left} days left</div>
            <p className="mt-1 text-sm text-sidebar-foreground/70">Full access. Add a card before day {TRIAL} to keep your athletes training without a gap.</p>
          </div>
          <Button className="bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => toast({ title: 'Payments are disabled in this prototype' })} data-testid="button-add-card">Add payment method</Button>
        </div>
        <div className="flex h-2">
          {Array.from({ length: TRIAL }).map((_, i) => (
            <div key={i} className={cn('flex-1 border-r border-sidebar', i < TRIAL - left ? 'bg-sidebar-accent' : 'bg-accent')} />
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Panel title="Current plan" action={<span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Coach</span>}>
          <div className="flex items-baseline gap-1">
            <span className="font-display text-6xl font-bold">${BASE}</span>
            <span className="text-muted-foreground">/month after trial</span>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex gap-2"><Check className="h-4 w-4 text-[hsl(152_38%_30%)]" /> {INCLUDED} athletes included</li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-[hsl(152_38%_30%)]" /> Extra athletes at ${EXTRA}/athlete/month</li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-[hsl(152_38%_30%)]" /> Unlimited programs and versions</li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-[hsl(152_38%_30%)]" /> Session feedback and effort logs</li>
          </ul>
        </Panel>

        <Panel title="Seat usage">
          <div className="font-display text-5xl font-bold leading-none" data-testid="text-billing-seats">
            {Math.min(seats.length, INCLUDED)}/{INCLUDED} <span className="text-2xl text-muted-foreground">included athletes</span>
          </div>
          <div className="mt-4 grid grid-cols-5 gap-1.5">
            {Array.from({ length: INCLUDED }).map((_, i) => {
              const a = seats[i];
              return (
                <div key={i} className={cn('flex h-16 flex-col justify-end rounded-sm border p-1.5 transition-colors', a ? (a.status === 'active' ? 'border-transparent bg-foreground text-background' : 'border-transparent bg-accent text-accent-foreground') : 'border-dashed border-foreground/25')}>
                  <span className="truncate font-mono text-[10px] uppercase">{a ? a.firstName : 'open'}</span>
                </div>
              );
            })}
          </div>
          <dl className="mt-4 divide-y divide-border text-sm">
            <div className="flex justify-between py-2"><dt className="text-muted-foreground">Active athletes</dt><dd className="font-mono">{active}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted-foreground">Pending invites (hold a seat)</dt><dd className="font-mono">{seats.length - active}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted-foreground">Extra athletes × ${EXTRA}</dt><dd className="font-mono">{extra} · ${extra * EXTRA}.00</dd></div>
            <div className="flex justify-between py-2 font-semibold"><dt>Estimated after trial</dt><dd className="font-mono">${total}.00/mo</dd></div>
          </dl>
          <Button asChild variant="outline" size="sm" className="mt-3" data-testid="link-manage-athletes"><Link href="/athletes">Manage athletes</Link></Button>
        </Panel>
      </div>
    </>
  );
}
