import type { Athlete } from './types';

/**
 * The coach plan. Every price and seat rule in the prototype reads from here.
 *
 * Sources (2026-12-21):
 * - Val: Coach Pro is A$25/month or A$250/year, and each extra athlete seat
 *   is A$1.29 (per month).
 * - Platform seed (`billing_plans`, migration 20251012120826): A$25/month,
 *   10 athletes included, A$1.29 per extra athlete, 30-day trial.
 *   NOTE: the seed has the annual plan at A$270, not A$250. Prod prices come
 *   from Stripe, so confirm the annual price there.
 * - Assumption, per the simplify plan (slice 13): pending invites do NOT use
 *   a billed seat. A seat is used once the athlete accepts.
 */
export const PLAN = {
  name: 'Coach Pro',
  currency: 'AUD',
  monthly: 25,
  annual: 250,
  includedAthletes: 10,
  extraAthleteMonthly: 1.29,
  trialDays: 30,
} as const;

export const money = (amount: number) =>
  new Intl.NumberFormat('en-AU', { style: 'currency', currency: PLAN.currency, minimumFractionDigits: amount % 1 ? 2 : 0 }).format(amount);

/** Athletes who use a billed seat: accepted and not removed. */
export const seatHolders = (athletes: Athlete[]) => athletes.filter((a) => a.status === 'active');

export function seatSummary(athletes: Athlete[]) {
  const used = seatHolders(athletes).length;
  const invited = athletes.filter((a) => a.status === 'invited').length;
  // Accepted but still on their own Athlete Pro until their renewal date.
  const pendingActivation = athletes.filter((a) => a.status === 'pending').length;
  const extra = Math.max(0, used - PLAN.includedAthletes);
  return {
    used,
    invited,
    pendingActivation,
    extra,
    included: PLAN.includedAthletes,
    extraMonthly: extra * PLAN.extraAthleteMonthly,
  };
}
