"""Module 2: Step-Level Survival Analysis, Sensitivity Bounds & MNAR Bias Evaluation.

Models Work Sample step-level drop-offs (steps 1..4) under two sensitivity regimes to
avoid relying blindly on uncorroborated self-reported `abandon_reason`:
  1. Declared intentional (lower bound):
       - event = 1: `lost_interest_or_too_hard` or `soft_disconfirmation == 1`
       - event = 0 (right-censored): completed task OR declared objective interruption
  2. All-cause step 2+ (conservative upper bound):
       - event = 1: ANY abandonment at step >= 2 UNLESS corroborated by objective telemetry
         (`technical_or_network_issue` with `offline_event_count > 0`, or
          `interrupted_or_no_time` with `visibility_hidden_count > 0`)

Fits:
  - Kaplan-Meier step survival curves (`SurvfuncRight`) for both bounds + per domain
  - Cox Proportional Hazards (`PHReg`, ties='efron') ONLY when `n_events >= 20` (EPV >= 10
    for 2 covariates); cleanly skips Cox and falls back to Kaplan-Meier when events are sparse
  - Objective corroboration audit (`corroboration_summary`) flagging uncorroborated claims
  - Controlled synthetic MNAR imputation bias benchmark
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd
from statsmodels.duration.hazard_regression import PHReg
from statsmodels.duration.survfunc import SurvfuncRight

MIN_COX_EVENTS = 20  # EPV >= 10 rule for 2 covariates


@dataclass
class SurvivalSummary:
    survival_table: pd.DataFrame
    km_overall: pd.DataFrame
    km_upper_bound: pd.DataFrame
    km_by_domain: dict[str, pd.DataFrame]
    cox_results: pd.DataFrame
    cox_upper_bound: pd.DataFrame
    sensitivity_bounds: pd.DataFrame
    corroboration_summary: pd.DataFrame
    mnar_bias: pd.DataFrame
    n_events: int
    n_events_upper_bound: int
    n_total: int


def build_step_survival_df(attempts: pd.DataFrame, tasks: pd.DataFrame) -> pd.DataFrame:
    """Transform deep multi-step task_attempts into step-level right-censored survival records with bounds."""
    step_map = {
        (r["task_id"], int(r["version"])): int(r["n_steps"])
        for _, r in tasks.iterrows()
    }
    format_map = {
        (r["task_id"], int(r["version"])): str(r.get("format", "deep") or "deep")
        for _, r in tasks.iterrows()
    }
    records: list[dict[str, Any]] = []
    for _, row in attempts.iterrows():
        status = str(row.get("status", ""))
        if status == "in_progress":
            continue
        if int(row.get("low_confidence", 0) or 0) == 1 or int(row.get("is_low_confidence", 0) or 0) == 1:
            continue
        key = (row["task_id"], int(row["task_version"]))
        fmt = str(row.get("format") or format_map.get(key, "deep"))
        n_steps = step_map.get(key, 4)
        # Loai tru bai ngan 1 buoc (dilemma / spot_flaw) de khong lam meo duong cong Kaplan-Meier 4 buoc
        if fmt != "deep" or n_steps <= 1:
            continue
        durations = row.get("step_durations_ms") or []
        pos_dur = [float(d) / 1000.0 for d in durations if isinstance(d, (int, float)) and d > 0]
        mean_step_sec = float(np.mean(pos_dur)) if pos_dur else float(row.get("total_active_sec", 0)) / max(1, n_steps)

        hints = row.get("hint_clicks_per_step") or []
        steps_seen = int(row["dropoff_step"]) if pd.notna(row.get("dropoff_step")) else n_steps
        steps_seen = max(1, min(n_steps, steps_seen))
        hint_rate = float(sum(float(h) for h in hints[:steps_seen])) / max(1, steps_seen) if hints else 0.0

        reason = str(row.get("abandon_reason", "") or "")
        offline_cnt = int(row.get("offline_event_count", 0) or 0) if pd.notna(row.get("offline_event_count", 0)) else 0
        vis_hidden_cnt = int(row.get("visibility_hidden_count", 0) or 0) if pd.notna(row.get("visibility_hidden_count", 0)) else 0

        is_intentional_drop = (
            status == "abandoned"
            and (
                reason == "lost_interest_or_too_hard"
                or int(row.get("soft_disconfirmation", 0)) == 1
            )
        )
        is_corroborated_objective = (
            status == "abandoned"
            and (
                (reason == "technical_or_network_issue" and offline_cnt > 0)
                or (reason == "interrupted_or_no_time" and vis_hidden_cnt > 0)
            )
        )
        # Upper-bound regime: any step 2+ abandonment without objective corroboration counts as event=1
        is_upper_bound_drop = (
            status == "abandoned"
            and (is_intentional_drop or (steps_seen >= 2 and not is_corroborated_objective))
        )

        time_val = float(steps_seen) if status == "abandoned" else float(n_steps)

        records.append(
            {
                "student": row["student"],
                "task_id": row["task_id"],
                "domain": row.get("domain", ""),
                "status": status,
                "abandon_reason": reason,
                "time": time_val,
                "event": 1 if is_intentional_drop else 0,
                "event_upper_bound": 1 if is_upper_bound_drop else 0,
                "corroborated_objective": int(is_corroborated_objective),
                "offline_event_count": offline_cnt,
                "visibility_hidden_count": vis_hidden_cnt,
                "abandon_local_hour": row.get("abandon_local_hour", np.nan),
                "mean_step_sec": mean_step_sec,
                "hint_rate": hint_rate,
                "n_steps": n_steps,
                "friction_tolerance": row.get("friction_tolerance", np.nan),
            }
        )
    return pd.DataFrame(records)


def _fit_cox_guarded(surv_df: pd.DataFrame, event_col: str) -> pd.DataFrame:
    """Fit 2-feature Cox PH (Efron ties) ONLY when n_events >= MIN_COX_EVENTS (EPV >= 10)."""
    n_total = len(surv_df)
    n_events = int(surv_df[event_col].sum()) if n_total > 0 else 0
    if n_total < 20 or n_events < MIN_COX_EVENTS:
        return pd.DataFrame()

    cov_cols = [c for c in ["mean_step_sec", "hint_rate"] if float(surv_df[c].astype(float).std(ddof=0)) > 1e-8]
    if not cov_cols:
        return pd.DataFrame()

    X = surv_df[cov_cols].astype(float).copy()
    stds = X.std(ddof=0).replace(0.0, 1.0)
    X_std = (X - X.mean()) / stds
    rows: list[dict[str, Any]] = []
    try:
        ph = PHReg(
            endog=surv_df["time"].values,
            exog=X_std.values,
            status=surv_df[event_col].values,
            ties="efron",
        )
        res = ph.fit(disp=0)
        ci = res.conf_int()
        for j, name in enumerate(cov_cols):
            beta = float(np.clip(res.params[j], -15.0, 15.0))
            lo_b = float(np.clip(ci[j, 0], -15.0, 15.0))
            hi_b = float(np.clip(ci[j, 1], -15.0, 15.0))
            if np.isfinite(beta) and np.isfinite(lo_b) and np.isfinite(hi_b):
                rows.append(
                    {
                        "covariate": name,
                        "coef": beta,
                        "hazard_ratio": float(np.exp(beta)),
                        "ci_lo": float(np.exp(lo_b)),
                        "ci_hi": float(np.exp(hi_b)),
                        "p_value": float(res.pvalues[j]),
                    }
                )
    except Exception:
        return pd.DataFrame()
    return pd.DataFrame(rows)


def _build_corroboration_summary(surv_df: pd.DataFrame) -> pd.DataFrame:
    """Cross-check declared objective abandon reasons against browser offline/visibility telemetry."""
    if surv_df.empty:
        return pd.DataFrame()
    ab = surv_df[surv_df["status"] == "abandoned"]
    net = ab[ab["abandon_reason"] == "technical_or_network_issue"]
    intr = ab[ab["abandon_reason"] == "interrupted_or_no_time"]
    return pd.DataFrame(
        [
            {
                "declared_reason": "technical_or_network_issue",
                "total_claims": int(len(net)),
                "corroborated": int((net["offline_event_count"] > 0).sum()),
                "uncorroborated": int((net["offline_event_count"] == 0).sum()),
                "corroboration_rate": float((net["offline_event_count"] > 0).mean()) if len(net) > 0 else np.nan,
            },
            {
                "declared_reason": "interrupted_or_no_time",
                "total_claims": int(len(intr)),
                "corroborated": int((intr["visibility_hidden_count"] > 0).sum()),
                "uncorroborated": int((intr["visibility_hidden_count"] == 0).sum()),
                "corroboration_rate": float((intr["visibility_hidden_count"] > 0).mean()) if len(intr) > 0 else np.nan,
            },
        ]
    )


def _evaluate_mnar_bias(n_sim: int = 1200, seed: int = 20261234) -> pd.DataFrame:
    """Controlled synthetic sanity check showing bias under MNAR drop-offs across 3 strategies."""
    rng = np.random.default_rng(seed)
    true_fit = rng.normal(0.0, 1.0, size=n_sim)
    obs_y = true_fit + rng.normal(0.0, 0.5, size=n_sim)
    drop_prob = 1.0 / (1.0 + np.exp(0.3 + 1.45 * true_fit))
    dropped = rng.random(n_sim) < drop_prob

    true_mean = float(np.mean(true_fit))
    cc_mean = float(np.mean(obs_y[~dropped])) if np.any(~dropped) else 0.0
    zero_imp = np.where(dropped, 0.0, obs_y)
    tau_prior, tau_soft, y_soft = 1.0, 0.55, -0.85
    mnar_post = np.where(
        dropped,
        (tau_soft * y_soft) / (tau_prior + tau_soft),
        (1.25 * obs_y) / (tau_prior + 1.25),
    )

    return pd.DataFrame(
        [
            {
                "strategy": "complete_case_deletion",
                "estimated_mean": cc_mean,
                "mean_bias": cc_mean - true_mean,
                "rmse_vs_truth": float(np.sqrt(np.mean((obs_y[~dropped] - true_fit[~dropped]) ** 2))),
                "drop_rate": float(np.mean(dropped)),
            },
            {
                "strategy": "naive_zero_imputation",
                "estimated_mean": float(np.mean(zero_imp)),
                "mean_bias": float(np.mean(zero_imp) - true_mean),
                "rmse_vs_truth": float(np.sqrt(np.mean((zero_imp - true_fit) ** 2))),
                "drop_rate": float(np.mean(dropped)),
            },
            {
                "strategy": "informative_mnar_bayes",
                "estimated_mean": float(np.mean(mnar_post)),
                "mean_bias": float(np.mean(mnar_post) - true_mean),
                "rmse_vs_truth": float(np.sqrt(np.mean((mnar_post - true_fit) ** 2))),
                "drop_rate": float(np.mean(dropped)),
            },
        ]
    )


def run_survival_mnar_analysis(attempts: pd.DataFrame, tasks: pd.DataFrame) -> SurvivalSummary:
    """Fit Kaplan-Meier step curves (with sensitivity bounds), guarded Cox PH, and corroboration."""
    surv_df = build_step_survival_df(attempts, tasks)
    n_total = len(surv_df)
    n_events = int(surv_df["event"].sum()) if n_total > 0 else 0
    n_events_upper = int(surv_df["event_upper_bound"].sum()) if n_total > 0 else 0

    km_overall_df = pd.DataFrame(columns=["step", "surv_prob", "se"])
    km_upper_df = pd.DataFrame(columns=["step", "surv_prob", "se"])
    km_by_domain: dict[str, pd.DataFrame] = {}

    if n_total >= 5:
        sf = SurvfuncRight(surv_df["time"].values, surv_df["event"].values)
        km_overall_df = pd.DataFrame(
            {"step": sf.surv_times, "surv_prob": sf.surv_prob, "se": sf.surv_prob_se}
        )
        sf_up = SurvfuncRight(surv_df["time"].values, surv_df["event_upper_bound"].values)
        km_upper_df = pd.DataFrame(
            {"step": sf_up.surv_times, "surv_prob": sf_up.surv_prob, "se": sf_up.surv_prob_se}
        )
        for dom, grp in surv_df.groupby("domain"):
            if len(grp) >= 8 and grp["event"].sum() >= 1:
                sfd = SurvfuncRight(grp["time"].values, grp["event"].values)
                km_by_domain[str(dom)] = pd.DataFrame(
                    {"step": sfd.surv_times, "surv_prob": sfd.surv_prob, "se": sfd.surv_prob_se}
                )

    cox_declared = _fit_cox_guarded(surv_df, "event")
    cox_upper = _fit_cox_guarded(surv_df, "event_upper_bound")

    final_km_declared = float(km_overall_df["surv_prob"].iloc[-1]) if not km_overall_df.empty else np.nan
    final_km_upper = float(km_upper_df["surv_prob"].iloc[-1]) if not km_upper_df.empty else np.nan

    sensitivity_bounds = pd.DataFrame(
        [
            {
                "regime": "declared_intentional (lower_drop_bound)",
                "n_events": n_events,
                "event_rate": float(n_events / n_total) if n_total > 0 else np.nan,
                "km_step4_survival": final_km_declared,
                "cox_fitted": int(not cox_declared.empty),
            },
            {
                "regime": "all_cause_step2plus_uncorroborated (upper_drop_bound)",
                "n_events": n_events_upper,
                "event_rate": float(n_events_upper / n_total) if n_total > 0 else np.nan,
                "km_step4_survival": final_km_upper,
                "cox_fitted": int(not cox_upper.empty),
            },
        ]
    )

    return SurvivalSummary(
        survival_table=surv_df,
        km_overall=km_overall_df,
        km_upper_bound=km_upper_df,
        km_by_domain=km_by_domain,
        cox_results=cox_declared,
        cox_upper_bound=cox_upper,
        sensitivity_bounds=sensitivity_bounds,
        corroboration_summary=_build_corroboration_summary(surv_df),
        mnar_bias=_evaluate_mnar_bias(),
        n_events=n_events,
        n_events_upper_bound=n_events_upper,
        n_total=n_total,
    )
