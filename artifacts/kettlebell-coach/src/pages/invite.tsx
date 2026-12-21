import { useState } from 'react';
import { useParams, Link } from 'wouter';
import { Check, MailX, Info, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useStore, fullName, isoDaysFromToday, OWN_PRO_RENEWAL_DAYS } from '@/lib/store';
import { BellMark, Fix8Logo, StandaloneBar, daysAgoLabel, fmtDate } from '@/components/kit';

// What the athlete already pays for decides what accepting does (spec 07-coaching):
// nothing → on the coach's seat at once; their own Athlete Pro → pending until
// it renews (set not to renew); billing that can't be verified → refused.
type Billing = 'none' | 'ownPro' | 'unclear';
const BILLING_OPTIONS: { value: Billing; label: string }[] = [
  { value: 'none', label: 'No subscription' },
  { value: 'ownPro', label: 'Pays for Athlete Pro' },
  { value: 'unclear', label: 'Billing unclear' },
];

export default function InvitePage() {
  const { athleteId } = useParams<{ athleteId?: string }>();
  const { data, acceptInvite } = useStore();
  const [billing, setBilling] = useState<Billing>('none');
  const athlete = athleteId ? data.athletes.find((a) => a.id === athleteId) : data.athletes.find((a) => a.status === 'invited');
  const business = data.coach.business || 'Your coach';
  const coachFirst = data.coach.name.split(' ')[0];
  const renewal = fmtDate(isoDaysFromToday(OWN_PRO_RENEWAL_DAYS));

  let body;
  if (!athlete) {
    body = (
      <div className="text-center rise">
        <MailX className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-4xl font-bold uppercase">No invite to preview</h1>
        <p className="mx-auto mt-2 max-w-sm text-muted-foreground">Invite an athlete from the roster, then come back here to see what they see.</p>
        <Button asChild className="mt-6" data-testid="link-go-athletes"><Link href="/athletes">Go to Athletes</Link></Button>
      </div>
    );
  } else if (athlete.status === 'active' || athlete.status === 'pending') {
    body = (
      <div className="text-center rise">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22C55E] text-[#01262C]"><Check className="h-8 w-8" /></span>
        <h1 className="mt-6 font-display text-5xl font-bold uppercase leading-none">You're in, {athlete.firstName}.</h1>
        {athlete.status === 'pending' && athlete.seatActivationAt ? (
          <p className="mx-auto mt-3 max-w-sm text-muted-foreground" data-testid="text-pending-explainer">
            You keep your own Athlete Pro until {fmtDate(athlete.seatActivationAt)}. It won't renew: from then, {business} covers you. You're never charged twice.
          </p>
        ) : (
          <p className="mx-auto mt-3 max-w-sm text-muted-foreground">{data.coach.name} at {business} covers your Athlete Pro from today.</p>
        )}
        <p className="mx-auto mt-2 max-w-sm text-muted-foreground">{coachFirst} will assign your first program. You'll get an email when Week 1 is ready.</p>
        <Button asChild variant="outline" className="mt-8" data-testid="link-coach-view"><Link href="/athletes">See coach view</Link></Button>
      </div>
    );
  } else if (athlete.status === 'removed') {
    body = (
      <div className="text-center rise">
        <MailX className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-4xl font-bold uppercase">This invite has expired</h1>
        <p className="mx-auto mt-2 max-w-sm text-muted-foreground">Ask {data.coach.name} to send a new one.</p>
      </div>
    );
  } else {
    body = (
      <div className="w-full rise">
        <div className="mb-6 rounded-md border border-dashed border-border p-3" data-testid="panel-billing-scenario">
          <div className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">Prototype · what this athlete already pays for</div>
          <div className="flex flex-wrap gap-1.5">
            {BILLING_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => setBilling(o.value)}
                className={cn('rounded px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider', billing === o.value ? 'bg-selected text-selected-foreground font-semibold' : 'text-muted-foreground hover:bg-muted')}
                data-testid={`button-billing-${o.value}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Invitation · sent {daysAgoLabel(athlete.invitedDaysAgo)}</div>
        <h1 className="mt-3 font-display text-5xl font-bold uppercase leading-[0.9] sm:text-6xl">
          {athlete.firstName}, {coachFirst} wants you on the platform.
        </h1>
        <div className="mt-8 flex items-center gap-4 rounded-lg border border-card-border bg-card p-4 card-soft">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#01262C]"><BellMark className="h-7 w-7" variant="light" /></span>
          <div className="min-w-0">
            <div className="font-display text-xl font-semibold uppercase">{business}</div>
            <div className="text-sm text-muted-foreground">Coached by {data.coach.name}{data.coach.location && ` · ${data.coach.location}`}</div>
            {data.coach.certifications.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {data.coach.certifications.map((c) => (
                  <span key={c} className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">{c}</span>
                ))}
              </div>
            )}
          </div>
        </div>
        <ul className="mt-6 space-y-2 text-sm">
          {['Your weekly sessions — sets, bell weights, cadence and rest', 'Log effort (Easy / Moderate / Hard) and a note after each session', 'Your coach sees every log and adjusts'].map((t) => (
            <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />{t}</li>
          ))}
        </ul>

        {billing === 'ownPro' && (
          <div className="mt-6 flex gap-3 rounded-md border border-[#04A7C2]/40 border-l-4 border-l-[#00B8A5] bg-selected p-3 text-sm" data-testid="notice-own-pro">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-icon" />
            <span>
              <b>You already pay for Athlete Pro.</b> You keep it until it renews on {renewal}. We'll stop it renewing, and {business} covers you from then. You're never charged twice.
            </span>
          </div>
        )}
        {billing === 'unclear' && (
          <div className="mt-6 flex gap-3 rounded-md border border-[#F5A524]/50 border-l-4 border-l-[#F5A524] bg-[#F5A524]/10 p-3 text-sm" data-testid="notice-billing-unclear">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5B00] dark:text-[#F5A524]" />
            <span>
              <b>We can't link you to {coachFirst} yet.</b> We couldn't confirm your current subscription, so nothing has changed. Contact support and we'll sort it out, then accept again.
            </span>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            size="lg"
            className="h-12 px-8 text-base"
            disabled={billing === 'unclear'}
            onClick={() => acceptInvite(athlete.id, billing === 'ownPro' ? 'ownPro' : 'none')}
            data-testid="button-accept-invite"
          >
            Accept invite
          </Button>
          <span className="text-xs text-muted-foreground">Joining as {fullName(athlete)} · {athlete.email}</span>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">If another coach currently covers you, accepting ends that.</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <div className="h-1.5 bg-gradient-to-r from-[#01262C] via-[#04A7C2] to-[#00B8A5]" />
      <div className="mx-auto w-full max-w-xl px-6 pt-8">
        <Fix8Logo size="md" />
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-1 items-center px-6 py-10 pb-28">{body}</div>
      <StandaloneBar />
    </div>
  );
}
