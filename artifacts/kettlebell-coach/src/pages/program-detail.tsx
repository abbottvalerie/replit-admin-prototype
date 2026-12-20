import { useState } from 'react';
import { Link, useParams, useLocation } from 'wouter';
import { ArrowLeft, Copy, Rocket, UserPlus, ArrowRightLeft, Archive, ChevronRight, Info, Pencil, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore, athletesOnVersion, fullName, isoDaysFromToday } from '@/lib/store';
import type { Version } from '@/lib/types';
import { PageHeader, VersionPill, Avatar, EmptyState, fmtDate, weekOfProgram } from '@/components/kit';

type Dlg = { kind: 'publish' | 'assign' | 'move'; version: Version } | null;

export default function ProgramDetailPage() {
  const { programId } = useParams<{ programId: string }>();
  const store = useStore();
  const { data } = store;
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [dlg, setDlg] = useState<Dlg>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [start, setStart] = useState(isoDaysFromToday(7 - new Date().getDay() + 1));
  const [justPublished, setJustPublished] = useState<string | null>(null);

  const program = data.programs.find((p) => p.id === programId);
  if (!program) {
    return (
      <EmptyState title="Program not found" body="It may belong to the other prototype workspace." action={<Button asChild variant="outline"><Link href="/programs">Back to programs</Link></Button>} />
    );
  }
  const versions = [...program.versions].sort((a, b) => b.number - a.number);
  const published = versions.filter((v) => v.status === 'published');
  const onProgram = data.athletes.filter((a) => a.status !== 'removed' && a.assignment?.programId === program.id);

  const open = (kind: 'publish' | 'assign' | 'move', version: Version) => {
    setPicked([]);
    setDlg({ kind, version });
  };

  const assignable = data.athletes.filter((a) => a.status === 'active' && a.assignment?.programId !== program.id);
  const movable = (v: Version) => onProgram.filter((a) => a.assignment!.versionId !== v.id);
  const verOf = (id: string) => program.versions.find((v) => v.id === id);

  const doPublish = () => {
    if (!dlg) return;
    store.publishVersion(program.id, dlg.version.id);
    setJustPublished(dlg.version.id);
    toast({ title: `v${dlg.version.number} published`, description: 'Available for new assignments. No athletes were moved.' });
    setDlg(null);
  };
  const doAssign = () => {
    if (!dlg || !picked.length) return;
    store.assignAthletes(picked, program.id, dlg.version.id, start);
    toast({ title: `${picked.length} athlete${picked.length > 1 ? 's' : ''} assigned`, description: `v${dlg.version.number} starting ${fmtDate(start)}` });
    setDlg(null);
  };
  const doMove = () => {
    if (!dlg || !picked.length) return;
    store.moveAthletes(picked, dlg.version.id);
    toast({ title: `Moved to v${dlg.version.number}`, description: 'Start dates kept — they continue from their current week.' });
    setDlg(null);
    setJustPublished(null);
  };
  const doDuplicate = (v: Version) => {
    const nv = store.duplicateVersion(program.id, v.id);
    if (nv) toast({ title: `v${nv.number} draft created`, description: `Copied from v${v.number}. Edit freely — nobody is on it.` });
  };

  const pickList = dlg?.kind === 'assign' ? assignable : dlg ? movable(dlg.version) : [];

  return (
    <>
      <Link href="/programs" className="mb-3 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground" data-testid="link-back-programs">
        <ArrowLeft className="h-3 w-3" /> Programs
      </Link>
      <PageHeader eyebrow={`${program.versions.length} versions · ${onProgram.length} athletes`} title={program.name} sub={program.description} />

      {justPublished && (() => {
        const v = verOf(justPublished);
        const behind = v ? movable(v).filter((a) => verOf(a.assignment!.versionId)?.status !== 'draft') : [];
        if (!v || !behind.length) return null;
        return (
          <div className="mb-6 flex flex-col gap-3 rounded-lg border border-[#04A7C2]/40 border-l-4 border-l-[#00B8A5] bg-selected p-4 sm:flex-row sm:items-center rise" data-testid="banner-published">
            <Info className="h-5 w-5 shrink-0 text-teal-icon" />
            <div className="flex-1 text-sm">
              <b>v{v.number} is published.</b> {behind.map((a) => a.firstName).join(' and ')} {behind.length > 1 ? 'are' : 'is'} still on{' '}
              {[...new Set(behind.map((a) => `v${verOf(a.assignment!.versionId)?.number}`))].join(', ')} — nothing changed for them. Move them only when you're ready.
            </div>
            <Button size="sm" onClick={() => open('move', v)} data-testid="button-banner-move"><ArrowRightLeft className="mr-1.5 h-4 w-4" /> Move athletes to v{v.number}</Button>
          </div>
        );
      })()}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <ol className="relative space-y-4 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-border">
          {versions.map((v) => {
            const on = athletesOnVersion(data, v.id);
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
                    {newerPublished && published.length > 0 && <span className="font-mono text-[10px] uppercase tracking-wider text-[#15803D] dark:text-[#22C55E]">Latest published</span>}
                    <span className="ml-auto font-mono text-[11px] text-muted-foreground">{v.publishedAt ? `Published ${fmtDate(v.publishedAt)}` : `Created ${fmtDate(v.createdAt)}`}</span>
                  </div>
                  <div className="px-4 py-3">
                    <p className="mb-3 text-sm text-muted-foreground">{v.changelog}</p>
                    <div className="mb-3">
                      <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">Athletes on v{v.number} · {on.length}</div>
                      {on.length === 0 ? (
                        <div className="text-xs italic text-muted-foreground">{v.status === 'draft' ? 'Drafts cannot hold athletes. Publish first.' : 'Nobody on this version.'}</div>
                      ) : (
                        <ul className="divide-y divide-border rounded border border-border">
                          {on.map((a) => (
                            <li key={a.id} className="flex items-center gap-2.5 px-3 py-2 text-sm" data-testid={`row-on-version-${a.id}`}>
                              <Avatar first={a.firstName} last={a.lastName} size="sm" />
                              <span className="font-medium">{fullName(a)}</span>
                              <span className="ml-auto font-mono text-[11px] text-muted-foreground">from {fmtDate(a.assignment!.startDate)} · wk {weekOfProgram(a.assignment!.startDate)}</span>
                            </li>
                          ))}
                        </ul>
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
                    <div className="flex flex-wrap gap-2 border-t border-border pt-3">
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
                          <Button size="sm" onClick={() => open('assign', v)} data-testid={`button-assign-${v.id}`}><UserPlus className="mr-1.5 h-3.5 w-3.5" /> Assign athletes</Button>
                          <Button size="sm" variant="outline" onClick={() => open('move', v)} disabled={movable(v).length === 0} data-testid={`button-move-${v.id}`}><ArrowRightLeft className="mr-1.5 h-3.5 w-3.5" /> Move athletes here</Button>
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

        <aside className="space-y-4 h-fit lg:sticky lg:top-6">
          <div className="rounded-lg border border-sidebar-border bg-[#01262C] dark:bg-[#0F181A] p-4 text-white card-soft">
            <div className="mb-3 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#5CE6D8]">Who is on what</div>
            {onProgram.length === 0 ? (
              <p className="text-sm text-white/70">No athletes on this program yet.</p>
            ) : (
              <ul className="space-y-2">
                {onProgram.map((a) => {
                  const v = verOf(a.assignment!.versionId);
                  return (
                    <li key={a.id} className="flex items-center justify-between text-sm">
                      <span className="text-white">{fullName(a)}</span>
                      <span className="rounded bg-[#0B3E47] ring-1 ring-[#04A7C2]/40 px-1.5 py-0.5 font-mono text-[11px] text-[#5CE6D8]">v{v?.number}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="rounded-lg border border-card-border bg-card p-4 text-xs leading-relaxed text-muted-foreground card-soft">
            <div className="mb-1 font-display text-base font-semibold uppercase text-foreground">How versions work</div>
            <b className="text-foreground">Publish</b> makes a version available. <b className="text-foreground">Assign</b> starts a new athlete on it. <b className="text-foreground">Move</b> switches an athlete already mid-program — always a separate, deliberate step.
          </div>
        </aside>
      </div>

      <Dialog open={!!dlg} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent className="max-w-lg">
          {dlg?.kind === 'publish' && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl uppercase">Publish v{dlg.version.number}?</DialogTitle>
                <DialogDescription>Publishing locks this version's content and makes it available for new assignments.</DialogDescription>
              </DialogHeader>
              <div className="rounded-md border border-[#04A7C2]/35 border-l-4 border-l-[#00B8A5] bg-selected p-3 text-sm">
                <b>Nobody moves automatically.</b>{' '}
                {onProgram.length ? (
                  <>
                    {onProgram.map((a) => `${a.firstName} (v${verOf(a.assignment!.versionId)?.number})`).join(', ')} will stay exactly where they are. You can move them afterwards, one by one or together.
                  </>
                ) : (
                  'No athletes are on this program yet — assign them after publishing.'
                )}
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDlg(null)}>Cancel</Button>
                <Button onClick={doPublish} data-testid="button-confirm-publish"><Rocket className="mr-1.5 h-4 w-4" /> Publish v{dlg.version.number}</Button>
              </DialogFooter>
            </>
          )}
          {dlg && dlg.kind !== 'publish' && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl uppercase">{dlg.kind === 'assign' ? `Assign to v${dlg.version.number}` : `Move to v${dlg.version.number}`}</DialogTitle>
                <DialogDescription>
                  {dlg.kind === 'assign' ? 'Pick athletes and the date their Week 1 starts.' : 'Selected athletes switch to this version and keep their start date and current week.'}
                </DialogDescription>
              </DialogHeader>
              {pickList.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  {dlg.kind === 'assign' ? 'Every active athlete is already on this program, or you have no active athletes.' : 'No athletes on other versions of this program.'}
                </div>
              ) : (
                <ul className="max-h-64 divide-y divide-border overflow-auto rounded-md border border-border">
                  {pickList.map((a) => {
                    const cur = a.assignment ? data.programs.find((p) => p.id === a.assignment!.programId) : undefined;
                    const curV = cur?.versions.find((v) => v.id === a.assignment!.versionId);
                    return (
                      <li key={a.id}>
                        <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/50">
                          <Checkbox checked={picked.includes(a.id)} onCheckedChange={(c) => setPicked((p) => (c ? [...p, a.id] : p.filter((x) => x !== a.id)))} data-testid={`checkbox-athlete-${a.id}`} />
                          <Avatar first={a.firstName} last={a.lastName} size="sm" />
                          <span className="flex-1 text-sm font-medium">{fullName(a)}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {curV ? (cur!.id === program.id ? `on v${curV.number}` : `on ${cur!.name.slice(0, 14)}…`) : 'unassigned'}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
              {dlg.kind === 'assign' && (
                <div className="space-y-1">
                  <Label htmlFor="sd">Start date</Label>
                  <Input id="sd" type="date" value={start} onChange={(e) => setStart(e.target.value)} data-testid="input-start-date" />
                </div>
              )}
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDlg(null)}>Cancel</Button>
                <Button disabled={!picked.length || (dlg.kind === 'assign' && !start)} onClick={dlg.kind === 'assign' ? doAssign : doMove} data-testid="button-confirm-pick">
                  {dlg.kind === 'assign' ? `Assign ${picked.length || ''}` : `Move ${picked.length || ''}`}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
