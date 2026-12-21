/**
 * An athlete's seat, using the platform's coach_assignments statuses (spec 07-coaching):
 * - invited: invite sent, not accepted. No seat.
 * - pending: accepted, but they already pay for Athlete Pro themselves. They keep
 *   it until their renewal date (seatActivationAt), it's set not to renew, and
 *   then they move onto the coach's seat. No billed seat until then.
 * - active: on the coach's seat (billed).
 * - removed: the platform's `terminated`. Final: "Re-invite" sends a new invite.
 */
export type AthleteStatus = 'invited' | 'pending' | 'active' | 'removed';
export const ATHLETE_STATUS_LABEL: Record<AthleteStatus, string> = {
  invited: 'Invited',
  pending: 'Pending activation',
  active: 'Active',
  removed: 'Removed',
};
export type VersionStatus = 'draft' | 'published' | 'archived';
export type Effort = 'Easy' | 'Moderate' | 'Hard';

// Exercise types and modalities: the platform's enums (packages/core/src/schemas/programs.ts).
export const EXERCISE_TYPES = [
  { value: 'snatch', label: 'Snatch' },
  { value: 'jerk', label: 'Jerk' },
  { value: 'longcycle', label: 'Long cycle' },
  { value: 'clean', label: 'Clean' },
  { value: 'halfsnatch', label: 'Half snatch' },
  { value: 'press', label: 'Press' },
  { value: 'squat', label: 'Squat' },
  { value: 'hinge', label: 'Hinge' },
  { value: 'row', label: 'Row' },
  { value: 'carry', label: 'Carry' },
  { value: 'interval', label: 'Interval' },
  { value: 'other', label: 'Other' },
] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number]['value'];

export const MODALITIES = [
  { value: 'kettlebell', label: 'Kettlebell' },
  { value: 'barbell', label: 'Barbell' },
  { value: 'dumbbell', label: 'Dumbbell' },
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'bike', label: 'Bike' },
  { value: 'rower', label: 'Rower' },
  { value: 'run', label: 'Run' },
  { value: 'other', label: 'Other' },
] as const;
export type Modality = (typeof MODALITIES)[number]['value'];

/**
 * Days as the platform stores them (program_sessions.day_of_week): 0–6 with
 * Sunday = 0, and null for an unscheduled session. Listed Monday-first for
 * coaches. Careful: Sunday is 0, so check `!= null`, never truthiness.
 */
export const DAYS_OF_WEEK = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 0, label: 'Sunday' },
] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number]['value'];
export const dayLabel = (d: DayOfWeek | null | undefined) =>
  d == null ? null : (DAYS_OF_WEEK.find((x) => x.value === d)?.label ?? null);

/**
 * Block types as the platform stores them (program_blocks.block_type): the
 * label itself. A block with no type ("Custom") is null.
 */
export const BLOCK_TYPES = ['Warm-up', 'Main', 'Accessory', 'Conditioning', 'Strength', 'Mobility'] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

/**
 * Starting values for new exercises in a block (quick entry and "+ Exercise").
 * Saved with the block, so they carry into published versions and duplicates
 * (kept by Val, 2026-12-21). The platform doesn't store these yet: building it
 * needs a `defaults` column on program_blocks (simplify slice 42).
 */
export interface BlockDefaults {
  modality?: Modality | null;
  exerciseType?: ExerciseType | null;
  rest?: string;
  rpe?: string;
}

/**
 * Mirrors the platform's program exercise (ProgramBlockExercise + its
 * prescription). The platform stores sets, reps, weight, time, rpm and rpe as
 * ranges whose `label` holds what the coach typed, so plain strings here map
 * straight across. There is no tempo field.
 */
export interface Exercise {
  id: string;
  name: string;
  exerciseType: ExerciseType | null;
  modality: Modality | null;
  sets: string;
  reps: string;
  weight: string;
  time: string;
  /** Cadence, in reps per minute. */
  rpm: string;
  rpe: string;
  rest: string;
  required: boolean;
  videoUrl: string;
  notes: string;
}

