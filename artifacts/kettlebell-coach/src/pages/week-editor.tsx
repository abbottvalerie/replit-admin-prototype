import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Lock,
  Copy,
  GripVertical,
  ChevronDown,
  PlayCircle,
  Zap,
  FileText,
  SlidersHorizontal,
  StickyNote,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore, uid } from '@/lib/store';
import {
  BLOCK_TYPES,
  DAYS_OF_WEEK,
  EXERCISE_FIELDS,
  EXERCISE_TYPES,
  MODALITIES,
  emptyExercise,
  labelOf,
  summarizePrescription,
  type Block,
  type BlockDefaults,
  type BlockType,
  type DayOfWeek,
  type Exercise,
  type ExerciseType,
  type Modality,
  type Session,
  type Week,
} from '@/lib/types';
import { VersionPill, EmptyState } from '@/components/kit';
import { QuickEntryPanel } from '@/components/quick-entry-panel';

const blankExercise = (defaults?: BlockDefaults): Exercise => ({ id: uid('ex'), ...emptyExercise(defaults) });
// grip · exercise · sets · reps · weight · time · rpm · rpe · rest · notes · details · delete
const COLS = 'grid-cols-[18px_minmax(170px,1.4fr)_44px_56px_64px_52px_44px_40px_64px_minmax(150px,1.6fr)_28px_28px]';

/** Type, modality and Required as one short line under the exercise name. */
function exerciseTags(e: Exercise) {
  return [labelOf(EXERCISE_TYPES, e.exerciseType), labelOf(MODALITIES, e.modality), e.required ? 'Required' : null].filter(Boolean).join(' · ');
}

function blockAccent(t: BlockType | null) {
  switch (t) {
    case 'warmup':
    case 'mobility':
      return 'bg-[#04A7C2]';
    case 'main':
    case 'strength':
      return 'bg-[#02515E] dark:bg-[#5CE6D8]';
    case 'conditioning':
      return 'bg-[#00B8A5]';
    case 'accessory':
      return 'bg-[#F5A524]';
    default:
      return 'bg-muted-foreground/45';
  }
}

function formatRestBadge(rest: string) {
  return /^rest\b/i.test(rest.trim()) ? rest.trim() : `Rest ${rest.trim()}`;
}

function blockDefaultsSummary(d?: BlockDefaults): string[] {
  if (!d) return [];
  return [
    labelOf(MODALITIES, d.modality ?? null),
    labelOf(EXERCISE_TYPES, d.exerciseType ?? null),
    d.rpe ? `RPE ${d.rpe}` : null,
    d.rest ? formatRestBadge(d.rest) : null,
  ].filter(Boolean) as string[];
}

const selectClass =
  'h-8 w-full rounded-sm border border-input bg-input-bg px-2 text-xs outline-none focus:border-[#04A7C2] disabled:cursor-default disabled:opacity-100';

function Cell({ value, onChange, ro, placeholder, className, testId }: { value: string; onChange: (v: string) => void; ro: boolean; placeholder?: string; className?: string; testId?: string }) {
  if (ro) return <div className={cn('truncate px-1.5 py-1 text-xs', !value && 'text-muted-foreground/50', className)} title={value}>{value || '—'}</div>;
  return (
    <input
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      data-testid={testId}
      className={cn('h-7 w-full rounded-sm border border-transparent bg-transparent px-1.5 text-xs outline-none transition-colors placeholder:text-muted-foreground/40 hover:border-border focus:border-[#04A7C2] focus:bg-card', className)}
    />
  );
}

