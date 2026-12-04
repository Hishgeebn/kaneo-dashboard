# Сургалтын албаны хүсэлтийн тойм

Next.js dashboard for student requests, with live data from every project in a Kaneo workspace
(`KANEO_WORKSPACE_ID`; projects named like `KANEO_EXCLUDE_PROJECTS`, default `staging,test`, are skipped).

## Run

```bash
nvm use                       # Node 22 (see .nvmrc)
npm install
cp .env.example .env.local    # then set KANEO_API_TOKEN (the only required value)
npm run dev                   # http://localhost:3000
```

Production: `npm run build && npm start`.

## Code map

```
src/
  lib/
    env.ts               settings from .env.local, validated with zod
    defaults.ts          non-secret settings in code (API URL, workspace ids, project names); .env only needs the secrets (KANEO_API_TOKEN, KANEO_WEBHOOK_SECRET, CHATBOT_DASHBOARD_TOKEN). Public repo: never put a secret here
    open-requests.ts     home page's «Шийдвэрлээгүй хүсэлт» list (Kaneo + chatbot late requests → rows, totals); pure, no student names by design
    tasks-progress.ts    «Ажлын явц» maths (tasks + columns + members → totals, per project, per person); pure, no network
    kaneo/
      schema.d.ts        Kaneo API types — GENERATED, run `npm run kaneo:types`
      client.ts          typed Kaneo API calls (openapi-fetch)
      requests.ts        Kaneo task → StudentRequest; cached with "use cache"
      tasks.ts           every task + board columns + members of KANEO_TASKS_WORKSPACE_ID; cached with "use cache"
      signature.ts       checks Kaneo's webhook signature
    chatbot/
      schema.ts          the chatbot API's response, validated with zod
      client.ts          GET from the chatbot backend; cached with "use cache"
    live.ts              open SSE streams (one process, in memory)
    dashboard.ts         all dashboard numbers (date-fns, Ulaanbaatar time)
  components/            one file per widget; only TodayPie uses Recharts; OpenRequests lists overdue requests and supports manual scrolling, OpenWeeks is the weekly backlog bars
  app/page.tsx           reads ?period=7d|1m|6m&source=all|app|chatbot and renders the widgets: left the open-request list (what is NOT resolved, big, auto-scrolling) with the weekly backlog bars under it, right the four KPI cards and the top types / rejection reasons; TV-sized: `.home-tv` makes 1em follow the screen, so all home components use em, never px text (tests/home-tv-scale.test.mjs)
  app/tasks/             «Ажлын явц» page (/tasks) + its loading.tsx / error.tsx; reads ?project=<id>&assignee=<user id|none>&tv=0
  components/tv/         the TV view of /tasks: TvShell (full screen, em units), TvTopBar, TvHero, TvLanes, TvPeople, TvLate, StackBar, Rotator
  app/api/kaneo/webhook  Kaneo → drop caches → tell open pages
  app/api/events         server-sent events for open pages
scripts/register-kaneo-webhook.mjs   point a Kaneo project's webhook here (dry run by default)
tests/                   `npm test`: chatbot schema, webhook signature, «Ажлын явц» maths; no network
```

Data flows one way: **Kaneo API → `client.ts` → `requests.ts` → `dashboard.ts` → components**, and
**chatbot API → `chatbot/client.ts` → `dashboard.ts`**.
Everything in `lib/` runs on the server only (`server-only`), so the token never reaches the browser.

## Packages

| Package | Used for |
|---|---|
| `openapi-fetch` + `openapi-typescript` | Kaneo API calls typed from Kaneo's own OpenAPI spec |
| `zod` | validating env vars and Kaneo's untyped `eventData` |
| `date-fns` + `@date-fns/tz` | date math in Ulaanbaatar time |
| `p-limit` | at most 8 parallel Kaneo requests |
| `recharts` | today's pie |
| `clsx` | conditional class names |

If Kaneo's API changes, run `npm run kaneo:types`; TypeScript will then point at any code that needs updating.

## Where each number comes from

The **Бүгд / Апп (REQ) / Чатбот** switch (`?source=`) picks whose requests are counted:

- **Апп (REQ)** — Kaneo cards, except projects named like `KANEO_CHATBOT_PROJECTS` (default `chatbot`).
- **Чатбот** — the chatbot backend's `GET {CHATBOT_API_URL}/api/v1/requests/dashboard/service?period=…`
  (server-side, `Authorization: Bearer CHATBOT_DASHBOARD_TOKEN`). No student names, codes or texts
  come back, only counts and request ids.
- **Бүгд** — both added up.

If the chatbot API is not configured, or the call fails or its answer does not match the schema,
the chatbot's own Kaneo cards are used instead (Бүгд then equals the old all-projects view), and on
failure the header says «Чатботын өгөгдөл авахад алдаа гарлаа» (or «Чатботын өгөгдөл
тохируулаагүй/эрхгүй» when the backend answers 404 — no service token set there — or 401 — wrong
token). The page never fails because of it.

