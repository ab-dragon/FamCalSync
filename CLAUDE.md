# CLAUDE.md — working rules for FamCalSync

FamCalSync keeps a read-only copy of the Family calendar (Google) on the home server
as a `.ics` calendar file that other home apps read. FamOrg is the main reader; its
ADR 0001 is the contract this app must honour.

## Contract with readers (don't break without the owner's say-so)

- Output is a standard iCalendar file, **replaced whole** (temp file in the same
  folder + rename). Never write in place, never leave temp files behind.
- A failed or invalid download **never** replaces the last good calendar file.
- `<output>.status.json` sits next to it (fields in README). Adding fields is fine;
  renaming or removing them breaks readers.
- Read-only towards Google: no write access, no OAuth scopes beyond reading.

## Hard rules

- The secret iCal address is a credential: only in `.env`, never committed, never
  logged, never in status files or error messages (there is a test for this).
- Never commit real calendar data (`*.ics`, `data/`).
- Keep runtime dependencies at zero unless there's a strong reason; justify any new
  dependency in the PR.
- TypeScript strict; Node runs `.ts` directly, so only erasable syntax (no enums,
  namespaces or parameter properties) and import with `.ts` extensions.

## Commands

- `npm run check` — Prettier check + typecheck + unit tests (must pass before PR;
  CI runs the same, plus a Docker build)
- `npm test` — Vitest (`src/**/*.test.ts`)
- `npm run format` — apply Prettier
- `npm start` / `npm run once` — sync forever / once, settings from `.env`
- `docker compose up -d --build` — run on the server

## Environment notes

- Node: version in `.nvmrc` (22, provided by fnm). The system Node (16) is too old.
- Same host as FamOrg (Ubuntu, Docker Compose).
