# SafeVoice build playbook for Claude Code in VS Code

> **Note (2026-12-13):** this was the original 6-person plan. The code in this repo was built as a single-person build and
> uses **mysql2 with plain SQL migrations** (`server/migrations/`) instead of Prisma, because Prisma's latest release was a
> release candidate. Where a step below says Prisma, use `npm run migrate` / `npm run seed`, and check rows with MySQL Workbench.
> See README.md for how to run the current code.

Save this as `docs/PLAYBOOK.md`. It is a list of prompts to paste into Claude Code, in order, with a check after each one. It fits the 3-day plan: shared foundations on the morning of day 1, then one screen group per person.

---

## 0. One-time setup (the night before, about 1 hour)

**Everyone:**
1. Install:
   - VS Code
   - Node.js LTS
   - Git
   - the **Claude Code** extension for VS Code (sign in when asked)
2. Install **Expo Go** on an Android phone.
3. Run `npm i -g eas-cli`, then `eas login` with the shared Expo account.

**Person B (backend):** install **Docker Desktop** for local MySQL.

**Person A (lead):**
1. Create a GitHub repo called `safevoice` and add everyone.
2. Copy `CLAUDE.md` to the repo root, and `DESIGN_NOTES.md` and `PLAYBOOK.md` into `docs/`.
3. Export every wireframe frame from Figma as PNG at 2x into `docs/wireframes/`, named by PDF page: `p01-login.png`, `p02-dashboard.png` … `p31-profile.png`.
   - Skip p08 and p09 (another project).
   - Claude Code reads these images when you mention them in a prompt.
4. Commit and push.

**How to run a step:**
1. Open the repo folder in VS Code.
2. Open Claude Code from the sidebar.
3. Make sure you are on your own branch (`git checkout -b feat/<name>`).
4. Paste the prompt.
5. Let Claude Code show you its plan, read the diff, accept, and run the check.
6. Commit.

Start a fresh Claude Code conversation for each step so the context stays clean. CLAUDE.md carries the shared rules.

**Tips that save time:**
- Mention files and images with `@`, for example `@docs/wireframes/p17-new-client.png`.
- If Claude Code goes off track, press Esc and say what to change. Don't wait for it to finish.
- Ask "run the typecheck and fix errors" before you commit.
- If two people touch the same file, the one who merges second asks Claude Code to "resolve the merge conflict in X, keeping both features".

---

## Day 1 morning: foundations (must be merged by 12 PM)

### Step 1 (Person A): scaffold the monorepo

```
Read CLAUDE.md. Scaffold the monorepo exactly as the "Repo layout" section says.
- mobile/: create an Expo SDK 58 app with TypeScript and Expo Router (tabs not needed, stack navigation only).
  Install expo-sqlite, expo-audio, expo-local-authentication, expo-font, @expo-google-fonts/inter,
  the Google Fonts package for "Fjord One", react-native-calendars, expo-crypto (for UUIDs), @react-native-community/netinfo.
- server/: Node + TypeScript + Express + Prisma (MySQL provider) + zod + jsonwebtoken + bcryptjs + multer + cors + dotenv.
  Add scripts: dev (tsx watch), build, start, typecheck, test (vitest).
- Root docker-compose.yml running MySQL 8 on port 3306 with a named volume, database "safevoice", user/password from .env.
- Root .gitignore, .env.example files in server/ and mobile/ (EXPO_PUBLIC_API_URL).
- Root README with how to run mobile and server.
Ask me before choosing versions you are unsure about; use the latest stable releases.
```
**Check:**
- `docker compose up -d` starts MySQL.
- `cd server && npm run dev` prints a listening port, and `GET /health` returns `{ok:true}`.
- `cd mobile && npx expo start` opens on a phone in Expo Go.

### Step 2 (Person A): design tokens and shared components

```
Read @docs/DESIGN_NOTES.md sections 1–3 and look at @docs/wireframes/p02-dashboard.png,
@docs/wireframes/p17-new-client.png, @docs/wireframes/p12-three-houses.png and @docs/wireframes/p14-tools-menu-open.png.
1. Create mobile/src/theme/tokens.ts with every token in section 1, and load Inter and Fjord One in the root layout.
2. Build every component in section 3 under mobile/src/components/, each in its own file, typed props,
   using tokens only. FloatingNav must animate open/closed and call router.back(), router.replace('/') and a logout dialog.
3. Add a hidden dev screen app/dev/components.tsx that shows every component and variant so we can check them on a phone.
```
**Check:** open `/dev/components` on a phone and compare each component with the wireframes. Tune spacing now, not later. Every screen builds on these.

