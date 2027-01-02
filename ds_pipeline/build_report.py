"""Build publication-ready NUS Data Science validation report & 4 vector SVG figures.

Usage:
    python3 -m ds_pipeline.build_report --data-dir sim-pilot/data --bootstraps 200
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from ds_pipeline.activity_audit import run_activity_audit
from ds_pipeline.behavioral_clustering import run_behavioral_clustering
from ds_pipeline.io_utils import load_dataset
from ds_pipeline.monte_carlo import run_monte_carlo_benchmark
from ds_pipeline.psychometrics_irt import run_mixed_effects_calibration
from ds_pipeline.survival_mnar import run_survival_mnar_analysis

# Institutional palette matching DESIGN.md (civic navy / slate / crisp paper)
PALETTE = {
    "survey_only": "#94A3B8",
    "naive_heuristic": "#B45309",
    "bayesian_random": "#475569",
    "bayesian_thompson": "#1E3A5F",
    "bayesian_ucb": "#0F766E",
}

POLICY_LABELS = {
    "survey_only": "Survey Only (Prior)",
    "naive_heuristic": "Naive Heuristic (Unfiltered)",
    "bayesian_random": "Bayesian + Random",
    "bayesian_thompson": "Bayesian + Thompson Sampling",
    "bayesian_ucb": "Bayesian + UCB",
}

plt.rcParams.update(
    {
        "font.size": 10,
        "axes.edgecolor": "#CBD5E1",
        "axes.linewidth": 0.9,
        "axes.grid": True,
        "grid.color": "#E2E8F0",
        "grid.linewidth": 0.7,
        "grid.linestyle": "--",
        "figure.facecolor": "#FFFFFF",
        "axes.facecolor": "#FFFFFF",
        "svg.fonttype": "none",
    }
)


def _plot_fig1_monte_carlo(curves: pd.DataFrame, out_path: Path) -> None:
    fig, axes = plt.subplots(1, 2, figsize=(11.5, 4.4))
    for policy in ("survey_only", "naive_heuristic", "bayesian_random", "bayesian_ucb", "bayesian_thompson"):
        sub = curves[curves["policy"] == policy].sort_values("step")
        lw = 2.5 if policy == "bayesian_thompson" else 1.7
        ls = "--" if policy in ("survey_only", "naive_heuristic") else "-"
        axes[0].plot(
            sub["step"],
            sub["rmse"],
            label=POLICY_LABELS[policy],
            color=PALETTE[policy],
            linewidth=lw,
            linestyle=ls,
            marker="o" if policy == "bayesian_thompson" else None,
            markersize=4,
        )
        axes[1].plot(
            sub["step"],
            sub["top3_acc"] * 100.0,
            label=POLICY_LABELS[policy],
            color=PALETTE[policy],
            linewidth=lw,
            linestyle=ls,
            marker="o" if policy == "bayesian_thompson" else None,
            markersize=4,
        )

    axes[0].set_title("A. Latent Fit RMSE vs. Number of Work Samples", fontweight="bold", color="#0F172A")
    axes[0].set_xlabel("Work Sample Attempts Observed")
    axes[0].set_ylabel("RMSE (lower is better)")
    axes[0].set_xticks(sorted(curves["step"].unique()))
    axes[0].spines["top"].set_visible(False)
    axes[0].spines["right"].set_visible(False)

    axes[1].set_title("B. Top-3 Domain Recovery Accuracy (%)", fontweight="bold", color="#0F172A")
    axes[1].set_xlabel("Work Sample Attempts Observed")
    axes[1].set_ylabel("Top-3 Accuracy (%)")
    axes[1].set_xticks(sorted(curves["step"].unique()))
    axes[1].set_ylim(45, 95)
    axes[1].spines["top"].set_visible(False)
    axes[1].spines["right"].set_visible(False)

    handles, labels = axes[0].get_legend_handles_labels()
    fig.legend(handles, labels, loc="lower center", ncol=3, frameon=False, bbox_to_anchor=(0.5, -0.02))
    fig.tight_layout(rect=[0, 0.1, 1, 1])
    fig.savefig(out_path, format="svg", bbox_inches="tight")
    plt.close(fig)


def _plot_fig2_survival(
    km_overall: pd.DataFrame,
    km_upper_bound: pd.DataFrame,
    km_by_domain: dict[str, pd.DataFrame],
    mnar_bias: pd.DataFrame,
    out_path: Path,
) -> None:
    fig, axes = plt.subplots(1, 2, figsize=(11.5, 4.4))

    if not km_overall.empty:
        xs = np.concatenate(([0.0], km_overall["step"].values))
        ys = np.concatenate(([1.0], km_overall["surv_prob"].values))
        axes[0].step(xs, ys, where="post", color="#1E3A5F", linewidth=2.6, label="Declared Intentional (Lower Drop Bound)")
    if not km_upper_bound.empty:
        xu = np.concatenate(([0.0], km_upper_bound["step"].values))
        yu = np.concatenate(([1.0], km_upper_bound["surv_prob"].values))
        axes[0].step(xu, yu, where="post", color="#B45309", linewidth=2.2, linestyle="--", label="All-Cause Step 2+ Uncorroborated (Upper)")
        domain_colors = ["#0F766E", "#64748B", "#334155", "#0284C7"]
        for i, (dom, df_d) in enumerate(sorted(km_by_domain.items())[:3]):
            xd = np.concatenate(([0.0], df_d["step"].values))
            yd = np.concatenate(([1.0], df_d["surv_prob"].values))
            short = dom.replace("_", " ").title()[:18]
            axes[0].step(xd, yd, where="post", color=domain_colors[i % len(domain_colors)], linewidth=1.0, alpha=0.65, label=short)
    axes[0].set_title("A. Step-Level Survival Sensitivity Bounds", fontweight="bold", color="#0F172A")
    axes[0].set_xlabel("Task Step (1–4)")
    axes[0].set_ylabel("P(Still Active)")
    axes[0].set_xlim(0, 4.2)
    axes[0].set_ylim(0.5, 1.03)
    axes[0].set_xticks([0, 1, 2, 3, 4])
    axes[0].legend(fontsize=8, frameon=False, loc="lower left")
    axes[0].spines["top"].set_visible(False)
    axes[0].spines["right"].set_visible(False)

    names = [s.replace("_", "\n") for s in mnar_bias["strategy"].values]
    biases = mnar_bias["mean_bias"].values
    colors = ["#B45309", "#94A3B8", "#1E3A5F"]
    bars = axes[1].bar(names, np.abs(biases), color=colors, width=0.58)
    axes[1].set_title("B. Absolute Mean Bias Under MNAR Drop-off", fontweight="bold", color="#0F172A")
    axes[1].set_ylabel("|Estimated Mean - True Mean|")
    for b, raw_bias in zip(bars, biases):
        axes[1].text(
            b.get_x() + b.get_width() / 2.0,
            b.get_height() + 0.012,
            f"{raw_bias:+.3f}",
            ha="center",
            va="bottom",
            fontsize=9,
            fontweight="bold",
            color="#0F172A",
        )
    axes[1].set_ylim(0, max(0.35, float(np.max(np.abs(biases))) * 1.28))
    axes[1].spines["top"].set_visible(False)
    axes[1].spines["right"].set_visible(False)

    fig.tight_layout()
    fig.savefig(out_path, format="svg", bbox_inches="tight")
    plt.close(fig)


def _plot_fig3_mixed_effects(task_effects: pd.DataFrame, icc: float, out_path: Path) -> None:
    fig, ax = plt.subplots(figsize=(8.8, 4.2))
    if not task_effects.empty:
        df = task_effects.sort_values("friction_effect", ascending=True).reset_index(drop=True)
        y = np.arange(len(df))
        # Negate centered CI bounds to align with friction_effect = -centered_effect
        est = df["friction_effect"].values
        err_lo = est - (-df["ci_hi"].values)
        err_hi = (-df["ci_lo"].values) - est
        ax.errorbar(
            est,
            y,
            xerr=[np.maximum(0, err_lo), np.maximum(0, err_hi)],
            fmt="o",
            color="#1E3A5F",
            ecolor="#64748B",
            elinewidth=1.6,
            capsize=4,
            markersize=6,
        )
        ax.axvline(0.0, color="#B45309", linestyle="--", linewidth=1.1, label="Grand mean friction = 0")
        ax.set_yticks(y)
        ax.set_yticklabels([t.replace("task_", "") for t in df["task_id"].values], fontsize=9)
        ax.legend(frameon=False, loc="lower right")
    ax.set_title(f"Hierarchical Mixed-Effects Task Friction Offsets (95% CI · Student ICC = {icc:.2f})", fontweight="bold", color="#0F172A")
    ax.set_xlabel("Intrinsic Friction Offset (higher = lower tolerance)")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    fig.savefig(out_path, format="svg", bbox_inches="tight")
    plt.close(fig)


def _plot_fig4_clustering(bic_table: pd.DataFrame, optimal_k: int, ari_arr: np.ndarray, out_path: Path) -> None:
    fig, axes = plt.subplots(1, 2, figsize=(11.2, 4.2))

    axes[0].plot(bic_table["k"], bic_table["bic"], marker="o", color="#1E3A5F", linewidth=2.2)
    opt_bic = float(bic_table.loc[bic_table["k"] == optimal_k, "bic"].iloc[0])
    axes[0].scatter([optimal_k], [opt_bic], color="#B45309", s=95, zorder=5, label=f"Optimal K* = {optimal_k} (min BIC)")
    axes[0].set_title("A. GMM Model Selection via BIC (4D Dense Vector)", fontweight="bold", color="#0F172A")
    axes[0].set_xlabel("Number of Latent Behavioral Clusters (K)")
    axes[0].set_ylabel("BIC (lower is better)")
    axes[0].set_xticks(bic_table["k"].values)
    axes[0].legend(frameon=False)
    axes[0].spines["top"].set_visible(False)
    axes[0].spines["right"].set_visible(False)

    # Use Matplotlib 3.6 compatible `labels=` parameter (not `tick_labels=`)
    axes[1].hist(ari_arr, bins=18, color="#1E3A5F", alpha=0.82, edgecolor="#FFFFFF")
    med = float(np.median(ari_arr))
    axes[1].axvline(med, color="#B45309", linestyle="--", linewidth=2.0, label=f"Median ARI = {med:.3f}")
    axes[1].set_title(f"B. Bootstrap Resampling Stability (B = {len(ari_arr)})", fontweight="bold", color="#0F172A")
    axes[1].set_xlabel("Adjusted Rand Index (ARI)")
    axes[1].set_ylabel("Bootstrap Replicates")
    axes[1].legend(frameon=False)
    axes[1].spines["top"].set_visible(False)
    axes[1].spines["right"].set_visible(False)

    fig.tight_layout()
    fig.savefig(out_path, format="svg", bbox_inches="tight")
    plt.close(fig)


def _plot_fig5_activity_audit(task_summary: pd.DataFrame, s_min: float, out_path: Path) -> None:
    fig, ax = plt.subplots(figsize=(8.8, 4.2))
    valid = task_summary.dropna(subset=["s_star"]).copy()
    if not valid.empty:
        valid = valid.sort_values("s_star", ascending=True).reset_index(drop=True)
        y = np.arange(len(valid))
        colors = ["#B45309" if v >= s_min else "#1E3A5F" for v in valid["s_star"].values]
        bars = ax.barh(y, valid["s_star"].values, color=colors, height=0.6)
        ax.axvline(s_min, color="#B45309", linestyle="--", linewidth=1.3, label=f"Audit floor s_min = {s_min:.2f}")
        ax.set_yticks(y)
        ax.set_yticklabels([f"{r['task_id'].replace('task_', '')} ({r['top_signal']})" for _, r in valid.iterrows()], fontsize=8.5)
        for b, val in zip(bars, valid["s_star"].values):
            ax.text(min(0.98, val + 0.015), b.get_y() + b.get_height() / 2.0, f"{val:.2f}", va="center", fontsize=8.5, color="#0F172A")
        ax.legend(frameon=False, loc="lower right")
    ax.set_xlim(0.0, 1.05)
    ax.set_title("Pure-Bayesian Budgeted Activity Audit — Worst-Signal Exceedance s_i*", fontweight="bold", color="#0F172A")
    ax.set_xlabel("Posterior Exceedance Probability P(theta_i > theta_{base,-i} + delta_m | data)")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    fig.tight_layout()
    fig.savefig(out_path, format="svg", bbox_inches="tight")
    plt.close(fig)


def _df_to_markdown(df: pd.DataFrame, float_fmt: str = ".3f") -> str:
    if df.empty:
        return "_Insufficient data to estimate._"
    cols = list(df.columns)
    lines = ["| " + " | ".join(cols) + " |", "| " + " | ".join(["---"] * len(cols)) + " |"]
    for _, row in df.iterrows():
        cells = []
        for c in cols:
            v = row[c]
            if isinstance(v, (float, np.floating)):
                cells.append("—" if np.isnan(v) else format(float(v), float_fmt))
            else:
                cells.append(str(v))
        lines.append("| " + " | ".join(cells) + " |")
    return "\n".join(lines)


def build_report(data_dir: Path, out_dir: Path, bootstraps: int = 200) -> Path:
    ds = load_dataset(data_dir)
    fig_dir = out_dir / "figures"
    fig_dir.mkdir(parents=True, exist_ok=True)

    mc = run_monte_carlo_benchmark(n_students=600, max_tasks=6)
    surv = run_survival_mnar_analysis(ds.attempts, ds.tasks)
    truth_offsets = ds.sim_truth.get("taskFrictionOffset") if ds.sim_truth else None
    lme = run_mixed_effects_calibration(ds.attempts, task_friction_truth=truth_offsets)
    clust = run_behavioral_clustering(
        ds.attempts,
        ds.profiles,
        ds.tasks,
        k_range=(2, 7),
        n_bootstraps=bootstraps,
    )
    audit = run_activity_audit(ds.attempts, ds.tasks)

    _plot_fig1_monte_carlo(mc.curves, fig_dir / "fig1_monte_carlo_convergence.svg")
    _plot_fig2_survival(
        surv.km_overall,
        surv.km_upper_bound,
        surv.km_by_domain,
        surv.mnar_bias,
        fig_dir / "fig2_survival_mnar_steps.svg",
    )
    _plot_fig3_mixed_effects(lme.task_effects, lme.icc, fig_dir / "fig3_mixed_effects_calibration.svg")
    _plot_fig4_clustering(clust.bic_table, clust.optimal_k, clust.bootstrap_ari, fig_dir / "fig4_gmm_bic_bootstrap_ari.svg")
    _plot_fig5_activity_audit(audit.task_summary, audit.s_min, fig_dir / "fig5_activity_audit.svg")

    final_mc = mc.curves[mc.curves["step"] == mc.curves["step"].max()].copy()
    final_mc = final_mc[["policy", "rmse", "top1_acc", "top3_acc"]].reset_index(drop=True)

    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    is_sim = ds.sim_truth is not None
    source_note = (
        "**SIMULATION BENCHMARK** (`sim-pilot/data` — synthetic data generated through real app logic for methodological validation, NOT real student outcomes)."
        if is_sim
        else f"**REAL ANONYMIZED EXPORT** (`{ds.source}` — consented students only)."
    )

    report = f"""# Potential Compass — Data Science & Statistical Validation Report (v2.0)

