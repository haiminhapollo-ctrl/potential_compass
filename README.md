# Potential Compass

**An evidence-informed career exploration platform for Grade 8–9 students, with a focus on underserved and mountainous communities in Vietnam.**

Potential Compass helps students explore what they enjoy and test those interests through short, realistic work simulations. It is designed to support informed conversations about the pathways available after Grade 9 in Vietnam, including vocational education (the 9+ pathway) and upper-secondary school.

The project addresses a limitation of conventional career surveys: what a student says they like does not always show how they respond to the practical demands of a task. Potential Compass therefore keeps two kinds of evidence separate: **stated interests** and **observed responses to work samples**. It combines these signals to help teachers decide what a student might explore next—not to assign a career or make an irreversible decision on the student's behalf.

- **Live application:** [potential-compass-phi.vercel.app](https://potential-compass-phi.vercel.app/)
- **Data Science validation report (v2.0):** [`docs/reports/nus_data_science_validation.md`](./docs/reports/nus_data_science_validation.md)
- **Data dictionary:** [`docs/data-dictionary.md`](./docs/data-dictionary.md)
- **Data governance and methodology:** [`docs/data-governance.md`](./docs/data-governance.md)
- **Post-Grade-9 pathways and semester content:** [`docs/phan-luong-hoc-ky.md`](./docs/phan-luong-hoc-ky.md)
- **Additional user and operating guides:** [`docs/`](./docs/)

## Why this project exists

Career guidance based only on self-reported questionnaires can be affected by limited exposure to different occupations, unfamiliar vocabulary, social expectations, and a student's confidence in describing their own abilities. These constraints can be especially relevant for students who have had fewer opportunities to encounter different kinds of work.

Potential Compass adds short, structured work samples to the process. A student might report an interest in a field, then try a task that reflects some of its practical demands. The platform records how the student approaches the task—such as time spent, revisions, and use of hints—and uses that evidence to guide further exploration.

The intended outcome is not an automated career verdict. It is a more informed discussion between a student and a teacher about interests, current task fit, uncertainty, and possible next steps.

## How the platform works

The application contains two deliberately separate components. They represent different kinds of measurement and are not treated as interchangeable sources of evidence.

### 1. Interest surveys and short activities — legacy component

With respect to the **DS v2.0 work-sample modeling pipeline**, `activity_logs` are treated as a **read-only archive** and are never merged into `task_attempts` (the existing `/hoc-sinh/hoat-dong` routes remain available separately).

- Semester-based situational surveys cover `G8_HK1` through `G9_HK2` (`SCORING_VERSION = v5-2026-11`).
- Question and answer orders are shuffled for each student to reduce order effects.
- `scoring.ts` calculates percentile-based scores from a randomized reference distribution. The notable-result threshold is calibrated with `NOTABLE_ALPHA = 0.2`.
- The system produces eight interest-related scores and a suggested post-Grade-9 pathway. The pathway suggestion is visible to teachers only. Healthcare and teacher-training pathways are constrained to the upper-secondary route in the current rules.
- The Gemini API is used only to turn existing scores into written explanations. It does not calculate scores and does not receive student names, student codes, or other direct identifiers.

### 2. High-friction work samples — Data Science v2.0

The work-sample component asks students to complete **seven short simulations of practical work**. Each activity takes approximately 10–12 minutes and is designed to expose students to task demands they may not have encountered before.

The activities include interactive elements such as `info_probe`, `tradeoff`, and `svg_grid_toggle`. The student experience is offline-first and can run on shared mobile devices. Local storage is isolated by `studentCode` so that one student's work is not presented as another student's work on the same device.

Key design features:

- **Teacher-gated debrief:** after submitting an activity, a student sees their own practice record. The reference answer (`modelAnswer`) remains hidden until a teacher opens the debrief for the class.
- **Low-burden feedback:** students answer three one-tap questions about friction tolerance, perceived difficulty, and willingness to try again. These are stored as `frictionTolerance`, `perceivedDifficulty`, and `wouldTryAgain`.
- **Behavioral and corroboration telemetry:** the platform records nine telemetry fields—six behavioral interaction fields (`step_durations_ms`, `hint_clicks_per_step`, `hint_time_to_click_ms`, `revision_count`, `dropoff_step`, and `return_latency_sec`, where `hint_time_to_click_ms` is `NULL` when no hint is requested at that step) plus three objective abandonment-corroboration fields (`offline_event_count` from browser `offline` events, `visibility_hidden_count` from `visibilitychange` to `hidden`, and `abandon_local_hour` in `0–23` or `NULL` when completed) to cross-check self-reported drop-off reasons against network or schedule interruptions.
- **Server-side quality checks:** automated flags identify low-confidence attempts, possible separation between task aptitude and prior knowledge, and potentially informative drop-off patterns. These flags are intended to help teachers decide when to follow up; they are not diagnoses or negative labels for students.

## Data and recommendation architecture

Potential Compass uses a **two-axis framework** to keep interest and practical task experience distinct:

1. **Interest:** what a student tends to choose or express a preference for.
2. **Work-sample fit:** how the student responds to the demands and friction of selected tasks.

These are conceptually different dimensions. A strong score on one does not automatically imply a strong score on the other.

```mermaid
flowchart TD
    S["Ipsative survey responses (T1 / T2)"] --> P["Thurstonian / Luce MAP prior (mu_0, sigma_0^2) - Interest axis: 0-100"]
    W["Work-sample attempts (task_attempts) - 9 telemetry fields (6 behavioral + 3 corroboration) + 3-item feedback"] --> QC["Telemetry and quality checks - filter low_confidence, protect hint_separation, model MNAR drop-off"]
    P --> B["Conjugate Bayesian posterior update (mu_post, sigma_post^2, 90% CI)"]
    QC --> B
    B --> M["Teacher-facing 2x2 Reality Check view - Interest x Work-sample fit"]
    B --> MAB["Multi-Armed Bandit (next-task recommendation) - thompson / ucb / contrasting + rec_propensity"]
```

### Bayesian updating and uncertainty

Survey responses provide an initial estimate of interest. Work-sample evidence is then used to update the estimate of task fit through a conjugate Bayesian model. The system retains posterior uncertainty and displays a 90% credible interval rather than treating every estimate as equally reliable.

Before an attempt contributes to an update, the pipeline applies quality checks. For example, `low_confidence` attempts are excluded from score updates. `hint_separation` is used to flag cases where performance may reflect missing prerequisite knowledge rather than low underlying aptitude. The `soft_disconfirmation` mechanism treats some early, intentional drop-off patterns (steps 2–4) as potentially informative missing data under a Missing Not At Random (MNAR) assumption, rather than automatically interpreting every incomplete attempt as a low score.

These flags are safeguards and modelling assumptions, not definitive conclusions about an individual student. Their interpretation requires teacher context and further validation with real-world data.

### Adaptive task recommendation

A Multi-Armed Bandit selects a possible next activity using one of three configurable policies: `thompson`, `ucb`, or `contrasting`. The objective is to select tasks that are expected to provide useful additional information (Information Gain), while recording recommendation propensities in `rec_propensity` for subsequent evaluation.

The bandit recommends what to explore next; it does **not** assign a student to an educational or occupational track.

The teacher-facing 2×2 view supports four broad discussion paths: explore an apparent strength further, revisit a task where prerequisite knowledge may be missing, investigate a possible under-recognized strength, or temporarily deprioritize an option pending more evidence. These are prompts for guidance, not fixed student categories.

## What this project explores in Data Science

Potential Compass is an end-to-end applied Data Science project, not just a prediction model. It brings together several stages of a real data workflow:

- **Measurement:** designing tasks and signals that represent interests and responses to practical work, while keeping the two constructs distinct.
- **Data engineering and quality:** collecting structured event data, supporting offline use, checking incomplete or inconsistent records, and deciding when an observation is reliable enough to use.
- **Statistical inference:** updating estimates as new evidence arrives and representing uncertainty instead of returning a score without context.
- **Missing-data analysis:** testing how task abandonment may differ from ordinary random missingness, and how that assumption changes estimates.
- **Adaptive experimentation:** choosing a next task that may reduce uncertainty, while logging recommendation probabilities so the policy can be evaluated later.
- **Responsible AI:** limiting personal data, using consent controls, and keeping consequential educational decisions under teacher and student oversight.

For students considering Data Science, the project illustrates how statistics, machine learning, software engineering, and domain knowledge interact when a model is used in a real setting. A technically sophisticated model is only one part of the work; the quality of the measurements, assumptions, evaluation design, and safeguards matters just as much.

## Data Science validation

The Python validation suite in [`ds_pipeline/`](./ds_pipeline/) separates **synthetic estimator sanity checks** (`monte_carlo.py` and the MNAR bias test in `survival_mnar.py`) from **label-free diagnostics runnable on real pseudonymized pilot exports** (`survival_mnar.py`, `psychometrics_irt.py`, and `behavioral_clustering.py`, none of which require a ground-truth career-outcome label `y`). The table below benchmarks the pipeline on synthetic pilot data generated in `sim-pilot/data/` before relying on a larger real-world pilot.

**Important limitation:** the figures below are simulation results, not outcomes observed from real students. They verify algorithm behavior under the simulator's assumptions and do not establish real-world predictive validity, fairness across student groups, or improved educational outcomes.

| Module | Method and safeguards | Result on simulated data |
|---|---|---|
| Monte Carlo and Bandit (`monte_carlo.py`) | Synthetic sanity check comparing five policies across 600 simulated students and four scenarios: `low_confidence`, `hint_separation`, `ultra_sparse`, and `mnar_dropoff`. | `bayesian_thompson` achieved an RMSE of **0.761**, vs. 0.914 (`survey_only`) and 0.907 (`naive_heuristic`). Top-1 accuracy rose from **38.7% to 50.8%**; Top-3 from **72.5% to 81.0%**. |
| Survival and MNAR (`survival_mnar.py`) | Label-free Kaplan–Meier across steps 1–4 under two censoring sensitivity bounds (`declared_intentional` lower drop bound vs. `all_cause_step2plus_uncorroborated` upper drop bound), objective telemetry corroboration audit (`offline_event_count`, `visibility_hidden_count`, `abandon_local_hour`), and Cox PH (`ties='efron'`) guarded by `MIN_COX_EVENTS = 20` (EPV ≥ 10 for 2 covariates; falls back to KM when `n_events < 20`), plus a synthetic MNAR bias check. | On `n = 251` attempts (`39` events on both bounds): KM step-4 survival = **0.840**, `mean_step_sec` HR = `0.326`, `hint_rate` HR = `1.884`. Synthetic MNAR check: `informative_mnar_bayes` reduced mean absolute bias from `0.506` (`complete_case_deletion`) to **0.019**. |
| Psychometrics / IRT (`psychometrics_irt.py`) | Label-free hierarchical linear mixed-effects model (`MixedLM`) separating task-level friction from student-level variance (`n_obs = 202`, `n_students = 101`, `n_tasks = 7`). | Estimated **ICC = 0.293**; correlation between estimated task-friction effects and simulated ground-truth friction was **r = 0.866**. |
| Behavioral clustering (`behavioral_clustering.py`) | Label-free GMM selected by BIC on a dense 4D feature vector with an automatic small-sample anti-overfitting guard (`N < 150` → `covariance_type="diag"`, `K ∈ {2, 3}` instead of `full`, `K ∈ 2..7`); compared with Bernoulli EM LCA and 200 bootstrap resamples (ARI). | On `n = 107` students (small-sample guard active): selected **K\* = 3** (`BIC = 576.63`, `diag`); bootstrap stability (`B = 200`) **Mean ARI = 0.766**, **Median ARI = 0.824** (95% CI `[0.422, 1.000]`); GMM–LCA agreement **ARI = 0.002**. |

The clustering results are exploratory. High bootstrap stability under the small-sample diagonal GMM guard on synthetic data does not establish that three fixed student types exist in a real population, and the near-zero GMM–LCA concordance (`ARI = 0.002`) underscores sensitivity to continuous versus binarized feature representations.

The full report includes methodology, interpretation, and four SVG figures: [`docs/reports/nus_data_science_validation.md`](./docs/reports/nus_data_science_validation.md).

## Technology stack

| Layer | Technologies |
|---|---|
| Web application | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Zod |
| Offline experience | PWA service worker, IndexedDB, and isolated `localStorage` storage |
| Database and access control | Supabase, PostgreSQL, Row Level Security (RLS) |
| Language-model integration | Google Gemini API (`@google/genai`), used only to explain existing scores |
| Data Science pipeline | Python 3.12, NumPy, SciPy, pandas, scikit-learn, statsmodels, Matplotlib, pytest |
| CI/CD and hosting | GitHub Actions, Vercel (deployment region: `syd1`) |

## Run locally

### 1. Start the web application

The local JSON backend allows the application to run without configuring Supabase.

```bash
npm install
cp .env.example .env.local   # DATA_BACKEND defaults to local
npm run seed:local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The local seed creates one school, one class, one administrator, and three sample students. Sample student accounts use `hs001`, `hs002`, and `hs003`. The administrator account is `quantri@truong.local`; the temporary password is printed by the seed command and must be changed on first login.

To reset the local administrator account:

```bash
npm run teacher:account -- reset quantri@truong.local
```

Local JSON data is stored in `data/`, which is excluded from Git. **Do not use the local JSON backend for a Vercel deployment.**

### 2. Run tests and Data Science analyses

| Command | Purpose |
|---|---|
| `npm run check:logic` | Unit and property checks for scoring, work samples, Bayesian updates, bandit logic, and authentication. |
| `npm run typecheck && npm run lint` | TypeScript type checking and ESLint. |
| `npm run check:data` | Checks missing or duplicate records, invalid telemetry, and missing parent-consent confirmation. |
| `npm run export:dataset` | Exports a pseudonymized CSV dataset; requires `EXPORT_SALT` and excludes raw free-text responses. |
| `npm run analyze:survey` | Survey EDA, position bias, test–retest analysis, CLR/PCA, and response-time analysis. |
| `npm run analyze:metrics` | Retention, Kaplan–Meier analysis, follow-up rules, quiz metrics, and A/B sample-size analysis. |
| `npm run analyze:models` | Cox PH, dropout prediction, GroupKFold and time-based splits, IPS/SNIPS, and an approximate Thurstonian model. |
| `npm run analyze:scoring` | Sensitivity analysis for scoring parameters and calibration of the “notable” threshold. |
| `npm run recompute:profiles` | Recomputes survey profiles after changes to scoring or survey content. |
| `npm run simulate:pilot` | Generates a synthetic pilot dataset (140 simulated students over 10 weeks, including work samples). |
| `npm run analyze:sim` | Runs the simulation and TypeScript analysis scripts. |
| `npm run ds:test` | Runs `pytest -q ds_pipeline/tests`. |
| `npm run ds:report` | Regenerates the Markdown validation report and four SVG figures. |

## Privacy and responsible use with minors

Because the platform is designed for children, data minimization and teacher oversight are core design requirements.

- **Data minimization:** the platform does not collect students' email addresses, phone numbers, gender, or ethnicity for the described workflow.
- **Parental consent:** dataset export includes only records with `parent_consent_confirmed = true`.
- **Pseudonymized exports:** student identifiers are replaced with HMAC-SHA256-derived IDs using `EXPORT_SALT`. Raw `activity_logs.note`, `optionalNote`, and `short_text` values are excluded; only the character count (`short_text_chars`) may be exported. Hashing is pseudonymization, not a guarantee of irreversible anonymization.
- **No deficit labels for students:** flags such as `low_confidence`, `hint_separation`, `soft_disconfirmation`, “follow-up recommended,” and “not yet differentiated” are teacher-facing support signals. They are not displayed as negative judgments to students.
- **Retention controls:** `npm run data:retention -- --class <id>` or `--inactive-before <YYYY-MM-DD>` previews records that meet the retention criteria. Deletion requires the additional `--apply` flag.
- **Human oversight:** the platform is intended to support teacher–student conversations. It should not be used as the sole basis for determining a student's educational pathway.

See [`docs/data-governance.md`](./docs/data-governance.md) for the fuller governance and methodology documentation.

## Production deployment overview

A production deployment uses Supabase for persistent storage and Vercel for hosting. The local JSON backend is for development only.

1. **Prepare Supabase (run outside school hours).**
   - **New project:** apply `supabase/schema.sql`, then `supabase/policies.sql`, and seed content with `npm run seed:supabase`.
   - **Existing project:** check `schema_migrations` and apply any missing work-sample migrations in chronological order:
     1. `20261229_exploration_work_samples.sql`
     2. `20261230_work_sample_debrief_gates.sql`
     3. `20261231_seed_5_exploration_tasks.sql` & `20261231b_fix_friction_prompts.sql`
     4. `20261232_work_samples_v2_schema.sql`
     5. `20261233_work_samples_ds_telemetry.sql` *(zero-downtime: `ADD COLUMN IF NOT EXISTS` only)*
   - Run `npm run recompute:profiles` if upgrading from a scoring version earlier than `v5-2026-11`.
2. **Create the first school administrator.** The account-management script supports school and administrator creation:

   ```bash
   npm run teacher:account -- school "<School name>" "<Province>"
   npm run teacher:account -- create <email> "<Full name>" <schoolId> --admin
   ```

3. **Configure Vercel environment variables.** Required variables are `DATA_BACKEND=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, and `CRON_SECRET`.
4. **Configure the work-sample rollout if needed.** `NEXT_PUBLIC_ENABLE_WORK_SAMPLES=true` enables the component. `NEXT_PUBLIC_WS_REC_POLICY` accepts `thompson`, `ucb`, or `contrasting`. Setting the feature flag to `false` disables work samples; `contrasting` is the available alternative recommendation policy for rollback.
5. **Verify CI and the deployment.** Both jobs in `.github/workflows/ci.yml` should pass: `check` (typecheck, lint, logic checks, and build) and `python-ds` (pytest). Then test a student account online and offline, confirm that all nine telemetry fields (six behavioral + three corroboration) and quality-control flags are handled as expected, inspect the teacher-facing two-axis view, and run `npm run check:data`.

Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser and should contain only values intended to be public. On Vercel, do not mark these public variables as Sensitive (`vercel env add <NAME> production --no-sensitive`). Keep service-role keys and other secrets server-side.

The daily snapshot endpoint is `/api/cron/snapshot`. It is scheduled for 23:17 Vietnam time and requires `CRON_SECRET`.

## Repository structure

```text
src/
  app/
    hoc-sinh/             Student experience: surveys, activities, and work samples
    giao-vien/            Teacher and admin experience: classes, two-axis view, debrief gate
    api/                  API routes for work samples, teachers, and scheduled snapshots
  components/             UI components and offline-sync indicators
  lib/
    content/              Question banks, activities, resources, and exploration tasks
    recommendation/       Scoring, daily task selection, and score explanations
    work-samples/         Work-sample engine, contracts, offline storage, Bayesian profile, bandit
    data/                 Repository layer for local JSON and Supabase backends
    auth/                 Signed sessions and teacher password handling
ds_pipeline/              Python validation: Monte Carlo, survival/MNAR, mixed models, clustering
supabase/                 Database schema, RLS policies, and migrations
scripts/                  Seeding, checks, exports, analysis, and simulation scripts
docs/                     Data documentation, governance, validation report, and figures
```

## Current status and known limitations

- **Work Samples v2.0:** seven activities, six micro-widgets, nine telemetry fields (six behavioral + three objective abandonment-corroboration), the two-axis model, and bandit-based recommendations are implemented. Before a production release, verify that the required Supabase migrations have been applied to the target project.
- **O*NET Interest Profiler comparison:** the O*NET Mini-IP comparison has been paused since 18 October 2026 because the 30-item Vietnamese translation is not complete. The mapping from the platform's eight groups to RIASEC has been reviewed by a subject-matter expert, but the feature remains disabled. This product includes content from the O*NET Interest Profiler (Mini-IP) by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), used under the [O*NET Tools Developer License](https://www.onetcenter.org/license_toolsdev.html).
- **Learning resources:** some recorded-video links and local admissions information still require teacher or project-team review before wider use with students.
- **Evidence boundary:** the reported model benchmarks are based on synthetic data. Real-world pilot evaluation is still needed to assess measurement quality, subgroup performance, recommendation effects, and educational usefulness.

---

Potential Compass is an ongoing applied Data Science and software engineering project. Its central design principle is to use data to broaden students' opportunities for exploration—not to reduce a student to a score or predicted career.