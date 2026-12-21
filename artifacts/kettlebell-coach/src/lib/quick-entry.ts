import { emptyExercise, type BlockDefaults, type Exercise } from './types';

export interface ParsedQuickLine {
  raw: string;
  exercise: Omit<Exercise, 'id'>;
  inherited: {
    modality?: boolean;
    exerciseType?: boolean;
    rest?: boolean;
    rpe?: boolean;
  };
  warning?: string;
}

/**
 * Parses a single quick-entry line into Exercise fields and applies block defaults.
 *
 * Supported tokens (any order):
 * - weight:  @24kg, @2x24kg, @35lb, @16-20kg
 * - rest:    rest 60s, rest 1:30, rest 2min, rest 90 (seconds)
 * - rpe:     rpe 7, rpe 7.5, rpe 7-8
 * - cadence: 18rpm, 18 rpm, 16-18rpm
 * - sets x time: 3x 0:45, 3 x 30s, 3x5min
 * - sets x reps: 5x10, 5 x 8-10, 5x10/10
 * - standalone time: 0:45, 30s, 5min
 * - remaining text becomes the exercise name
 */
export function parseQuickEntryLine(line: string, defaults?: BlockDefaults): ParsedQuickLine {
  let restOfLine = line.trim();
  const base = emptyExercise(defaults);

  let weight = '';
  let rest = '';
  let rpe = '';
  let rpm = '';
  let sets = '';
  let reps = '';
  let time = '';

  const pull = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = restOfLine.match(re);
    if (m) {
      fn(m);
      restOfLine = restOfLine.replace(re, ' ');
    }
  };

  // 1. Weight (@24kg, @2x24kg, @35lb, @16-20kg) — pull first so @2x24kg isn't treated as sets x reps
  pull(/@\s*(\d+(?:\.\d+)?(?:\s*[x×]\s*\d+(?:\.\d+)?)?(?:-\d+(?:\.\d+)?)?\s*(?:kg|lb|lbs)?)\b/i, (m) => {
    weight = m[1].replace(/\s+/g, '');
  });

  // 2. Rest (rest 60s, rest 1:30, rest 2min, rest 2m; a bare number is seconds: rest 90 → 90s)
  pull(/\brest\s+(\d+:\d{2}|\d+(?:\.\d+)?(?:\s*(?:secs?|s|mins?|m))?)\b/i, (m) => {
    const value = m[1].replace(/\s+/g, '');
    rest = /^\d+(?:\.\d+)?$/.test(value) ? `${value}s` : value;
  });

  // 3. RPE (rpe 7, rpe 7.5, rpe 7-8)
  pull(/\brpe\s*(\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)\b/i, (m) => {
    rpe = m[1];
  });

  // 4. Cadence (18rpm, 18 rpm, 16-18rpm)
  pull(/\b(\d+(?:-\d+)?)\s*rpm\b/i, (m) => {
    rpm = m[1];
  });

  // 5. Sets x time (3x 0:45, 3 x 30s, 3x5min)
  pull(/\b(\d+)\s*[x×]\s*(\d+:\d{2}|\d+(?:\.\d+)?\s*(?:secs?|s|mins?|m))\b/i, (m) => {
    sets = m[1];
    time = m[2].replace(/\s+/g, '');
  });

  // 6. Sets x reps (5x10, 5 x 8-10, 5x10/10)
  if (!sets) {
    pull(/\b(\d+)\s*[x×]\s*(\d+(?:[-/]\d+)?)\b/i, (m) => {
      sets = m[1];
      reps = m[2];
    });
  }

  // 7. Standalone time (0:45, 30s, 5min)
  if (!time) {
    pull(/\b(\d+:\d{2}|\d+(?:\.\d+)?\s*(?:secs?|s|mins?))\b/i, (m) => {
      time = m[1].replace(/\s+/g, '');
    });
  }

  const name = restOfLine
    .replace(/\s+/g, ' ')
    .replace(/^[-–—,:;]+|[-–—,:;]+$/g, '')
    .trim();

  const inherited: ParsedQuickLine['inherited'] = {};
  if (!rest && defaults?.rest) {
    rest = defaults.rest;
    inherited.rest = true;
  }
  if (!rpe && defaults?.rpe) {
    rpe = defaults.rpe;
    inherited.rpe = true;
  }
  if (defaults?.modality) inherited.modality = true;
  if (defaults?.exerciseType) inherited.exerciseType = true;

  const exercise: Omit<Exercise, 'id'> = {
    ...base,
    name,
    sets,
    reps,
    weight,
    time,
    rpm,
    rpe,
    rest,
  };

  const warning = !name ? 'No exercise name found — add a name before the sets/reps.' : undefined;
  return { raw: line, exercise, inherited, warning };
}

export function parseQuickEntryText(text: string, defaults?: BlockDefaults): ParsedQuickLine[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .map((l) => parseQuickEntryLine(l, defaults));
}
