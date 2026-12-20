import { useState } from 'react';
import { Link, useParams, useLocation } from 'wouter';
import { ArrowLeft, Copy, Rocket, UserPlus, UserMinus, ArrowRightLeft, Archive, ChevronRight, Info, Pencil, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore, athletesOnVersion, fullName, isoDaysFromToday } from '@/lib/store';
import type { Version } from '@/lib/types';
import { PageHeader, VersionPill, Avatar, EmptyState, fmtDate, weekOfProgram } from '@/components/kit';

type Dlg = { kind: 'publish' | 'assign' | 'move'; version: Version } | null;

const STATUS_RANK: Record<Version['status'], number> = {
  published: 0,
  draft: 1,
  archived: 2,
};

export default function ProgramDetailPage() {
  const { programId } = useParams<{ programId: string }>();
  const store = useStore();
  const { data } = store;
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [dlg, setDlg] = useState<Dlg>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [start, setStart] = useState(isoDaysFromToday(7 - new Date().getDay() + 1));
  const [justPublished, setJustPublished] = useState<string | null>(null);

  const program = data.programs.find((p) => p.id === programId);
  if (!program) {
    return (
      <EmptyState title="Program not found" body="It may belong to the other prototype workspace." action={<Button asChild variant="outline"><Link href="/programs">Back to programs</Link></Button>} />
    );
  }

  const assignedAthlete = data.athletes.find((a) => a.status !== 'removed' && a.assignment?.programId === program.id) ?? null;
  const assignedVersionId = assignedAthlete?.assignment?.versionId ?? null;

  // Active version always at the top: assigned version first, then published (newest first), then drafts (newest first), then archived (newest first)
  const versions = [...program.versions].sort((a, b) => {
    const aAssigned = a.id === assignedVersionId ? 0 : 1;
    const bAssigned = b.id === assignedVersionId ? 0 : 1;
    if (aAssigned !== bAssigned) return aAssigned - bAssigned;
    if (STATUS_RANK[a.status] !== STATUS_RANK[b.status]) return STATUS_RANK[a.status] - STATUS_RANK[b.status];
    return b.number - a.number;
  });

  const published = [...program.versions].filter((v) => v.status === 'published').sort((a, b) => b.number - a.number);
  const verOf = (id: string) => program.versions.find((v) => v.id === id);
  const assignedVersion = assignedVersionId ? verOf(assignedVersionId) : null;

  const open = (kind: 'publish' | 'assign' | 'move', version: Version) => {
    setPickedId(kind === 'move' && assignedAthlete ? assignedAthlete.id : null);
    setDlg({ kind, version });
  };

  const assignable = data.athletes.filter((a) => a.status === 'active' && a.assignment?.programId !== program.id);
  const canMoveTo = (v: Version) => !!assignedAthlete && assignedAthlete.assignment?.versionId !== v.id;

  const doPublish = () => {
    if (!dlg) return;
    store.publishVersion(program.id, dlg.version.id);
    setJustPublished(dlg.version.id);
    toast({ title: `v${dlg.version.number} published`, description: assignedAthlete ? `${assignedAthlete.firstName} stayed on their current version.` : 'Available to assign an athlete.' });
    setDlg(null);
  };
  const doAssign = () => {
    if (!dlg || !pickedId) return;
    const athlete = data.athletes.find((a) => a.id === pickedId);
    store.assignAthletes([pickedId], program.id, dlg.version.id, start);
    toast({ title: `${athlete?.firstName ?? 'Athlete'} assigned`, description: `v${dlg.version.number} starting ${fmtDate(start)}` });
    setDlg(null);
  };
  const doMove = () => {
    if (!dlg || !assignedAthlete) return;
    store.moveAthletes([assignedAthlete.id], dlg.version.id);
    toast({ title: `${assignedAthlete.firstName} moved to v${dlg.version.number}`, description: 'Start date kept — they continue from their current week.' });
    setDlg(null);
    setJustPublished(null);
  };
  const doDuplicate = (v: Version) => {
    const nv = store.duplicateVersion(program.id, v.id);
    if (nv) toast({ title: `v${nv.number} draft created`, description: `Copied from v${v.number}. Edit freely — nobody is on it.` });
  };

  return (
    <>
      <Link href="/programs" className="mb-3 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground" data-testid="link-back-programs">
        <ArrowLeft className="h-3 w-3" /> Programs
      </Link>
      <PageHeader
        eyebrow={`${program.versions.length} versions`}
        title={program.name}
        sub={program.description}
      />

      {/* Assigned athlete bar at the top */}
      <div className="mb-6 flex flex-col gap-3 rounded-lg border border-sidebar-border bg-[#01262C] dark:bg-[#0F181A] px-5 py-4 text-white sm:flex-row sm:items-center card-soft rise" data-testid="card-assigned-athlete">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {assignedAthlete ? (
            <>
              <Avatar first={assignedAthlete.firstName} last={assignedAthlete.lastName} size="md" />
              <div className="min-w-0">
                <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#5CE6D8]">Assigned athlete</div>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <span className="text-base font-semibold text-white">{fullName(assignedAthlete)}</span>
                  {assignedVersion && (
                    <span className="rounded bg-[#0B3E47] ring-1 ring-[#04A7C2]/40 px-1.5 py-0.5 font-mono text-[11px] text-[#5CE6D8]">
                      v{assignedVersion.number}
                    </span>
                  )}
                  <span className="font-mono text-xs text-white/70">
                    from {fmtDate(assignedAthlete.assignment!.startDate)} · wk {weekOfProgram(assignedAthlete.assignment!.startDate)}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div>
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#5CE6D8]">Assigned athlete</div>
              <p className="mt-0.5 text-sm text-white/75">No athlete assigned to this program yet.</p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {assignedAthlete ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-white/80 hover:bg-white/10 hover:text-white"
              data-testid={`button-unassign-top-${assignedAthlete.id}`}
              onClick={() => {
                store.unassignAthlete(assignedAthlete.id);
                toast({ title: `${assignedAthlete.firstName} unassigned`, description: 'Program is now open for another athlete.' });
              }}
            >
              <UserMinus className="mr-1.5 h-3.5 w-3.5" /> Unassign
            </Button>
          ) : published[0] ? (
            <Button size="sm" onClick={() => open('assign', published[0])} data-testid="button-assign-top">
              <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign athlete
            </Button>
          ) : null}
        </div>
      </div>

      {justPublished && (() => {
        const v = verOf(justPublished);
        if (!v || !assignedAthlete || assignedAthlete.assignment?.versionId === v.id) return null;
        const currentV = verOf(assignedAthlete.assignment!.versionId);
        return (
          <div className="mb-6 flex flex-col gap-3 rounded-lg border border-[#04A7C2]/40 border-l-4 border-l-[#00B8A5] bg-selected p-4 sm:flex-row sm:items-center rise" data-testid="banner-published">
            <Info className="h-5 w-5 shrink-0 text-teal-icon" />
            <div className="flex-1 text-sm">
              <b>v{v.number} is published.</b> {assignedAthlete.firstName} is still on v{currentV?.number} — nothing changed for them. Move them only when you're ready.
            </div>
            <Button size="sm" onClick={() => open('move', v)} data-testid="button-banner-move"><ArrowRightLeft className="mr-1.5 h-4 w-4" /> Move {assignedAthlete.firstName} to v{v.number}</Button>
          </div>
        );
      })()}

      <ol className="relative space-y-4 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-border">
        {versions.map((v) => {
          const on = athletesOnVersion(data, v.id).slice(0, 1);
          const isActive = v.id === assignedVersionId || (!assignedVersionId && v.status === 'published' && published[0]?.id === v.id);
          const newerPublished = v.status === 'published' && published[0]?.id === v.id;
          return (
            <li key={v.id} className="relative pl-11 rise" data-testid={`card-version-${v.id}`}>
              <span className={cn('absolute left-0 top-3 flex h-8 w-8 items-center justify-center rounded-full border-2 bg-card font-mono text-xs font-bold', v.status === 'published' ? 'border-[#22C55E] text-[#15803D] dark:text-[#22C55E]' : v.status === 'draft' ? 'border-dashed border-foreground/40' : 'border-border text-muted-foreground')}>
                v{v.number}
              </span>
              <div className={cn('rounded-lg border bg-card card-soft', v.status === 'draft' ? 'border-dashed border-foreground/30' : 'border-card-border', v.status === 'archived' && 'opacity-70')}>
                <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
                  <span className="font-display text-2xl font-bold uppercase">Version {v.number}</span>
                  <VersionPill status={v.status} />
                  {isActive && <span className="rounded-sm bg-selected px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-selected-foreground">Active</span>}
                  {newerPublished && !isActive && <span className="font-mono text-[10px] uppercase tracking-wider text-[#15803D] dark:text-[#22C55E]">Latest published</span>}
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">{v.publishedAt ? `Published ${fmtDate(v.publishedAt)}` : `Created ${fmtDate(v.createdAt)}`}</span>
                </div>
                <div className="px-4 py-3">
                  <p className="mb-3 text-sm text-muted-foreground">{v.changelog}</p>
                  <div className="mb-3">
                    <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">Assigned athlete</div>
                    {on.length === 0 ? (
                      <div className="text-xs italic text-muted-foreground">{v.status === 'draft' ? 'Drafts cannot be assigned. Publish first.' : 'No athlete on this version.'}</div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2.5 rounded border border-border px-3 py-2 text-sm" data-testid={`row-on-version-${on[0].id}`}>
                        <Avatar first={on[0].firstName} last={on[0].lastName} size="sm" />
                        <span className="font-medium">{fullName(on[0])}</span>
                        <span className="ml-auto font-mono text-[11px] text-muted-foreground">from {fmtDate(on[0].assignment!.startDate)} · wk {weekOfProgram(on[0].assignment!.startDate)}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                          data-testid={`button-unassign-${on[0].id}`}
                          onClick={() => {
                            store.unassignAthlete(on[0].id);
                            toast({ title: `${on[0].firstName} unassigned`, description: 'Program is now open for another athlete.' });
                          }}
                        >
                          <UserMinus className="mr-1 h-3.5 w-3.5" /> Unassign
                        </Button>
                      </div>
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
                        <Button
                          size="sm"
                          onClick={() => open('assign', v)}
                          disabled={!!assignedAthlete}
                          title={assignedAthlete ? `Only one athlete can be assigned per program — unassign ${assignedAthlete.firstName} first.` : undefined}
                          data-testid={`button-assign-${v.id}`}
                        >
                          <UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign athlete
                        </Button>
                        {canMoveTo(v) && (
                          <Button size="sm" variant="outline" onClick={() => open('move', v)} data-testid={`button-move-${v.id}`}>
                            <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5" /> Move {assignedAthlete?.firstName} here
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
                {assignedAthlete ? (
                  <>
                    {assignedAthlete.firstName} (currently on v{verOf(assignedAthlete.assignment!.versionId)?.number}) will stay exactly where they are. You can move them to v{dlg.version.number} afterwards as a separate step.
                  </>
                ) : (
                  'No athlete is assigned to this program yet — you can assign one after publishing.'
                )}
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
                <DialogTitle className="font-display text-3xl uppercase">Assign athlete to v{dlg.version.number}</DialogTitle>
                <DialogDescription>Pick one athlete and the date their Week 1 starts.</DialogDescription>
              </DialogHeader>
              {assignable.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  No active athletes available to assign.
                </div>
              ) : (
                <ul className="max-h-64 divide-y divide-border overflow-auto rounded-md border border-border">
                  {assignable.map((a) => {
                    const cur = a.assignment ? data.programs.find((p) => p.id === a.assignment!.programId) : undefined;
                    const curV = cur?.versions.find((v) => v.id === a.assignment!.versionId);
                    const selected = pickedId === a.id;
                    return (
                      <li key={a.id}>
                        <button
                          type="button"
                          onClick={() => setPickedId(a.id)}
                          data-testid={`radio-athlete-${a.id}`}
                          className={cn(
                            'flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors',
                            selected ? 'bg-selected text-selected-foreground' : 'hover:bg-muted/50',
                          )}
                        >
                          <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded-full border', selected ? 'border-[#04A7C2] bg-[#04A7C2]' : 'border-muted-foreground/50')}>
                            {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                          </span>
                          <Avatar first={a.firstName} last={a.lastName} size="sm" />
                          <span className="flex-1 text-sm font-medium text-foreground">{fullName(a)}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {curV ? `on ${cur!.name.slice(0, 14)}…` : 'unassigned'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="space-y-1">
                <Label htmlFor="sd">Start date</Label>
                <Input id="sd" type="date" value={start} onChange={(e) => setStart(e.target.value)} data-testid="input-start-date" />
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDlg(null)}>Cancel</Button>
                <Button disabled={!pickedId || !start} onClick={doAssign} data-testid="button-confirm-pick">
                  Assign athlete
                </Button>
              </DialogFooter>
            </>
          )}

          {dlg?.kind === 'move' && assignedAthlete && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl uppercase">Move {assignedAthlete.firstName} to v{dlg.version.number}?</DialogTitle>
                <DialogDescription>
                  {fullName(assignedAthlete)} will switch from v{verOf(assignedAthlete.assignment!.versionId)?.number} to v{dlg.version.number} and keep their start date ({fmtDate(assignedAthlete.assignment!.startDate)}) and current week.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDlg(null)}>Cancel</Button>
                <Button onClick={doMove} data-testid="button-confirm-pick">
                  <ArrowRightLeft className="mr-1.5 h-4 w-4" /> Move {assignedAthlete.firstName} to v{dlg.version.number}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
