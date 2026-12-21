import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { seedPopulated, seedFresh } from './seed';
import type { Athlete, Coach, Feedback, Program, Version, Week, WorkspaceData } from './types';

export type Mode = 'populated' | 'fresh';

/** Prototype: days until a sample athlete's own Athlete Pro renews. */
export const OWN_PRO_RENEWAL_DAYS = 18;

let counter = 1000;
export const uid = (p: string) => `${p}-${++counter}`;
export const isoDaysFromToday = (d: number) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  return t.toISOString().slice(0, 10);
};

function cloneWeeks(weeks: Week[]): Week[] {
  return weeks.map((w) => ({
    ...w,
    id: uid('wk'),
    sessions: w.sessions.map((s) => ({
      ...s,
      id: uid('ss'),
      blocks: s.blocks.map((b) => ({
        ...b,
        id: uid('bl'),
        defaults: b.defaults ? { ...b.defaults } : undefined,
        exercises: b.exercises.map((e) => ({ ...e, id: uid('ex') })),
      })),
    })),
  }));
}

interface Ctx {
  mode: Mode;
  setMode: (m: Mode) => void;
  data: WorkspaceData;
  updateCoach: (p: Partial<Coach>) => void;
  inviteAthlete: (a: { firstName: string; lastName: string; email: string }) => Athlete;
  resendInvite: (id: string) => void;
  removeAthlete: (id: string) => void;
  restoreAthlete: (id: string) => void;
  /** 'ownPro': they already pay for Athlete Pro, so they go to Pending activation. */
  acceptInvite: (id: string, billing?: 'none' | 'ownPro') => void;
  /** Prototype: their renewal date has passed, so they move onto the coach's seat. */
  activateSeat: (id: string) => void;
  createProgram: (name: string, description: string) => Program;
  duplicateVersion: (programId: string, versionId: string) => Version | undefined;
  publishVersion: (programId: string, versionId: string) => void;
  archiveVersion: (programId: string, versionId: string) => void;
  assignAthletes: (ids: string[], programId: string, versionId: string, startDate: string) => void;
  moveAthletes: (ids: string[], versionId: string) => void;
  unassignAthlete: (id: string) => void;
  editWeeks: (programId: string, versionId: string, fn: (w: Week[]) => Week[]) => void;
}

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('populated');
  const [all, setAll] = useState<Record<Mode, WorkspaceData>>(() => ({ populated: seedPopulated(), fresh: seedFresh() }));
  // A published version can be assigned to many athletes, each with their own
  // start date (decided with Val, 2026-12-21; matches the platform). Each
  // athlete is on at most one program at a time.
  const data = all[mode];

  const patch = useCallback(
    (fn: (d: WorkspaceData) => WorkspaceData) => setAll((prev) => ({ ...prev, [mode]: fn(prev[mode]) })),
    [mode],
  );
  const patchAthletes = useCallback(
    (fn: (a: Athlete) => Athlete, ids: string[]) =>
      patch((d) => ({ ...d, athletes: d.athletes.map((a) => (ids.includes(a.id) ? fn(a) : a)) })),
    [patch],
  );
  const patchProgram = useCallback(
    (programId: string, fn: (p: Program) => Program) =>
      patch((d) => ({ ...d, programs: d.programs.map((p) => (p.id === programId ? fn(p) : p)) })),
    [patch],
  );

  const value = useMemo<Ctx>(
    () => ({
      mode,
      setMode,
      data,
      updateCoach: (p) => patch((d) => ({ ...d, coach: { ...d.coach, ...p } })),
      inviteAthlete: (a) => {
        const athlete: Athlete = { id: uid('ath'), ...a, status: 'invited', invitedDaysAgo: 0, assignment: null };
        patch((d) => ({ ...d, athletes: [...d.athletes, athlete] }));
        return athlete;
      },
      resendInvite: (id) => patchAthletes((a) => ({ ...a, invitedDaysAgo: 0, resent: true }), [id]),
      removeAthlete: (id) => patchAthletes((a) => ({ ...a, status: 'removed', assignment: null, seatActivationAt: undefined }), [id]),
      restoreAthlete: (id) => patchAthletes((a) => ({ ...a, status: 'invited', invitedDaysAgo: 0 }), [id]),
      acceptInvite: (id, billing = 'none') =>
        patchAthletes(
          (a) =>
            billing === 'ownPro'
              ? { ...a, status: 'pending', joinedDaysAgo: 0, seatActivationAt: isoDaysFromToday(OWN_PRO_RENEWAL_DAYS) }
              : { ...a, status: 'active', joinedDaysAgo: 0, seatActivationAt: undefined },
          [id],
        ),
      activateSeat: (id) =>
        patchAthletes((a) => (a.status === 'pending' ? { ...a, status: 'active', seatActivationAt: undefined } : a), [id]),
      createProgram: (name, description) => {
        const program: Program = {
          id: uid('prg'),
          name,
          description,
          versions: [
            {
              id: uid('ver'),
              number: 1,
              status: 'draft',
              createdAt: isoDaysFromToday(0),
              changelog: 'First draft',
              weeks: [{ id: uid('wk'), number: 1, sessions: [] }],
            },
          ],
        };
        patch((d) => ({ ...d, programs: [...d.programs, program] }));
        return program;
      },
      duplicateVersion: (programId, versionId) => {
        const p = data.programs.find((x) => x.id === programId);
        const src = p?.versions.find((v) => v.id === versionId);
        if (!p || !src) return undefined;
        const nv: Version = {
          id: uid('ver'),
          number: Math.max(...p.versions.map((v) => v.number)) + 1,
          status: 'draft',
          createdAt: isoDaysFromToday(0),
          changelog: `Duplicated from v${src.number}`,
          weeks: cloneWeeks(src.weeks),
        };
        patchProgram(programId, (pp) => ({ ...pp, versions: [...pp.versions, nv] }));
        return nv;
      },
      publishVersion: (programId, versionId) =>
        patchProgram(programId, (p) => ({
          ...p,
          versions: p.versions.map((v) => (v.id === versionId ? { ...v, status: 'published', publishedAt: isoDaysFromToday(0) } : v)),
        })),
      archiveVersion: (programId, versionId) =>
        patchProgram(programId, (p) => ({
          ...p,
          versions: p.versions.map((v) => (v.id === versionId ? { ...v, status: 'archived' } : v)),
        })),
      // Assigns every selected athlete to this version; anyone already on another
      // program switches to this one. Other athletes on the program are untouched.
      assignAthletes: (ids, programId, versionId, startDate) =>
        patchAthletes((a) => ({ ...a, assignment: { programId, versionId, startDate } }), ids),
      moveAthletes: (ids, versionId) =>
        patchAthletes((a) => (a.assignment ? { ...a, assignment: { ...a.assignment, versionId } } : a), ids),
      unassignAthlete: (id) => patchAthletes((a) => ({ ...a, assignment: null }), [id]),
      editWeeks: (programId, versionId, fn) =>
        patchProgram(programId, (p) => ({
          ...p,
          versions: p.versions.map((v) => (v.id === versionId ? { ...v, weeks: fn(v.weeks) } : v)),
        })),
    }),
    [mode, data, patch, patchAthletes, patchProgram],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error('useStore outside provider');
  return c;
}

export const fullName = (a: { firstName: string; lastName: string }) => `${a.firstName} ${a.lastName}`;
export const initials = (a: { firstName: string; lastName: string }) => `${a.firstName[0] ?? ''}${a.lastName[0] ?? ''}`.toUpperCase();

export function setupProgress(d: WorkspaceData) {
  const steps = {
    business: d.coach.business.trim().length > 0,
    invite: d.athletes.some((a) => a.status !== 'removed'),
    program: d.programs.length > 0,
    assign: d.athletes.some((a) => a.assignment && a.status !== 'removed'),
  };
  return { steps, done: Object.values(steps).filter(Boolean).length };
}

export function athletesOnVersion(d: WorkspaceData, versionId: string) {
  return d.athletes.filter((a) => a.status !== 'removed' && a.assignment?.versionId === versionId);
}

export type { Feedback };
