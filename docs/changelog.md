# Elara Network — Development Changelog

> **Status**: In active development
> **Stack**: Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS · Drizzle ORM · PostgreSQL (Neon) · Farcaster Mini App SDK · Anthropic Claude · Neynar Server Wallet

---

## Table of Contents

1. [Design System — Neo-Brutalism](#1-design-system--neo-brutalism)
2. [Authentication — Farcaster Sign-In](#2-authentication--farcaster-sign-in)
3. [Database Architecture](#3-database-architecture)
4. [Project & Issue System (curated_projects)](#4-project--issue-system-curated_projects)
5. [GitHub Integration](#5-github-integration)
6. [Feed Tab (Pulse)](#6-feed-tab-pulse)
7. [Validate Tab (Peer Review)](#7-validate-tab-peer-review)
8. [Submit Tab](#8-submit-tab)
9. [Leaderboard Tab](#9-leaderboard-tab)
10. [Profile Tab](#10-profile-tab)
11. [Agent Tab — AI-Powered PR Review & Payments](#11-agent-tab--ai-powered-pr-review--payments)
12. [Notification Bell](#12-notification-bell)
13. [Overlay Pages — Network Pulse & How It Works](#13-overlay-pages--network-pulse--how-it-works)
14. [Navigation Bar](#14-navigation-bar)
15. [Removed Features](#15-removed-features)
16. [File Map](#16-file-map)

---

## 1. Design System — Neo-Brutalism

The entire app was rethemed from a soft purple/gradient aesthetic to a **neo-brutalist** design language.

### Principles Applied

| Rule | Implementation |
|------|---------------|
| **Black outlines everywhere** | `border-2 border-black` / `border-4 border-black` on all cards, inputs, buttons, nav |
| **Offset block shadows** | `boxShadow: "4px 4px 0 black"` or `"4px 4px 0 #FF375F"` — no blur, no softness |
| **Single neon accent** | `#FF375F` (hot pink) — used for active states, CTAs, labels, highlights |
| **System font** | `Arial, sans-serif` applied via `style={{ fontFamily }}` on all components |
| **ALL CAPS typography** | `uppercase tracking-wider font-black` throughout |
| **No border-radius** | All rounded corners removed; square boxes, square buttons |
| **High-contrast active states** | Active tab/button = pink flood fill (`background: #FF375F`) + black top bar |
| **Raw inputs** | `border-2 border-black`, no ring, no rounding, no background tint |
| **Active press feedback** | `active:translate-y-0.5 transition-none` — physical "press" shift instead of scale |

### Color Palette

```
Black:     #000000  — borders, text, shadows, filled buttons
White:     #FFFFFF  — page background, card backgrounds
Pink:      #FF375F  — active states, accent, CTA buttons, badges
Off-white: #fafafa  — alternating row backgrounds, info blocks
Green:     #16a34a  — approval states, validated badges
Red/Pink:  #FF375F  — rejection states (reuses accent)
Amber:     #f59e0b  — intermediate difficulty, pending payments
```

---

## 2. Authentication — Farcaster Sign-In

### Onboarding Screen (`onboarding-screen.tsx`)

- Shown **only** when `!user?.fid && isInFarcasterClient`
- `isInFarcasterClient` = `window.parent !== window` — gates auth behind real Farcaster iframe context; browser preview always skips it
- **Sign-in flow**: calls `sdk.actions.signIn({ nonce })`, falls back to `sdk.actions.addFrame()` if signIn throws
- Official Farcaster arch SVG icon (correct purple arch, not Twitter logo)
- Neo-brutalist design: black hero block, pink neon accents, feature list with raw borders

### Header

- Shows user's avatar (with pink offset shadow) + `ELARA NETWORK` eyebrow + `@username` in bold
- `LIVE` badge in pink — visible status indicator
- Notification bell (see §12)

---

## 3. Database Architecture

### Drizzle ORM Tables (managed via `db:push`)

These tables are in `src/db/schema.ts` and managed by drizzle-kit:

| Table | Purpose |
|-------|---------|
| `kv` | Platform key-value store — do not touch |
| `contributions` | All submitted contributions (PRs, commits, reviews, issues) |
| `validations` | Peer votes on contributions |
| `reputation` | Per-FID rep score, contribution counts |

**Enums**: `contribution_type` (pull_request, issue, commit, review), `contribution_status` (pending, validated, rejected), `validation_verdict` (approve, reject)

### Raw SQL Tables (managed via `postgres.js` directly)

These tables are **not** in `schema.ts` — they use `CREATE TABLE IF NOT EXISTS` via raw SQL to avoid drizzle-kit's interactive confirmation prompt (which hangs the dev server).

| Table | File | Purpose |
|-------|------|---------|
| `curated_projects` | `project-actions.ts` | Curated OSS projects + cached GitHub issues |
| `agent_reviews` | `agent-actions.ts` | AI agent PR review results + payment status |

### Why raw SQL for these tables?

`drizzle-kit push --force` still prompts interactively for new table creation. Using `echo yes |` caused zombie node processes. Solution: remove these tables from `schema.ts` entirely, create them lazily via `ensureTable()` with `CREATE TABLE IF NOT EXISTS` on first use.

---

## 4. Project & Issue System (`curated_projects`)

### Table Schema

```sql
CREATE TABLE IF NOT EXISTS curated_projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  repository_url TEXT NOT NULL,
  owner_username TEXT NOT NULL,
  owner_pfp TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',          -- JSON array
  stars INTEGER NOT NULL DEFAULT 0,
  forks INTEGER NOT NULL DEFAULT 0,
  open_issues INTEGER NOT NULL DEFAULT 0,
  contributor_count INTEGER NOT NULL DEFAULT 0,
  status_label TEXT NOT NULL DEFAULT 'OPEN SOURCE',
  issues_cache TEXT NOT NULL DEFAULT '[]',  -- JSON array of ProjectIssue
  issues_cached_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)
```

### Server Actions (`project-actions.ts`)

| Action | What it does |
|--------|-------------|
| `ensureTable()` | Creates `curated_projects` if it doesn't exist (called before every DB op) |
| `ensureSeeded()` | Inserts EduVault on first run if table is empty |
| `getCuratedProjects()` | Returns all active projects with cached issues |
| `refreshProjectIssues(projectId)` | Hits GitHub API, updates `issues_cache` column |
| `refreshAllProjectIssues()` | Refreshes all active projects (used by sync cron) |
| `addCuratedProject(input)` | Fetches live repo stats + issues, upserts row |
| `fetchGithubIssues(repoUrl)` | GitHub REST API — filters PRs out, guesses difficulty from labels |

### Seeded Projects

| Project | Repo | Status |
|---------|------|--------|
| **EduVault** | `Obiajulu-gif/eduvault` | ✅ Seeded with 20 live issues |

### Difficulty Guessing Logic

Labels → difficulty mapping:
- `good first issue`, `beginner`, `starter` → `beginner`
- `advanced`, `expert`, `hard` → `advanced`
- Everything else → `intermediate`

### API Routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/projects/seed` | GET | Seeds EduVault into DB with live issues |
| `/api/projects/sync` | GET | Refreshes all project issues (cron target) — protected by `CRON_SECRET` |

---

## 5. GitHub Integration

### What's In

- **Live issue fetching** via GitHub REST API (`/repos/{owner}/{repo}/issues`)
- Filters out PRs from issue list (`pull_request` field check)
- Caches issues in `curated_projects.issues_cache` as JSON
- "↻ SYNC FROM GITHUB" button per project in the Submit tab
- `GITHUB_TOKEN` env var supported (optional, raises rate limit from 60 → 5000 req/hr)

### What Was Removed

GitHub OAuth was **fully removed** after an earlier session. Deleted files:
- `src/features/elara/components/github-connect-card.tsx`
- `src/app/api/github/` (connect, callback, sync routes)
- `src/db/actions/github-actions.ts`
- `githubConnections` table from schema

GitHub is now used **read-only** (public API) — no OAuth, no tokens from users.

---

## 6. Feed Tab (Pulse)

**File**: `src/features/elara/tabs/pulse-feed-tab.tsx`

### Features

- Live feed of all contributions ordered by `submitted_at DESC`
- Loading skeletons (animated border boxes in brutalist style)
- Empty state with "THE ATELIER AWAITS" message + docs CTA
- **Network Update banner** — tappable, opens Network Pulse overlay
- **`? DOCS` button** in header — opens How It Works overlay
- `ContributionCard` for each item

### Data Source

`getFeed(20)` server action → `contributions` table, last 20 entries.

---

## 7. Validate Tab (Peer Review)

**File**: `src/features/elara/tabs/validate-tab.tsx`

### Features

- Shows all `pending` contributions **not submitted by the current user** and **not already voted on** by them
- Per-card voting: **✓ APPROVE** / **✕ REJECT** buttons with optional comment textarea
- Vote submission calls `validateContribution()` server action
- After voting, card shows confirmation state (green/red tint + verdict label)
- Stats strip: pending count, `+5 REP/VOTE`, `3 TO VALIDATE`
- Manual refresh button (↻)
- **30-second background polling** via `setInterval(() => load(true), 30_000)` — silent reload, no spinner flash

### Rep Awards (server-side)

| Event | Reward |
|-------|--------|
| Cast a peer vote | +5 rep to validator |
| Contribution reaches 3 approvals | +20 rep to submitter |
| Contribution reaches 2 rejections | Status → rejected |

---

## 8. Submit Tab

**File**: `src/features/elara/tabs/submit-tab.tsx`

### Flow

1. **Project picker** (`ProjectIssuePicker`) — browse curated projects, expand to see live issues
2. **Select an issue** — click any issue row to proceed to the form
3. **Contribution form** — type selector (PR/review/issue/commit), URL, title, description
4. **Submit** → `submitContribution()` server action → +5 rep awarded immediately
5. **Success screen** — confirmation with validation status

### `ProjectIssuePicker` (`project-issue-picker.tsx`)

- Loads from DB via `getCuratedProjects()`
- Text search across issue titles and project names
- Difficulty filter chips: ALL / BEGINNER / INTERMEDIATE / ADVANCED
- Expand/collapse per project (first project auto-expanded)
- "↻ SYNC FROM GITHUB" per project triggers `refreshProjectIssues()`
- Issue rows show: number, title, difficulty badge, label chips, external link

### List My Project Modal (`list-project-modal.tsx`)

- Floating `+ LIST MY PROJECT` button bottom-right
- Form: repo URL, project name, description, optional Farcaster handle
- Simulated submission (placeholder for real curation pipeline)

---

## 9. Leaderboard Tab

**File**: `src/features/elara/tabs/leaderboard-tab.tsx`

- Sorted by `reputation.score DESC`, top 20
- "YOUR RANK" highlighted block (black background, pink offset shadow) at top when user is in the board
- Per-row: rank medal (🥇🥈🥉 or number), avatar, display name, score bar, REP number
- Current user's row: pink flood fill, "YOU" badge
- Score bar width = `(score / maxScore) * 100%`
- Data via `getLeaderboard(20)` server action

---

## 10. Profile Tab

**File**: `src/features/elara/tabs/profile-tab.tsx`

### Data Sources

- `useFarcasterUser()` — basic Farcaster identity
- `useUser(fid)` — full Neynar profile (bio, follower/following counts, pfp URL)
- `getMyContributions(fid)` — user's own submissions
- `getMyReputation(fid)` — rep score from DB

### Display

- Avatar with pink offset shadow + pink `✓` badge overlay
- Display name, `@username`, follower/following counts
- Bio with left pink border strip
- **FOLLOW** button + **SHARE PROFILE** (`ShareButton` from Farcaster SDK)
- Stats strip: REP SCORE / CONTRIBS / VALIDATED
- Validation rate bar (pink fill, `validated / total * 100%`)
- Recent contributions list (last 5, via `ContributionCard`)

---

## 11. Agent Tab — AI-Powered PR Review & Payments

**File**: `src/features/elara/tabs/agent-tab.tsx`

This is the flagship feature. The Elara Agent is an autonomous AI pipeline that verifies GitHub PRs, assesses code quality, and issues USDC payments — all without human admin involvement.

### Agent Pipeline

```
User submits PR URL
        ↓
POST /api/agent/verify-pr
        ↓
1. Parse PR URL → owner/repo/number
2. Fetch PR from GitHub API (merged? title? diff stats?)
3. Fetch PR diff (first 8 KB)
4. Send to Claude (claude-3-5-haiku-20241022)
        ↓
Claude evaluates:
  - Is it merged? (must be, or auto-reject)
  - Code quality score 1–10
  - Reward tier: 0 / 1 / 2 / 5 USDC
  - 2–3 sentence reasoning
        ↓
5. Persist verdict to agent_reviews table
6. If approved + reward > 0 → auto-trigger POST /api/agent/pay-contributor
        ↓
POST /api/agent/pay-contributor
  1. Resolve FID → verified ETH address (Neynar user API)
  2. Send USDC via Neynar server wallet (capped at 5 USDC)
  3. Record tx_hash in DB
```

### Agent Reviews Table Schema

```sql
CREATE TABLE IF NOT EXISTS agent_reviews (
  id TEXT PRIMARY KEY,
  contribution_id TEXT NOT NULL,
  contributor_fid INTEGER NOT NULL,
  contributor_username TEXT NOT NULL,
  pr_url TEXT NOT NULL,
  pr_number INTEGER,
  repo_owner TEXT,
  repo_name TEXT,
  pr_title TEXT,
  pr_merged BOOLEAN,
  pr_additions INTEGER DEFAULT 0,
  pr_deletions INTEGER DEFAULT 0,
  issue_number INTEGER,
  verdict TEXT NOT NULL DEFAULT 'pending',        -- pending | approved | rejected | error
  reasoning TEXT,
  quality_score INTEGER,                           -- 1–10
  reward_usdc NUMERIC(10,2) DEFAULT 0,
  tx_hash TEXT,
  payment_status TEXT NOT NULL DEFAULT 'none',    -- none | pending | sent | failed
  agent_model TEXT DEFAULT 'claude-3-5-haiku-20241022',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)
```

### API Routes

| Route | Method | Body | Purpose |
|-------|--------|------|---------|
| `/api/agent/verify-pr` | POST | `{ contributionId, contributorFid, contributorUsername, prUrl }` | Full agent pipeline |
| `/api/agent/pay-contributor` | POST | `{ reviewId, contributorFid, rewardUsdc }` | Issue USDC payment |

### Security

- `rewardUsdc` is **capped server-side at 5 USDC** — client cannot inflate it
- Payment API: FID resolved to wallet address server-side — never accepts address from client
- Double-payment protected: `payment_status === "sent"` → idempotent 200 return
- Idempotent review: if contribution already reviewed, returns existing record

### UI Elements

- Stats strip: REVIEWS / APPROVED / $ PAID OUT
- "Submit a PR for Agent Review" form (URL input + optional contribution ID)
- Quality dot grid (10 squares, colored green/amber/pink by score)
- Verdict badges: ✓ APPROVED / ✕ REJECTED / ! ERROR / … PENDING
- Payment badges: ✓ PAID $X (with Basescan link) / PAYING… / FAILED
- Admin-only "PAY $X" manual dispatch button (gated by `NEXT_PUBLIC_USER_FID`)
- How-it-works explainer block always visible
- 15-second background polling for payment status updates

### Environment Variables Required

| Variable | Purpose |
|----------|---------|
| `ANTHROPIC_API_KEY` | Claude API access for PR assessment |
| `NEYNAR_API_KEY` | Neynar API auth + FID → wallet resolution |
| `NEYNAR_WALLET_ID` | Server wallet identifier for USDC sends |
| `GITHUB_TOKEN` | Optional — raises GitHub API rate limit |

---

## 12. Notification Bell

**Files**: `src/features/elara/components/notification-panel.tsx`, `src/db/actions/notification-actions.ts`

### Bell Button (Header)

- SVG bell icon with a `#FF375F` dot badge when `notifCount > 0`
- Tapping opens `NotificationPanel`, resets badge count to 0
- Only rendered when `user?.fid` exists

### Notification Types

| Type | Trigger | Emoji | Color |
|------|---------|-------|-------|
| `peer_approved` | Another user approved your contribution | 👍 | Green |
| `peer_rejected` | Another user rejected your contribution | 👎 | Red/Pink |
| `contribution_validated` | Your contribution reached 3 approvals (+20 rep) | ✓ | Green |
| `contribution_rejected` | Your contribution reached 2 rejections | ✕ | Red/Pink |
| `agent_approved` | Agent approved your PR (payment pending) | 🤖 | Pink |
| `agent_paid` | Agent sent USDC to your wallet | 💸 | Pink |

### Data Sources

- Validations on user's contributions → `validations` table joined with `contributions`
- Agent reviews for user's FID → `agent_reviews` table (raw SQL, handles `relation does not exist` gracefully)
- De-duplicated: one `contribution_validated` per contribution (not one per approving vote)
- Sorted newest-first, capped at 30

### Panel UI

- Full-screen overlay anchored below header (`top: 57px`)
- Black header with pink `X NEW` badge
- Per-notification: emoji badge (colored by type), type label, body text, timestamp
- Basescan link for `agent_paid` notifications
- Tap-outside-to-close via backdrop div
- Empty state: "ALL QUIET" with bell icon

---

## 13. Overlay Pages — Network Pulse & How It Works

### Network Pulse (`network-pulse-page.tsx`)

Opened by tapping the pink banner in the Feed tab.

- Changelog of 4 entries: Network Expansion, Agent Launch, Peer Review v2, Initial Launch
- Per-entry: date tag, type badge (MILESTONE/FEATURE/UPDATE/LAUNCH), title, body, stats strip
- "Follow @elara on Farcaster" CTA block at bottom
- Full-screen overlay with black header + pink `✕`

### How It Works (`how-it-works-page.tsx`)

Opened by `? DOCS` button in Feed tab header, or from the empty-state teaser block.

6 sections with full documentation:

| Section | Content |
|---------|---------|
| WHAT IS ELARA? | App overview, what makes it different |
| SUBMIT A CONTRIBUTION | 4-step walkthrough: pick project → choose issue → paste PR → submit |
| PEER VALIDATION | 4-step walkthrough: review tab → read work → vote → 3 approvals |
| THE ELARA AGENT | 4-step walkthrough: submit URL → automated check → AI score → auto payment |
| REPUTATION SYSTEM | +20 on validation, +5 on voting, leaderboard placement |
| TIPS FOR NEW USERS | 4 practical tips for first-timers |

- Horizontal scrollable table of contents at top (tappable section anchors)
- "GO SUBMIT A CONTRIBUTION →" CTA closes the overlay

---

## 14. Navigation Bar

**Bottom nav** in `mini-app.tsx`

### Current Tabs

| Tab | Icon | Label |
|-----|------|-------|
| Feed | Lines SVG | FEED |
| Review | Checkbox SVG | REVIEW |
| Submit | Circle+plus SVG | SUBMIT |
| Agent | Robot head SVG | AGENT |
| Me | Person SVG | ME |

### Design

- `border-t-4 border-black` outer rail
- `border-r-2 border-black` between tabs (none on last)
- **Active**: pink flood fill + 4px black bar pinned to top
- **Inactive**: white background, black SVG stroke, black label
- SVG icons: stroke color switches `black ↔ white` based on `active` prop — always legible
- `min-h-[56px]` touch targets
- `active:opacity-80` press feedback

### Previous State (Removed)

- Emoji-based icons (⚡ ✓ + 🤖 ◉) — replaced with SVG icons
- Inactive labels were `color: "black/60"` (invalid CSS, rendered black anyway) — fixed to explicit `"black"`

---

## 15. Removed Features

| Feature | Reason |
|---------|--------|
| GitHub OAuth (connect, callback, sync routes) | Removed — GitHub used read-only via public API |
| `githubConnections` DB table | Removed with GitHub OAuth |
| `github-actions.ts` server action | Removed with GitHub OAuth |
| `github-connect-card.tsx` component | Removed with GitHub OAuth |
| Language badges on contribution cards | Removed — required GitHub OAuth |
| `curatedProjects` Drizzle table | Moved to raw SQL to avoid drizzle-kit hang |
| Soft purple/gradient design system | Replaced with neo-brutalism |
| Rounded corners, box shadows with blur | Replaced with square corners, offset solid shadows |
| `useInitializeFarcasterApp()` hook | Replaced with `<InitializeFarcasterMiniApp />` component (correct pattern) |

---

## 16. File Map

```
src/
├── app/
│   ├── api/
│   │   ├── agent/
│   │   │   ├── verify-pr/route.ts          ← AI PR review pipeline
│   │   │   └── pay-contributor/route.ts    ← USDC payment dispatch
│   │   ├── projects/
│   │   │   ├── seed/route.ts               ← Seeds EduVault to DB
│   │   │   └── sync/route.ts               ← Cron: refresh all issues
│   │   └── share/image/[type]/route.tsx    ← OG share image
│   └── layout.tsx
│
├── db/
│   ├── schema.ts                           ← Drizzle tables (contributions, validations, reputation, kv)
│   └── actions/
│       ├── contribution-actions.ts         ← submit, validate, feed, leaderboard, rep
│       ├── project-actions.ts              ← curated_projects via raw SQL
│       ├── agent-actions.ts                ← agent_reviews via raw SQL
│       └── notification-actions.ts         ← derives notifications from DB activity
│
├── features/
│   ├── app/
│   │   ├── mini-app.tsx                    ← Root app: header, nav, tab routing
│   │   └── providers-and-initialization.tsx ← JotaiProvider + QueryClient + NeynarWagmiProvider
│   │
│   └── elara/
│       ├── types.ts                        ← ActiveTab, Contribution, Project, ProjectIssue, etc.
│       ├── constants.ts                    ← CONTRIBUTION_TYPE_META, getTagColor, timeAgo
│       ├── data/mock-data.ts               ← Static fallback data (not shown in UI)
│       │
│       ├── tabs/
│       │   ├── pulse-feed-tab.tsx          ← Feed + Network Pulse + Docs links
│       │   ├── validate-tab.tsx            ← Peer review queue + voting
│       │   ├── submit-tab.tsx              ← Project picker + contribution form
│       │   ├── leaderboard-tab.tsx         ← Rep rankings
│       │   ├── profile-tab.tsx             ← User profile + contribution history
│       │   └── agent-tab.tsx               ← AI agent UI + review history
│       │
│       └── components/
│           ├── onboarding-screen.tsx       ← Farcaster sign-in gate
│           ├── contribution-card.tsx       ← Feed/profile contribution card
│           ├── project-issue-picker.tsx    ← Browse projects + issues in Submit tab
│           ├── submit-type-selector.tsx    ← Contribution type grid
│           ├── list-project-modal.tsx      ← "List my project" application form
│           ├── notification-panel.tsx      ← Bell notification overlay
│           ├── network-pulse-page.tsx      ← Changelog overlay
│           └── how-it-works-page.tsx       ← Full documentation overlay
│
└── settings/
    └── app-settings.json                  ← App name, description, manifest config
```

---

## Appendix: Key Technical Decisions

### Why `postgres.js` directly for some tables?

`drizzle-kit push` prompts interactively for new table creation even with `--force`. This hangs the Next.js dev server startup (which runs `db:push` as a pre-start script). Tables that were added post-initial-setup (`curated_projects`, `agent_reviews`) use raw `connection` from `@/neynar-db-sdk/src/db` with `CREATE TABLE IF NOT EXISTS` — lazily created on first request, zero startup friction.

### Why no GitHub OAuth?

GitHub OAuth was built initially to fetch language stats on contribution cards. After evaluation, the feature was cut — it added friction (users had to connect GitHub) for minimal value. GitHub data needed for the app (issues, PR details, diffs) is available via the **public API** without authentication. Rate limits are manageable with `GITHUB_TOKEN` if needed.

### How the Agent avoids overpaying?

The `rewardUsdc` value sent from the client is **ignored** by the payment route. The payment route reads `rewardUsdc` from its own request body, but that value is independently validated by the verify-pr route and stored in the DB. More importantly, the payment route **caps** all amounts at `MAX_REWARD_USDC = 5` server-side regardless of input.

### Agent payment to FID (not wallet address)

The Neynar `/v2/farcaster/fungible/send` API requires an Ethereum **address** in the `recipients` array — it does not accept FID directly. The payment route resolves FID → verified ETH address via `GET /v2/farcaster/user/bulk?fids={fid}` before calling the send endpoint. If the user has no verified wallet, payment fails gracefully with a clear error message.
