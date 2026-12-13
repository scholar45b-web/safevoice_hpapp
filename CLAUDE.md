# SafeVoice — project rules for Claude Code

## What we are building

SafeVoice is an offline-first Android app for Hope Place Kuching field caseworkers. They use it to:
- register and find clients
- schedule home visits
- fill in home-visit forms
- record consented voice notes
- run child, elderly and special-needs interview tools

Visits happen in rural areas with no signal. The app must work fully offline, then sync to a MySQL backend when it is online again.

Hope Place holds a large archive of paper and spreadsheet records (353 active clients, about 2,000 records in Google Workspace). The backend must handle bulk imports and grow to thousands of clients.

This is a university HCI project (UNIMAS KMK3323). The team has **3 days**, so working, demo-able features matter more than polish. The source of truth for UI is the Task 3 wireframes in `docs/wireframes/` (PNG per screen, named by PDF page number).

## Repo layout

```
safevoice/
  CLAUDE.md
  docker-compose.yml        # MySQL 8 for local dev
  docs/
    wireframes/             # p01-login.png ... p31-profile.png
    DESIGN_NOTES.md         # visual rules; read before any UI work
    PLAYBOOK.md             # the step-by-step build prompts
  server/                   # Node.js + TypeScript + Express + mysql2 + MySQL 8
    migrations/             # plain SQL, applied in order by src/migrate.ts
    src/
      app.ts, index.ts
      routes/               # auth, clients, sync, uploads
      sync/                 # tables.ts (whitelist), push.ts, pull.ts
      middleware/           # auth, errors
      lib/                  # db pool, storage, jwt, time helpers
    scripts/import-csv.ts   # bulk import of Hope Place records
    test/                   # vitest + supertest against a real MySQL test database
  mobile/                   # Expo (React Native) + TypeScript + Expo Router
    app/                    # screens (file-based routes)
    src/
      theme/                # tokens.ts, fonts
      components/           # shared UI only
      db/                   # expo-sqlite schema, migrations, queries
      sync/                 # outbox + push/pull client
      api/                  # fetch wrapper for the server
      features/             # one folder per screen group
```

## Stack (do not change without asking)

- **Mobile:**
  - Expo SDK 58, TypeScript strict, Expo Router
  - expo-sqlite for the local database
  - expo-audio for recording
  - expo-local-authentication for the app lock
  - react-native-calendars for the date picker
  - EAS Build for the APK
- **Server:**
  - Node.js LTS, TypeScript, Express, mysql2 with plain SQL migrations, MySQL 8
  - zod for validation
  - JWT for auth (bcrypt for passwords)
  - multer for audio and photo uploads
- **Local dev:** run MySQL with `docker compose up -d`. The phone reaches the API at the laptop's LAN IP, set in `mobile/.env` as `EXPO_PUBLIC_API_URL`.

## Architecture rules

1. **The phone's SQLite is the source of truth while offline.** Every write goes to SQLite and to the `outbox` table in one transaction. Screens never call the API directly.
2. **IDs are UUIDs (v4) generated on the device.** Never use auto-increment IDs for synced rows. The human-readable `client_no` (SV-0001) is assigned by the server on first sync. Until then, show "Pending ID".
3. **Every synced table has `id`, `created_at`, `updated_at` (device clock, used for last-write-wins), `deleted_at` (soft delete), `created_by` and `updated_by`.** The server adds `server_updated_at` (server clock, used for pulls). The phone adds `synced` (0/1). Column names are identical on phone and server, and `server/src/sync/tables.ts` is the whitelist.
4. **Sync is two endpoints only:**
   - `POST /sync/push`: send outbox rows in order. The server upserts by `id` with last-write-wins on `updated_at`.
   - `GET /sync/pull?since=<ISO>`: return rows changed since that time.
   - Files upload separately through `POST /uploads`.
5. **Keep the server stateless.** No sessions in memory, and secrets come from `.env`. This lets the API run as several copies behind a load balancer later.
6. **MySQL indexes** go on `clients.ic_no` (unique), `clients.client_no` (unique), `clients.area`, and `visits(staff_id, date)`. Every table also gets an index on `updated_at` for sync pulls.
7. **Paginate every list endpoint** (`?limit=50&cursor=`). Never return a whole table.
8. **Store audio and photos on disk under `server/uploads/` behind a `storage.ts` interface** (`save`, `getUrl`, `remove`). Then switching to S3-compatible storage later changes one file.

## Coding rules

- TypeScript strict. No `any` unless commented why.
- Small files: one screen per file, and components under about 150 lines.
- Shared UI comes only from `mobile/src/components/`. Do not restyle a button inside a screen. Add a variant instead.
- Colours, spacing, radius and fonts come only from `mobile/src/theme/tokens.ts`. No hex codes in screens.
- Every touchable is at least 48×48 dp.
- Seed data uses the names from the wireframes (Amara Mensah SV-0014, Eric Chua SV-0015, Nur Mazlina, Najla SV-0042, Miwa SV-0043, officer Nia Adu). Never use real client data.
- After each task:
  - run `npm run typecheck` and `npm test` in the package you changed
  - list the files you changed
  - list anything you could not finish

## How to work in this repo

- Before UI work, open the matching wireframe PNG in `docs/wireframes/` and read `docs/DESIGN_NOTES.md`.
- If a wireframe conflicts with DESIGN_NOTES.md, DESIGN_NOTES.md wins. It holds the Task 3 usability fixes.
- Ask before:
  - adding a new dependency
  - changing the database schema
  - changing the sync protocol
- Work on a branch named `feat/<screen-group>` and commit in small steps with clear messages.
- Ignore wireframe pages 8 and 9 ("FCHSD Room Booking"). They belong to another project.