### Step 3 (Person B): MySQL schema with Prisma

```
Read CLAUDE.md "Architecture rules". In server/prisma/schema.prisma create these models for MySQL:
Staff(id uuid, name, email unique, passwordHash, role enum CASEWORKER|ADMIN, area, createdAt, updatedAt)
Client(id uuid, clientNo unique nullable (SV-0001 assigned by server), fullName, icNo unique nullable, phone, address, area,
       tags Json (string array), caseStatus enum ACTIVE|REVIEW_DUE|INACTIVE, nextReviewDate, createdAt, updatedAt, deletedAt, updatedBy)
FamilyMember(id, clientId, name, icNo, relationship, timestamps, deletedAt, updatedBy)
Visit(id, clientId, staffId, date, timeSlot, address, phoneConfirmed bool, status enum PLANNED|CONFIRMED|DONE|CANCELLED, timestamps, deletedAt, updatedBy)
VisitNote(id, visitId unique, adults int, children int, safetyNotes text, tool enum STANDARD|CHILDREN|ELDERLY|SPECIAL nullable,
          mood enum SAD|NEUTRAL|HAPPY nullable, answers Json, timestamps, deletedAt, updatedBy)
Consent(id, visitId, type enum RECORDING|PHOTO, agreed bool, agreedAt, timestamps)
Recording(id, visitId, filePath nullable, durationS int, transcript text nullable, timestamps, deletedAt, updatedBy)
Add indexes from CLAUDE.md rule 6 plus @@index([updatedAt]) on every synced model. Use @db.Char(36) for uuid ids.
Create the first migration, and a seed script (prisma/seed.ts) with staff "Nia Adu" (nia@hopeplace.test / demo1234) and the
wireframe clients (Amara Mensah SV-0014, Eric Chua SV-0015, Nur Mazlina SV-0016, Najla SV-0042, Miwa SV-0043) with tags and two visits for today.
```
**Check:** `npx prisma migrate dev` and `npx prisma db seed` succeed, and `npx prisma studio` shows the rows.

### Step 4 (Person B): API with auth, lists and sync

```
Build the Express API in server/src following CLAUDE.md:
- POST /auth/login (email, password) -> { token, staff }. JWT 12h. Middleware requireAuth on everything else.
- GET /clients?search=&area=&limit=&cursor=  (search by name, clientNo or icNo; cursor pagination by id)
- GET /clients/:id (with family members and last 5 visits)
- POST /sync/push  body: { changes: [{ table, op: 'upsert'|'delete', row }] } in order, in ONE transaction.
  Whitelist tables. Upsert by id; ignore a change if the stored updatedAt is newer (last-write-wins).
  When a Client has no clientNo, assign the next SV-#### inside the transaction. Return { applied, skipped, assigned: {id: clientNo} }.
- GET /sync/pull?since=ISO -> { serverTime, changes: { clients:[], familyMembers:[], visits:[], visitNotes:[], consents:[], recordings:[] } }
  limited to rows the staff member can see (caseworker: own visits + their clients; admin: all). Max 500 rows per table; include hasMore.
- POST /uploads/recording/:recordingId (multipart "file") -> saves via src/lib/storage.ts (disk now, interface ready for S3), sets filePath.
- zod validation on every body, one error handler returning { error, details }.
Write vitest tests for login, push (including last-write-wins and clientNo assignment) and pull.
```
**Check:** `npm test` passes. Try login and pull with the REST Client extension or curl, and push a fake client to see `SV-0044` assigned.

### Step 5 (Person B, day 1 afternoon): bulk import of Hope Place records

```
Create server/scripts/import-csv.ts that imports clients (and optional family members) from a CSV export of Hope Place's
Google Sheets. Columns are mapped in a small config object at the top of the file so we can adjust to the real headers.
- Validate each row with zod; normalise IC numbers (digits only, 12 long); skip and report duplicates by icNo.
- Insert in batches of 500 inside transactions; assign clientNo in order.
- Print a summary: inserted, skipped (with reasons), and write rejected rows to import-errors.csv.
Add an npm script "import:clients -- path/to/file.csv". Include a sample CSV with 5 fake rows in server/scripts/sample-clients.csv.
```
**Check:** importing the sample twice adds 5 clients the first time and skips 5 duplicates the second time.