- **Generated:** {now_str}
- **Data source:** {source_note}
- **Dataset size:** {len(ds.students)} students · {len(ds.tasks)} exploration tasks · {len(ds.attempts)} Work Sample attempts

> **Design Goal:** Replace heuristic weight-blending and cargo-cult ML with an orthogonal **Two-Axis Measurement Model** (`Interest × Friction Fit`), conjugate **Bayesian Updating**, an **Information-Gain Multi-Armed Bandit**, **MNAR Step-Level Survival Modeling** (with Sensitivity Bounds & Telemetry Corroboration), **Hierarchical Mixed-Effects Calibration**, and **Domain-Agnostic Behavioral Clustering** validated via **Bootstrap ARI**.

---

## 1. Monte Carlo Simulation & Bandit Convergence *(Synthetic Estimator Sanity Check)*

Benchmarks 5 policies across `N = 600` simulated students spanning 4 behavioral archetypes (`low_confidence`, `hint_separation`, `ultra_sparse`, `mnar_dropoff`) over `T = 6` Work Sample attempts.

![Monte Carlo Convergence](figures/fig1_monte_carlo_convergence.svg)

### Final Metrics at T = 6 Attempts
{_df_to_markdown(final_mc)}

### Observation Precision Sensitivity (`tau_obs` sweep, Thompson Sampling)
{_df_to_markdown(mc.sensitivity)}

