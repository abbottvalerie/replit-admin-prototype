import {
  emptyExercise,
  type Block,
  type BlockDefaults,
  type BlockType,
  type DayOfWeek,
  type Exercise,
  type Feedback,
  type Session,
  type Week,
  type WorkspaceData,
} from './types';

let n = 0;
const id = (p: string) => `${p}-s${++n}`;
const iso = (d: number) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  return t.toISOString().slice(0, 10);
};

const ex = (name: string, f: Partial<Omit<Exercise, 'id' | 'name'>>): Exercise => ({
  ...emptyExercise(),
  id: id('ex'),
  name,
  modality: 'kettlebell',
  ...f,
});

const block = (
  title: string,
  blockType: BlockType | null,
  exercises: Exercise[],
  opts?: { instructions?: string; defaults?: BlockDefaults },
): Block => ({
  id: id('bl'),
  title,
  blockType,
  instructions: opts?.instructions,
  defaults: opts?.defaults,
  exercises,
});

function snatchSession(week: number, s: number, bump: boolean): Session {
  const bell = week <= 3 ? '16kg' : '20kg';
  const cadence = 14 + week + (s === 2 ? 2 : 0);
  const titles = ['Day A — Volume', 'Day B — Cadence', 'Day C — Test Sim'];
  const days: DayOfWeek[] = [1, 3, 5]; // Mon, Wed, Fri
  const objectives = [
    `Build snatch volume at ${bell} with crisp lockouts`,
    `Hold ${cadence} rpm pace without rushing the hand switch`,
    week === 4 ? '5-minute snatch test check-in at target cadence' : `Test simulation and grip resilience at ${bell}`,
  ];
  const instructions = [
    'Chalk lightly before the snatch block. Film your last two EMOM minutes from a 45-degree front angle if your lockout feels soft.',
    'Use a metronome or interval timer set to the target RPM. Stop the set early if a callus starts to pinch and log it in feedback.',
    undefined,
  ];
  const conditioning =
    s === 1
      ? ex('Double KB Front Squat', { exerciseType: 'squat', sets: '4', reps: '6', weight: '2x16kg', rpe: '7', rest: '90s', notes: 'Elbows tight to ribs. 3s down.' })
      : s === 2
        ? ex('Farmer Carry', { exerciseType: 'carry', sets: '3', time: '0:45', weight: '2x24kg', rest: '60s', notes: 'Grip recovery — crush the handle' })
        : ex('Suitcase Carry', { exerciseType: 'carry', sets: '2', time: '1:00', weight: '24kg', rest: '60s', notes: 'Per side, no lean' });

  return {
    id: id('ss'),
    title: titles[s - 1],
    dayOfWeek: days[s - 1],
    objective: objectives[s - 1],
    instructions: instructions[s - 1],
    blocks: [
      block(
        'Warm-up',
        'Warm-up',
        [
          ex('Halo', { exerciseType: 'other', sets: '2', reps: '5/5', weight: '12kg', notes: 'Slow. Ribs down, glutes on' }),
          ex('Goblet Squat Pry', { exerciseType: 'squat', sets: '2', time: '0:45', weight: '16kg', notes: 'Pry knees out at bottom' }),
        ],
        {
          instructions: 'Move unhurried through both drills — aim for warm shoulders and open hips, zero fatigue.',
          defaults: { modality: 'kettlebell' },
        },
      ),
      block(
        'Technique / Ballistics',
        'Main',
        [
          ex('Two-hand Swing', { exerciseType: 'hinge', sets: '5', reps: '10', weight: '24kg', rpe: '6', rest: '30s', notes: 'Hike pass high, snap hips' }),
          ex('High Pull', { exerciseType: 'snatch', sets: '3', reps: '5/5', weight: bell, rpe: '6', rest: '45s', notes: 'Pull the bell back, not up' }),
        ],
        {
          defaults: { modality: 'kettlebell', rpe: '6', rest: '45s' },
        },
      ),
      block(
        'Snatch Volume',
        'Strength',
        [
          ex(s === 3 ? 'Snatch Test Simulation' : 'Snatch EMOM', {
            exerciseType: 'snatch',
            required: true,
            sets: s === 3 ? '1' : String(8 + week + (bump ? 2 : 0)),
            reps: s === 3 ? '100 total' : '6/6',
            weight: bell,
            rpe: s === 3 ? '9' : '7',
            time: s === 3 ? '5:00' : `${8 + week}:00`,
            rpm: String(cadence),
            rest: s === 3 ? '' : 'Rest of min',
            notes: s === 3 ? 'Switch hands freely; hold cadence, no sprints' : 'Tame the arc, punch through at top',
          }),
        ],
        {
          instructions: s === 3 ? 'Set a 5:00 countdown clock. Switch hands as often as needed to protect grip.' : 'EMOM: start each set on the minute. Shake out forearms during the remaining seconds.',
          defaults: { modality: 'kettlebell', exerciseType: 'snatch', rpe: '7', rest: 'Rest of min' },
        },
      ),
      block(
        'Conditioning / Finisher',
        'Conditioning',
        [conditioning],
        {
          defaults: { modality: 'kettlebell', rest: '60s' },
        },
      ),
    ],
  };
}

