import { useState } from 'react';
import { Link } from 'wouter';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { PLAN, money, seatHolders, seatSummary } from '@/lib/plan';
import { PageHeader, Panel } from '@/components/kit';

export default function BillingPage() {
  const { data } = useStore();
  const { toast } = useToast();
  const [interval, setBillingInterval] = useState<'monthly' | 'annual'>('monthly');
  const seats = seatSummary(data.athletes);
  const holders = seatHolders(data.athletes);
  const left = data.trialDaysLeft;
  const base = interval === 'monthly' ? PLAN.monthly : PLAN.annual;
  const annualSaving = PLAN.monthly * 12 - PLAN.annual;

  return (
    <>
      <PageHeader eyebrow="Plan & seats" title="Billing" sub="Prototype only: no payments are processed." />
      <div className="mb-6 overflow-hidden rounded-lg border border-sidebar-border bg-[#01262C] dark:bg-[#0F181A] text-white rise card-soft">
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#5CE6D8]">Free trial</div>
            <div className="font-display text-6xl font-bold uppercase leading-none text-white" data-testid="text-trial-days">{left} days left</div>
            <p className="mt-1 text-sm text-white/75">Full access. Add a card before day {PLAN.trialDays} to keep your athletes training without a gap.</p>
          </div>
          <Button onClick={() => toast({ title: 'Payments are disabled in this prototype' })} data-testid="button-add-card">Add payment method</Button>
        </div>
        <div className="flex h-2">
          {Array.from({ length: PLAN.trialDays }).map((_, i) => (
            <div key={i} className={cn('flex-1 border-r border-[#01262C] dark:border-[#0F181A]', i < PLAN.trialDays - left ? 'bg-white/15' : 'bg-[#00B8A5]')} />
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Panel title="Current plan" action={<span className="font-mono text-[11px] uppercase tracking-wider text-teal-ink">{PLAN.name}</span>}>
          <div className="mb-4 inline-flex rounded-md border border-border p-0.5" role="tablist" data-testid="toggle-interval">
            {(['monthly', 'annual'] as const).map((i) => (
              <button
                key={i}
                type="button"
                onClick={() => setBillingInterval(i)}
                className={cn('rounded px-3 py-1 font-mono text-[11px] uppercase tracking-wider', interval === i ? 'bg-selected text-selected-foreground' : 'text-muted-foreground hover:text-foreground')}
                data-testid={`button-interval-${i}`}
              >
                {i === 'monthly' ? 'Monthly' : `Annual · save ${money(annualSaving)}`}
              </button>
            ))}
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-display text-6xl font-bold">{money(base)}</span>
            <span className="text-muted-foreground">/{interval === 'monthly' ? 'month' : 'year'} after trial</span>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex gap-2"><Check className="h-4 w-4 text-[#22C55E]" /> {PLAN.includedAthletes} athletes included</li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-[#22C55E]" /> Extra athletes at {money(PLAN.extraAthleteMonthly)}/athlete/month</li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-[#22C55E]" /> Unlimited programs and versions</li>
            <li className="flex gap-2"><Check className="h-4 w-4 text-[#22C55E]" /> Session feedback and effort logs</li>
          </ul>
        </Panel>

        <Panel title="Seat usage">
          <div className="font-display text-5xl font-bold leading-none" data-testid="text-billing-seats">
            {Math.min(seats.used, seats.included)}/{seats.included} <span className="text-2xl text-muted-foreground">included athletes</span>
          </div>
          <div className="mt-4 grid grid-cols-5 gap-1.5">
            {Array.from({ length: seats.included }).map((_, i) => {
              const a = holders[i];
              return (
                <div key={i} className={cn('flex h-12 flex-col justify-end rounded-sm border p-1.5 transition-colors', a ? 'border-transparent bg-[#02515E] text-white dark:bg-[#0B3E47] dark:text-[#5CE6D8] dark:border-[#04A7C2]/40' : 'border-dashed border-border text-muted-foreground')}>
                  <span className="truncate font-mono text-[10px] uppercase">{a ? a.firstName : 'open'}</span>
                </div>
              );
            })}
          </div>
          <dl className="mt-4 divide-y divide-border text-sm">
            <div className="flex justify-between py-2"><dt className="text-muted-foreground">Active athletes (use a seat)</dt><dd className="font-mono">{seats.used}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted-foreground">Pending activation (seat starts at their renewal date)</dt><dd className="font-mono">{seats.pendingActivation}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted-foreground">Invites not yet accepted (no seat)</dt><dd className="font-mono">{seats.invited}</dd></div>
            <div className="flex justify-between py-2"><dt className="text-muted-foreground">Extra athletes × {money(PLAN.extraAthleteMonthly)}</dt><dd className="font-mono">{seats.extra} · {money(seats.extraMonthly)}/mo</dd></div>
            <div className="flex justify-between py-2 font-semibold">
              <dt>Estimated after trial</dt>
              <dd className="font-mono">
                {money(base)}/{interval === 'monthly' ? 'mo' : 'yr'}{seats.extra > 0 ? ` + ${money(seats.extraMonthly)}/mo` : ''}
              </dd>
            </div>
          </dl>
          <Button asChild variant="outline" size="sm" className="mt-3" data-testid="link-manage-athletes"><Link href="/athletes">Manage athletes</Link></Button>
        </Panel>
      </div>
    </>
  );
}