---

## 2. Step-Level Survival Analysis, Sensitivity Bounds & MNAR Handling

Models Work Sample drop-offs (`steps 1–4`) under **two sensitivity regimes** so conclusions do not rely blindly on uncorroborated self-reported `abandon_reason`:
- **Declared intentional (lower drop bound):** `event = 1` only for `lost_interest_or_too_hard` / `soft_disconfirmation`; declared objective interruptions right-censored.
- **All-cause step 2+ uncorroborated (upper drop bound):** `event = 1` for ANY step 2+ abandonment unless corroborated by objective browser telemetry (`offline_event_count > 0` for network claims; `visibility_hidden_count > 0` for time/interruption claims).
- Analyzed attempts (excluding `low_confidence`): **{surv.n_total}** total · **{surv.n_events}** declared events · **{surv.n_events_upper_bound}** upper-bound events.
- **EPV >= 10 Guard:** 2-feature Cox PH (`ties='efron'`) runs only when `n_events >= 20`; otherwise falls back cleanly to Kaplan–Meier.

![Step-Level Survival & MNAR Bias](figures/fig2_survival_mnar_steps.svg)

### Censoring Sensitivity Bounds (Declared vs. All-Cause Step 2+)
{_df_to_markdown(surv.sensitivity_bounds)}

