# Fix8 coach prototype

A clickable, front-end-only prototype of the Fix8 coach web journey (sign-up, athletes, programs, feedback, billing), used to design the real coach area before it's built in the Fix8 platform. It uses fake data only: no login, no database, no payments.

## Run & Operate

- `pnpm --filter @workspace/kettlebell-coach run dev`: run the prototype (the app that matters).
- `pnpm run typecheck`: typecheck everything.
- The `api-server`, `db`, `api-spec`, `api-client-react` and `mockup-sandbox` packages are Replit template scaffolding. The prototype doesn't use them.

## Where things live

- App: `artifacts/kettlebell-coach/src`
	- `pages/`: one file per screen
	- `components/kit.tsx`: shared pieces
	- `components/shell.tsx`: menu and layout
- Data model: `lib/types.ts`. Sample data: `lib/seed.ts` ("populated" and "fresh coach" modes). All actions: `lib/store.tsx`.
- **Prices and seat rules: `lib/plan.ts` only.** Never hard-code a price or seat count in a page.
- Theme: `lib/theme.tsx` and `index.css`, using Fix8 brand colours for light and dark.

## Product decisions (agreed with Val; keep these when changing screens)

- **A published version can be assigned to many athletes**, each with their own start date. Each athlete follows one program at a time; assigning a new one switches them.
- **Drafts can't be assigned.** Publishing locks a version, and changes go into a new draft ("Duplicate as draft").
- **Publishing never moves anyone.** Moving athletes to a newer version is a separate, explicit step, and they keep their start date and current week.
- **Plan: Coach Pro**, A$25/month or A$250/year, 10 athletes included, extra athletes A$1.29/athlete/month, 30-day trial (all in `lib/plan.ts`).
- **A pending invite does not use a seat.** An athlete uses a seat once they accept.
- **Exercise fields match the platform** (`lib/types.ts`):
	- Sets, reps, weight, time, cadence (RPM), RPE, rest and notes are on the row.
	- Exercise type, modality, Required and the video link are behind each row's details toggle.
	- Type and modality use the platform's lists.
	- **There is no tempo field**: put tempo cues in Notes.
	- Hovering a row shows the platform's one-line summary, from `summarizePrescription`.
- **Session, block and week details use the platform's fields and values** (`lib/types.ts`):
	- Session: title, day of week, objective and instructions. **Days are stored as the platform stores them: 0–6 with Sunday = 0, and `null` for unscheduled.** Coaches see them Monday-first. Sunday is 0, so check `!= null`, never truthiness.
	- Block: title, type and instructions. **The type is stored as its label** ("Warm-up", "Main", "Accessory", "Conditioning", "Strength", "Mobility"). No type ("Custom") is `null`.
	- Week: title and notes.
- **Block defaults are kept and saved with the block** (modality, exercise type, rest, RPE). New exercises in the block start with them, and they carry into published versions and duplicates. The platform doesn't store them yet: slice 42 adds a `defaults` column on program_blocks.
- **Quick entry** (`lib/quick-entry.ts`):
	- One exercise per line, with a live preview before adding.
	- Lines it can't read stay in the box after "Add", so nothing typed is lost.
	- **This parser is the reference**, and the platform's quick entry should adopt it. It's better than the platform's, adding cadence, sets × time and ranges, and reading "rest 90" as seconds.
- **Week editor look and feel** (approved by Val as "fresh"):
	- quick-entry token chips and "(default)" labels in the preview
	- block headers colour-coded by type, showing their defaults
	- stacked exercise cards on phones (under 768px)
	- the week rail's notes dot and title subtitle

- **Athlete seat states match the platform's coach-assignment statuses** (`AthleteStatus` in `lib/types.ts`):
	- **Invited** (`invited`): no seat yet.
	- **Pending activation** (`pending`): accepted, but they already pay for Athlete Pro. They keep it until their renewal date (`seatActivationAt`). It's set not to renew, and then they move onto the coach's seat, with no billed seat until then.
	- **Active** (`active`): on the coach's seat.
	- **Removed** (the platform's `terminated`): final. "Re-invite" sends a new invite.
	- Accepted athletes, whether active or pending, can be given programs.
	- The invite preview's prototype switch shows the three accept outcomes. With no subscription they're active at once; with their own Pro they're pending; with billing the platform can't verify, accepting is refused.
	- "Activate now" on a pending row is prototype-only: it simulates the renewal date passing.
- **Coach profile:** the business name (the coaching organisation's name) and **any number of certifications**, both shown on invites. **No bio, location or timezone** (dropped by Val).
- **Removing a Pending-activation athlete:** their own Athlete Pro stays set not to renew, and **the athlete is notified** so they can choose to turn renewal back on. It isn't resumed automatically: they may not want to keep paying if their coach also leaves the platform.

## Concepts still being decided (don't build further on them without asking)

- Nothing open right now. Add new concepts here before building on them.

## User preferences

- Fix8 brand: gunmetal `#01262C`, teal `#02515E` (primary buttons), and teal light/glow `#04A7C2`/`#5CE6D8` for teal text and icons on dark. Use system fonts, with monospace for numbers.
- The prototype is a design tool. Its rules get checked against the platform before anything is built for real.

## Gotchas

- Changes are synced through GitHub (`abbottvalerie/replit-admin-prototype`): Val edits in Replit, Claude edits locally on branches. Pull before you change anything.
