# SkillSwap — Campus Talent Exchange

Students trade skills instead of money: you teach what you know, someone teaches you what
you want to learn. Built as a small full-stack app with **Node + Express + SQLite + vanilla JS**
(no build step, no React, no Docker).

## Features

- **Accounts** — sign up / log in with name, email and password (hashed with `bcryptjs`).
- **Profile** — department, year, short bio, "skills I can teach" and "skills I want to learn"
  as free-text tags. Tags are trimmed, de-duplicated case-insensitively, and editable anytime.
- **Search** — partial, case-insensitive search across both teach and learn tags.
- **Smart matches** — each student is scored:
  - `+10` per skill they teach that you want to learn
  - `+10` per skill you teach that they want to learn
  - `+15` bonus when both directions match (**Perfect swap**)
  - zero-score students are hidden; every match explains itself in plain words.
- **Swap requests** — pick a skill to teach, a skill to learn, and an optional message.
  Self-requests and duplicate pending requests are blocked.
- **Accept / reject / cancel** — receiver accepts or rejects, sender can cancel, only while pending.
- **Status tracking** — Received and Sent lists with status badges, dates and messages,
  plus a pending-count badge in the navigation.
- **Contact reveal** — when a request is accepted, both people see each other's email.
- **UI** — mobile-first, responsive, automatic light/dark mode (`prefers-color-scheme`),
  loading, empty and error states, all user content escaped before rendering.

## Tech

| Layer    | Choice                                                                 |
| -------- | ---------------------------------------------------------------------- |
| Server   | Node.js, Express 4                                                     |
| Database | SQLite via `better-sqlite3` **or** the built-in `node:sqlite` fallback |
| Auth     | `express-session` cookie (`HttpOnly`, `SameSite=Lax`) + `bcryptjs`     |
| Frontend | Plain HTML/CSS/ES modules served from `/public`                        |

`better-sqlite3` is an **optional** dependency. If it cannot be built on your machine,
`db.js` silently falls back to `node:sqlite` (included with Node 22.5+). Nothing else changes.
On Node 26 (where prebuilt `better-sqlite3` binaries are not available yet) the app runs on
`node:sqlite` and prints `[db] driver: node:sqlite` at startup.

## Folder structure

```
skillswap/
├─ server.js              # express app, session, static files, error handling
├─ db.js                  # driver fallback + schema
├─ seed.js                # demo students + sample requests
├─ middleware/
│  ├─ requireAuth.js
│  └─ rateLimit.js        # in-memory limiter for login/signup
├─ lib/
│  ├─ validate.js         # input validation/trimming
│  ├─ skills.js           # tag normalization + skill upserts
│  ├─ match.js            # scoring rules (pure functions)
│  ├─ requests.js         # request serialization helpers
│  └─ users.js            # safe user serialization
├─ routes/
│  ├─ auth.js             # /api/signup, /login, /logout, /me
│  ├─ profile.js          # PUT /api/profile
│  ├─ search.js           # GET /api/search
│  ├─ matches.js          # GET /api/matches
│  └─ requests.js         # POST/GET /api/requests, PATCH /api/requests/:id
└─ public/
   ├─ index.html
   ├─ css/styles.css
   └─ js/                 # api.js, ui.js, app.js, views/*
```

## Requirements

- Node.js **22.5 or newer** (tested on Node 26.13). Check with `node --version`.
- npm (comes with Node).
- Windows PowerShell is fine — every command below is PowerShell-safe.

## Setup (PowerShell)

```powershell
cd path\to\skillswap

# 1. Install dependencies (~45s, no native build required)
npm install

# 2. Create your .env from the example, then edit SESSION_SECRET
Copy-Item .env.example .env
notepad .env

# 3. Create the demo database (safe to re-run)
npm run seed

# 4. Start the app
npm start
```

Open **http://localhost:3000** in your browser.

If port 3000 is busy: `$env:PORT=3001; npm start` (or edit `PORT` in `.env`).

### Demo accounts

All demo students use the password **`demo1234`**:

| Email                 | Teaches                      | Wants to learn                 |
| --------------------- | ---------------------------- | ------------------------------ |
| `priya@campus.edu`    | Python, Web Development      | UI/UX Design, Video Editing    |
| `marcus@campus.edu`   | UI/UX Design, Figma          | Python, Public Speaking        |
| `aisha@campus.edu`    | Video Editing, Photography  | Figma, Arduino                 |
| `diego@campus.edu`    | Arduino, Python              | Video Editing, Public Speaking |
| `emma@campus.edu`     | Public Speaking, Figma      | Web Development, Photography   |
| `liam@campus.edu`     | Web Development, Python     | Arduino, UI/UX Design          |
| `sofia@campus.edu`    | Photography, Video Editing  | Web Development, Public Speaking |

Sample requests are seeded too: one pending (Priya → Marcus), one accepted (Aisha → Priya),
one rejected (Emma → Aisha) so every status badge is visible.

`npm run seed` deletes and re-creates **only** these demo accounts; accounts you create yourself
are left alone. To start from zero, stop the server and delete `skillswap.db*`.

## Scripts

```powershell
npm start      # run the app
npm run dev    # run with node --watch (auto restart on file changes)
npm run seed   # reset demo data
```

## API

All endpoints are JSON. Every route except `/api/signup` and `/api/login` requires a session cookie.

| Method & path           | Purpose                                                          |
| ----------------------- | ---------------------------------------------------------------- |
| `POST /api/signup`      | `{name, email, password}` → creates account, sets session        |
| `POST /api/login`       | `{email, password}` → sets session                               |
| `POST /api/logout`      | Destroys the session                                             |
| `GET /api/me`           | Current user + skills (+ email)                                  |
| `PUT /api/profile`      | `{name, department, year, bio, teach[], learn[]}` (full replace) |
| `GET /api/search?skill=`| Partial match on teach + learn tags; excludes yourself           |
| `GET /api/matches`      | Ranked swaps with score, label and explanation                   |
| `POST /api/requests`    | `{toUser, giveSkill, getSkill, message?}`                        |
| `GET /api/requests`     | `{received, sent, pendingReceived}`                              |
| `PATCH /api/requests/:id` | `{action: "accept" \| "reject" \| "cancel"}`                   |

Errors always look like `{"error": "Human readable message."}` with a matching HTTP status
(`400` validation, `401` not logged in, `403` wrong person, `404` missing, `409` conflict /
already pending / not pending, `429` rate limited).

### Matching rules

```text
score = 10 × (their teaching skills you want)
      + 10 × (your teaching skills they want)
      + 15 if both directions are non-empty
```

Both directions non-empty → **Perfect swap**, otherwise **One-way match**. Students with a score
of 0 are not returned.

## Security notes

- Passwords are hashed with `bcryptjs` (10 rounds); plain text is never stored or returned.
- Every SQL statement uses bound parameters (`?`), never string concatenation.
- All user content is escaped with `esc()` before it is inserted into the DOM.
- Session cookies are `HttpOnly` and `SameSite=Lax`. Set `secure: true` in `server.js` if you
  deploy behind HTTPS.
- Login (20 tries / 15 min) and signup (10 accounts / hour) are rate limited per IP, in memory.
- Authorization is checked per request: users can only edit their own profile, only the receiver
  can accept/reject, only the sender can cancel, and only while the request is pending.
- The email of the other person is only included in a request payload once it is accepted.

## Limitations (by design, for a small campus demo)

- Sessions use the default in-memory store, so restarting the server logs everyone out.
  Swap in `connect-sqlite3` or similar for a persistent store.
- Rate limiting is per process; a multi-process deployment would need a shared store.
- `npm run seed` replaces demo data only.

## Troubleshooting

| Problem                          | Fix                                                                 |
| -------------------------------- | ------------------------------------------------------------------- |
| `EADDRINUSE :::3000`             | Something else uses the port: `$env:PORT=3001; npm start`           |
| `better-sqlite3` not installed   | Fine — the app uses `node:sqlite` automatically (`[db] driver: …`)  |
| Forgot demo password             | Run `npm run seed` again (password `demo1234`)                       |
| Want a clean slate               | Stop the server, delete `skillswap.db`, `skillswap.db-wal`, `skillswap.db-shm`, then `npm run seed` |
| Logged out after restarting      | Expected: the session store is in memory                            |