### Objective Telemetry Corroboration Audit (`abandon_reason` vs. Browser Events)
{_df_to_markdown(surv.corroboration_summary)}

### Cox Proportional Hazards — Declared Intentional (`ties='efron'`, requires `n_events >= 20`)
{_df_to_markdown(surv.cox_results)}

### Cox Proportional Hazards — Upper Drop Bound (`ties='efron'`, requires `n_events >= 20`)
{_df_to_markdown(surv.cox_upper_bound)}

### Controlled MNAR Bias Comparison *(Synthetic Sanity Check)*
{_df_to_markdown(surv.mnar_bias)}

---

## 3. Hierarchical Linear Mixed-Effects Calibration (IRT / Alpha–Beta)

Fits `friction_tolerance ~ 0 + C(task_id) + (1 | student)` on valid completed attempts (`n_obs = {lme.n_obs}`, `n_students = {lme.n_students}`, `n_tasks = {lme.n_tasks}`):
- **Student rating severity variance** (`Var(b_s)`): `{lme.student_var:.3f}`
- **Residual variance** (`Var(eps)`): `{lme.resid_var:.3f}`
- **Intraclass Correlation (ICC):** `{lme.icc:.3f}`
- **Ground-truth task friction correlation:** `{f"{lme.truth_correlation:.3f}" if lme.truth_correlation is not None else "N/A (real data)"}`

