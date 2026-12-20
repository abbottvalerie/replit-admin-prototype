import { useParams, Link } from 'wouter';
import { Check, MailX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore, fullName } from '@/lib/store';
import { BellMark, Fix8Logo, StandaloneBar, daysAgoLabel } from '@/components/kit';

export default function InvitePage() {
  const { athleteId } = useParams<{ athleteId?: string }>();
  const { data, acceptInvite } = useStore();
  const athlete = athleteId ? data.athletes.find((a) => a.id === athleteId) : data.athletes.find((a) => a.status === 'invited');
  const business = data.coach.business || 'Your coach';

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
  } else if (athlete.status === 'active') {
    body = (
      <div className="text-center rise">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#22C55E] text-[#01262C]"><Check className="h-8 w-8" /></span>
        <h1 className="mt-6 font-display text-5xl font-bold uppercase leading-none">You're in, {athlete.firstName}.</h1>
        <p className="mx-auto mt-3 max-w-sm text-muted-foreground">{data.coach.name} at {business} will assign your first program. You'll get an email when Week 1 is ready.</p>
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
      <div className="rise">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Invitation · sent {daysAgoLabel(athlete.invitedDaysAgo)}</div>
        <h1 className="mt-3 font-display text-5xl font-bold uppercase leading-[0.9] sm:text-6xl">
          {athlete.firstName}, {data.coach.name.split(' ')[0]} wants you on the platform.
        </h1>
        <div className="mt-8 flex items-center gap-4 rounded-lg border border-card-border bg-card p-4 card-soft">
          <span className="flex h-12 w-12 items-center justify-center rounded-md bg-[#01262C]"><BellMark className="h-7 w-7" variant="light" /></span>
          <div>
            <div className="font-display text-xl font-semibold uppercase">{business}</div>
            <div className="text-sm text-muted-foreground">Coached by {data.coach.name}{data.coach.location && ` · ${data.coach.location}`}</div>
          </div>
        </div>
        <ul className="mt-6 space-y-2 text-sm">
          {['Your weekly sessions — sets, bell weights, cadence and rest', 'Log effort (Easy / Moderate / Hard) and a note after each session', 'Your coach sees every log and adjusts'].map((t) => (
            <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />{t}</li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button size="lg" className="h-12 px-8 text-base" onClick={() => acceptInvite(athlete.id)} data-testid="button-accept-invite">Accept invite</Button>
          <span className="text-xs text-muted-foreground">Joining as {fullName(athlete)} · {athlete.email}</span>
        </div>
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
