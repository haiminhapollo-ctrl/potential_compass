# Potential Compass

**A career exploration web app for Grade 8–9 students in underserved and mountainous areas of Vietnam.**

Choosing what to study after Grade 9—such as high school or vocational training (the 9+ pathway)—is hard when you have only seen a few jobs up close. Standard career quizzes only ask what you *think* you like, which can be skewed by unfamiliar job names or what others expect of you.

Potential Compass keeps two kinds of clues separate: **what you say you enjoy** (short situational surveys) and **how you actually feel trying realistic mini-tasks** (hands-on work samples). Together, these clues help students and teachers have better conversations about what to explore next—never to lock a student into one career.

- **Live app:** [potential-compass-phi.vercel.app](https://potential-compass-phi.vercel.app/)
- **Product overview (Vietnamese):** [`PRODUCT.md`](./PRODUCT.md)
- **Data Science validation report (v2.0):** [`docs/reports/nus_data_science_validation.md`](./docs/reports/nus_data_science_validation.md)
- **Data dictionary & governance:** [`docs/data-dictionary.md`](./docs/data-dictionary.md) · [`docs/data-governance.md`](./docs/data-governance.md)
- **Post-Grade-9 pathways & guides:** [`docs/phan-luong-hoc-ky.md`](./docs/phan-luong-hoc-ky.md) · [`docs/`](./docs/)

## How the app works

The app has two separate parts that measure different things (they are never mixed into a single raw score):

### 1. Interest surveys & short activities (legacy archive)

- **Situational surveys:** Short multiple-choice scenarios across `G8_HK1`–`G9_HK2` (`SCORING_VERSION = v5-2026-11`), with question and option orders shuffled for every student to reduce bias.
- **Fair scoring:** `scoring.ts` compares each student's choices against a simulated random guesser (a score of 50 means no strong lean yet) and flags standout interests using a calibrated threshold (`NOTABLE_ALPHA = 0.2`).
- **Teacher-only pathway hints:** Suggests possible post-Grade-9 routes for teachers to discuss (healthcare and teaching always stay on the upper-secondary track).
- **Safe AI summaries:** The Gemini API only turns existing numbers into readable explanations—it never calculates scores and never sees student names or IDs.
- In the newer Data Science v2.0 pipeline, old `activity_logs` stay read-only and are never merged into `task_attempts`.

### 2. Hands-on work samples (Data Science v2.0)

Students try **seven 10–12 minute mini-simulations** of real work—using interactive steps like info look-ups (`info_probe`), trade-off choices (`tradeoff`), and visual grids (`svg_grid_toggle`). It works **offline** on shared school phones or computers, and keeps each student's local drafts separated by `studentCode`.

- **Teacher-controlled reveal:** After finishing, students see their own work; the sample answer (`modelAnswer`) stays hidden until the teacher opens class discussion.
- **Quick 3-tap reflection:** Instead of long essays, students tap three quick ratings: how well they handled the challenge (`frictionTolerance`), how hard it felt (`perceivedDifficulty`), and whether they would try again (`wouldTryAgain`).
- **9 behind-the-scenes signals:**
  - *6 behavior signals:* time per step (`step_durations_ms`), hint clicks (`hint_clicks_per_step`), time before clicking a hint (`hint_time_to_click_ms`, or `NULL` if no hint was used), edits (`revision_count`), where a student stopped (`dropoff_step`), and return delay (`return_latency_sec`).
  - *3 technical check signals:* offline moments (`offline_event_count`), tab switches/minimizes (`visibility_hidden_count`), and local hour when exiting (`abandon_local_hour`, `0–23` or `NULL` when finished). These help tell a real Wi-Fi drop or class bell apart from an intentional quit.
- **Quality checks for teachers:** Automatic flags spot rushed attempts, missing background knowledge, or early quits so teachers know when to check in. These are never shown as negative labels to students.

## How the math & recommendations work

Potential Compass tracks **two separate axes**:
1. **Interest:** What a student says they prefer in surveys.
2. **Work-sample fit:** How the student actually responds to the demands of hands-on mini-tasks.

```mermaid
flowchart TD
    S["Interest surveys (T1 / T2)"] --> P["Starting estimate (Interest: 0-100)"]
    W["Mini-task attempts (9 signals + 3-tap reflection)"] --> QC["Quality checks (filter rushed tries, separate hints, check early exits)"]
    P --> B["Bayesian update (updated estimate + 90% certainty range)"]
    QC --> B
    B --> M["Teacher 2x2 map (Interest vs. Hands-on fit)"]
    B --> MAB["Smart next-task picker (Bandit: thompson / ucb / contrasting)"]
```

- **Bayesian updating & certainty range:** Think of this like updating a weather forecast as new clouds appear. The survey gives a starting estimate (a *Thurstonian / Luce MAP prior*), and each completed work sample updates the student's fit score while keeping a **90% credible interval** (a range showing how confident or uncertain the estimate still is).
- **Smart quality guards:**
  - `low_confidence` (e.g., rushed clicking) is excluded from score updates.
  - `hint_separation` protects students who needed hints due to missing school material rather than low aptitude.
  - `soft_disconfirmation` treats intentional early exits (steps 2–4) as **MNAR** (*Missing Not At Random*—meaning quitting on purpose can be a real clue that a task didn't feel right, rather than just random missing data).
- **Next-task picker (Multi-Armed Bandit):** A *bandit algorithm* (`thompson`, `ucb`, or `contrasting`) balances trying new areas with confirming promising ones to learn the most from each extra task, while logging its choice odds (`rec_propensity`) so the team can audit fairness later. It only suggests what to *try next*—never which career to pick.
- **Teacher 2×2 Reality Check:** Helps teachers guide four kinds of conversations: dig deeper into a clear strength, revisit a topic where background knowledge was missing, explore a hidden strength, or pause an option until more evidence comes in.

## Testing the models (`ds_pipeline/`)

Before testing on real students, the Python suite in [`ds_pipeline/`](./ds_pipeline/) runs on **synthetic ("practice") student data** from `sim-pilot/data/`. It separates **simulator sanity checks** (`monte_carlo.py`, MNAR bias check) from **label-free diagnostics** (`survival_mnar.py`, `psychometrics_irt.py`, `behavioral_clustering.py`) that also run on real pilot exports without needing a "correct career" label.

> **Important limit:** Every number below comes from computer simulations, not real students. They verify that the math works as intended—not that the app already predicts real-life career success.

| Module | What it checks (in plain terms) | Simulated result |
|---|---|---|
| **Monte Carlo & Bandit** (`monte_carlo.py`) | Tests 5 recommendation strategies on 600 simulated students across 4 tough scenarios (`low_confidence`, `hint_separation`, `ultra_sparse`, `mnar_dropoff`). | `bayesian_thompson` cut prediction error (**RMSE**) to **0.761** (vs. `0.914` survey-only, `0.907` naive). Top-1 match rose **38.7% → 50.8%**; Top-3 rose **72.5% → 81.0%**. |
| **Drop-off & Missing Data** (`survival_mnar.py`) | Tracks how many students stay through steps 1–4 (*Kaplan–Meier survival*) under two bounds (`declared_intentional` vs. `all_cause_step2plus_uncorroborated`), audits exit reasons against technical logs, and runs a *Cox model* only if there are at least `MIN_COX_EVENTS = 20` drop-offs (prevents overfitting on small samples). | On `n = 251` tries (`39` drop-offs): step-4 completion = **0.840** (`mean_step_sec` HR `0.326`, `hint_rate` HR `1.884`). MNAR Bayesian handling cut average bias from `0.506` to **0.019**. |
| **Task Difficulty** (`psychometrics_irt.py`) | Uses a hierarchical model (*MixedLM*) to separate "this task is hard" from "this student struggled" (`n_obs = 202`, `101` students, `7` tasks). | **ICC = 0.293** (share of score variation from group structure); estimated task difficulty matched true simulated friction at **r = 0.866**. |
| **Behavior Grouping** (`behavioral_clustering.py`) | Groups similar work styles using a *Gaussian Mixture Model* (GMM). When `N < 150`, an anti-overfitting guard automatically switches to simpler diagonal clusters (`K ∈ {2, 3}`), checked across 200 resamples (*bootstrap ARI*, where 1.0 = identical groups). | On `n = 107` students (guard active): picked **K\* = 3** (`BIC = 576.63`, `diag`); Mean bootstrap **ARI = 0.766**, Median **ARI = 0.824** (95% CI `[0.422, 1.000]`); GMM vs. LCA agreement **ARI = 0.002**. |

*Note on grouping:* Clustering is strictly exploratory. Stable clusters in a simulation do not prove that real students fall into three fixed "types," and the low GMM–LCA overlap (`ARI = 0.002`) shows results depend heavily on how features are encoded. Full methodology and 4 SVG charts: [`docs/reports/nus_data_science_validation.md`](./docs/reports/nus_data_science_validation.md).

## Tech stack

| Part | Tools & what they do |
|---|---|
| Web app | Next.js 15, React 19, TypeScript, Tailwind CSS, Zod (input validation) |
| Offline support | **PWA** (web app that works offline like a mobile app), IndexedDB, and per-student `localStorage` |
| Database & security | Supabase, PostgreSQL, **RLS** (*Row Level Security*—database rules so users only see data they are allowed to see) |
| Text explanations | Google Gemini API (`@google/genai`), used only to explain existing scores |
| Data Science suite | Python 3.12, NumPy, SciPy, pandas, scikit-learn, statsmodels, Matplotlib, pytest |
| Hosting & CI | GitHub Actions (automated tests), Vercel (hosted in `syd1`) |

## Run locally

### 1. Start the web app (no cloud account needed)

```bash
npm install
cp .env.example .env.local   # Uses local JSON files by default (DATA_BACKEND=local)
npm run seed:local           # Creates 1 sample school, 1 class, 1 admin, and 3 students
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sample student codes are `hs001`, `hs002`, and `hs003`. The admin login is `quantri@truong.local` (the temporary password is printed by `npm run seed:local` and must be changed on first sign-in; reset anytime with `npm run teacher:account -- reset quantri@truong.local`). Local data lives in `data/` (ignored by Git) and is **for development only—never use `DATA_BACKEND=local` on Vercel**.

### 2. Useful test & analysis commands

| Command | What it does |
|---|---|
| `npm run check:logic` | Tests scoring, work samples, Bayesian updates, bandit logic, and login. |
| `npm run typecheck && npm run lint` | Checks TypeScript types and code style. |
| `npm run check:data` | Checks for missing/duplicate records, bad telemetry, or missing parent consent. |
| `npm run export:dataset` | Exports pseudonymized CSVs (needs `EXPORT_SALT`; strips raw free-text notes). |
| `npm run simulate:pilot` | Generates a synthetic 10-week pilot dataset (140 simulated students). |
| `npm run analyze:sim` | Runs the TypeScript survey, retention, and model analysis scripts on simulated data. |
| `npm run ds:test` | Runs Python unit tests (`pytest -q ds_pipeline/tests`). |
| `npm run ds:report` | Regenerates the Markdown validation report and 4 SVG charts. |

## Privacy & student safety

Because this app is built for minors, protecting student data comes first:

- **Minimal personal info:** Does not collect student emails, phone numbers, gender, or ethnicity.
- **Parent consent:** Only records with `parent_consent_confirmed = true` are included in research exports.
- **Pseudonymized exports:** Student IDs are scrambled using **HMAC-SHA256** (a keyed one-way hash using `EXPORT_SALT`) and raw text notes are removed (only character counts are kept). Scrambling reduces risk but is not a guarantee of irreversible anonymization.
- **No negative labels:** Quality flags (`low_confidence`, `hint_separation`, `soft_disconfirmation`, "follow-up recommended") are teacher check-in prompts, never judgments shown to students.
- **Retention & human oversight:** `npm run data:retention -- --class <id>` (or `--inactive-before <YYYY-MM-DD>`) previews old records before deletion (`--apply`). Teachers and students—not the app—always make educational decisions.

## Production deployment overview

Production runs on **Supabase** (database) + **Vercel** (web hosting, live at [potential-compass-phi.vercel.app](https://potential-compass-phi.vercel.app/)).

1. **Database setup (outside school hours):**
   - *New Supabase project:* run `supabase/schema.sql`, then `supabase/policies.sql`, then `npm run seed:supabase`.
   - *Existing project:* apply any missing work-sample migrations in order (`20261229` → `20261230` → `20261231` & `20261231b` → `20261232` → `20261233_work_samples_ds_telemetry.sql`, which only adds columns with zero downtime). Run `npm run recompute:profiles` if upgrading from before `v5-2026-11`.
2. **Create the first school admin:**
   ```bash
   npm run teacher:account -- school "<School name>" "<Province>"
   npm run teacher:account -- create <email> "<Full name>" <schoolId> --admin
   ```
3. **Set Vercel environment variables:** `DATA_BACKEND=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, and `CRON_SECRET`. Optional rollout flags: `NEXT_PUBLIC_ENABLE_WORK_SAMPLES=true` and `NEXT_PUBLIC_WS_REC_POLICY` (`thompson`, `ucb`, or `contrasting`). Keep `NEXT_PUBLIC_*` non-sensitive and secrets server-side.
4. **Verify:** Ensure both CI jobs in `.github/workflows/ci.yml` pass (`check` and `python-ds`), test online/offline student submission (verifying all 9 telemetry fields and quality flags), check the teacher 2×2 view, and run `npm run check:data`. Daily snapshots run at `/api/cron/snapshot` (23:17 Vietnam time, protected by `CRON_SECRET`).

## Repository map

```text
src/
  app/hoc-sinh/           Student pages (surveys, activities, work samples)
  app/giao-vien/          Teacher & admin pages (classes, 2x2 view, debrief gate)
  app/api/                Backend API routes and nightly snapshot endpoint
  components/             Shared UI and offline-sync indicators
  lib/                    Scoring, work-sample engine, Bayesian & bandit math, DB layer
ds_pipeline/              Python validation suite (Monte Carlo, survival, MixedLM, clustering)
supabase/                 Database schema, security policies, and migrations
scripts/                  Seeding, data checks, exports, and simulation tools
docs/                     Data dictionary, governance, guides, validation report & charts
```

## Current status & known limits

- **Work Samples v2.0:** All 7 mini-tasks, 6 interactive widgets, 9 telemetry fields, the two-axis Bayesian model, and bandit recommendations are built. Confirm Supabase migrations are applied before turning on in production.
- **O\*NET Interest Profiler comparison:** Paused since October 2026 while the 30-item Vietnamese translation is unfinished (includes USDOL/ETA content under the [O\*NET Tools Developer License](https://www.onetcenter.org/license_toolsdev.html)).
- **Learning resources:** Some video links and local school admissions pages still need teacher review before broad student rollout.
- **Real-world evidence:** All model benchmarks so far come from simulated data; a real school pilot is still needed to measure real-world usefulness and fairness.

---

*Potential Compass uses data to widen students' choices—never to box a student into a single score or predicted career.*