![Mixed-Effects Task Friction Offsets](figures/fig3_mixed_effects_calibration.svg)

### Task Friction Estimates
{_df_to_markdown(lme.task_effects)}

---

## 4. Domain-Agnostic Behavioral Clustering (GMM + BIC + LCA + Bootstrap ARI)

Rather than imputing zeros into a 60–80% sparse `student × 8-domain` matrix, clustering uses a **4D dense, domain-agnostic vector** (`n_students = {clust.n_students}`):
1. `mean_expectation_gap` — standardized survey prior minus standardized `frictionTolerance`
2. `persistence_index` — `log1p(mean pre-hint struggle latency in seconds)`
3. `hint_dependency_rate` — total hint clicks per attempted step
4. `intentional_abandonment_rate` — share of `soft_disconfirmation` attempts

- **Small-sample anti-overfitting guard (`N < 150`):** `{"ACTIVE (covariance_type='diag', K in 2..3)" if clust.small_sample_mode else "OFF (covariance_type='full', K in 2..7)"}`
- **BIC-selected optimal clusters:** `K* = {clust.optimal_k}` (`covariance_type = {clust.covariance_type}`)
- **GMM vs. Bernoulli EM LCA concordance (ARI):** `{clust.gmm_vs_lca_ari:.3f}`
- **Bootstrap stability (`B = {len(clust.bootstrap_ari)}`):** Mean ARI = `{clust.ari_mean:.3f}`, Median ARI = `{clust.ari_median:.3f}`, 95% CI = `[{clust.ari_ci_lo:.3f}, {clust.ari_ci_hi:.3f}]`

![GMM BIC & Bootstrap ARI](figures/fig4_gmm_bic_bootstrap_ari.svg)

### BIC Model Selection Table
{_df_to_markdown(clust.bic_table, ".2f")}

### Cluster Behavioral Profiles (Raw Feature Means)
{_df_to_markdown(clust.cluster_profiles)}

---

