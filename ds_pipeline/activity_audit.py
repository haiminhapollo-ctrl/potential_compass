"""Pure-Bayesian Budgeted Activity Quality Audit (Label-Free, Format-Adjusted).

Implements a two-tier Beta-Binomial triage framework for Work Sample exploration tasks
without relying on simulated outcome labels or low-power binary BH FDR tests:

- Tier 1 (Systemic Format Alert):
    Jeffreys prior Beta(0.5, 0.5) per (format, signal). Fires when N_format >= 10 and
    P(theta_format > c_m | data) > 0.80, with per-signal ceilings c_m:
      * unclear_rate:             0.30
      * step1_bounce_rate:        0.35
      * task_difficulty_friction: 0.60

- Tier 2 (Task-Level Relative Exceedance via Leave-One-Out Format Baseline):
    Evaluates each signal m independently under per-signal sample guards
    (n_{i,m} >= 5 and n_{-i,m} >= 5). Uses Jeffreys-smoothed LOO baseline
    p_tilde_{-i,m} = (k_{-i,m} + 0.5) / (n_{-i,m} + 1) and fixed shrinkage strength
    M0 = 5.0 (effective prior sample size):
      theta_{i,m}     ~ Beta(M0 * p_tilde_{-i,m} + k_{i,m},
                             M0 * (1 - p_tilde_{-i,m}) + (n_{i,m} - k_{i,m}))
      theta_{base,-i} ~ Beta(k_{-i,m} + 0.5, (n_{-i,m} - k_{-i,m}) + 0.5)

    Computes exact 1D posterior exceedance probability accounting for BOTH task and
    baseline uncertainty:
      s_{i,m} = P(theta_{i,m} > theta_{base,-i,m} + delta_m | data)
    with per-signal practical margins delta_m:
      * unclear_rate:             0.10
      * step1_bounce_rate:        0.10
      * task_difficulty_friction: 0.15

- Budgeted Audit Queue (Capped Top-K with Floor):
    Aggregates per task across valid signals: s_i* = max_{m in valid(i)} s_{i,m}.
    Keeps only tasks with s_i* >= s_min (default 0.50), sorted deterministically by
    (-s_i*, signal_priority, -n_i_max, task_id), and caps at top_k unique tasks
    (default 3). Returns empty queue when all tasks are clean.

Limitations (explicitly documented):
  - Attempt-level i.i.d. approximation; planned extension to GLMM with
    (1 | student_id) + (1 | school_id) random intercepts when real pilot N scales.
  - Conditional independence approximation between theta_i and theta_{base,-i} given
    the LOO shrinkage center p_tilde_{-i}.
  - Output is a prioritized Human-in-the-Loop Audit Queue, not an automated verdict on
    content validity.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Iterable, Mapping, Sequence

import numpy as np
import pandas as pd
from scipy.stats import beta as beta_dist
from scipy.stats import spearmanr

SIGNAL_ORDER: tuple[str, ...] = (
    "unclear_rate",
    "step1_bounce_rate",
    "task_difficulty_friction",
)

SIGNAL_PRIORITY: dict[str, int] = {name: idx for idx, name in enumerate(SIGNAL_ORDER)}

# Tier 1 absolute format-level ceilings c_m
FORMAT_CEILINGS: dict[str, float] = {
    "unclear_rate": 0.30,
    "step1_bounce_rate": 0.35,
    "task_difficulty_friction": 0.60,
}

# Tier 2 per-signal practical exceedance margins delta_m
SIGNAL_MARGINS: dict[str, float] = {
    "unclear_rate": 0.10,
    "step1_bounce_rate": 0.10,
    "task_difficulty_friction": 0.15,
}

UNCLEAR_REASONS = frozenset({"prompt_too_long_or_unclear", "did_not_understand_prompt"})

DEFAULT_M0 = 5.0
DEFAULT_S_MIN = 0.50
DEFAULT_TOP_K = 3
DEFAULT_FORMAT_ALERT_PROB = 0.80
DEFAULT_MIN_FORMAT_N = 10
DEFAULT_MIN_TASK_N = 5
DEFAULT_MIN_PEER_N = 5


@dataclass
class ActivityAuditSummary:
    format_alerts: pd.DataFrame
    task_signal_scores: pd.DataFrame
    task_summary: pd.DataFrame
    audit_queue: pd.DataFrame
    rank_stability: pd.DataFrame
    m0: float
    s_min: float
    top_k: int


def posterior_exceedance_prob(
    k_i: int,
    n_i: int,
    k_rest: int,
    n_rest: int,
    m0: float = DEFAULT_M0,
    delta: float = 0.10,
    quad_steps: int = 300,
) -> tuple[float, float, float]:
    """Compute exact 1D posterior exceedance P(theta_i > theta_{base,-i} + delta | data).

    Uses trigonometric substitution x = sin^2(t) to remove endpoint singularities of
    Beta(0.5, 0.5) at x=0 and x=1, avoiding any NaN or Beta(0, ...) boundary degeneracy.

    Returns:
        (exceedance_prob, p_tilde_rest, posterior_mean_i)
    """
    if n_i < 0 or n_rest < 0 or k_i < 0 or k_i > n_i or k_rest < 0 or k_rest > n_rest:
        raise ValueError("Invalid binomial counts for posterior_exceedance_prob.")
    if m0 <= 0:
        raise ValueError("Fixed shrinkage strength m0 must be > 0.")

    p_tilde = (k_rest + 0.5) / (n_rest + 1.0)
    a_i = m0 * p_tilde + float(k_i)
    b_i = m0 * (1.0 - p_tilde) + float(n_i - k_i)
    post_mean_i = a_i / (a_i + b_i)

    hi = 1.0 - float(delta)
    if hi <= 0.0:
        return 0.0, p_tilde, post_mean_i

    a_b = float(k_rest) + 0.5
    b_b = float(n_rest - k_rest) + 0.5

    t_max = math.asin(math.sqrt(hi))
    # Midpoint grid on [0, t_max] with x = sin^2(t), dx = 2 sin(t) cos(t) dt
    t = (np.arange(quad_steps, dtype=float) + 0.5) * (t_max / quad_steps)
    sin_t = np.sin(t)
    cos_t = np.cos(t)
    x = sin_t * sin_t
    jac = 2.0 * sin_t * cos_t
    dt = t_max / quad_steps

    # Evaluate integrand cleanly in float64; clip x + delta to [0, 1] for numeric safety
    sf_vals = beta_dist.sf(np.clip(x + delta, 0.0, 1.0), a_i, b_i)
    pdf_vals = beta_dist.pdf(np.clip(x, 1e-15, 1.0 - 1e-15), a_b, b_b)
    prob = float(np.sum(sf_vals * pdf_vals * jac) * dt)
    prob = float(np.clip(prob, 0.0, 1.0))
    return prob, p_tilde, post_mean_i


def extract_signal_counts(
    attempts: pd.DataFrame,
    tasks: pd.DataFrame | None = None,
) -> pd.DataFrame:
    """Aggregate per-(task_id, format, signal) binomial counts (k, n) from attempts.

    Excludes `status == 'in_progress'`. Computes n_{i,m} independently for each signal:
      - unclear_rate:             k = unclear exit/abandon reason; n = finished attempts
      - step1_bounce_rate:        k = abandoned at step 1;         n = finished attempts
      - task_difficulty_friction: k = non-speedclick completed attempts with >=50% missed
                                      calibrated steps; n = non-speedclick completed
                                      attempts with >=1 calibrated step
    """
    cols = ["task_id", "format", "signal", "k", "n"]
    if attempts.empty:
        return pd.DataFrame(columns=cols)

    df = attempts.copy()
    if "status" in df.columns:
        df = df[df["status"].fillna("") != "in_progress"].copy()
    if df.empty:
        return pd.DataFrame(columns=cols)

    # Resolve format from tasks table if missing/blank
    if "format" not in df.columns:
        df["format"] = ""
    if tasks is not None and not tasks.empty and "task_id" in tasks.columns:
        fmt_col = "format" if "format" in tasks.columns else None
        if fmt_col:
            fmt_map = tasks.drop_duplicates("task_id").set_index("task_id")[fmt_col].to_dict()
            missing_fmt = df["format"].isna() | (df["format"].astype(str).str.strip() == "")
            df.loc[missing_fmt, "format"] = df.loc[missing_fmt, "task_id"].map(fmt_map)
    df["format"] = df["format"].fillna("deep").replace("", "deep").astype(str)

    # Effective exit reason (v3 exit_reason takes precedence over legacy abandon_reason)
    exit_r = df["exit_reason"].fillna("").astype(str) if "exit_reason" in df.columns else pd.Series("", index=df.index)
    ab_r = df["abandon_reason"].fillna("").astype(str) if "abandon_reason" in df.columns else pd.Series("", index=df.index)
    eff_reason = exit_r.where(exit_r.str.strip() != "", ab_r).str.strip()

    status = df["status"].fillna("").astype(str)
    dropoff_step = pd.to_numeric(df["dropoff_step"], errors="coerce") if "dropoff_step" in df.columns else pd.Series(np.nan, index=df.index)

    lc_a = pd.to_numeric(df["low_confidence"], errors="coerce").fillna(0).astype(int) if "low_confidence" in df.columns else pd.Series(0, index=df.index)
    lc_b = pd.to_numeric(df["is_low_confidence"], errors="coerce").fillna(0).astype(int) if "is_low_confidence" in df.columns else pd.Series(0, index=df.index)
    is_low_conf = (lc_a == 1) | (lc_b == 1)

    n_matched = pd.to_numeric(df["n_matched"], errors="coerce").fillna(0).astype(int) if "n_matched" in df.columns else pd.Series(0, index=df.index)
    n_partial = pd.to_numeric(df["n_partial"], errors="coerce").fillna(0).astype(int) if "n_partial" in df.columns else pd.Series(0, index=df.index)
    n_missed = pd.to_numeric(df["n_missed"], errors="coerce").fillna(0).astype(int) if "n_missed" in df.columns else pd.Series(0, index=df.index)
    n_graded = n_matched + n_partial + n_missed

    df["_is_unclear"] = eff_reason.isin(UNCLEAR_REASONS).astype(int)
    df["_is_step1_bounce"] = ((status == "abandoned") & (dropoff_step == 1.0)).astype(int)
    df["_diff_eligible"] = ((status == "completed") & (~is_low_conf) & (n_graded > 0)).astype(int)
    df["_diff_event"] = ((df["_diff_eligible"] == 1) & (n_missed * 2 >= n_graded)).astype(int)

    rows: list[dict[str, object]] = []
    for (task_id, fmt), grp in df.groupby(["task_id", "format"], sort=True):
        n_fin = int(len(grp))
        rows.append({"task_id": str(task_id), "format": str(fmt), "signal": "unclear_rate", "k": int(grp["_is_unclear"].sum()), "n": n_fin})
        rows.append({"task_id": str(task_id), "format": str(fmt), "signal": "step1_bounce_rate", "k": int(grp["_is_step1_bounce"].sum()), "n": n_fin})
        rows.append(
            {
                "task_id": str(task_id),
                "format": str(fmt),
                "signal": "task_difficulty_friction",
                "k": int(grp["_diff_event"].sum()),
                "n": int(grp["_diff_eligible"].sum()),
            }
        )

    return pd.DataFrame(rows, columns=cols)


def run_activity_audit_from_counts(
    signal_counts: pd.DataFrame,
    *,
    m0: float = DEFAULT_M0,
    s_min: float = DEFAULT_S_MIN,
    top_k: int = DEFAULT_TOP_K,
    format_ceilings: Mapping[str, float] | None = None,
    signal_margins: Mapping[str, float] | None = None,
    format_alert_prob: float = DEFAULT_FORMAT_ALERT_PROB,
    min_format_n: int = DEFAULT_MIN_FORMAT_N,
    min_task_n: int = DEFAULT_MIN_TASK_N,
    min_peer_n: int = DEFAULT_MIN_PEER_N,
    sensitivity_m0_values: Sequence[float] = (3.0, 5.0, 10.0, 20.0),
) -> ActivityAuditSummary:
    """Run the 2-tier Pure-Bayesian Activity Audit directly from pre-aggregated counts.

    Args:
        signal_counts: DataFrame with columns ['task_id', 'format', 'signal', 'k', 'n'].
    """
    ceilings = dict(FORMAT_CEILINGS)
    if format_ceilings:
        ceilings.update(format_ceilings)
    margins = dict(SIGNAL_MARGINS)
    if signal_margins:
        margins.update(signal_margins)

    empty_fmt = pd.DataFrame(columns=["format", "signal", "k_total", "n_total", "rate", "ceiling", "exceedance_prob", "status", "alert"])
    empty_sig = pd.DataFrame(
        columns=["task_id", "format", "signal", "k_i", "n_i", "k_rest", "n_rest", "raw_rate", "baseline_p_tilde", "posterior_mean", "delta", "exceedance_prob", "status"]
    )
    empty_sum = pd.DataFrame(
        columns=["task_id", "format", "s_star", "top_signal", "signal_priority", "n_i_max", "valid_signals", "triggered_signals", "status"]
    )
    empty_stab = pd.DataFrame(columns=["m0_a", "m0_b", "spearman_rho", "top_k_a", "top_k_b"])

    if signal_counts.empty:
        return ActivityAuditSummary(
            format_alerts=empty_fmt,
            task_signal_scores=empty_sig,
            task_summary=empty_sum,
            audit_queue=empty_sum.copy(),
            rank_stability=empty_stab,
            m0=m0,
            s_min=s_min,
            top_k=top_k,
        )

    sc = signal_counts.copy()
    sc["k"] = sc["k"].astype(int)
    sc["n"] = sc["n"].astype(int)

    # ---- Tier 1: Systemic Format Alerts (Jeffreys Beta(0.5, 0.5)) ----
    fmt_rows: list[dict[str, object]] = []
    for (fmt, sig), grp in sc.groupby(["format", "signal"], sort=True):
        k_tot = int(grp["k"].sum())
        n_tot = int(grp["n"].sum())
        c_m = float(ceilings.get(str(sig), 0.30))
        if n_tot < min_format_n:
            fmt_rows.append(
                {
                    "format": str(fmt),
                    "signal": str(sig),
                    "k_total": k_tot,
                    "n_total": n_tot,
                    "rate": (k_tot / n_tot) if n_tot > 0 else np.nan,
                    "ceiling": c_m,
                    "exceedance_prob": np.nan,
                    "status": "insufficient_data",
                    "alert": False,
                }
            )
        else:
            p_exc = float(beta_dist.sf(c_m, k_tot + 0.5, (n_tot - k_tot) + 0.5))
            alert = p_exc > format_alert_prob
            fmt_rows.append(
                {
                    "format": str(fmt),
                    "signal": str(sig),
                    "k_total": k_tot,
                    "n_total": n_tot,
                    "rate": k_tot / n_tot,
                    "ceiling": c_m,
                    "exceedance_prob": p_exc,
                    "status": "systemic_alert" if alert else "ok",
                    "alert": alert,
                }
            )
    format_alerts = pd.DataFrame(fmt_rows)

    # ---- Tier 2: Task-Level LOO Exceedance (per-signal independent guards) ----
    task_sig_df, task_summary, audit_queue = _score_tasks_for_m0(
        sc,
        m0=m0,
        s_min=s_min,
        top_k=top_k,
        margins=margins,
        min_task_n=min_task_n,
        min_peer_n=min_peer_n,
    )

    # ---- Rank Stability Sensitivity across M0 grid ----
    stab_rows: list[dict[str, object]] = []
    m0_grid = sorted({float(x) for x in sensitivity_m0_values})
    if len(m0_grid) >= 2:
        summaries_by_m0: dict[float, pd.DataFrame] = {}
        queues_by_m0: dict[float, list[str]] = {}
        for mv in m0_grid:
            _, tsum, aq = _score_tasks_for_m0(
                sc,
                m0=mv,
                s_min=s_min,
                top_k=top_k,
                margins=margins,
                min_task_n=min_task_n,
                min_peer_n=min_peer_n,
            )
            summaries_by_m0[mv] = tsum
            queues_by_m0[mv] = aq["task_id"].tolist()

        for i in range(len(m0_grid)):
            for j in range(i + 1, len(m0_grid)):
                ma, mb = m0_grid[i], m0_grid[j]
                sa = summaries_by_m0[ma].dropna(subset=["s_star"]).set_index("task_id")["s_star"]
                sb = summaries_by_m0[mb].dropna(subset=["s_star"]).set_index("task_id")["s_star"]
                common = sa.index.intersection(sb.index)
                if len(common) >= 2:
                    va, vb = sa.loc[common].values, sb.loc[common].values
                    if np.allclose(va, va[0]) and np.allclose(vb, vb[0]):
                        rho = 1.0
                    else:
                        rho_val = spearmanr(va, vb).statistic
                        rho = float(rho_val) if np.isfinite(rho_val) else np.nan
                else:
                    rho = np.nan
                stab_rows.append(
                    {
                        "m0_a": ma,
                        "m0_b": mb,
                        "spearman_rho": rho,
                        "top_k_a": ", ".join(queues_by_m0[ma]) if queues_by_m0[ma] else "(empty)",
                        "top_k_b": ", ".join(queues_by_m0[mb]) if queues_by_m0[mb] else "(empty)",
                    }
                )
    rank_stability = pd.DataFrame(stab_rows) if stab_rows else empty_stab

    return ActivityAuditSummary(
        format_alerts=format_alerts,
        task_signal_scores=task_sig_df,
        task_summary=task_summary,
        audit_queue=audit_queue,
        rank_stability=rank_stability,
        m0=m0,
        s_min=s_min,
        top_k=top_k,
    )


def _score_tasks_for_m0(
    sc: pd.DataFrame,
    *,
    m0: float,
    s_min: float,
    top_k: int,
    margins: Mapping[str, float],
    min_task_n: int,
    min_peer_n: int,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Internal helper computing Tier 2 scores, task summary, and deterministic Audit Queue."""
    totals = sc.groupby(["format", "signal"], as_index=False)[["k", "n"]].sum().rename(columns={"k": "k_fmt", "n": "n_fmt"})
    merged = sc.merge(totals, on=["format", "signal"], how="left")

    sig_rows: list[dict[str, object]] = []
    for _, row in merged.iterrows():
        task_id = str(row["task_id"])
        fmt = str(row["format"])
        sig = str(row["signal"])
        k_i = int(row["k"])
        n_i = int(row["n"])
        k_rest = int(row["k_fmt"]) - k_i
        n_rest = int(row["n_fmt"]) - n_i
        delta_m = float(margins.get(sig, 0.10))

        if n_i < min_task_n or n_rest < min_peer_n:
            sig_rows.append(
                {
                    "task_id": task_id,
                    "format": fmt,
                    "signal": sig,
                    "k_i": k_i,
                    "n_i": n_i,
                    "k_rest": k_rest,
                    "n_rest": n_rest,
                    "raw_rate": (k_i / n_i) if n_i > 0 else np.nan,
                    "baseline_p_tilde": (k_rest + 0.5) / (n_rest + 1.0) if n_rest > 0 else np.nan,
                    "posterior_mean": np.nan,
                    "delta": delta_m,
                    "exceedance_prob": np.nan,
                    "status": "insufficient_data",
                }
            )
            continue

        s_im, p_tilde, post_mean = posterior_exceedance_prob(
            k_i=k_i,
            n_i=n_i,
            k_rest=k_rest,
            n_rest=n_rest,
            m0=m0,
            delta=delta_m,
        )
        sig_rows.append(
            {
                "task_id": task_id,
                "format": fmt,
                "signal": sig,
                "k_i": k_i,
                "n_i": n_i,
                "k_rest": k_rest,
                "n_rest": n_rest,
                "raw_rate": k_i / n_i,
                "baseline_p_tilde": p_tilde,
                "posterior_mean": post_mean,
                "delta": delta_m,
                "exceedance_prob": s_im,
                "status": "flagged" if s_im >= s_min else "ok",
            }
        )

    task_sig_df = pd.DataFrame(sig_rows)

    # Aggregate per task: s_i* = max_{m in valid(i)} s_{i,m}
    sum_rows: list[dict[str, object]] = []
    for (task_id, fmt), grp in task_sig_df.groupby(["task_id", "format"], sort=True):
        valid = grp[grp["status"] != "insufficient_data"].copy()
        if valid.empty:
            sum_rows.append(
                {
                    "task_id": str(task_id),
                    "format": str(fmt),
                    "s_star": np.nan,
                    "top_signal": "",
                    "signal_priority": len(SIGNAL_ORDER),
                    "n_i_max": int(grp["n_i"].max()) if not grp.empty else 0,
                    "valid_signals": 0,
                    "triggered_signals": "",
                    "status": "insufficient_data",
                }
            )
            continue

        valid["_prio"] = valid["signal"].map(lambda s: SIGNAL_PRIORITY.get(str(s), len(SIGNAL_ORDER)))
        # Deterministic winning signal: highest exceedance_prob, tie-break by signal_priority
        best_prob = float(valid["exceedance_prob"].max())
        tied_best = valid[np.isclose(valid["exceedance_prob"], best_prob, atol=1e-12)].sort_values("_prio")
        winner = tied_best.iloc[0]

        triggered = (
            valid[valid["exceedance_prob"] >= s_min]
            .sort_values(["_prio", "exceedance_prob"], ascending=[True, False])["signal"]
            .tolist()
        )
        n_i_max = int(valid["n_i"].max())

        sum_rows.append(
            {
                "task_id": str(task_id),
                "format": str(fmt),
                "s_star": float(winner["exceedance_prob"]),
                "top_signal": str(winner["signal"]),
                "signal_priority": int(winner["_prio"]),
                "n_i_max": n_i_max,
                "valid_signals": int(len(valid)),
                "triggered_signals": ", ".join(triggered),
                "status": "queued_candidate" if float(winner["exceedance_prob"]) >= s_min else "ok",
            }
        )

    task_summary = pd.DataFrame(sum_rows)

    # Deterministic Audit Queue: filter s_star >= s_min, sort by (-s_star, signal_priority, -n_i_max, task_id), cap top_k
    candidates = task_summary[task_summary["status"] == "queued_candidate"].copy()
    if candidates.empty:
        audit_queue = candidates.reset_index(drop=True)
    else:
        candidates["_sort_s"] = -np.round(candidates["s_star"].astype(float), 12)
        candidates["_sort_n"] = -candidates["n_i_max"].astype(int)
        audit_queue = (
            candidates.sort_values(["_sort_s", "signal_priority", "_sort_n", "task_id"], ascending=True)
            .drop(columns=["_sort_s", "_sort_n"])
            .head(top_k)
            .reset_index(drop=True)
        )

    return task_sig_df, task_summary, audit_queue


