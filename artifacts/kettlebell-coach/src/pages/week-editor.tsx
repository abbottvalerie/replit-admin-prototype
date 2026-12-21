import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { ArrowLeft, Plus, Trash2, Lock, Copy, GripVertical, ChevronDown, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore, uid } from '@/lib/store';
import {
  EXERCISE_FIELDS,
  EXERCISE_TYPES,
  MODALITIES,
  emptyExercise,
  labelOf,
  summarizePrescription,
  type Block,
  type Exercise,
  type ExerciseType,
  type Modality,
  type Session,
  type Week,
} from '@/lib/types';
import { VersionPill, EmptyState } from '@/components/kit';

const blankExercise = (): Exercise => ({ id: uid('ex'), ...emptyExercise() });
// grip · exercise · sets · reps · weight · time · rpm · rpe · rest · notes · details · delete
const COLS = 'grid-cols-[18px_minmax(170px,1.4fr)_44px_56px_64px_52px_44px_40px_64px_minmax(150px,1.6fr)_28px_28px]';

/** Type, modality and Required as one short line under the exercise name. */
function exerciseTags(e: Exercise) {
  return [labelOf(EXERCISE_TYPES, e.exerciseType), labelOf(MODALITIES, e.modality), e.required ? 'Required' : null].filter(Boolean).join(' · ');
}

const selectClass =
  'h-8 w-full rounded-sm border border-border bg-card px-2 text-xs outline-none focus:border-foreground disabled:cursor-default disabled:opacity-100';

function Cell({ value, onChange, ro, placeholder, className, testId }: { value: string; onChange: (v: string) => void; ro: boolean; placeholder?: string; className?: string; testId?: string }) {
  if (ro) return <div className={cn('truncate px-1.5 py-1 text-xs', !value && 'text-muted-foreground/50', className)} title={value}>{value || '—'}</div>;
  return (
    <input
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      data-testid={testId}
      className={cn('h-7 w-full rounded-sm border border-transparent bg-transparent px-1.5 text-xs outline-none transition-colors placeholder:text-muted-foreground/40 hover:border-border focus:border-foreground focus:bg-card', className)}
    />
  );
}

