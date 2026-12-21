import { Link } from 'wouter';
import { Check, ArrowRight, AlertTriangle, MailWarning, UserX, FileClock, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useStore, setupProgress, fullName } from '@/lib/store';
import { PLAN, seatHolders } from '@/lib/plan';
import { PageHeader, Panel, Stat, Avatar, EffortPill, VersionPill, daysAgoLabel, weekOfProgram, fmtDate } from '@/components/kit';

export default function HomePage() {
  const { data } = useStore();
  const { steps, done } = setupProgress(data);
  const firstName = data.coach.name.split(' ')[0];
  const list = [
    { key: 'business', title: 'Name your business', body: 'Athletes see this on every invite and program.', href: data.coach.business ? '/profile' : '/welcome', cta: 'Add details' },
    { key: 'invite', title: 'Invite your first athlete', body: `${PLAN.includedAthletes} athletes are included on your plan.`, href: '/athletes', cta: 'Invite athlete' },
    { key: 'program', title: 'Build a program', body: 'Weeks, sessions, blocks and exercises — down to bell weight, cadence and rest.', href: '/programs', cta: 'Create program' },
    { key: 'assign', title: 'Assign it with a start date', body: 'Publish a version, then put an athlete on it.', href: '/programs', cta: 'Assign' },
  ] as const;

  const setup = (
    <Panel title={`Setup · ${done}/4`} action={<span className="font-mono text-[11px] text-muted-foreground">{done === 4 ? 'Complete' : `${4 - done} to go`}</span>}>
      <div className="mb-4 grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn('h-full bg-[#00B8A5] transition-transform duration-700 origin-left', i < done ? 'scale-x-100' : 'scale-x-0')} />
          </div>
        ))}
      </div>
      <ol className="divide-y divide-border stagger">
        {list.map((s, i) => {
          const ok = steps[s.key];
          return (
            <li key={s.key} className="flex items-center gap-4 py-4" data-testid={`step-${s.key}`}>
              <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 font-mono text-sm transition-colors', ok ? 'border-transparent bg-[#22C55E] text-[#01262C]' : 'border-border text-muted-foreground')}>
                {ok ? <Check className="h-4 w-4" /> : String(i + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1">
                <div className={cn('font-display text-xl font-semibold uppercase', ok && 'text-muted-foreground line-through decoration-2 decoration-[#04A7C2]')}>{s.title}</div>
                <div className="text-sm text-muted-foreground">{s.body}</div>
              </div>
              {!ok && (
                <Button asChild size="sm" variant={i === done ? 'default' : 'outline'} data-testid={`button-step-${s.key}`}>
                  <Link href={s.href}>{s.cta}</Link>
                </Button>
              )}
            </li>
          );
        })}
      </ol>
    </Panel>
  );

  if (done < 4) {
    return (
      <>
        <PageHeader eyebrow={`Day one · ${data.trialDaysLeft} trial days left`} title={<>Chalk up, {firstName}.</>} sub="Four steps between you and your first athlete opening a session. Do them in order or don't — we track it either way." />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          {setup}
          <div className="space-y-4">
            <Stat label="Trial" value={`${data.trialDaysLeft} days`} sub="No card needed yet" tone="accent" />
            <Stat label="Seats used" value={`${seatHolders(data.athletes).length}/${PLAN.includedAthletes}`} sub="Included athletes" />
          </div>
        </div>
      </>
    );
  }

  const hard = data.feedback.filter((f) => f.effort === 'Hard').slice(-3).reverse();
  const invited = data.athletes.filter((a) => a.status === 'invited');
  const unassigned = data.athletes.filter((a) => (a.status === 'active' || a.status === 'pending') && !a.assignment);
  const activating = data.athletes.filter((a) => a.status === 'pending' && a.seatActivationAt);
  const drafts = data.programs.flatMap((p) => p.versions.filter((v) => v.status === 'draft').map((v) => ({ p, v })));
  const active = data.athletes.filter((a) => a.status === 'active' && a.assignment);
  const items = [
    ...hard.map((f) => {
      const a = data.athletes.find((x) => x.id === f.athleteId)!;
      return { id: f.id, icon: AlertTriangle, tone: 'text-destructive', title: `${a.firstName} logged a Hard session`, body: `Week ${f.week} · ${f.sessionName} — "${f.note.slice(0, 90)}${f.note.length > 90 ? '…' : ''}"`, href: `/athletes/${a.id}/feedback`, cta: 'Read' };
    }),
    ...invited.map((a) => ({ id: a.id, icon: MailWarning, tone: 'text-[#F5A524]', title: `${fullName(a)} hasn't accepted`, body: `Invite sent ${daysAgoLabel(a.invitedDaysAgo)} to ${a.email}`, href: '/athletes', cta: 'Resend' })),
    ...activating.map((a) => ({ id: a.id + 'p', icon: Timer, tone: 'text-teal-icon', title: `${fullName(a)} moves to your seat on ${fmtDate(a.seatActivationAt!)}`, body: 'They keep their own Athlete Pro until then, so no seat is billed yet.', href: '/athletes', cta: 'View' })),
    ...unassigned.map((a) => ({ id: a.id + 'u', icon: UserX, tone: 'text-teal-icon', title: `${fullName(a)} has no program`, body: 'Accepted your invite, nothing on the calendar.', href: '/programs', cta: 'Assign' })),
    ...drafts.map(({ p, v }) => ({ id: v.id, icon: FileClock, tone: 'text-muted-foreground', title: `${p.name} v${v.number} is still a draft`, body: v.changelog, href: `/programs/${p.id}`, cta: 'Review' })),
  ];

  return (
    <>
      <PageHeader eyebrow={new Date().toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' })} title="Needs attention" sub={`${items.length} things worth your eyes before the next session.`} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 stagger">
        <Stat label="Active athletes" value={data.athletes.filter((a) => a.status === 'active').length} />
        <Stat label="Pending invites" value={invited.length} />
        <Stat label="Hard sessions · 14d" value={data.feedback.filter((f) => f.effort === 'Hard').length} />
        <Stat label="Trial" value={`${data.trialDaysLeft}d`} tone="accent" sub={<Link href="/billing" className="underline">Plan & seats</Link>} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Inbox" dense>
          {items.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">Nothing flagged. Go train.</div>
          ) : (
            <ul className="divide-y divide-border stagger">
              {items.map((it) => (
                <li key={it.id} className="group flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors">
                  <it.icon className={cn('mt-0.5 h-4 w-4 shrink-0', it.tone)} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{it.title}</div>
                    <div className="text-xs text-muted-foreground truncate">{it.body}</div>
                  </div>
                  <Link href={it.href} className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground group-hover:text-foreground" data-testid={`link-attention-${it.id}`}>
                    {it.cta} <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel title="On the bell" dense>
            <ul className="divide-y divide-border">
              {active.map((a) => {
                const p = data.programs.find((x) => x.id === a.assignment!.programId);
                const v = p?.versions.find((x) => x.id === a.assignment!.versionId);
                const last = [...data.feedback].reverse().find((f) => f.athleteId === a.id);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar first={a.firstName} last={a.lastName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium">{fullName(a)}</div>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        Wk {weekOfProgram(a.assignment!.startDate)} · {v && <VersionPill status={v.status} number={v.number} />}
                      </div>
                    </div>
                    {last && <EffortPill effort={last.effort} />}
                  </li>
                );
              })}
            </ul>
          </Panel>
          {setup && (
            <div className="rounded-lg border border-card-border bg-card px-4 py-3 text-xs text-muted-foreground card-soft">
              <Check className="mr-1 inline h-3.5 w-3.5 text-[#22C55E]" /> Setup complete · trial ends {fmtDate(new Date(Date.now() + data.trialDaysLeft * 86400000).toISOString().slice(0, 10))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
