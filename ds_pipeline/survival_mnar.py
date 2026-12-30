"""Module 2: Step-Level Survival Analysis & MNAR Bias Evaluation.

Models Work Sample step-level drop-offs (steps 1..4) as Missing Not At Random (MNAR):
  - event = 1: intentional drop-off (`lost_interest_or_too_hard`)
  - event = 0 (right-censored): completed task OR objective interruption (network/no time)

Fits:
  - Kaplan-Meier step survival curve (`statsmodels.duration.survfunc.SurvfuncRight`)
  - Cox Proportional Hazards (`statsmodels.duration.hazard_regression.PHReg`, ties='efron')
  - MNAR imputation bias benchmark (complete-case deletion vs zero-imputation vs soft Bayesian MNAR)
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd
from statsmodels.duration.hazard_regression import PHReg
from statsmodels.duration.survfunc import SurvfuncRight


@dataclass
class SurvivalSummary:
    survival_table: pd.DataFrame
    km_overall: pd.DataFrame
    km_by_domain: dict[str, pd.DataFrame]
    cox_results: pd.DataFrame
    mnar_bias: pd.DataFrame
    n_events: int
    n_total: int


def build_step_survival_df(attempts: pd.DataFrame, tasks: pd.DataFrame) -> pd.DataFrame:
    """Transform task_attempts into step-level right-censored survival records."""
    step_map = {
        (r["task_id"], int(r["version"])): int(r["n_steps"])
        for _, r in tasks.iterrows()
    }
    records: list[dict[str, Any]] = []
    for _, row in attempts.iterrows():
        status = str(row.get("status", ""))
        if status == "in_progress":
            continue
        if int(row.get("low_confidence", 0)) == 1:
            continue
        n_steps = step_map.get((row["task_id"], int(row["task_version"])), 4)
        durations = row.get("step_durations_ms") or []
        pos_dur = [float(d) / 1000.0 for d in durations if isinstance(d, (int, float)) and d > 0]
        mean_step_sec = float(np.mean(pos_dur)) if pos_dur else float(row.get("total_active_sec", 0)) / max(1, n_steps)

        hints = row.get("hint_clicks_per_step") or []
        steps_seen = int(row["dropoff_step"]) if pd.notna(row.get("dropoff_step")) else n_steps
        steps_seen = max(1, min(n_steps, steps_seen))
        hint_rate = float(sum(float(h) for h in hints[:steps_seen])) / max(1, steps_seen) if hints else 0.0

        is_intentional_drop = (
            status == "abandoned"
            and (
                str(row.get("abandon_reason", "")) == "lost_interest_or_too_hard"
                or int(row.get("soft_disconfirmation", 0)) == 1
            )
        )
        time_val = float(steps_seen) if status == "abandoned" else float(n_steps)
        event = 1 if is_intentional_drop else 0

        records.append(
            {
                "student": row["student"],
                "task_id": row["task_id"],
                "domain": row.get("domain", ""),
                "time": time_val,
                "event": event,
                "mean_step_sec": mean_step_sec,
                "hint_rate": hint_rate,
                "n_steps": n_steps,
                "friction_tolerance": row.get("friction_tolerance", np.nan),
            }
        )
    return pd.DataFrame(records)


def _evaluate_mnar_bias(n_sim: int = 1200, seed: int = 20261234) -> pd.DataFrame:
    """Controlled check showing bias under MNAR drop-offs across 3 handling strategies."""
    rng = np.random.default_rng(seed)
    true_fit = rng.normal(0.0, 1.0, size=n_sim)
    obs_y = true_fit + rng.normal(0.0, 0.5, size=n_sim)
    # MNAR probability depends directly on latent true_fit
    drop_prob = 1.0 / (1.0 + np.exp(0.3 + 1.45 * true_fit))
    dropped = rng.random(n_sim) < drop_prob

    true_mean = float(np.mean(true_fit))
    cc_mean = float(np.mean(obs_y[~dropped])) if np.any(~dropped) else 0.0
    zero_imp = np.where(dropped, 0.0, obs_y)
    # Informative MNAR soft-disconfirmation updates dropped records with prior-informed negative signal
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
    """Fit Kaplan-Meier step curves, Cox PH (Efron ties), and MNAR bias benchmark."""
    surv_df = build_step_survival_df(attempts, tasks)
    n_total = len(surv_df)
    n_events = int(surv_df["event"].sum()) if n_total > 0 else 0

    km_overall_df = pd.DataFrame(columns=["step", "surv_prob", "se"])
    km_by_domain: dict[str, pd.DataFrame] = {}
    if n_total >= 5:
        sf = SurvfuncRight(surv_df["time"].values, surv_df["event"].values)
        km_overall_df = pd.DataFrame(
            {"step": sf.surv_times, "surv_prob": sf.surv_prob, "se": sf.surv_prob_se}
        )
        for dom, grp in surv_df.groupby("domain"):
            if len(grp) >= 8 and grp["event"].sum() >= 1:
                sfd = SurvfuncRight(grp["time"].values, grp["event"].values)
                km_by_domain[str(dom)] = pd.DataFrame(
                    {"step": sfd.surv_times, "surv_prob": sfd.surv_prob, "se": sfd.surv_prob_se}
                )

    cox_rows: list[dict[str, Any]] = []
    if n_total >= 20 and n_events >= 6:
        cov_cols = [c for c in ["mean_step_sec", "hint_rate"] if float(surv_df[c].astype(float).std(ddof=0)) > 1e-8]
        if cov_cols:
            X = surv_df[cov_cols].astype(float).copy()
            stds = X.std(ddof=0).replace(0.0, 1.0)
            X_std = (X - X.mean()) / stds
            try:
                ph = PHReg(
                    endog=surv_df["time"].values,
                    exog=X_std.values,
                    status=surv_df["event"].values,
                    ties="efron",
                )
                res = ph.fit(disp=0)
                ci = res.conf_int()
                for j, name in enumerate(cov_cols):
                    beta = float(np.clip(res.params[j], -15.0, 15.0))
                    lo_b = float(np.clip(ci[j, 0], -15.0, 15.0))
                    hi_b = float(np.clip(ci[j, 1], -15.0, 15.0))
                    if np.isfinite(beta) and np.isfinite(lo_b) and np.isfinite(hi_b):
                        cox_rows.append(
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
                cox_rows = []

    return SurvivalSummary(
        survival_table=surv_df,
        km_overall=km_overall_df,
        km_by_domain=km_by_domain,
        cox_results=pd.DataFrame(cox_rows),
        mnar_bias=_evaluate_mnar_bias(),
        n_events=n_events,
        n_total=n_total,
    )