export default function WeekEditorPage() {
  const { programId, versionId, weekId } = useParams<{ programId: string; versionId: string; weekId: string }>();
  const { data, editWeeks, duplicateVersion } = useStore();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [openDetails, setOpenDetails] = useState<Set<string>>(new Set());
  const toggleDetails = (id: string) =>
    setOpenDetails((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const program = data.programs.find((p) => p.id === programId);
  const version = program?.versions.find((v) => v.id === versionId);
  const week = version?.weeks.find((w) => w.id === weekId);
  const fallback = version?.weeks[0]?.id;

  useEffect(() => {
    if (version && !week && fallback) navigate(`/programs/${programId}/versions/${versionId}/weeks/${fallback}`, { replace: true });
  }, [version, week, fallback, programId, versionId, navigate]);

  if (!program || !version) {
    return <EmptyState title="Not found" body="This version doesn't exist in the current workspace." action={<Button asChild variant="outline"><Link href="/programs">Programs</Link></Button>} />;
  }
  const ro = version.status !== 'draft';
  const base = `/programs/${program.id}/versions/${version.id}/weeks`;

  const setWeeks = (fn: (w: Week[]) => Week[]) => editWeeks(program.id, version.id, fn);
  const updWeek = (fn: (w: Week) => Week) => setWeeks((ws) => ws.map((w) => (w.id === weekId ? fn(w) : w)));
  const updSession = (sid: string, fn: (s: Session) => Session) => updWeek((w) => ({ ...w, sessions: w.sessions.map((s) => (s.id === sid ? fn(s) : s)) }));
  const updBlock = (sid: string, bid: string, fn: (b: Block) => Block) => updSession(sid, (s) => ({ ...s, blocks: s.blocks.map((b) => (b.id === bid ? fn(b) : b)) }));
  const updEx = (sid: string, bid: string, eid: string, p: Partial<Exercise>) => updBlock(sid, bid, (b) => ({ ...b, exercises: b.exercises.map((e) => (e.id === eid ? { ...e, ...p } : e)) }));

  const addWeek = () => {
    const nw: Week = { id: uid('wk'), number: version.weeks.length + 1, sessions: [] };
    setWeeks((ws) => [...ws, nw]);
    navigate(`${base}/${nw.id}`);
  };
  const deleteWeek = (id: string) => {
    const remaining = version.weeks.filter((w) => w.id !== id);
    setWeeks(() => remaining.map((w, i) => ({ ...w, number: i + 1 })));
    if (id === weekId) {
      if (remaining[0]) navigate(`${base}/${remaining[0].id}`);
    }
    toast({ title: 'Week deleted' });
  };
  const dup = () => {
    const nv = duplicateVersion(program.id, version.id);
    if (!nv) return;
    toast({ title: `v${nv.number} draft created`, description: 'You are now editing the new draft.' });
    const idx = version.weeks.findIndex((w) => w.id === weekId);
    navigate(`/programs/${program.id}/versions/${nv.id}/weeks/${nv.weeks[Math.max(0, idx)]?.id ?? ''}`);
  };

  return (
    <div className="-mx-4 md:-mx-8">
      <div className="px-4 md:px-8">
        <Link href={`/programs/${program.id}`} className="mb-3 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground" data-testid="link-back-program">
          <ArrowLeft className="h-3 w-3" /> {program.name}
        </Link>
        <div className="mb-4 flex flex-wrap items-end gap-3 border-b border-border pb-3">
          <h1 className="font-display text-4xl font-bold uppercase leading-none md:text-5xl">Week {week?.number ?? '—'}</h1>
          <VersionPill status={version.status} number={version.number} />
          <span className="font-mono text-[11px] text-muted-foreground">{week ? `${week.sessions.length} sessions · ${week.sessions.reduce((n, s) => n + s.blocks.reduce((m, b) => m + b.exercises.length, 0), 0)} exercises` : ''}</span>
        </div>
        {ro && (
          <div className="mb-4 flex flex-col gap-3 rounded-lg border border-sidebar-border bg-[#01262C] dark:bg-[#0F181A] px-4 py-3 text-white sm:flex-row sm:items-center rise" data-testid="banner-readonly">
            <Lock className="h-4 w-4 text-[#5CE6D8]" />
            <p className="flex-1 text-sm text-white/85">v{version.number} is <b className="text-white">{version.status}</b> and read-only — athletes may be training from it. Changes go in a new draft.</p>
            <Button size="sm" onClick={dup} data-testid="button-duplicate-to-draft"><Copy className="mr-1.5 h-3.5 w-3.5" /> Duplicate into new draft</Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 px-4 md:grid-cols-[150px_minmax(0,1fr)] md:px-8">
        <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
          {version.weeks.map((w) => (
            <div key={w.id} className="group relative shrink-0">
              <Link href={`${base}/${w.id}`} data-testid={`link-week-tab-${w.number}`} className={cn('flex items-center justify-between rounded-md px-3 py-2 font-mono text-xs uppercase tracking-wider transition-colors', w.id === weekId ? 'bg-selected text-selected-foreground font-semibold ring-1 ring-[#04A7C2]/30' : 'hover:bg-muted')}>
                <span>Week {w.number}</span>
                <span className="opacity-60">{w.sessions.length}</span>
              </Link>
              {!ro && version.weeks.length > 1 && (
                <button onClick={() => deleteWeek(w.id)} data-testid={`button-delete-week-${w.number}`} title="Delete week" className="absolute -right-1 -top-1 hidden h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground group-hover:flex">
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
          {!ro && (
            <button onClick={addWeek} data-testid="button-add-week" className="flex shrink-0 items-center gap-1.5 rounded-md border border-dashed border-foreground/30 px-3 py-2 font-mono text-xs uppercase tracking-wider text-muted-foreground hover:border-foreground hover:text-foreground">
              <Plus className="h-3.5 w-3.5" /> Add week
            </button>
          )}
        </nav>

        <div className="min-w-0 space-y-5 pb-16">
          {!week ? (
            <EmptyState title="No weeks" body="Add a week to start programming." action={!ro ? <Button onClick={addWeek}>Add week</Button> : undefined} />
          ) : week.sessions.length === 0 ? (
            <EmptyState
              title="Empty week"
              body={ro ? 'Nothing programmed for this week.' : 'Add a session — it comes with Warm-up, Technique, Volume and Finisher blocks ready to fill.'}
              action={!ro ? <Button data-testid="button-add-first-session" onClick={() => updWeek((w) => ({ ...w, sessions: [...w.sessions, newSession(w.sessions.length + 1)] }))}><Plus className="mr-1.5 h-4 w-4" /> Add session</Button> : undefined}
            />
          ) : (
            week.sessions.map((s, si) => (
              <section key={s.id} className="overflow-hidden rounded-md border border-card-border bg-card rise" data-testid={`card-session-${s.id}`}>
                <header className="flex items-center gap-3 border-b-2 border-foreground/80 bg-muted/40 px-3 py-2">
                  <span className="font-display text-3xl font-bold leading-none text-foreground/30">{String(si + 1).padStart(2, '0')}</span>
                  {ro ? (
                    <span className="font-display text-xl font-semibold uppercase">{s.name}</span>
                  ) : (
                    <input value={s.name} onChange={(e) => updSession(s.id, (x) => ({ ...x, name: e.target.value }))} data-testid={`input-session-name-${s.id}`} className="flex-1 rounded-sm border border-transparent bg-transparent px-1 font-display text-xl font-semibold uppercase outline-none hover:border-border focus:border-foreground" />
                  )}
                  {!ro && (
                    <Button size="icon" variant="ghost" className="ml-auto h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => updWeek((w) => ({ ...w, sessions: w.sessions.filter((x) => x.id !== s.id) }))} data-testid={`button-delete-session-${s.id}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </header>
                <div className="overflow-x-auto">
                  <div className="min-w-[1000px]">
                    <div className={cn('grid gap-1 border-b border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground', COLS)}>
                      <span />
                      <span>Exercise</span>
                      {EXERCISE_FIELDS.map((f) => <span key={f.key}>{f.label}</span>)}
                      <span />
                      <span />
                    </div>
                    {s.blocks.map((b) => (
                      <div key={b.id} className="border-b border-border last:border-0">
                        <div className="flex items-center gap-2 bg-muted/40 px-3 py-1.5">
                          <span className="h-3 w-1 rounded-full bg-[#04A7C2]" />
                          {ro ? (
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">{b.name}</span>
                          ) : (
                            <input
                              value={b.name}
                              onChange={(e) => updBlock(s.id, b.id, (x) => ({ ...x, name: e.target.value }))}
                              data-testid={`input-block-name-${b.id}`}
                              className="w-48 rounded-sm border border-transparent bg-transparent px-1 font-mono text-[11px] font-semibold uppercase tracking-wider outline-none hover:border-border focus:border-ring focus:bg-card"
                            />
                          )}
                          {!ro && (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => updBlock(s.id, b.id, (x) => ({ ...x, exercises: [...x.exercises, blankExercise()] }))}
                                data-testid={`button-add-exercise-${b.id}`}
                                className="inline-flex items-center gap-1 rounded bg-selected px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-wider text-selected-foreground transition-colors hover:bg-[#04A7C2]/20"
                              >
                                <Plus className="h-3 w-3" /> Exercise
                              </button>
                              <button
                                onClick={() => updSession(s.id, (x) => ({ ...x, blocks: x.blocks.filter((y) => y.id !== b.id) }))}
                                data-testid={`button-delete-block-${b.id}`}
                                className="rounded p-1 text-muted-foreground hover:text-destructive"
                                title="Delete block"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                        {b.exercises.length === 0 && <div className="px-9 py-2 text-xs italic text-muted-foreground">No exercises in this block.</div>}
                        {b.exercises.map((e) => {
                          const tags = exerciseTags(e);
                          const open = openDetails.has(e.id);
                          return (
                            <div key={e.id} className={cn(open && 'bg-muted/20')}>
                              <div className={cn('group grid items-center gap-1 px-3 py-0.5 hover:bg-muted/30', COLS)} title={summarizePrescription(e)} data-testid={`row-exercise-${e.id}`}>
                                <GripVertical className="h-3.5 w-3.5 text-muted-foreground/30" />
                                <div className="min-w-0">
                                  <Cell ro={ro} value={e.name} placeholder="Exercise name" className="font-semibold" onChange={(v) => updEx(s.id, b.id, e.id, { name: v })} testId={`input-exercise-name-${e.id}`} />
                                  {(tags || e.videoUrl) && (
                                    <div className="flex items-center gap-1.5 px-1.5 pb-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground" data-testid={`text-exercise-tags-${e.id}`}>
                                      {tags && <span className={cn(e.required && 'text-teal-ink')}>{tags}</span>}
                                      {e.videoUrl && <PlayCircle className="h-3 w-3 text-teal-icon" aria-label="Has a video" />}
                                    </div>
                                  )}
                                </div>
                                {EXERCISE_FIELDS.map((f) => (
                                  <Cell key={f.key} ro={ro} value={e[f.key]} placeholder={f.ph} onChange={(v) => updEx(s.id, b.id, e.id, { [f.key]: v })} className={f.mono ? 'font-mono' : ''} testId={`input-${f.key}-${e.id}`} />
                                ))}
                                <button
                                  type="button"
                                  onClick={() => toggleDetails(e.id)}
                                  title={open ? 'Hide details' : 'Type, modality, required, video'}
                                  aria-expanded={open}
                                  data-testid={`button-details-${e.id}`}
                                  className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:text-foreground"
                                >
                                  <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
                                </button>
                                {!ro ? (
                                  <button onClick={() => updBlock(s.id, b.id, (x) => ({ ...x, exercises: x.exercises.filter((y) => y.id !== e.id) }))} data-testid={`button-delete-exercise-${e.id}`} className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100">
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                ) : <span />}
                              </div>
                              {open && (
                                <div className="grid gap-3 px-9 pb-3 pt-1 sm:grid-cols-[repeat(2,minmax(0,160px))_auto_minmax(0,1fr)] sm:items-end" data-testid={`panel-details-${e.id}`}>
                                  <label className="space-y-1">
                                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Type</span>
                                    <select
                                      className={selectClass}
                                      disabled={ro}
                                      value={e.exerciseType ?? ''}
                                      onChange={(ev) => updEx(s.id, b.id, e.id, { exerciseType: (ev.target.value || null) as ExerciseType | null })}
                                      data-testid={`select-type-${e.id}`}
                                    >
                                      <option value="">Not set</option>
                                      {EXERCISE_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                  </label>
                                  <label className="space-y-1">
                                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Modality</span>
                                    <select
                                      className={selectClass}
                                      disabled={ro}
                                      value={e.modality ?? ''}
                                      onChange={(ev) => updEx(s.id, b.id, e.id, { modality: (ev.target.value || null) as Modality | null })}
                                      data-testid={`select-modality-${e.id}`}
                                    >
                                      <option value="">Not set</option>
                                      {MODALITIES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                  </label>
                                  <label className={cn('flex h-8 items-center gap-2 text-xs', !ro && 'cursor-pointer')}>
                                    <input
                                      type="checkbox"
                                      disabled={ro}
                                      checked={e.required}
                                      onChange={(ev) => updEx(s.id, b.id, e.id, { required: ev.target.checked })}
                                      data-testid={`checkbox-required-${e.id}`}
                                    />
                                    Required
                                  </label>
                                  <label className="space-y-1">
                                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Video link</span>
                                    {ro ? (
                                      e.videoUrl ? (
                                        <a href={e.videoUrl} target="_blank" rel="noreferrer" className="block h-8 truncate text-xs leading-8 text-teal-ink underline">{e.videoUrl}</a>
                                      ) : (
                                        <span className="block h-8 text-xs leading-8 text-muted-foreground/60">—</span>
                                      )
                                    ) : (
                                      <input
                                        type="url"
                                        value={e.videoUrl}
                                        placeholder="https://…"
                                        onChange={(ev) => updEx(s.id, b.id, e.id, { videoUrl: ev.target.value })}
                                        data-testid={`input-video-${e.id}`}
                                        className={selectClass}
                                      />
                                    )}
                                  </label>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
                {!ro && (
                  <button onClick={() => updSession(s.id, (x) => ({ ...x, blocks: [...x.blocks, { id: uid('bl'), name: 'New block', exercises: [blankExercise()] }] }))} data-testid={`button-add-block-${s.id}`} className="flex w-full items-center justify-center gap-1.5 border-t border-dashed border-border py-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:bg-muted/40 hover:text-foreground">
                    <Plus className="h-3.5 w-3.5" /> Add block
                  </button>
                )}
              </section>
            ))
          )}
          {!ro && week && week.sessions.length > 0 && (
            <Button variant="outline" className="w-full border-dashed" onClick={() => updWeek((w) => ({ ...w, sessions: [...w.sessions, newSession(w.sessions.length + 1)] }))} data-testid="button-add-session">
              <Plus className="mr-1.5 h-4 w-4" /> Add session
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function newSession(n: number): Session {
  return {
    id: uid('ss'),
    name: `Session ${n}`,
    blocks: ['Warm-up', 'Technique / Ballistics', 'Snatch Volume', 'Conditioning / Finisher'].map((name) => ({ id: uid('bl'), name, exercises: [] })),
  };
}
