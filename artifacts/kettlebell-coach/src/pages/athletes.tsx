import { useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { Send, RotateCw, Trash2, Eye, MessageSquareText, UserPlus, Undo2, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore, fullName } from '@/lib/store';
import { ATHLETE_STATUS_LABEL } from '@/lib/types';
import type { Athlete } from '@/lib/types';
import { PageHeader, Panel, Avatar, AthletePill, VersionPill, EmptyState, daysAgoLabel, fmtDate } from '@/components/kit';
import { PLAN, money, seatHolders } from '@/lib/plan';

const INCLUDED = PLAN.includedAthletes;
const EXTRA = money(PLAN.extraAthleteMonthly);

export default function AthletesPage() {
  const { data, inviteAthlete, resendInvite, removeAthlete, restoreAthlete, activateSeat } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '' });
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'pending' | 'invited' | 'removed'>('all');
  const [confirm, setConfirm] = useState<Athlete | null>(null);

  // Accepted athletes use a seat; pending invites don't until they accept.
  const counted = seatHolders(data.athletes);
  const pending = data.athletes.filter((a) => a.status === 'invited');
  const activating = data.athletes.filter((a) => a.status === 'pending');
  const used = counted.length;
  const rows = data.athletes.filter((a) => (filter === 'all' ? a.status !== 'removed' : a.status === filter));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) return setErr('First and last name, please.');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setErr('That email does not look right.');
    if (data.athletes.some((a) => a.email.toLowerCase() === form.email.toLowerCase() && a.status !== 'removed')) return setErr('That athlete is already on your roster.');
    const a = inviteAthlete({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim() });
    setForm({ firstName: '', lastName: '', email: '' });
    setErr(null);
    toast({
      title: `Invite sent to ${a.firstName}`,
      description:
        used + 1 > INCLUDED
          ? `Once they accept they'll be athlete ${used + 1}: an extra seat at ${EXTRA}/month.`
          : `They'll use a seat once they accept (${used + 1} of ${INCLUDED} included).`,
    });
  };

  const programLabel = (a: Athlete) => {
    if (!a.assignment) return null;
    const p = data.programs.find((x) => x.id === a.assignment!.programId);
    const v = p?.versions.find((x) => x.id === a.assignment!.versionId);
    return { p, v };
  };

  return (
    <>
      <PageHeader eyebrow="Roster" title="Athletes">
        <Button asChild variant="outline" size="sm" data-testid="link-all-feedback">
          <Link href="/feedback"><MessageSquareText className="mr-1.5 h-4 w-4" /> All feedback</Link>
        </Button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4 min-w-0">
          <div className="rounded-lg border border-card-border bg-card p-4 card-soft" data-testid="panel-seats">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">Seats</div>
                <div className="font-display text-4xl font-bold leading-none" data-testid="text-seats-used">
                  {used} <span className="text-muted-foreground text-2xl">of {INCLUDED} used</span>
                </div>
              </div>
              <div className="flex gap-4 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                <span>{data.athletes.filter((a) => a.status === 'active').length} active</span>
                <span>{activating.length} pending</span>
                <span>{data.athletes.filter((a) => a.status === 'invited').length} invited</span>
                <span>{data.athletes.filter((a) => a.status === 'removed').length} removed</span>
              </div>
            </div>
            <div className="mt-3 flex gap-1">
              {Array.from({ length: Math.max(INCLUDED, used) }).map((_, i) => {
                const a = counted[i];
                return (
                  <div key={i} className={cn('h-2.5 flex-1 rounded-sm transition-colors duration-500', a ? 'bg-[#00B8A5]' : 'bg-muted', i >= INCLUDED && 'ring-1 ring-destructive ring-offset-1')} title={a ? fullName(a) : 'Open seat'} />
                );
              })}
            </div>
            {pending.length > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                {pending.length} pending invite{pending.length === 1 ? '' : 's'}: no seat used until they accept.
              </p>
            )}
            {activating.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                {activating.length} pending activation: they move onto your seat at their own renewal date.
              </p>
            )}
            {used > INCLUDED && <p className="mt-2 text-xs text-destructive">{used - INCLUDED} extra athlete(s) at {EXTRA}/athlete/month after trial.</p>}
          </div>

          {data.athletes.length === 0 ? (
            <EmptyState
              icon={<UserPlus className="h-6 w-6" />}
              title="No athletes yet"
              body="Your roster is an empty platform. Invite your first lifter with the form — they'll get an email with your business name and a one-click accept."
            />
          ) : (
            <Panel dense>
              <div className="flex gap-1 border-b border-border px-2 py-1.5">
                {(['all', 'active', 'pending', 'invited', 'removed'] as const).map((f) => (
                  <button key={f} data-testid={`filter-${f}`} onClick={() => setFilter(f)} className={cn('rounded px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors', filter === f ? 'bg-selected text-selected-foreground font-semibold' : 'text-muted-foreground hover:bg-muted')}>
                    {f === 'all' ? 'All' : ATHLETE_STATUS_LABEL[f]}
                  </button>
                ))}
              </div>
              {rows.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-muted-foreground">Nobody in this view.</div>
              ) : (
                <ul className="divide-y divide-border">
                  {rows.map((a) => {
                    const pl = programLabel(a);
                    return (
                      <li key={a.id} className={cn('flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center rise', a.status === 'removed' && 'opacity-60')} data-testid={`row-athlete-${a.id}`}>
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Avatar first={a.firstName} last={a.lastName} muted={a.status !== 'active' && a.status !== 'pending'} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{fullName(a)}</span>
                              <AthletePill status={a.status} />
                            </div>
                            <div className="truncate text-xs text-muted-foreground">
                              {a.email}
                              {a.status === 'invited' && <> · {a.resent ? 'resent' : 'sent'} {daysAgoLabel(a.invitedDaysAgo)}</>}
                              {a.status === 'pending' && a.seatActivationAt && <> · own Pro until {fmtDate(a.seatActivationAt)}, then your seat</>}
                            </div>
                          </div>
                        </div>
                        <div className="min-w-0 text-xs sm:w-56">
                          {pl?.p && pl.v ? (
                            <Link href={`/programs/${pl.p.id}`} className="block hover:underline">
                              <span className="block truncate font-medium">{pl.p.name}</span>
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <VersionPill status={pl.v.status} number={pl.v.number} /> from {fmtDate(a.assignment!.startDate)}
                              </span>
                            </Link>
                          ) : (
                            <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{a.status === 'active' || a.status === 'pending' ? 'No program' : '—'}</span>
                          )}
                        </div>
                        <div className="flex gap-1">
                          {a.status === 'pending' && (
                            <Button size="sm" variant="ghost" title="Prototype only: pretend their renewal date has passed" data-testid={`button-activate-${a.id}`} onClick={() => { activateSeat(a.id); toast({ title: `${a.firstName} is now on your seat`, description: 'Their own Athlete Pro ended at renewal.' }); }}>
                              <Timer className="mr-1 h-3.5 w-3.5" /> Activate now
                            </Button>
                          )}
                          {(a.status === 'active' || a.status === 'pending') && (
                            <Button asChild size="sm" variant="ghost" data-testid={`link-feedback-${a.id}`}>
                              <Link href={`/athletes/${a.id}/feedback`}><MessageSquareText className="mr-1 h-3.5 w-3.5" /> Feedback</Link>
                            </Button>
                          )}
                          {a.status === 'invited' && (
                            <>
                              <Button size="sm" variant="ghost" data-testid={`button-resend-${a.id}`} onClick={() => { resendInvite(a.id); toast({ title: `Invite resent to ${a.firstName}`, description: a.email }); }}>
                                <RotateCw className="mr-1 h-3.5 w-3.5" /> Resend
                              </Button>
                              <Button asChild size="sm" variant="ghost" data-testid={`link-preview-invite-${a.id}`}>
                                <Link href={`/invite/${a.id}`}><Eye className="mr-1 h-3.5 w-3.5" /> Preview</Link>
                              </Button>
                            </>
                          )}
                          {a.status === 'removed' ? (
                            <Button size="sm" variant="ghost" data-testid={`button-restore-${a.id}`} onClick={() => { restoreAthlete(a.id); toast({ title: `${a.firstName} re-invited` }); }}>
                              <Undo2 className="mr-1 h-3.5 w-3.5" /> Re-invite
                            </Button>
                          ) : (
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" data-testid={`button-remove-${a.id}`} onClick={() => setConfirm(a)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          )}
        </div>

        <Panel title="Invite athlete" className="h-fit lg:sticky lg:top-6">
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="fn" className="text-xs">First name</Label>
                <Input id="fn" data-testid="input-first-name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="Niamh" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ln" className="text-xs">Last name</Label>
                <Input id="ln" data-testid="input-last-name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Byrne" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="em" className="text-xs">Email</Label>
              <Input id="em" type="email" data-testid="input-email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="niamh@byrne.ie" />
            </div>
            {err && <p className="text-xs text-destructive" data-testid="text-invite-error">{err}</p>}
            <Button type="submit" className="w-full" data-testid="button-send-invite">
              <Send className="mr-1.5 h-4 w-4" /> Send invite
            </Button>
            <p className="text-[11px] text-muted-foreground">
              {used < INCLUDED ? `${INCLUDED - used} included seat${INCLUDED - used === 1 ? '' : 's'} left.` : `Included seats full: extras are ${EXTRA}/athlete/month.`} An athlete uses a seat once they accept.
            </p>
          </form>
        </Panel>
      </div>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl uppercase">Remove {confirm?.firstName}?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.status === 'invited'
                ? 'The invite will stop working.'
                : confirm?.status === 'pending'
                  ? `They lose their program. Their own Athlete Pro was already set to end on ${confirm.seatActivationAt ? fmtDate(confirm.seatActivationAt) : 'their renewal date'}: they keep it until then. We'll let them know it won't renew, so they can choose to turn renewal back on.`
                  : 'They lose access to their program and their seat frees up.'}{' '}
              Past feedback stays in your logs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-remove">Keep</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-remove"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (confirm) { removeAthlete(confirm.id); toast({ title: `${confirm.firstName} removed`, description: 'Seat released.' }); } setConfirm(null); }}
            >
              Remove athlete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
