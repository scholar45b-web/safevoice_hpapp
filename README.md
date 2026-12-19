# SafeVoice

Offline-first Android app for Hope Place Kuching field social workers (UNIMAS KMK3323 HCI project).

- **Caseworkers** schedule home visits, register clients, run visit tools (Three Houses, Elderly, Special needs),
  record interviews after consent, and send visit reports to the office.
- **The admin** sees the day's donations, reviews caseworkers' reports (edit, approve, or send back with a reason),
  checks for earlier records by IC number or name, plans meetings, events and goods deliveries with volunteers,
  and manages clients, social workers and volunteers.

Everything saves on the phone first and syncs to a MySQL server when there is signal.

```
mobile/   Expo (React Native + TypeScript) app: SQLite on the phone + outbox sync
server/   Node + Express + MySQL API: login, /sync/push, /sync/pull, uploads, staff accounts, CSV import
server/schema/safevoice_full_schema.sql   the whole database (18 tables) in one file, for reference
docs/     DESIGN_NOTES.md, PLAYBOOK.md, database/ (ERD and admin wireflow)
```

> **New to the project?** The plain-language, step-by-step guide with a picture of every screen is in the team's
> Google Drive folder ("SafeVoice: step-by-step guide"). This README is for whoever works on the code.

## Try it without a laptop

1. Download the test APK from the `apk-builds` branch (`SafeVoice.apk.part-00`, a single file: rename it to
   `SafeVoice.apk`), or from the team's Drive folder.
2. Install it on an Android phone. If the phone's installer refuses it, install over USB instead:
   `adb -d install -r SafeVoice.apk` (see "Install over USB" below).
3. On the sign-in screen tap **Try the demo without a server** (caseworker side) or **Try the admin demo**.
   Demo mode uses made-up clients and keeps everything on the phone. **Log out** (Profile and settings) clears it.

iPhones can't install it. **Expo Go can't run SafeVoice** any more: it uses on-phone speech and AI modules that
Expo Go doesn't have. Use the test APK, or the development app below.

## Work on the app (live reload)

The development app, **SafeVoice Dev**, loads your code from your laptop while you edit.

1. Get it from the `dev-builds` branch. It comes in parts: join them, then install over USB.
   ```powershell
   cmd /c copy /b SafeVoice-dev.apk.part-00+SafeVoice-dev.apk.part-01 SafeVoice-dev.apk
   .\adb -d install -r SafeVoice-dev.apk
   ```
2. Start Metro from a clean copy of this repo, not an old folder (an old Metro on the same port serves old code):
   ```powershell
   cd mobile
   npm ci
   npx expo start --dev-client --clear --port 8081
   ```
3. With the phone on USB, run `.\adb reverse tcp:8081 tcp:8081` from the platform-tools folder, then open
   SafeVoice Dev and pick `localhost:8081`.

Before calling a change done: `npx tsc --noEmit` and `npm test` in `mobile/`, `npm test` in `server/`.

### Install over USB