export default function WeekEditorPage() {
  const { programId, versionId, weekId } = useParams<{ programId: string; versionId: string; weekId: string }>();
  const { data, editWeeks, duplicateVersion } = useStore();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const [openDetails, setOpenDetails] = useState<Set<string>>(new Set());
  const [openSessionInstr, setOpenSessionInstr] = useState<Set<string>>(new Set());
  const [openBlockSettings, setOpenBlockSettings] = useState<Set<string>>(new Set());
  const [quickEntryBlockId, setQuickEntryBlockId] = useState<string | null>(null);
  const [editingWeekNotes, setEditingWeekNotes] = useState(false);

  const toggleInSet = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) =>
    setter((prev) => {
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

  useEffect(() => {
    setEditingWeekNotes(false);
    setQuickEntryBlockId(null);
  }, [weekId]);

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
    if (id === weekId && remaining[0]) navigate(`${base}/${remaining[0].id}`);
    toast({ title: 'Week deleted' });
  };
  const dup = () => {
    const nv = duplicateVersion(program.id, version.id);
    if (!nv) return;
    toast({ title: `v${nv.number} draft created`, description: 'You are now editing the new draft.' });
    const idx = version.weeks.findIndex((w) => w.id === weekId);
    navigate(`/programs/${program.id}/versions/${nv.id}/weeks/${nv.weeks[Math.max(0, idx)]?.id ?? ''}`);
  };

  const hasWeekMeta = Boolean(week?.title || week?.notes);

  return (
    <div className="-mx-4 md:-mx-8">
      <div className="px-4 md:px-8">
        <Link href={`/programs/${program.id}`} className="mb-3 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground" data-testid="link-back-program">
          <ArrowLeft className="h-3 w-3" /> {program.name}
        </Link>
        <div className="mb-4 flex flex-wrap items-end gap-3 border-b border-border pb-3">
          <h1 className="font-display text-4xl font-bold uppercase leading-none md:text-5xl">Week {week?.number ?? '—'}</h1>
          {week?.title && <span className="font-display text-2xl font-medium uppercase leading-none text-muted-foreground">— {week.title}</span>}
          <VersionPill status={version.status} number={version.number} />
          <span className="font-mono text-[11px] text-muted-foreground">{week ? `${week.sessions.length} sessions · ${week.sessions.reduce((n, s) => n + s.blocks.reduce((m, b) => m + b.exercises.length, 0), 0)} exercises` : ''}</span>
        </div>
        {ro && (
          <div className="mb-4 flex flex-col gap-3 rounded-lg border border-sidebar-border bg-[#01262C] dark:bg-[#0F181A] px-4 py-3 text-white sm:flex-row sm:items-center rise" data-testid="banner-readonly">
            <Lock className="h-4 w-4 text-[#5CE6D8] shrink-0" />
            <p className="flex-1 text-sm text-white/85">v{version.number} is <b className="text-white">{version.status}</b> and read-only — athletes may be training from it. Changes go in a new draft.</p>
            <Button size="sm" onClick={dup} data-testid="button-duplicate-to-draft"><Copy className="mr-1.5 h-3.5 w-3.5" /> Duplicate into new draft</Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 px-4 md:grid-cols-[160px_minmax(0,1fr)] md:px-8">
        <nav className="flex gap-1.5 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
          {version.weeks.map((w) => (
            <div key={w.id} className="group relative shrink-0">
              <Link
                href={`${base}/${w.id}`}
                data-testid={`link-week-tab-${w.number}`}
                className={cn(
                  'block rounded-md px-3 py-2 transition-colors',
                  w.id === weekId ? 'bg-selected text-selected-foreground ring-1 ring-[#04A7C2]/30' : 'hover:bg-muted',
                )}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-xs uppercase tracking-wider font-semibold">
                  <span className="flex items-center gap-1.5">
                    Week {w.number}
                    {w.notes && <span className="h-1.5 w-1.5 rounded-full bg-[#04A7C2]" title="Has week notes" />}
                  </span>
                  <span className="opacity-60 font-normal">{w.sessions.length}</span>
                </div>
                {w.title && <div className="mt-0.5 truncate text-[11px] opacity-75 max-w-[120px]">{w.title}</div>}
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
          {/* Week title & notes */}
          {week && (
            ro ? (
              hasWeekMeta && (
                <div className="rounded-lg border border-card-border border-l-4 border-l-[#04A7C2] bg-card px-4 py-3 card-soft" data-testid="card-week-notes">
                  <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-teal-ink">
                    <StickyNote className="h-3.5 w-3.5" />
                    Week {week.number} notes{week.title ? ` · ${week.title}` : ''}
                  </div>
                  {week.notes && <p className="mt-1 text-sm text-foreground">{week.notes}</p>}
                </div>
              )
            ) : hasWeekMeta || editingWeekNotes ? (
              <div className="rounded-lg border border-card-border border-l-4 border-l-[#04A7C2] bg-card px-4 py-3 card-soft" data-testid="card-week-notes">
                <div className="grid gap-2 sm:grid-cols-[200px_minmax(0,1fr)]">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">Week title (optional)</label>
                    <input
                      value={week.title ?? ''}
                      placeholder="e.g. Deload week"
                      onChange={(e) => updWeek((w) => ({ ...w, title: e.target.value }))}
                      data-testid="input-week-title"
                      className="h-8 w-full rounded-sm border border-input bg-input-bg px-2 text-xs font-medium outline-none focus:border-[#04A7C2]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">Week notes (optional)</label>
                    <input
                      value={week.notes ?? ''}
                      placeholder="e.g. Deload week: keep RPE under 7"
                      onChange={(e) => updWeek((w) => ({ ...w, notes: e.target.value }))}
                      data-testid="input-week-notes"
                      className="h-8 w-full rounded-sm border border-input bg-input-bg px-2 text-xs outline-none focus:border-[#04A7C2]"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingWeekNotes(true)}
                data-testid="button-add-week-notes"
                className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:border-[#04A7C2] hover:text-teal-ink transition-colors"
              >
                <StickyNote className="h-3.5 w-3.5" /> Add week title & notes
              </button>
            )
          )}

          {!week ? (
            <EmptyState title="No weeks" body="Add a week to start programming." action={!ro ? <Button onClick={addWeek}>Add week</Button> : undefined} />
          ) : week.sessions.length === 0 ? (
            <EmptyState
              title="Empty week"
              body={ro ? 'Nothing programmed for this week.' : 'Add a session — it comes with Warm-up, Main, Strength and Conditioning blocks ready to fill.'}
              action={!ro ? <Button data-testid="button-add-first-session" onClick={() => updWeek((w) => ({ ...w, sessions: [...w.sessions, newSession(w.sessions.length + 1)] }))}><Plus className="mr-1.5 h-4 w-4" /> Add session</Button> : undefined}
            />
          ) : (
            week.sessions.map((s, si) => {
              const instrOpen = openSessionInstr.has(s.id);
              const hasInstr = Boolean(s.instructions?.trim());
              return (
                <section key={s.id} className="overflow-hidden rounded-lg border border-card-border bg-card card-soft rise" data-testid={`card-session-${s.id}`}>
                  {/* Session header: day + title + objective at a glance; instructions tucked away */}
                  <header className="border-b border-border bg-muted/35 px-3 py-2.5 sm:px-4">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <span className="font-display text-2xl sm:text-3xl font-bold leading-none text-foreground/30">{String(si + 1).padStart(2, '0')}</span>
                      {ro ? (
                        s.dayOfWeek && (
                          <span className="rounded bg-selected px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-selected-foreground" data-testid={`badge-day-${s.id}`}>
                            {s.dayOfWeek}
                          </span>
                        )
                      ) : (
                        <select
                          aria-label="Day of week"
                          value={s.dayOfWeek ?? 'Unscheduled'}
                          onChange={(e) => updSession(s.id, (x) => ({ ...x, dayOfWeek: e.target.value as DayOfWeek }))}
                          data-testid={`select-day-${s.id}`}
                          className="h-7 rounded border border-border bg-card px-2 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-teal-ink outline-none focus:border-[#04A7C2]"
                        >
                          {DAYS_OF_WEEK.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      )}
                      {ro ? (
                        <span className="font-display text-xl font-semibold uppercase">{s.title}</span>
                      ) : (
                        <input
                          value={s.title}
                          onChange={(e) => updSession(s.id, (x) => ({ ...x, title: e.target.value }))}
                          placeholder="Session title"
                          data-testid={`input-session-title-${s.id}`}
                          className="min-w-[160px] flex-1 rounded-sm border border-transparent bg-transparent px-1 font-display text-xl font-semibold uppercase outline-none hover:border-border focus:border-[#04A7C2] focus:bg-card"
                        />
                      )}
                      <div className="ml-auto flex items-center gap-1">
                        {(!ro || hasInstr) && (
                          <button
                            type="button"
                            onClick={() => toggleInSet(setOpenSessionInstr, s.id)}
                            aria-expanded={instrOpen}
                            data-testid={`button-session-instructions-${s.id}`}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded px-2 py-1 font-mono text-[10.5px] uppercase tracking-wider transition-colors',
                              instrOpen ? 'bg-selected text-selected-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                            )}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Instructions</span>
                            {hasInstr && <span className="h-1.5 w-1.5 rounded-full bg-[#04A7C2]" />}
                          </button>
                        )}
                        {!ro && (
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => updWeek((w) => ({ ...w, sessions: w.sessions.filter((x) => x.id !== s.id) }))} data-testid={`button-delete-session-${s.id}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* One-line session objective */}
                    {(s.objective || !ro) && (
                      <div className="mt-1.5 sm:pl-9">
                        {ro ? (
                          <p className="text-xs text-muted-foreground" data-testid={`text-objective-${s.id}`}>{s.objective}</p>
                        ) : (
                          <input
                            value={s.objective ?? ''}
                            onChange={(e) => updSession(s.id, (x) => ({ ...x, objective: e.target.value }))}
                            placeholder="Add session objective (e.g. Build snatch volume at 16kg)…"
                            data-testid={`input-session-objective-${s.id}`}
                            className="h-6 w-full rounded-sm border border-transparent bg-transparent px-1 text-xs text-muted-foreground outline-none placeholder:text-muted-foreground/45 hover:border-border focus:border-[#04A7C2] focus:bg-card focus:text-foreground"
                          />
                        )}
                      </div>
                    )}
                  </header>

                  {/* Tucked-away session instructions */}
                  {instrOpen && (
                    <div className="border-b border-border bg-muted/20 px-4 py-3" data-testid={`panel-session-instructions-${s.id}`}>
                      <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        Session instructions for athlete
                      </div>
                      {ro ? (
                        <p className="text-xs leading-relaxed text-foreground whitespace-pre-wrap">{s.instructions}</p>
                      ) : (
                        <textarea
                          rows={2}
                          value={s.instructions ?? ''}
                          onChange={(e) => updSession(s.id, (x) => ({ ...x, instructions: e.target.value }))}
                          placeholder="Longer notes, warm-up cues, filming instructions or pacing guidance for the athlete…"
                          data-testid={`textarea-session-instructions-${s.id}`}
                          className="w-full rounded-md border border-input bg-input-bg px-2.5 py-1.5 text-xs outline-none focus:border-[#04A7C2]"
                        />
                      )}
                    </div>
                  )}

                  {/* Blocks */}
                  <div>
                    {/* Desktop column header */}
                    <div className="hidden md:block overflow-x-auto">
                      <div className="min-w-[1000px]">
                        <div className={cn('grid gap-1 border-b border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground', COLS)}>
                          <span />
                          <span>Exercise</span>
                          {EXERCISE_FIELDS.map((f) => <span key={f.key}>{f.label}</span>)}
                          <span />
                          <span />
                        </div>
                      </div>
                    </div>

                    {s.blocks.map((b) => {
                      const bSettingsOpen = openBlockSettings.has(b.id);
                      const isQuickOpen = quickEntryBlockId === b.id;
                      const defSummary = blockDefaultsSummary(b.defaults);
                      const blockTypeLabel = labelOf(BLOCK_TYPES, b.blockType);

                      return (
                        <div key={b.id} className="border-b border-border last:border-0" data-testid={`card-block-${b.id}`}>
                          {/* Block header bar — wraps cleanly at phone width, all actions on the left */}
                          <div className="flex flex-wrap items-center gap-2 bg-muted/40 px-3 py-2">
                            <span className={cn('h-3.5 w-1 rounded-full shrink-0', blockAccent(b.blockType))} />
                            {ro ? (
                              blockTypeLabel && (
                                <span className="rounded bg-card border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                  {blockTypeLabel}
                                </span>
                              )
                            ) : (
                              <select
                                aria-label="Block type"
                                value={b.blockType ?? ''}
                                onChange={(e) => updBlock(s.id, b.id, (x) => ({ ...x, blockType: (e.target.value || null) as BlockType | null }))}
                                data-testid={`select-block-type-${b.id}`}
                                className="h-6 rounded border border-border bg-card px-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground outline-none focus:border-[#04A7C2]"
                              >
                                <option value="">Custom</option>
                                {BLOCK_TYPES.map((t) => (
                                  <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                              </select>
                            )}

                            {ro ? (
                              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">{b.title}</span>
                            ) : (
                              <input
                                value={b.title}
                                onChange={(e) => updBlock(s.id, b.id, (x) => ({ ...x, title: e.target.value }))}
                                placeholder="Block title"
                                data-testid={`input-block-title-${b.id}`}
                                className="w-40 sm:w-48 rounded-sm border border-transparent bg-transparent px-1 font-mono text-[11px] font-semibold uppercase tracking-wider outline-none hover:border-border focus:border-[#04A7C2] focus:bg-card"
                              />
                            )}

                            {!ro && (
                              <div className="flex flex-wrap items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => updBlock(s.id, b.id, (x) => ({ ...x, exercises: [...x.exercises, blankExercise(x.defaults)] }))}
                                  data-testid={`button-add-exercise-${b.id}`}
                                  className="inline-flex items-center gap-1 rounded bg-selected px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-wider text-selected-foreground transition-colors hover:bg-[#04A7C2]/20"
                                >
                                  <Plus className="h-3 w-3" /> Exercise
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setQuickEntryBlockId(isQuickOpen ? null : b.id)}
                                  data-testid={`button-quick-entry-${b.id}`}
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-wider transition-colors',
                                    isQuickOpen
                                      ? 'border-[#04A7C2] bg-[#02515E] text-white'
                                      : 'border-border bg-card text-foreground hover:border-[#04A7C2] hover:text-teal-ink',
                                  )}
                                >
                                  <Zap className="h-3 w-3" /> Quick entry
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleInSet(setOpenBlockSettings, b.id)}
                                  aria-expanded={bSettingsOpen}
                                  data-testid={`button-block-details-${b.id}`}
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors',
                                    bSettingsOpen ? 'bg-selected text-selected-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                  )}
                                  title="Block instructions and defaults"
                                >
                                  <SlidersHorizontal className="h-3 w-3" />
                                  <span>Details</span>
                                  {(b.instructions || defSummary.length > 0) && <span className="h-1.5 w-1.5 rounded-full bg-[#04A7C2]" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updSession(s.id, (x) => ({ ...x, blocks: x.blocks.filter((y) => y.id !== b.id) }))}
                                  data-testid={`button-delete-block-${b.id}`}
                                  className="rounded p-1 text-muted-foreground hover:text-destructive"
                                  title="Delete block"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            )}

                            {/* Active defaults summary pill on the right (both draft and read-only) */}
                            {defSummary.length > 0 && !bSettingsOpen && (
                              <span className="hidden lg:inline-flex items-center gap-1 ml-auto font-mono text-[10px] text-muted-foreground" title="Defaults for new exercises in this block">
                                Defaults: {defSummary.join(' · ')}
                              </span>
                            )}
                          </div>

                          {/* Visible 1-line block instructions when set (and drawer closed) */}
                          {b.instructions && !bSettingsOpen && (
                            <div
                              onClick={() => !ro && toggleInSet(setOpenBlockSettings, b.id)}
                              className={cn(
                                'border-t border-border/60 bg-muted/15 px-3 py-1.5 text-xs text-muted-foreground italic',
                                !ro && 'cursor-pointer hover:text-foreground',
                              )}
                              data-testid={`text-block-instructions-${b.id}`}
                            >
                              {b.instructions}
                            </div>
                          )}

                          {/* Block details drawer: instructions + defaults */}
                          {bSettingsOpen && !ro && (
                            <div className="border-t border-border bg-muted/20 px-3 py-3 space-y-3" data-testid={`panel-block-details-${b.id}`}>
                              <div>
                                <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">
                                  Block instructions
                                </label>
                                <textarea
                                  rows={2}
                                  value={b.instructions ?? ''}
                                  onChange={(e) => updBlock(s.id, b.id, (x) => ({ ...x, instructions: e.target.value }))}
                                  placeholder="e.g. EMOM: start each set on the minute"
                                  data-testid={`textarea-block-instructions-${b.id}`}
                                  className="w-full rounded-md border border-input bg-input-bg px-2.5 py-1.5 text-xs outline-none focus:border-[#04A7C2]"
                                />
                              </div>
                              <div>
                                <div className="flex flex-wrap items-baseline justify-between gap-1 mb-1.5">
                                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                                    Defaults for new exercises
                                  </span>
                                  <span className="text-[11px] text-muted-foreground">
                                    Applied to + Exercise and Quick entry in this block
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                  <label className="space-y-1">
                                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Modality</span>
                                    <select
                                      className={selectClass}
                                      value={b.defaults?.modality ?? ''}
                                      onChange={(ev) =>
                                        updBlock(s.id, b.id, (x) => ({
                                          ...x,
                                          defaults: { ...x.defaults, modality: (ev.target.value || null) as Modality | null },
                                        }))
                                      }
                                      data-testid={`select-default-modality-${b.id}`}
                                    >
                                      <option value="">None</option>
                                      {MODALITIES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                  </label>
                                  <label className="space-y-1">
                                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Exercise type</span>
                                    <select
                                      className={selectClass}
                                      value={b.defaults?.exerciseType ?? ''}
                                      onChange={(ev) =>
                                        updBlock(s.id, b.id, (x) => ({
                                          ...x,
                                          defaults: { ...x.defaults, exerciseType: (ev.target.value || null) as ExerciseType | null },
                                        }))
                                      }
                                      data-testid={`select-default-type-${b.id}`}
                                    >
                                      <option value="">None</option>
                                      {EXERCISE_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                                    </select>
                                  </label>
                                  <label className="space-y-1">
                                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Default rest</span>
                                    <input
                                      value={b.defaults?.rest ?? ''}
                                      placeholder="e.g. 60s"
                                      onChange={(ev) =>
                                        updBlock(s.id, b.id, (x) => ({
                                          ...x,
                                          defaults: { ...x.defaults, rest: ev.target.value },
                                        }))
                                      }
                                      data-testid={`input-default-rest-${b.id}`}
                                      className={selectClass}
                                    />
                                  </label>
                                  <label className="space-y-1">
                                    <span className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Default RPE</span>
                                    <input
                                      value={b.defaults?.rpe ?? ''}
                                      placeholder="e.g. 7"
                                      onChange={(ev) =>
                                        updBlock(s.id, b.id, (x) => ({
                                          ...x,
                                          defaults: { ...x.defaults, rpe: ev.target.value },
                                        }))
                                      }
                                      data-testid={`input-default-rpe-${b.id}`}
                                      className={selectClass}
                                    />
                                  </label>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Inline quick entry composer */}
                          {isQuickOpen && !ro && (
                            <QuickEntryPanel
                              blockTitle={b.title}
                              defaults={b.defaults}
                              onClose={() => setQuickEntryBlockId(null)}
                              onAdd={(added) => {
                                updBlock(s.id, b.id, (x) => ({
                                  ...x,
                                  exercises: [...x.exercises, ...added.map((e) => ({ id: uid('ex'), ...e }))],
                                }));
                                toast({
                                  title: `Added ${added.length} exercise${added.length === 1 ? '' : 's'}`,
                                  description: `Added to ${b.title || 'block'}.`,
                                });
                              }}
                            />
                          )}

                          {b.exercises.length === 0 && (
                            <div className="px-6 py-2.5 text-xs italic text-muted-foreground">No exercises in this block.</div>
                          )}

                          {/* DESKTOP: Horizontal spreadsheet table */}
                          {b.exercises.length > 0 && (
                            <div className="hidden md:block overflow-x-auto">
                              <div className="min-w-[1000px]">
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
                                          onClick={() => toggleInSet(setOpenDetails, e.id)}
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
                                        <ExerciseDetailsPanel
                                          exercise={e}
                                          ro={ro}
                                          onUpdate={(p) => updEx(s.id, b.id, e.id, p)}
                                        />
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* MOBILE (< md): Compact stacked exercise cards with zero horizontal scrolling */}
                          {b.exercises.length > 0 && (
                            <div className="divide-y divide-border md:hidden">
                              {b.exercises.map((e) => {
                                const tags = exerciseTags(e);
                                const open = openDetails.has(e.id);
                                return (
                                  <div key={e.id} className={cn('px-3 py-2.5 space-y-2', open && 'bg-muted/20')}>
                                    <div className="flex items-start gap-2">
                                      <div className="min-w-0 flex-1">
                                        {ro ? (
                                          <div className="text-sm font-semibold text-foreground">{e.name || 'Untitled exercise'}</div>
                                        ) : (
                                          <input
                                            value={e.name}
                                            placeholder="Exercise name"
                                            onChange={(ev) => updEx(s.id, b.id, e.id, { name: ev.target.value })}
                                            className="h-8 w-full rounded-sm border border-input bg-input-bg px-2 text-sm font-semibold outline-none focus:border-[#04A7C2]"
                                          />
                                        )}
                                        {(tags || e.videoUrl) && (
                                          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                                            {tags && <span className={cn(e.required && 'text-teal-ink')}>{tags}</span>}
                                            {e.videoUrl && <PlayCircle className="h-3 w-3 text-teal-icon" />}
                                          </div>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => toggleInSet(setOpenDetails, e.id)}
                                        aria-expanded={open}
                                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground"
                                        title="Exercise details"
                                      >
                                        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
                                      </button>
                                      {!ro && (
                                        <button
                                          type="button"
                                          onClick={() => updBlock(s.id, b.id, (x) => ({ ...x, exercises: x.exercises.filter((y) => y.id !== e.id) }))}
                                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border text-muted-foreground hover:text-destructive"
                                          title="Delete exercise"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>

                                    {ro ? (
                                      <div className="space-y-1">
                                        <div className="font-mono text-xs text-teal-ink">{summarizePrescription(e)}</div>
                                        {e.notes && <p className="text-xs text-muted-foreground">{e.notes}</p>}
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-3 gap-1.5">
                                        {EXERCISE_FIELDS.filter((f) => f.key !== 'notes').map((f) => (
                                          <label key={f.key} className="space-y-0.5">
                                            <span className="block font-mono text-[9.5px] uppercase tracking-wider text-muted-foreground">{f.label}</span>
                                            <input
                                              value={e[f.key]}
                                              placeholder={f.ph}
                                              onChange={(ev) => updEx(s.id, b.id, e.id, { [f.key]: ev.target.value })}
                                              className={cn('h-7 w-full rounded-sm border border-input bg-input-bg px-1.5 text-xs outline-none focus:border-[#04A7C2]', f.mono && 'font-mono')}
                                            />
                                          </label>
                                        ))}
                                        <label className="col-span-3 space-y-0.5">
                                          <span className="block font-mono text-[9.5px] uppercase tracking-wider text-muted-foreground">Notes</span>
                                          <input
                                            value={e.notes}
                                            placeholder="Cue…"
                                            onChange={(ev) => updEx(s.id, b.id, e.id, { notes: ev.target.value })}
                                            className="h-7 w-full rounded-sm border border-input bg-input-bg px-2 text-xs outline-none focus:border-[#04A7C2]"
                                          />
                                        </label>
                                      </div>
                                    )}

                                    {open && (
                                      <ExerciseDetailsPanel
                                        exercise={e}
                                        ro={ro}
                                        compact
                                        onUpdate={(p) => updEx(s.id, b.id, e.id, p)}
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {!ro && (
                    <button
                      onClick={() =>
                        updSession(s.id, (x) => ({
                          ...x,
                          blocks: [...x.blocks, { id: uid('bl'), title: 'New block', blockType: null, exercises: [blankExercise()] }],
                        }))
                      }
                      data-testid={`button-add-block-${s.id}`}
                      className="flex w-full items-center justify-center gap-1.5 border-t border-dashed border-border py-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add block
                    </button>
                  )}
                </section>
              );
            })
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

function ExerciseDetailsPanel({
  exercise: e,
  ro,
  compact,
  onUpdate,
}: {
  exercise: Exercise;
  ro: boolean;
  compact?: boolean;
  onUpdate: (p: Partial<Exercise>) => void;
}) {
  return (
    <div
      className={cn(
        'grid gap-3 pt-1',
        compact
          ? 'grid-cols-2 pb-1'
          : 'px-9 pb-3 sm:grid-cols-[repeat(2,minmax(0,160px))_auto_minmax(0,1fr)] sm:items-end',
      )}
      data-testid={`panel-details-${e.id}`}
    >
      <label className="space-y-1">
        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Type</span>
        <select
          className={selectClass}
          disabled={ro}
          value={e.exerciseType ?? ''}
          onChange={(ev) => onUpdate({ exerciseType: (ev.target.value || null) as ExerciseType | null })}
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
          onChange={(ev) => onUpdate({ modality: (ev.target.value || null) as Modality | null })}
          data-testid={`select-modality-${e.id}`}
        >
          <option value="">Not set</option>
          {MODALITIES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
      <label className={cn('flex h-8 items-center gap-2 text-xs', compact && 'col-span-2', !ro && 'cursor-pointer')}>
        <input
          type="checkbox"
          disabled={ro}
          checked={e.required}
          onChange={(ev) => onUpdate({ required: ev.target.checked })}
          data-testid={`checkbox-required-${e.id}`}
        />
        Required
      </label>
      <label className={cn('space-y-1', compact && 'col-span-2')}>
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
            onChange={(ev) => onUpdate({ videoUrl: ev.target.value })}
            data-testid={`input-video-${e.id}`}
            className={selectClass}
          />
        )}
      </label>
    </div>
  );
}

function newSession(n: number): Session {
  return {
    id: uid('ss'),
    title: `Session ${n}`,
    dayOfWeek: 'Unscheduled',
    objective: '',
    instructions: '',
    blocks: [
      { id: uid('bl'), title: 'Warm-up', blockType: 'warmup', defaults: { modality: 'kettlebell' }, exercises: [] },
      { id: uid('bl'), title: 'Technique / Ballistics', blockType: 'main', defaults: { modality: 'kettlebell', rpe: '6' }, exercises: [] },
      { id: uid('bl'), title: 'Main Work', blockType: 'strength', defaults: { modality: 'kettlebell', rest: '60s', rpe: '7' }, exercises: [] },
      { id: uid('bl'), title: 'Conditioning / Finisher', blockType: 'conditioning', defaults: { modality: 'kettlebell', rest: '60s' }, exercises: [] },
    ],
  };
}