### Step 6 (Person A, after step 2): local database, outbox and sync client

```
In mobile/src/db create the expo-sqlite schema mirroring the server models (snake_case columns, all synced tables with
synced INTEGER DEFAULT 0) plus tables outbox(id, table_name, op, row_json, created_at, attempts, last_error) and meta(key, value).
Write a tiny migration runner keyed by PRAGMA user_version.
Create typed query helpers per table (list, get, upsert, softDelete). Every write: in ONE transaction update the table AND insert an outbox row.
Create mobile/src/sync/syncEngine.ts:
- push(): read outbox in order (max 200), POST /sync/push, delete applied rows, store assigned clientNo values, mark synced=1.
- pull(): GET /sync/pull?since=meta.lastPulledAt, upsert into local tables without creating outbox rows, save serverTime.
- syncNow(): push then pull; never runs twice at once; exponential backoff on failure.
- Run syncNow on app start, when NetInfo reports online, and every 2 minutes while online.
Expose a React hook useSyncStatus() -> { online, pending, syncing, lastSyncedAt } for the OfflineBanner.
Seed the local DB with the same demo data on first launch only when the server is unreachable (demo mode).
```
**Check:**
1. Put the phone in airplane mode and add a client. The banner shows "1 waiting to sync".
2. Turn the network on. The banner shows "Syncing…" and then disappears.
3. The client appears in Prisma Studio with a new `SV-` number.

---

## Days 1–2: screen groups (one person each, in parallel)

Use the same prompt shape for every group. Change the screen list and wireframe images.

```
Read CLAUDE.md and @docs/DESIGN_NOTES.md (sections 3 and 4). Build the <GROUP NAME> screens in mobile/app/ and
mobile/src/features/<group>/, matching these wireframes: <@images>.
Use only components from mobile/src/components and tokens from theme/tokens.ts. Read and write data only through
mobile/src/db helpers (never fetch the API from a screen). Add FloatingNav to every sub-screen.
Requirements:
<paste the bullet list for the group below>
When done, run typecheck, then tell me how to reach each screen on the phone.
```

**Group 1, Person A: login, splash, dashboard, log out** (wireframes p30, p01, p02, p28, p29, p16)
- Splash shows the logo for 1 second, then shows login, or the dashboard if a token is stored. Store the token with expo-secure-store; ask before adding it.
- Login calls `/auth/login`. If it's offline with a saved token, go straight in. If it's offline on first use, show "Connect to the internet to log in".
- The dashboard has the large SCHEDULE tile and four tiles, OfflineBanner at the top, and the officer footer that links to Workspace.

**Group 2, Person C: field day and bookings** (p03, p04, p18, p24)
- The counters are today's visits, the pending sync count and follow-ups. The list shows visits for the selected date.
- The calendar toggles open from the header. Delete uses ConfirmDialog and sets status CANCELLED, so cancellation is a soft delete.
- The visit scheduler and time matcher have a shared address, several clients with time slots, and the phone-confirmed checkbox. Confirm Visit creates visits and shows a Toast.

**Group 3, Person B (after the backend): client database and new client** (p19, p20, p17)
- Search filters local SQLite with LIKE on name, client_no and ic_no, with 200 ms debounce. Tag chips show on each card.
- New client: Verify Details checks the required fields, a 12-digit IC and a duplicate IC in local data. Submit Profile is enabled only after verify. On save, show a Toast and route to the visit scheduler for that client.
- The client profile shows family members and past visits (recordings list p26).

**Group 4, Person D: home visit, consent and voice** (p07, p10, p25, p26)
- The home visit form is prefilled from the visit and client. Add Family opens a sheet. Save Locally writes visit_notes.
- Consent: Agree writes a consent row (RECORDING, agreed true). Disagree returns to the visit with a note "Client declined recording".
- Voice note uses expo-audio. Ask for the microphone permission with a clear reason. Record and Stop show a timer. Save writes a recordings row with the local file URI and duration, and the sync engine uploads the file after the row is pushed.
- The recordings list shows the duration, or "Pending" while not synced.