Install [Android platform-tools](https://developer.android.com/tools/releases/platform-tools), switch on USB
debugging on the phone, plug it in and accept **Allow USB debugging?** on the phone. `adb.exe: device unauthorized`
means that prompt hasn't been accepted yet.

## Run the server

### 1. Start MySQL

Any of these works:

- **XAMPP** (MariaDB 10.4): start MySQL in the Control Panel, then click **Shell** and run `mysql -u root`.
- **MySQL 8.4** (MySQL Installer): open MySQL Command Line Client.
- **Docker Desktop**: `docker compose up -d` (MySQL 8.4 on port 3306, user, password and database `safevoice`).

For XAMPP or MySQL, create the databases and user once (safe to run again):
```sql
CREATE DATABASE IF NOT EXISTS safevoice;
CREATE DATABASE IF NOT EXISTS safevoice_test;
CREATE USER IF NOT EXISTS 'safevoice'@'localhost' IDENTIFIED BY 'safevoice';
ALTER USER 'safevoice'@'localhost' IDENTIFIED BY 'safevoice';
GRANT ALL ON safevoice.* TO 'safevoice'@'localhost';
GRANT ALL ON safevoice_test.* TO 'safevoice'@'localhost';
FLUSH PRIVILEGES;
```
`Access denied for user 'safevoice'@'localhost'` means this step didn't run on the database that's on port 3306.

The server sets every connection to UTC and strict mode itself, so XAMPP's local-time and non-strict defaults
don't matter.

### 2. Start the API
```powershell
cd server
copy .env.example .env      # then change JWT_SECRET to any long random text
npm ci                      # on Windows without Visual Studio C++ tools: npm ci --ignore-scripts
npm run migrate             # runs migrations 001 to 006: all 18 tables
npm run seed                # demo staff, clients, visits, donations, volunteers and deliveries
npm run dev                 # http://localhost:4000/health answers {"ok":true}
npm test                    # 38 server tests against safevoice_test
```
`npm ci --ignore-scripts` skips building the face finder (`@tensorflow/tfjs-node`), which has no ready-made
Windows version. Without it, a photo left to "blur later" is blurred whole instead of only the faces. Boxes a
caseworker marks by hand still work. Everything else, and every test, works without it.

Don't also import `server/schema/safevoice_full_schema.sql` into a database the migrations built: it holds the
same tables and is a reference copy.

### 3. Point the app at it

The app reads the server address from `EXPO_PUBLIC_API_URL` when it is built (`mobile/.env` for SafeVoice Dev).
Pick one way for phones to reach the laptop:

- **USB (simplest for one phone):** `EXPO_PUBLIC_API_URL=http://localhost:4000`, then
  `.\adb reverse tcp:4000 tcp:4000`.
- **Same Wi-Fi:** `EXPO_PUBLIC_API_URL=http://<laptop's Wi-Fi IPv4 from ipconfig>:4000`, and allow Node through
  Windows Firewall on private networks. Campus Wi-Fi often blocks this.
- **From anywhere, privately (Tailscale):** install Tailscale on the laptop and each phone, signed in to the same
  network. Turn on MagicDNS and HTTPS in the Tailscale admin console, then run `tailscale serve --bg 4000` on the
  laptop. It prints an `https://<name>.<tailnet>.ts.net` address that only your Tailscale devices can open. Invite
  teammates from the admin console's **Users** page (**Invite external users**).

Restart Metro with `--clear` after changing `.env`. For the test APK, see "Build the APKs".

Demo logins (password `demo1234`):

| Email | Role |
| --- | --- |
| nia@hopeplace.test | Caseworker, Riverside |
| akosua@hopeplace.test | Caseworker, Kota Samarahan |
| mary@hopeplace.test | Admin (sees everything) |

Test offline: turn on airplane mode, add a client or finish a visit, turn it off. The workspace screen shows the
"waiting to sync" count drop to 0, and the record appears in MySQL with an `SV-####` client number.

## Database

`server/migrations/` builds the database step by step, and `server/schema/safevoice_full_schema.sql` shows the
end result in one file. `docs/database/safevoice-erd.svg` is the diagram.

- **Staff and sign-in:** `staff` (caseworkers and admins, one `role` column), `sequences`, `audit_log`
- **Case work:** `clients`, `family_members`, `visits` (a booking and the schedule are the same rows),
  `visit_notes`, `consents`, `recordings`, `media`
- **Reports:** `reports` (draft, sent, read, approved, or sent back with a required reason), `report_reviews`
- **Admin side:** `donors`, `donations`, `volunteers`, `events` (meetings, events, deliveries), `event_staff`,
  `event_volunteers`

Clients and volunteers never sign in, so they aren't in `staff`. Ids are UUIDs made on the phone so offline records
never clash; `client_no` (`SV-0014`) and `staff_no` are the readable codes.

Who sees what is decided on the server (`server/src/lib/access.ts`): admins see everything; a caseworker gets and
may change only clients in their area, clients they added, and clients with a visit booked for them, plus those
clients' visits, files and reports. Admin-only tables never reach a caseworker's phone.

## Import Hope Place's existing records

Export the spreadsheet to CSV with headers like `Name, IC Number, Phone, Address, Area, Category, Running No, Notes`
(edit `COLUMN_MAP` in `server/scripts/import-csv.ts` if theirs differ), then:
```powershell
cd server
npm run import:clients -- path\to\clients.csv --dry-run   # check first
npm run import:clients -- path\to\clients.csv
```
Rows are inserted in batches of 500, duplicate IC numbers are skipped, and bad rows go to `import-errors.csv`.
**Only import real client data into a secured server, never a laptop demo.**

## Translator for mixed-language notes (optional)

Profile › Translator turns notes that mix Malay, English, Chinese and Iban into plain English. It is **off** by default.

- **On this phone** uses [llama.rn](https://github.com/mybigday/llama.rn) with a small model downloaded once over
  Wi-Fi (Mesolitica Malaysian 0.5B is recommended; Qwen2.5 0.5B or 1.5B also work). After that it works with no
  signal. It needs the test APK or SafeVoice Dev.
- **Hope Place server** calls `POST /ai/decode`, which forwards to any OpenAI-compatible API set in `server/.env`:
  ```
  # free, nothing leaves your machine (install Ollama, then: ollama pull qwen2.5:1.5b)
  LLM_BASE_URL=http://localhost:11434/v1
  LLM_MODEL=qwen2.5:1.5b
  # or DeepSeek's hosted API (needs an account and a paid key; text leaves Malaysia)
  LLM_BASE_URL=https://api.deepseek.com
  LLM_MODEL=deepseek-chat
  LLM_API_KEY=...
  ```
  IC and phone numbers are masked before the text is sent. Never commit a real key.

Small models know little Iban: unclear words come back in [brackets]. Always read translations back to the client.

## Build the APKs

GitHub Actions builds both apps, so no laptop build is needed:

- **Test APK:** push to `ci/android-apk`. The APK lands on the `apk-builds` branch (about 35 minutes).
  The server address comes from the repository variable `SAFEVOICE_API_URL`
  (Settings › Secrets and variables › Actions › Variables). Left empty, the APK offers the demo only.
  The repo is public, so that address ends up inside a public APK: use one that only your own devices can reach.
- **SafeVoice Dev:** push to `ci/dev-client`. The APK lands on the `dev-builds` branch in parts.

Merge `feat/field-choices` (or your branch) into the `ci/...` branch first, so the build has your latest code.

EAS still works too (`npm install -g eas-cli`, `eas login`, then `npm run build:apk` in `mobile/`). The preview APK
allows plain `http`; the production build (`npm run build:aab`) needs an `https` server address.

## Working on it with Claude Code (VS Code)

`CLAUDE.md` holds the project rules Claude Code reads every session; `docs/DESIGN_NOTES.md` holds the design rules
taken from the Task 3 wireframes. Put PNG exports of the Figma frames in `docs/wireframes/` so Claude Code can
compare screens against them.
