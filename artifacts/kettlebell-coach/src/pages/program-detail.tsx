import { useState } from 'react';
import { Link, useParams, useLocation } from 'wouter';
import { ArrowLeft, Copy, Rocket, UserPlus, UserMinus, ArrowRightLeft, Archive, ChevronRight, Info, Pencil, Eye, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore, athletesOnVersion, fullName, isoDaysFromToday } from '@/lib/store';
import type { Athlete, Version } from '@/lib/types';
import { PageHeader, VersionPill, Avatar, EmptyState, fmtDate, weekOfProgram } from '@/components/kit';

// A published version can be assigned to many athletes, each with their own
// start date. Publishing never moves anyone: moving athletes to a newer
// version is a separate, explicit step.

type Dlg = { kind: 'publish' | 'assign' | 'move'; version: Version } | null;

const STATUS_RANK: Record<Version['status'], number> = {
  published: 0,
  draft: 1,
  archived: 2,
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function ProgramDetailPage() {
  const { programId } = useParams<{ programId: string }>();
  const store = useStore();
  const { data } = store;
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [dlg, setDlg] = useState<Dlg>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [start, setStart] = useState(isoDaysFromToday(7 - new Date().getDay() + 1));
  const [justPublished, setJustPublished] = useState<string | null>(null);

  const program = data.programs.find((p) => p.id === programId);
  if (!program) {
    return (
      <EmptyState title="Program not found" body="It may belong to the other prototype workspace." action={<Button asChild variant="outline"><Link href="/programs">Back to programs</Link></Button>} />
    );
  }

  const onProgram = data.athletes.filter((a) => a.status !== 'removed' && a.assignment?.programId === program.id);
  const verOf = (id: string) => program.versions.find((v) => v.id === id);
  const published = [...program.versions].filter((v) => v.status === 'published').sort((a, b) => b.number - a.number);
  const latest = published[0];

  // Versions with athletes first, then published (newest first), drafts, archived.
  const versions = [...program.versions].sort((a, b) => {
    const aUsed = athletesOnVersion(data, a.id).length > 0 ? 0 : 1;
    const bUsed = athletesOnVersion(data, b.id).length > 0 ? 0 : 1;
    if (aUsed !== bUsed) return aUsed - bUsed;
    if (STATUS_RANK[a.status] !== STATUS_RANK[b.status]) return STATUS_RANK[a.status] - STATUS_RANK[b.status];
    return b.number - a.number;
  });

  /** Athletes on this program but on another version than `v`: the ones who could move to it. */
  const movableTo = (v: Version) => onProgram.filter((a) => a.assignment?.versionId !== v.id);
  /** Active athletes not yet on this program. */
  // Accepted athletes (on the seat, or pending activation) can be given a program.
  const assignable = data.athletes.filter((a) => (a.status === 'active' || a.status === 'pending') && a.assignment?.programId !== program.id);

  const open = (kind: 'publish' | 'assign' | 'move', version: Version) => {
    // Moving: preselect everyone who could move. Assigning: start empty.
    setPicked(new Set(kind === 'move' ? movableTo(version).map((a) => a.id) : []));
    setDlg({ kind, version });
  };
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const doPublish = () => {
    if (!dlg) return;
    store.publishVersion(program.id, dlg.version.id);
    setJustPublished(dlg.version.id);
    toast({
      title: `v${dlg.version.number} published`,
      description: onProgram.length ? `${plural(onProgram.length, 'athlete')} stayed on their current version.` : 'Ready to assign athletes.',
    });
    setDlg(null);
  };
  const doAssign = () => {
    if (!dlg || picked.size === 0) return;
    store.assignAthletes([...picked], program.id, dlg.version.id, start);
    toast({ title: `${plural(picked.size, 'athlete')} assigned`, description: `v${dlg.version.number} starting ${fmtDate(start)}` });
    setDlg(null);
  };
  const doMove = () => {
    if (!dlg || picked.size === 0) return;
    store.moveAthletes([...picked], dlg.version.id);
    toast({ title: `${plural(picked.size, 'athlete')} moved to v${dlg.version.number}`, description: 'Start dates kept: each continues from their current week.' });
    setDlg(null);
    setJustPublished(null);
  };
  const doDuplicate = (v: Version) => {
    const nv = store.duplicateVersion(program.id, v.id);
    if (nv) toast({ title: `v${nv.number} draft created`, description: `Copied from v${v.number}. Edit freely: nobody is on it.` });
  };
  const unassign = (a: Athlete) => {
    store.unassignAthlete(a.id);
    toast({ title: `${a.firstName} unassigned`, description: `${a.firstName} has no program now.` });
  };

  const AthleteRow = ({ a }: { a: Athlete }) => (
    <div className="flex flex-wrap items-center gap-2.5 rounded border border-border px-3 py-2 text-sm" data-testid={`row-on-version-${a.id}`}>
      <Avatar first={a.firstName} last={a.lastName} size="sm" />
      <span className="font-medium">{fullName(a)}</span>
      <span className="ml-auto font-mono text-[11px] text-muted-foreground">from {fmtDate(a.assignment!.startDate)} · wk {weekOfProgram(a.assignment!.startDate)}</span>
      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive" data-testid={`button-unassign-${a.id}`} onClick={() => unassign(a)}>
        <UserMinus className="mr-1 h-3.5 w-3.5" /> Unassign
      </Button>
    </div>
  );

  const PickList = ({ athletes, note }: { athletes: Athlete[]; note: (a: Athlete) => string }) => (
    <ul className="max-h-64 divide-y divide-border overflow-auto rounded-md border border-border">
      {athletes.map((a) => {
        const selected = picked.has(a.id);
        return (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => toggle(a.id)}
              data-testid={`check-athlete-${a.id}`}
              className={cn('flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors', selected ? 'bg-selected text-selected-foreground' : 'hover:bg-muted/50')}
            >
              <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border', selected ? 'border-[#04A7C2] bg-[#04A7C2]' : 'border-muted-foreground/50')}>
                {selected && <Check className="h-3 w-3 text-white" />}
              </span>
              <Avatar first={a.firstName} last={a.lastName} size="sm" />
              <span className="flex-1 text-sm font-medium text-foreground">{fullName(a)}</span>
              <span className="font-mono text-[11px] text-muted-foreground">{note(a)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  const behindLatest = latest ? onProgram.filter((a) => a.assignment?.versionId !== latest.id) : [];

  return (
    <>
      <Link href="/programs" className="mb-3 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground" data-testid="link-back-programs">
        <ArrowLeft className="h-3 w-3" /> Programs
      </Link>
      <PageHeader eyebrow={`${program.versions.length} versions`} title={program.name} sub={program.description} />

      {/* Who's on this program, at a glance */}
      <div className="mb-6 flex flex-col gap-3 rounded-lg border border-sidebar-border bg-[#01262C] dark:bg-[#0F181A] px-5 py-4 text-white sm:flex-row sm:items-center card-soft rise" data-testid="card-assigned-athletes">
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#5CE6D8]">Athletes on this program</div>
          {onProgram.length ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <div className="flex -space-x-2">
                {onProgram.slice(0, 6).map((a) => (
                  <Avatar key={a.id} first={a.firstName} last={a.lastName} size="sm" />
                ))}
              </div>
              <span className="text-base font-semibold text-white">{plural(onProgram.length, 'athlete')}</span>
              {behindLatest.length > 0 && latest && (
                <span className="font-mono text-xs text-white/70">· {behindLatest.length} not on v{latest.number}</span>
              )}
            </div>
          ) : (
            <p className="mt-0.5 text-sm text-white/75">Nobody yet. {latest ? 'Assign athletes to a published version.' : 'Publish a version, then assign athletes.'}</p>
          )}
        </div>
        {latest && (
          <Button size="sm" onClick={() => open('assign', latest)} disabled={assignable.length === 0} data-testid="button-assign-top">
            <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign athletes
          </Button>
        )}
      </div>

      {justPublished && (() => {
        const v = verOf(justPublished);
        const waiting = v ? movableTo(v) : [];
        if (!v || waiting.length === 0) return null;
        return (
          <div className="mb-6 flex flex-col gap-3 rounded-lg border border-[#04A7C2]/40 border-l-4 border-l-[#00B8A5] bg-selected p-4 sm:flex-row sm:items-center rise" data-testid="banner-published">
            <Info className="h-5 w-5 shrink-0 text-teal-icon" />
            <div className="flex-1 text-sm">
              <b>v{v.number} is published.</b> {plural(waiting.length, 'athlete is', 'athletes are')} still on older versions: nothing changed for them. Move them only when you're ready.
            </div>
            <Button size="sm" onClick={() => open('move', v)} data-testid="button-banner-move"><ArrowRightLeft className="mr-1.5 h-4 w-4" /> Move athletes to v{v.number}</Button>
          </div>
        );
      })()}

      <ol className="relative space-y-4 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-border">
        {versions.map((v) => {
          const on = athletesOnVersion(data, v.id);
          const newest = v.status === 'published' && latest?.id === v.id;
          const canMoveHere = v.status === 'published' && movableTo(v).length > 0;
          return (
            <li key={v.id} className="relative pl-11 rise" data-testid={`card-version-${v.id}`}>
              <span className={cn('absolute left-0 top-3 flex h-8 w-8 items-center justify-center rounded-full border-2 bg-card font-mono text-xs font-bold', v.status === 'published' ? 'border-[#22C55E] text-[#15803D] dark:text-[#22C55E]' : v.status === 'draft' ? 'border-dashed border-foreground/40' : 'border-border text-muted-foreground')}>
                v{v.number}
              </span>
              <div className={cn('rounded-lg border bg-card card-soft', v.status === 'draft' ? 'border-dashed border-foreground/30' : 'border-card-border', v.status === 'archived' && 'opacity-70')}>
                <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
                  <span className="font-display text-2xl font-bold uppercase">Version {v.number}</span>
                  <VersionPill status={v.status} />
                  {newest && <span className="font-mono text-[10px] uppercase tracking-wider text-[#15803D] dark:text-[#22C55E]">Latest published</span>}
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">{v.publishedAt ? `Published ${fmtDate(v.publishedAt)}` : `Created ${fmtDate(v.createdAt)}`}</span>
                </div>
                <div className="px-4 py-3">
                  <p className="mb-3 text-sm text-muted-foreground">{v.changelog}</p>
                  <div className="mb-3">
                    <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">
                      {on.length ? `On this version · ${on.length}` : 'On this version'}
                    </div>
                    {on.length === 0 ? (
                      <div className="text-xs italic text-muted-foreground">{v.status === 'draft' ? 'Drafts cannot be assigned. Publish first.' : 'Nobody on this version.'}</div>
                    ) : (
                      <div className="space-y-1.5">{on.map((a) => <AthleteRow key={a.id} a={a} />)}</div>
                    )}
                  </div>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {v.weeks.map((w) => (
                      <Link key={w.id} href={`/programs/${program.id}/versions/${v.id}/weeks/${w.id}`} data-testid={`link-week-${w.id}`} className="group flex items-center gap-1 rounded border border-border px-2 py-1 font-mono text-[11px] uppercase tracking-wider hover:border-foreground hover:bg-muted transition-colors">
                        Wk {w.number} <span className="text-muted-foreground">· {w.sessions.length}s</span>
                        <ChevronRight className="h-3 w-3 opacity-0 -ml-1 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                      </Link>
                    ))}
                    {v.weeks.length === 0 && <span className="text-xs text-muted-foreground">No weeks.</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    {v.status === 'draft' && (
                      <>
                        <Button size="sm" onClick={() => open('publish', v)} data-testid={`button-publish-${v.id}`}><Rocket className="mr-1.5 h-3.5 w-3.5" /> Publish</Button>
                        {v.weeks[0] && (
                          <Button size="sm" variant="outline" onClick={() => navigate(`/programs/${program.id}/versions/${v.id}/weeks/${v.weeks[0].id}`)} data-testid={`button-edit-${v.id}`}><Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit weeks</Button>
                        )}
                      </>
                    )}
                    {v.status === 'published' && (
                      <>
                        <Button size="sm" onClick={() => open('assign', v)} disabled={assignable.length === 0} title={assignable.length === 0 ? 'Every active athlete is already on this program.' : undefined} data-testid={`button-assign-${v.id}`}>
                          <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign athletes
                        </Button>
                        {canMoveHere && (
                          <Button size="sm" variant="outline" onClick={() => open('move', v)} data-testid={`button-move-${v.id}`}>
                            <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5" /> Move athletes here
                          </Button>
                        )}
                        {on.length === 0 && (
                          <Button size="sm" variant="ghost" onClick={() => { store.archiveVersion(program.id, v.id); toast({ title: `v${v.number} archived` }); }} data-testid={`button-archive-${v.id}`}><Archive className="mr-1.5 h-3.5 w-3.5" /> Archive</Button>
                        )}
                      </>
                    )}
                    {v.status !== 'draft' && v.weeks[0] && (
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/programs/${program.id}/versions/${v.id}/weeks/${v.weeks[0].id}`)} data-testid={`button-view-${v.id}`}><Eye className="mr-1.5 h-3.5 w-3.5" /> View</Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => doDuplicate(v)} data-testid={`button-duplicate-${v.id}`}><Copy className="mr-1.5 h-3.5 w-3.5" /> Duplicate as draft</Button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <Dialog open={!!dlg} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent className="max-w-lg">
          {dlg?.kind === 'publish' && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl uppercase">Publish v{dlg.version.number}?</DialogTitle>
                <DialogDescription>Publishing locks this version's content and makes it available to assign.</DialogDescription>
              </DialogHeader>
              <div className="rounded-md border border-[#04A7C2]/35 border-l-4 border-l-[#00B8A5] bg-selected p-3 text-sm">
                <b>Nobody moves automatically.</b>{' '}
                {onProgram.length
                  ? `The ${plural(onProgram.length, 'athlete')} on this program stay exactly where they are. You can move any of them to v${dlg.version.number} afterwards, as a separate step.`
                  : 'Nobody is on this program yet. You can assign athletes after publishing.'}
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDlg(null)}>Cancel</Button>
                <Button onClick={doPublish} data-testid="button-confirm-publish"><Rocket className="mr-1.5 h-4 w-4" /> Publish v{dlg.version.number}</Button>
              </DialogFooter>
            </>
          )}

          {dlg?.kind === 'assign' && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl uppercase">Assign athletes to v{dlg.version.number}</DialogTitle>
                <DialogDescription>Pick one or more athletes and the date their Week 1 starts. Each athlete follows one program at a time.</DialogDescription>
              </DialogHeader>
              {assignable.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Every active athlete is already on this program.</div>
              ) : (
                <PickList
                  athletes={assignable}
                  note={(a) => {
                    const cur = a.assignment ? data.programs.find((p) => p.id === a.assignment!.programId) : undefined;
                    return cur ? `switches from ${cur.name.slice(0, 16)}…` : 'no program';
                  }}
                />
              )}
              <div className="space-y-1">
                <Label htmlFor="sd">Start date</Label>
                <Input id="sd" type="date" value={start} onChange={(e) => setStart(e.target.value)} data-testid="input-start-date" />
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDlg(null)}>Cancel</Button>
                <Button disabled={picked.size === 0 || !start} onClick={doAssign} data-testid="button-confirm-assign">
                  Assign {picked.size > 0 ? plural(picked.size, 'athlete') : 'athletes'}
                </Button>
              </DialogFooter>
            </>
          )}

          {dlg?.kind === 'move' && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl uppercase">Move athletes to v{dlg.version.number}?</DialogTitle>
                <DialogDescription>Each athlete keeps their start date and current week; only the content they follow changes.</DialogDescription>
              </DialogHeader>
              <PickList athletes={movableTo(dlg.version)} note={(a) => `on v${verOf(a.assignment!.versionId)?.number ?? '?'} · wk ${weekOfProgram(a.assignment!.startDate)}`} />
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDlg(null)}>Cancel</Button>
                <Button disabled={picked.size === 0} onClick={doMove} data-testid="button-confirm-move">
                  <ArrowRightLeft className="mr-1.5 h-4 w-4" /> Move {picked.size > 0 ? plural(picked.size, 'athlete') : 'athletes'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