export const emptyExercise = (defaults?: BlockDefaults): Omit<Exercise, 'id'> => ({
  name: '',
  exerciseType: defaults?.exerciseType ?? null,
  modality: defaults?.modality ?? null,
  sets: '',
  reps: '',
  weight: '',
  time: '',
  rpm: '',
  rpe: defaults?.rpe ?? '',
  rest: defaults?.rest ?? '',
  required: false,
  videoUrl: '',
  notes: '',
});

export const labelOf = <T extends { value: string; label: string }>(list: readonly T[], value: string | null) =>
  list.find((o) => o.value === value)?.label ?? null;

/** The platform's one-line summary, e.g. "5 × 10 • @ 24kg • 18 RPM • RPE 7 • Rest 30s". */
export function summarizePrescription(e: Omit<Exercise, 'id'>): string {
  const parts: string[] = [];
  if (e.sets && e.reps) parts.push(`${e.sets} × ${e.reps}`);
  else if (e.sets && e.time) parts.push(`${e.sets} × ${e.time}`);
  else if (e.time) parts.push(e.time);
  if (e.weight) parts.push(`@ ${e.weight}`);
  if (e.rpm) parts.push(`${e.rpm} RPM`);
  if (e.rpe) parts.push(`RPE ${e.rpe}`);
  if (e.rest) parts.push(`Rest ${e.rest}`);
  return parts.length ? parts.join(' • ') : 'No prescription yet';
}

export interface Block {
  id: string;
  title: string;
  blockType: BlockType | null;
  instructions?: string;
  defaults?: BlockDefaults;
  exercises: Exercise[];
}

export interface Session {
  id: string;
  title: string;
  dayOfWeek?: DayOfWeek | null;
  objective?: string;
  instructions?: string;
  blocks: Block[];
}

export interface Week {
  id: string;
  number: number;
  title?: string;
  notes?: string;
  sessions: Session[];
}

export interface Version {
  id: string;
  number: number;
  status: VersionStatus;
  createdAt: string;
  publishedAt?: string;
  changelog: string;
  weeks: Week[];
}
export interface Program { id: string; name: string; description: string; versions: Version[] }
export interface Assignment { programId: string; versionId: string; startDate: string }
export interface Athlete {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  status: AthleteStatus;
  invitedDaysAgo: number;
  joinedDaysAgo?: number;
  resent?: boolean;
  /** Pending only: when their own Athlete Pro ends and they move onto the coach's seat. */
  seatActivationAt?: string;
  assignment: Assignment | null;
}
export interface Feedback {
  id: string;
  athleteId: string;
  programId: string;
  versionId: string;
  week: number;
  session: number;
  sessionName: string;
  effort: Effort;
  note: string;
  date: string;
}
export interface Coach {
  name: string;
  email: string;
  business: string;
  location: string;
  bio: string;
  /** Any number, e.g. "StrongFirst SFG II". Shown on invites. */
  certifications: string[];
  timezone: string;
}
export interface WorkspaceData {
  coach: Coach;
  trialDaysLeft: number;
  athletes: Athlete[];
  programs: Program[];
  feedback: Feedback[];
}

/** The columns of the week editor's exercise row, in order. */
export type RowField = 'sets' | 'reps' | 'weight' | 'time' | 'rpm' | 'rpe' | 'rest' | 'notes';
export const EXERCISE_FIELDS: { key: RowField; label: string; ph: string; mono?: boolean }[] = [
  { key: 'sets', label: 'Sets', ph: '5' },
  { key: 'reps', label: 'Reps', ph: '10/10' },
  { key: 'weight', label: 'Weight', ph: '16kg', mono: true },
  { key: 'time', label: 'Time', ph: '5:00', mono: true },
  { key: 'rpm', label: 'RPM', ph: '18', mono: true },
  { key: 'rpe', label: 'RPE', ph: '7' },
  { key: 'rest', label: 'Rest', ph: '60s' },
  { key: 'notes', label: 'Notes', ph: 'Cue...' },
];