const SNATCH_WEEK_META: { title: string; notes?: string }[] = [
  { title: 'Base groove', notes: 'Dial in bell path and breathing. Keep every EMOM set crisp at RPE 7 or below.' },
  { title: 'Volume build' },
  { title: 'Cadence push', notes: 'Watch right-hand grip fatigue on Day B. Tape early rather than tearing a callus.' },
  { title: 'Deload & test check', notes: 'Deload week: keep RPE under 7 on all non-test work. File calluses before Day C.' },
];

function snatchWeeks(count: number, bump = false): Week[] {
  return Array.from({ length: count }, (_, i) => ({
    id: id('wk'),
    number: i + 1,
    title: SNATCH_WEEK_META[i]?.title,
    notes: SNATCH_WEEK_META[i]?.notes,
    sessions: [1, 2, 3].map((s) => snatchSession(i + 1, s, bump)),
  }));
}

function swingWeeks(): Week[] {
  const days: (DayOfWeek | null)[] = [2, 4, null]; // Tue, Thu, unscheduled
  const objectives = [
    'Groove the hip hinge before adding ballistic speed',
    'Build crisp two-hand swing timing and float',
    'Optional weekend strength pairing and trunk stability',
  ];
  return [1, 2].map((w) => ({
    id: id('wk'),
    number: w,
    title: w === 1 ? 'Hinge foundations' : 'Ballistic timing',
    notes: w === 1 ? 'Keep loads light. Every rep starts and ends with a clean hike-and-park.' : undefined,
    sessions: [1, 2, 3].map((s) => ({
      id: id('ss'),
      title: ['Hinge Patterning', 'Swing Practice', 'Strength Pairing'][s - 1],
      dayOfWeek: days[s - 1],
      objective: objectives[s - 1],
      instructions: s === 1 ? 'Stand barefoot or in flat shoes. Rest as long as needed so every hinge looks identical.' : undefined,
      blocks: [
        block(
          'Warm-up',
          'Mobility',
          [ex('Hip Hinge Dowel Drill', { exerciseType: 'hinge', modality: 'other', sets: '2', reps: '8', notes: 'Three points of contact. Slow down, fast up.' })],
          { defaults: { modality: 'bodyweight' } },
        ),
        block(
          'Technique',
          'Main',
          [
            ex('Kettlebell Deadlift', { exerciseType: 'hinge', required: true, sets: '3', reps: '8', weight: w === 1 ? '16kg' : '20kg', rpe: '6', rest: '60s', notes: 'Bell between mid-foot' }),
            ex('Hike & Park', { exerciseType: 'hinge', sets: '5', reps: '1', weight: '12kg', rest: '20s', notes: 'Wrists high in the groin' }),
          ],
          { defaults: { modality: 'kettlebell', exerciseType: 'hinge', rpe: '6', rest: '60s' } },
        ),
        block(
          'Swing Volume',
          'Conditioning',
          [
            ex('Two-hand Swing', { exerciseType: 'hinge', required: true, sets: String(5 + w * 2), reps: '10', weight: '12kg', rpe: '6', rest: '45s', notes: 'Float, then attack the backswing' }),
          ],
          {
            instructions: 'Stop the set if your lower back rounds or the bell drops below knee height.',
            defaults: { modality: 'kettlebell', exerciseType: 'hinge', rest: '45s', rpe: '6' },
          },
        ),
        block(
          'Finisher',
          'Accessory',
          [ex('Plank', { exerciseType: 'other', modality: 'bodyweight', sets: '3', time: '0:30', rest: '30s', notes: 'Squeeze everything' })],
          { defaults: { modality: 'bodyweight', rest: '30s' } },
        ),
      ],
    })),
  }));
}

