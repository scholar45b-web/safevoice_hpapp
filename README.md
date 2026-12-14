# SafeVoice

Offline-first Android app for Hope Place Kuching field social workers (UNIMAS KMK3323 HCI project).
Caseworkers schedule home visits, register clients, run visit tools (Three Houses, Elderly, Special needs),
and record interviews after consent. Everything saves on the phone first and syncs to a MySQL server when there is signal.

```
mobile/   Expo (React Native + TypeScript) app: SQLite on the phone + outbox sync
server/   Node + Express + MySQL API: login, /sync/push, /sync/pull, audio uploads, CSV import
docs/     DESIGN_NOTES.md (design rules from the wireframes), PLAYBOOK.md, wireframes/
```

## Try it in 5 minutes (no server needed)

1. Install [Node.js 22 LTS](https://nodejs.org/) and the **Expo Go** app on an Android phone.
2. In a terminal (PowerShell is fine):
   ```powershell
   cd mobile
   npm install
   npx expo start
   ```
3. Scan the QR code with Expo Go. On the login screen tap **Try the demo without a server**.
   Demo mode uses made-up clients and keeps everything on the phone.

> If Expo Go says the project needs a newer SDK, update Expo Go from the Play Store. This app uses Expo SDK 58.

## Run with the MySQL server

### 1. Start MySQL

Either Docker Desktop:
```powershell
docker compose up -d        # MySQL 8.4 on port 3306, user/password/database: safevoice
```
or a local MySQL 8 install (MySQL Installer / XAMPP), then run once as root:
```sql
CREATE DATABASE safevoice; CREATE DATABASE safevoice_test;
CREATE USER 'safevoice'@'%' IDENTIFIED BY 'safevoice';
GRANT ALL ON safevoice.* TO 'safevoice'@'%'; GRANT ALL ON safevoice_test.* TO 'safevoice'@'%';
```

### 2. Start the API
```powershell
cd server
copy .env.example .env      # then change JWT_SECRET
npm install
npm run migrate             # creates the tables
npm run seed                # demo staff, clients and visits
npm run dev                 # http://localhost:4000/health should say ok
npm test                    # optional: 9 API tests (uses safevoice_test)
```
If Windows Firewall asks, allow Node on **private** networks so the phone can reach it.

### 3. Point the app at it
```powershell
cd mobile
copy .env.example .env
ipconfig                    # find your Wi-Fi IPv4 address, e.g. 192.168.1.23
```
Set `EXPO_PUBLIC_API_URL=http://192.168.1.23:4000` in `mobile/.env`, then `npx expo start` again.
Phone and laptop must be on the same Wi-Fi (campus Wi-Fi often blocks this; a phone hotspot works).

Demo logins (password `demo1234`):

| Email | Role |
| --- | --- |
| nia@hopeplace.test | Caseworker, Riverside |
| akosua@hopeplace.test | Caseworker, Kota Samarahan |
| mary@hopeplace.test | Admin (sees all clients) |

Test offline: turn on airplane mode, add a client or finish a visit, turn it off. The workspace screen shows the
"waiting to sync" count drop to 0, and the record appears in MySQL with an `SV-####` client number.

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

- **On this phone** uses [llama.rn](https://github.com/mybigday/llama.rn) with a small Qwen2.5 model (0.5B, about
  400 MB, or 1.5B, about 1.1 GB) downloaded once over Wi-Fi from Hugging Face. After that it works with no signal.
  It needs the preview APK or a dev build (`eas build --profile development`): **Expo Go cannot run it** and says so.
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

## Build the APK

```powershell
npm install -g eas-cli
cd mobile
eas login                    # free Expo account
npm run build:apk            # cloud build, about 15 min; gives a download link for the .apk
```
The preview APK allows plain `http` so it can talk to a laptop server. The production build (`npm run build:aab`)
needs an `https` server address and is what goes to Google Play.

## Working on it with Claude Code (VS Code)

`CLAUDE.md` holds the project rules Claude Code reads every session; `docs/DESIGN_NOTES.md` holds the design rules
taken from the Task 3 wireframes. Put PNG exports of the Figma frames in `docs/wireframes/` so Claude Code can
compare screens against them. Before calling a change done: `npx tsc --noEmit` in `mobile/`, `npm test` in `server/`.
