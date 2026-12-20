export type AthleteStatus = 'active' | 'invited' | 'removed';
export type VersionStatus = 'draft' | 'published' | 'archived';
export type Effort = 'Easy' | 'Moderate' | 'Hard';

export interface Exercise {
  id: string;
  name: string;
  sets: string;
  reps: string;
  weight: string;
  rpe: string;
  duration: string;
  tempo: string;
  cadence: string;
  rest: string;
  notes: string;
}
export interface Block { id: string; name: string; exercises: Exercise[] }
export interface Session { id: string; name: string; blocks: Block[] }
export interface Week { id: string; number: number; sessions: Session[] }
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
  certification: string;
  timezone: string;
}
export interface WorkspaceData {
  coach: Coach;
  trialDaysLeft: number;
  athletes: Athlete[];
  programs: Program[];
  feedback: Feedback[];
}

export const EXERCISE_FIELDS: { key: keyof Omit<Exercise, 'id' | 'name'>; label: string; ph: string }[] = [
  { key: 'sets', label: 'Sets', ph: '5' },
  { key: 'reps', label: 'Reps', ph: '10/10' },
  { key: 'weight', label: 'Weight', ph: '16kg' },
  { key: 'rpe', label: 'RPE', ph: '7' },
  { key: 'duration', label: 'Duration', ph: '5:00' },
  { key: 'tempo', label: 'Tempo', ph: '2-0-X' },
  { key: 'cadence', label: 'Cadence', ph: '18 rpm' },
  { key: 'rest', label: 'Rest', ph: '60s' },
  { key: 'notes', label: 'Notes', ph: 'Cue...' },
];