export function seedPopulated(): WorkspaceData {
  const prg = 'prg-snatch';
  const v1 = 'ver-snatch-1';
  const v2 = 'ver-snatch-2';
  const v3 = 'ver-snatch-3';
  const fb = (athleteId: string, week: number, session: number, effort: Feedback['effort'], note: string, daysAgo: number): Feedback => ({
    id: id('fb'),
    athleteId,
    programId: prg,
    versionId: v2,
    week,
    session,
    sessionName: ['Day A — Volume', 'Day B — Cadence', 'Day C — Test Sim'][session - 1],
    effort,
    note,
    date: iso(-daysAgo),
  });
  return {
    coach: {
      name: 'Sam Rivera',
      email: 'sam@riverakettlebell.com',
      business: 'Rivera Kettlebell Coaching',
      location: 'Galway, Ireland',
      bio: 'Snatch test prep, swing fundamentals and honest strength work. Every rep logged, every athlete seen.',
      certifications: ['StrongFirst SFG II', 'Kettlebell Sport Coach (IKSFA)'],
      timezone: 'Europe/Dublin',
    },
    trialDaysLeft: 9,
    athletes: [
      { id: 'ath-aoife', firstName: 'Aoife', lastName: 'Gallagher', email: 'aoife.gallagher@mail.ie', status: 'active', invitedDaysAgo: 41, joinedDaysAgo: 40, assignment: { programId: prg, versionId: v2, startDate: iso(-28) } },
      { id: 'ath-ben', firstName: 'Ben', lastName: 'Kowalski', email: 'ben.kowalski@proton.me', status: 'active', invitedDaysAgo: 22, joinedDaysAgo: 21, assignment: { programId: prg, versionId: v2, startDate: iso(-14) } },
      { id: 'ath-chloe', firstName: 'Chloe', lastName: 'Tan', email: 'chloe.tan@fastmail.com', status: 'active', invitedDaysAgo: 8, joinedDaysAgo: 6, assignment: null },
      { id: 'ath-dan', firstName: 'Dan', lastName: "O'Connor", email: 'dan.oconnor@gmail.com', status: 'invited', invitedDaysAgo: 3, assignment: null },
      { id: 'ath-fiona', firstName: 'Fiona', lastName: 'Brennan', email: 'fiona.brennan@mail.ie', status: 'pending', invitedDaysAgo: 4, joinedDaysAgo: 2, seatActivationAt: iso(16), assignment: null },
      { id: 'ath-erin', firstName: 'Erin', lastName: 'Patel', email: 'erin.patel@outlook.com', status: 'removed', invitedDaysAgo: 60, joinedDaysAgo: 58, assignment: null },
    ],
    programs: [
      {
        id: prg,
        name: '12-week Snatch Test Prep',
        description: 'Builds to the 100-rep / 5-minute snatch test with a 24kg (men) or 16kg (women). Cadence-led EMOMs, grip resilience, weekly test simulation.',
        versions: [
          { id: v1, number: 1, status: 'archived', createdAt: iso(-120), publishedAt: iso(-118), changelog: 'Original block — too much volume in week 3', weeks: snatchWeeks(2) },
          { id: v2, number: 2, status: 'published', createdAt: iso(-60), publishedAt: iso(-45), changelog: 'Reduced week 3 volume, added carries for grip', weeks: snatchWeeks(4) },
          { id: v3, number: 3, status: 'draft', createdAt: iso(-2), changelog: 'Two extra EMOM minutes per week; tighter cadence targets', weeks: snatchWeeks(4, true) },
        ],
      },
      {
        id: 'prg-swing',
        name: 'Beginner Swing Foundations',
        description: 'Four weeks from deadlift to a confident two-hand swing. For new lifters and returning athletes.',
        versions: [{ id: 'ver-swing-1', number: 1, status: 'draft', createdAt: iso(-5), changelog: 'First draft', weeks: swingWeeks() }],
      },
    ],
    feedback: [
      fb('ath-aoife', 1, 1, 'Easy', 'Felt smooth. 16kg moving well, could have done more EMOM rounds.', 26),
      fb('ath-aoife', 1, 2, 'Moderate', 'Cadence at 16 rpm was fine until minute 7, then forearm pump.', 24),
      fb('ath-aoife', 2, 1, 'Moderate', 'Lockouts solid. Left hand slightly slower on the drop.', 19),
      fb('ath-aoife', 2, 3, 'Hard', 'Test sim: 84 reps in 5:00. Gassed after minute 3.', 15),
      fb('ath-aoife', 3, 1, 'Moderate', 'Better breathing pattern — exhaling on the float.', 12),
      fb('ath-aoife', 3, 2, 'Hard', 'Grip fatigue from minute 9. Right-hand callus hotspot at 16kg 18 rpm cadence — taped for the last 3 rounds. Should I shave the callus?', 10),
      fb('ath-aoife', 4, 1, 'Moderate', 'Callus filed down, no hotspot today. Kept 18 rpm.', 5),
      fb('ath-ben', 1, 1, 'Easy', 'Swings at 24kg felt light. Snatch EMOM clean.', 12),
      fb('ath-ben', 1, 3, 'Moderate', 'Test sim 92 reps. Lost a few seconds on hand switches.', 9),
      fb('ath-ben', 2, 1, 'Moderate', 'Crisp lockouts at 24kg, no elbow bend. Lats felt it the next morning.', 5),
      fb('ath-ben', 2, 2, 'Easy', 'Cadence day felt great. 17 rpm comfortable, could push to 18.', 3),
    ],
  };
}

export function seedFresh(): WorkspaceData {
  return {
    coach: { name: 'New Coach', email: 'you@yourbusiness.com', business: '', location: '', bio: '', certifications: [], timezone: 'Europe/Dublin' },
    trialDaysLeft: 9,
    athletes: [],
    programs: [],
    feedback: [],
  };
}