def run_activity_audit(
    attempts: pd.DataFrame,
    tasks: pd.DataFrame | None = None,
    *,
    m0: float = DEFAULT_M0,
    s_min: float = DEFAULT_S_MIN,
    top_k: int = DEFAULT_TOP_K,
    format_ceilings: Mapping[str, float] | None = None,
    signal_margins: Mapping[str, float] | None = None,
    format_alert_prob: float = DEFAULT_FORMAT_ALERT_PROB,
    min_format_n: int = DEFAULT_MIN_FORMAT_N,
    min_task_n: int = DEFAULT_MIN_TASK_N,
    min_peer_n: int = DEFAULT_MIN_PEER_N,
    sensitivity_m0_values: Sequence[float] = (3.0, 5.0, 10.0, 20.0),
) -> ActivityAuditSummary:
    """End-to-end Pure-Bayesian Budgeted Activity Audit from raw attempts DataFrame."""
    counts = extract_signal_counts(attempts, tasks)
    return run_activity_audit_from_counts(
        counts,
        m0=m0,
        s_min=s_min,
        top_k=top_k,
        format_ceilings=format_ceilings,
        signal_margins=signal_margins,
        format_alert_prob=format_alert_prob,
        min_format_n=min_format_n,
        min_task_n=min_task_n,
        min_peer_n=min_peer_n,
        sensitivity_m0_values=sensitivity_m0_values,
    )