## 5. Pure-Bayesian Budgeted Activity Quality Audit *(Label-Free, Format-Adjusted)*

Replaces low-power binary BH FDR tests and naive proxy metrics with a unified **two-tier Beta–Binomial triage framework** over 3 label-free signals (`unclear_rate`, `step1_bounce_rate`, `task_difficulty_friction`):
- **Tier 1 (Systemic Format Alert):** Jeffreys prior `Beta(0.5, 0.5)` per `(format, signal)` with minimum guard `N_format >= 10`. Fires when `P(theta_format > c_m | data) > 0.80` (`c_m`: `0.30` unclear, `0.35` step-1 bounce, `0.60` difficulty friction).
- **Tier 2 (Task-Level Relative Exceedance):** Per-signal guards `n_{{i,m}} >= 5` and `n_{{-i,m}} >= 5` evaluated independently; Jeffreys-smoothed Leave-One-Out baseline `p_tilde_{{-i,m}}` with **fixed shrinkage strength** `M0 = {audit.m0:.1f}` (effective prior sample size) and per-signal practical margins `delta_m` (`0.10` unclear, `0.10` step-1 bounce, `0.15` difficulty friction). Integrates over both task and LOO baseline posteriors to avoid boundary degeneracy (`Beta(0, ...)` / `NaN`).
- **Budgeted Audit Queue:** Aggregates `s_i* = max_{{m in valid(i)}} s_{{i,m}}`, filters `s_i* >= {audit.s_min:.2f}`, sorts deterministically by `(-s_i*, signal_priority, -n_i_max, task_id)`, and caps at **Top-{audit.top_k} unique tasks** (returns empty queue when all tasks are clean).
- **Limitations:** Attempt-level i.i.d. approximation (planned extension to GLMM with `(1 | student_id) + (1 | school_id)` random intercepts at scale); conditional independence approximation given `p_tilde_{{-i,m}}`; output is a **Human-in-the-Loop Audit Queue**, not an automated verdict on content validity.

![Pure-Bayesian Activity Audit](figures/fig5_activity_audit.svg)

### Tier 1 — Systemic Format Alerts
{_df_to_markdown(audit.format_alerts)}

### Tier 2 — Budgeted Human-in-the-Loop Audit Queue (Capped Top-{audit.top_k}, `s_i* >= {audit.s_min:.2f}`)
{_df_to_markdown(audit.audit_queue) if not audit.audit_queue.empty else "_Queue empty — no tasks exceed s_min._"}

### Task-Level Worst-Signal Summary
{_df_to_markdown(audit.task_summary)}

### Fixed Shrinkage Strength (`M0`) Rank Stability Check (`M0 in {{3, 5, 10, 20}}`)
{_df_to_markdown(audit.rank_stability)}

---

## 6. Methodological Pitfalls Explicitly Avoided

1. **No Cargo-Cult Supervised ML:** Avoids training XGBoost / deep networks on small `N` with no 5-year career outcome labels (`y`).
2. **No Survey Fatigue / Multicollinearity:** Minimized post-task reflection to strictly 3 one-tap items (`frictionTolerance`, `perceivedDifficulty`, `wouldTryAgain`), removing redundant 1–5 star ratings and free-text notes.
3. **No Sparse Matrix Imputation Bias:** Clusters on dense cross-domain behavioral dispositions instead of zero-imputed `student × 8-domain` vectors.
4. **No Legacy Data Contamination:** Keeps `activity_logs` (3–5 min micro-activities) read-only and architecturally isolated from `task_attempts`.
5. **Child Data Privacy Preserved:** Zero raw free-text student responses or PII are exported to CSV or passed to offline models.
"""

    report_path = out_dir / "nus_data_science_validation.md"
    report_path.write_text(report, encoding="utf-8")
    return report_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Potential Compass DS v2.0 validation report.")
    parser.add_argument("--data-dir", default="sim-pilot/data", help="Directory containing task_attempts.json or .csv")
    parser.add_argument("--out-dir", default="docs/reports", help="Output directory for markdown report & SVG figures")
    parser.add_argument("--bootstraps", type=int, default=200, help="Number of bootstrap replicates for ARI validation")
    args = parser.parse_args()

    out = build_report(Path(args.data_dir), Path(args.out_dir), bootstraps=args.bootstraps)
    print(f"✅ Generated validation report: {out}")


if __name__ == "__main__":
    main()
