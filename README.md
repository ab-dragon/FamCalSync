# FamCalSync

Keeps a read-only copy of the Family calendar (a Google calendar) on the home
server as a standard `.ics` calendar file. Other home apps read that file instead of
talking to Google; FamOrg is the first (see FamOrg ADR 0001).

## Where the calendar file lives

All family data synced onto the home server sits under one shared folder,
`~/famdata`, with one subfolder per source. FamCalSync writes only to
`~/famdata/calendar/`:

```
~/famdata/
├── calendar/
│   ├── family.ics               ← the calendar file
│   └── family.ics.status.json
└── …                            ← future syncs, one folder each
```

Apps that use the data (FamOrg first) mount it **read-only**.

## How it works

Every 5 minutes it downloads the calendar's **secret iCal address**, checks the
download really is a complete calendar, and replaces the calendar file whole (temp
file + atomic rename). So readers never see a half-written file, and a failed
download keeps the last good copy.

It can only read: the secret iCal address gives no way to change the Google
calendar, and FamCalSync holds no Google login.

Next to the calendar file it writes `family.ics.status.json`:

```json
{
  "lastAttemptAt": "2026-12-04T09:40:00.000Z",
  "lastSuccessAt": "2026-12-04T09:40:00.000Z",
  "lastError": null,
  "consecutiveFailures": 0,
  "eventCount": 412,
  "bytes": 183920
}
```

The calendar file's modified time also shows when it was last refreshed.

## Setup

1. In Google Calendar on the web: **Settings → (the Family calendar) → Integrate
   calendar → Secret address in iCal format**. Copy it. It works like a password:
   anyone with it can read the calendar. If it leaks, press **Reset** there.
2. `cp .env.example .env`, fill in `FAMCALSYNC_ICS_URL`, and set `FAMCALSYNC_DIR` to
   the full path of `~/famdata/calendar` (e.g. `/home/arun/famdata/calendar`; avoid `~`).
3. Run it:
   - Docker (on the server): `mkdir -p "$FAMCALSYNC_DIR" && docker compose up -d --build`
   - Directly: `npm start` (forever) or `npm run once` (one sync, exit code 1 on failure)
4. Point FamOrg at the same folder (it mounts it read-only).

## Settings (environment variables)

| Variable                      | Default | Meaning                                         |
| ----------------------------- | ------- | ----------------------------------------------- |
| `FAMCALSYNC_ICS_URL`          | —       | Secret iCal address (https only). Never logged. |
| `FAMCALSYNC_OUTPUT`           | —       | Path of the calendar file                       |
| `FAMCALSYNC_INTERVAL_SECONDS` | 300     | Time between syncs                              |
| `FAMCALSYNC_TIMEOUT_SECONDS`  | 30      | Give up on a download after this long           |
| `FAMCALSYNC_DIR`              | —       | Compose only: host folder for the file          |

## Development

Node 22 (`.nvmrc`). No runtime dependencies; Node runs the TypeScript directly.

- `npm run check`: Prettier check + typecheck + unit tests
- `npm test`: Vitest
- `npm run format`: apply Prettier