Weekly backlog bars: they ignore the period switch and need ~8 weeks of chatbot days, so the page
makes one extra `period=6m` chatbot call (cached like the other). If that call fails the bars show
«7 хоногийн мэдээлэл авч чадсангүй»; a past week the chatbot's daily list does not reach is left
out, never guessed. Caveats: the chatbot's `daily[]` has no cancellations, so past weeks undercount
by requests cancelled later (exact once the backend adds a daily cancelled count); Kaneo uses each
card's last close time, so a card that was reopened or archived shows its latest state, not its history.

Chatbot API semantics to know: «Шийдвэрлэсэн» is requests that reached DONE only (APPROVED /
APPLYING still count as open); a request can have several rejection reasons, so the reason counts
may add up to more than «Татгалзсан»; the backend does not drop test submissions
(`KANEO_TEST_MARKERS` applies to Kaneo cards only).

| Widget | Kaneo source | Chatbot API source |
|---|---|---|
| 7 хоног бүрийн эцэст шийдвэрлээгүй байсан (bars) | replayed from each card's created / closed date: open at a week's end = created by then and not closed by then (Mon–Sun, Ulaanbaatar time; the newest week ends now) | today's `totals.open` walked back by the daily `arrived − resolved − rejected` of `daily[]` |
| Шийдвэрлэсэн / Татгалзсан | task status; synced chatbot rejections require a verified staff actor in fallback mode | successful resolutions from the API and staff rejections from the staff category |
| Татгалзсан хүсэлтийн төрлүүд | counts for the three most common types of included rejections | published by_type[].staff_rejected counts, or the full type counts when all rejections are by staff |
| Шийдвэрлээгүй хүсэлт | open cards that arrived in the selected period | period arrivals minus resolved, rejected and cancelled |
| Хугацаа хэтэрсэн | all currently open cards past due, across arrival dates, with the available office and assignee | totals.overdue_open with rows and offices from overdue.open (max 50) |
| Azaa AI-ийн шийдвэрлэлт | AI from KANEO_AI_USER_IDS; verified staff from KANEO_STAFF_USER_IDS | Uses DONE-only ai_resolved and person_resolved when available. Otherwise separates successful Azaa AI and staff decisions using auto/person totals and the staff rejection count, when those counts reconcile. |
| Хаах дундаж хугацаа | elapsed time from arrival to the recorded status change to done/rejected, excluding missing or invalid times. | decision_time.avg_hours weighted by decision_time.count |
| Өнөөдөр (header) | arrivals by createdAt, done by close date, actors from configured user IDs | daily totals and direct actor counts, or an exact split derived from a matching period rollup |

The selected period's total is resolved plus open plus included rejections. Chatbot cancellations and rule refusals from the API do not contribute to that total. Rows carry no student name or code.
When the office is missing, the row shows the available Kaneo project, waiting role, and assignee.
The AI card indicates incomplete attribution if the source cannot identify the AI resolutions. A chatbot request's `days_late` and a Kaneo
card's calendar days can differ by one.

Excluded: archived tasks, tasks with no request-type line (internal work), and test
submissions matching `KANEO_TEST_MARKERS`.

**Azaa AI:** Kaneo has no field for it. Put the Kaneo user id(s) the AI closes requests with in
`KANEO_AI_USER_IDS`; until then every resolution counts as "Ажилтан".

Kaneo data is cached for 60 s and chatbot data for 30 s, and open pages reload every 5 minutes; all timers live in `src/lib/timing.ts`. The header
shows when Kaneo was last loaded; the **Шинэчлэх** button reloads both right away.

## Ажлын явц (`/tasks`)

A second page, in the same style, that shows how far the work in a **different** Kaneo workspace
(the UFE workspace, `KANEO_TASKS_WORKSPACE_ID`) has got: by project and by person. The header of each
page links to the other. It is separate from the student-request overview and does not change it.

- **Data** (`src/lib/kaneo/tasks.ts`, cached 60 s with the same `kaneo` tag, so «Шинэчлэх» reloads it):
  `GET /project` (archived projects are not returned; names matching `KANEO_EXCLUDE_PROJECTS` are
  skipped), every page of `GET /task/tasks/{projectId}` for each project (board columns come with it),
  and `GET /workspace/{id}/members` to turn `task.userId` into a name.
- **Done:** a task is done when the board column it sits in has `isFinal`. Column slugs and names are
  never used, because every project names its columns differently. Any other column (or one that is
  no longer on the board) is open. Archived tasks are not counted.
- **Overdue:** open, with a due date before now. Done tasks are never overdue.
- **Assignee:** the member's name; no assignee → «Хариуцагчгүй»; an assignee who is no longer a member
  keeps the name Kaneo sends, or shows «Тодорхойгүй хариуцагч».
- **Progress %:** done ÷ total, rounded; 0 when there are no tasks.
- **Filters:** `?project=<project id>&assignee=<user id | none>` (plain GET form, shareable link). An
  unknown value is ignored (= Бүгд). Summary, project rows and person cards all follow the filter.