**Group 5, Person E: home visit tools** (p05, p11, p13, p14, p15, p12, p21, p22, p23)
- The tools menu has Standard Procedure plus Children, Elderly and Special.
- Three Houses has three ToolCards with a note sheet per card. End Session saves `answers` JSON to visit_notes with tool=CHILDREN.
- Elderly has a question carousel with the current bubble dark and the next grey, in large Fjord One.
- Special has Triage & Safety, Systems & Support and Strengths, plus the mood bar. Save mood.
- Show RecordingIndicator when a recording is running for this visit.
- The translator button shows a "Coming soon" toast for now.

**Group 6, Person F: workspace, profile and app lock** (p27, p31)
- Workspace counters come from local data, and the ongoing tasks list holds today's visits and unsynced items.
- On the profile screen, App lock uses expo-local-authentication, and the PIN fallback is stored with SecureStore. Lock when the app returns from the background after 5 minutes.
- Log out uses ConfirmDialog, clears the token and keeps unsynced data. Warn if anything is still pending.

**Merge rhythm:**
1. Each person opens a pull request when their group runs.
2. Person A merges into `main` at 1 PM and 6 PM each day.
3. After each merge, everyone runs `git pull origin main` and asks Claude Code to "fix any type errors after merging main".

---

## Day 1, 5 PM (Person F): first test APK

```
Prepare the Android build:
- app.json: name "SafeVoice", android.package "my.edu.unimas.safevoice", icon and splash from assets, permissions RECORD_AUDIO and USE_BIOMETRIC only.
- eas.json with profiles: development, preview (android.buildType "apk"), production (aab).
- Because the demo API may run on http://<laptop-LAN-IP>:4000, add expo-build-properties with android.usesCleartextTraffic true
  for the preview profile only, and note in README that production must use HTTPS.
Then tell me the exact command to build.
```
**Then:**
1. Run `eas build -p android --profile preview` and install it from the QR code.
2. Test the microphone and fingerprint in the APK. They can behave differently from Expo Go.

---

## Day 2 evening: end-to-end test

Ask Claude Code (Person F):

```
Write a manual test script in docs/TEST_SCRIPT.md for the main flow in airplane mode:
login (online first) -> airplane mode -> field day -> open Amara -> home visit form -> consent agree -> record 10s ->
save -> Three Houses notes -> end session -> back to dashboard (banner shows pending) -> airplane mode off -> banner syncs ->
check rows and audio file on the server. Also list edge cases: duplicate IC, logout with pending data, app lock after background.
```
Everyone runs the script on their own phone and logs bugs as GitHub issues. Day 3 morning goes to fixing them. Paste each issue into Claude Code: "Fix issue: <text>. Find the cause first, then propose the fix before editing."

---

## Day 3: polish, freeze, ship

**Morning (any person):**

```
Do an accessibility and consistency pass using @docs/DESIGN_NOTES.md section 5 across all screens:
- list every touchable smaller than 48dp, icon buttons without accessibilityLabel, and hard-coded colours or font sizes;
- fix them using tokens; do not change layouts.
Report the list first, then apply the fixes after I confirm.
```

**2 PM: feature freeze.** Only bug fixes from now on.

**Final build:**
1. Bump `version` in app.json.
2. Run `eas build -p android --profile preview`.
3. Install on every phone and keep the `.apk` file for submission.

**Backend for the demo:** use one of these.
- **Simplest:** run the server and MySQL on one laptop, with the phones on the same Wi-Fi.
- **Online:** deploy `server/` to any Node host with managed MySQL, then set `EXPO_PUBLIC_API_URL` to its HTTPS URL before the final build. Ask Claude Code: "Add a Dockerfile for server/ and a short DEPLOY.md for running it with a managed MySQL database."

---

## How the backend scales for Hope Place (for the report and future work)

- MySQL with indexed IC, client number, area and `updated_at` handles tens of thousands of clients on a small server. The CSV importer moves the "room full of data" in batches, so paper and spreadsheet records become searchable on the phone.
- The API is stateless, so more copies can run behind a load balancer. Files sit behind `storage.ts`, so moving to S3-compatible object storage is a one-file change.
- Sync pulls only changed rows, and only the rows a caseworker is assigned. Phones never download the whole archive.

**Next steps after the 3 days:**
- an admin web view on the same API
- transcription as a background job after upload
- audit log table
- HTTPS and backups
- Malay strings
- a Play Store release after the 14-day closed test
