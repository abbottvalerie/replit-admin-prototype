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

## Concepts still being decided (don't build further on them without asking)

- Coach profile fields: bio, location, certification and timezone. The real platform doesn't store these yet.
- Seat states for athletes who already pay for Pro themselves (they move onto the coach's seat at their renewal date).
- Week editor quick-entry token chips (clickable shorthand buttons above the preview) and inherited-default labels in the live preview.
- Block header color-coding by blockType and showing active block defaults inline in the block header bar.
- Mobile (< 768px) stacked exercise cards in the week editor as an alternative to horizontally scrolling the desktop exercise table.
- Week notes dot indicator and week title subtitle in the left week-switcher rail.

## User preferences

- Fix8 brand: gunmetal `#01262C`, teal `#02515E` (primary buttons), and teal light/glow `#04A7C2`/`#5CE6D8` for teal text and icons on dark. Use system fonts, with monospace for numbers.
- The prototype is a design tool. Its rules get checked against the platform before anything is built for real.

## Gotchas

- Changes are synced through GitHub (`abbottvalerie/replit-admin-prototype`): Val edits in Replit, Claude edits locally on branches. Pull before you change anything.