- **TV view (default)** — a situation board for the wall screen (seen from 2–4 m, no mouse). One flat dark
  surface, no cards, no scrolling: `TvShell` sets the font size to `min(1vw, 1.78vh)` and everything inside is
  in `em`, so 1920×1080 and 3840×2160 look the same (smallest text ≈ 22 px at 1080p). Colours are only the
  tokens in `globals.css` (`surface`, `raised`, `hairline`, `ink`, `ink-muted`, `done`, `open`, `late`, `amber`).
  Four regions, each answers one question:
  1. **How far along are we?** (`TvHero`): the % done, one stacked bar for all tasks and the three counts as its
     legend. Bar segments are done (green) | open and not late (blue) | late (red), with thin gaps; the bar
     always fills its track, so segments show the share of that row's tasks. Numbers are printed next to every
     bar, so colour is never the only signal.
  2. **Which office is behind?** (`TvLanes`, «Албад»): one lane per project in Kaneo's order: bar, % done, late count.
  3. **Who has the most open work?** (`TvPeople`, «Хүмүүс»): most open tasks first, «Хариуцагчгүй» always last
     (`unassignedLast`); columns «дутуу» (all open, late ones included) and «хоцорсон».
  4. **What is late right now?** (`TvLate`): the one strip where late tasks are listed: the 6 most late open
     tasks (`lateTasks`: most days late first, ties by the earlier due date; done and undated tasks never).
     Amber (`amber`) is reserved for «due within 72 h» text (`dueSoon`, used by the list view).
  Lanes and people show 12 rows per screen; more rows are split with `paginate` and `Rotator` switches page
  every `ROTATE_SECONDS` (15 s, `src/lib/timing.ts`) with a quiet «2/4» (no indicator when one page is enough).
  Motion: bars grow once on first load and pages crossfade; both are off with reduced motion. The page reloads
  itself like «/» (`LiveStatus`, dot only, every `POLL_SECONDS`) and shows «Шинэчилсэн HH:mm». The filter is in
  the URL (`?project=&assignee=`); an active filter is shown as quiet text next to the title, and a small
  «Шүүлтүүр» menu in the top-right corner changes it.
- **List view:** `/tasks?tv=0` is the earlier scrolling layout for a desktop or a phone (filter form,
  summary, project rows, one card per person with all their tasks).
- **Setup:** `KANEO_TASKS_WORKSPACE_ID` (same `KANEO_API_TOKEN`). Empty → the page says «Ажлын явц
  тохируулаагүй байна» instead of failing.

## Realtime («Шууд»)

1. Kaneo sends a card change to `POST /api/kaneo/webhook`. The route checks
   `X-Kaneo-Signature = hex(HMAC-SHA256(KANEO_WEBHOOK_SECRET, raw body))` (Kaneo's generic-webhook
   scheme, the same check the chatbot backend does); unsigned or wrong → 401, unset secret → every
   delivery refused.
2. It expires the `kaneo` and `chatbot` caches and sends `event: change` to every open page over
   `GET /api/events` (server-sent events, a `: ping` every 25 s).
3. Each page (`LiveStatus`, the «Шууд» dot) reloads its data 2 s after the last change. While the
   stream is down the dot says «Шууд биш». Either way every open page also reloads every 5 minutes
   (`POLL_SECONDS` in `src/lib/timing.ts`), so without any webhook a change shows up within about 5 minutes.
   The green dot only means the page is connected to this server, not that Kaneo is sending webhooks.

**Limitation:** the open streams are kept in memory in one Node process (`src/lib/live.ts`). Run a
single `next start` instance; with several instances or serverless, a webhook reaches only the pages
connected to the instance that received it (the others catch up when their cache expires). A shared
pub/sub (e.g. Redis) would lift this. A proxy in front must not buffer `text/event-stream`.

### Pointing Kaneo at the dashboard

Kaneo has **one** outgoing webhook per project, and setting it replaces the old one. So:

- **REQ** — if nothing else uses its webhook, register the dashboard:
  ```bash
  export DASHBOARD_URL=https://<dashboard host> KANEO_WEBHOOK_SECRET=<secret>
  node scripts/register-kaneo-webhook.mjs <REQ project id>            # dry run: prints the plan
  KANEO_API_TOKEN=<token> node scripts/register-kaneo-webhook.mjs <REQ project id> --apply
  ```
  With `--apply` the script first reads the project's webhook and leaves it alone if one is already
  set (add `--replace` only when you mean to overwrite it).
- **chatbot-prod** already sends its webhook to the chatbot backend, which needs it. Do not replace
  it; have the backend pass each verified delivery on to `POST /api/kaneo/webhook` with the same body
  and `X-Kaneo-Signature` (same secret on both). The chatbot backend does this (branch
  `tool-calling-loop`, `app/services/kaneo/relay.py`) when its env `KANEO_DASHBOARD_RELAY_URL` is set to
  `https://<dashboard host>/api/kaneo/webhook`. Without it, an open page shows chatbot changes with the
  next REQ change, on «Шинэчлэх», or at the 5-minute reload.

Kaneo only delivers to public URLs, so a local `npm run dev` cannot be registered; test it with a
signed `curl` (`tests/contract.test.mjs` shows the signing).
