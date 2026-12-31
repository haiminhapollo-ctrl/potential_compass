"""Module 3: Hierarchical Linear Mixed-Effects Calibration (IRT / Alpha-Beta).

Extends the heuristic (alpha_task, beta_student) centering in `scoring.ts` into a
formal Linear Mixed-Effects model:
    friction_tolerance_{s,t} = mu + alpha_t (fixed task friction) + b_s (random student severity) + eps_{s,t}

Reports:
  - ICC (Variance Partition Coefficient: var(b_s) / (var(b_s) + var(eps)))
  - Task friction/difficulty offsets with 95% confidence intervals
  - Empirical Bayes random intercept estimates for student rating bias
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import numpy as np
import pandas as pd
import statsmodels.formula.api as smf


@dataclass
class MixedEffectsSummary:
    task_effects: pd.DataFrame
    student_random_intercepts: pd.DataFrame
    intercept: float
    student_var: float
    resid_var: float
    icc: float
    n_obs: int
    n_students: int
    n_tasks: int
    truth_correlation: Optional[float] = None


def run_mixed_effects_calibration(
    attempts: pd.DataFrame,
    task_friction_truth: Optional[dict[str, float]] = None,
) -> MixedEffectsSummary:
    """Fit MixedLM to calibrate ExplorationTask intrinsic friction and student severity bias."""
    df = attempts.copy()
    is_lc = df["low_confidence"].fillna(0).astype(int) == 1
    if "is_low_confidence" in df.columns:
        is_lc = is_lc | (df["is_low_confidence"].fillna(0).astype(int) == 1)
    is_deep = df["format"].fillna("deep").astype(str) == "deep" if "format" in df.columns else True
    df = df[
        (df["status"] == "completed")
        & (~is_lc)
        & is_deep
        & df["friction_tolerance"].notna()
    ].copy()
    df["friction_tolerance"] = df["friction_tolerance"].astype(float)

    n_obs = len(df)
    n_students = int(df["student"].nunique()) if n_obs > 0 else 0
    n_tasks = int(df["task_id"].nunique()) if n_obs > 0 else 0

    if n_obs < 15 or n_students < 5 or n_tasks < 2:
        return MixedEffectsSummary(
            task_effects=pd.DataFrame(),
            student_random_intercepts=pd.DataFrame(),
            intercept=float(df["friction_tolerance"].mean()) if n_obs > 0 else 3.0,
            student_var=0.0,
            resid_var=0.0,
            icc=0.0,
            n_obs=n_obs,
            n_students=n_students,
            n_tasks=n_tasks,
            truth_correlation=None,
        )

    model = smf.mixedlm(
        "friction_tolerance ~ 0 + C(task_id)",
        data=df,
        groups=df["student"],
    )
    res = None
    for method in ("powell", "nm"):
        try:
            res = model.fit(reml=True, method=method)
            if np.all(np.isfinite(res.fe_params)) and np.all(np.isfinite(res.bse_fe)):
                break
        except Exception:
            res = None
    if res is None:
        res = model.fit(reml=False, method="powell")

    fe = res.fe_params
    se = res.bse_fe
    ci = res.conf_int()
    grand_mean = float(fe.mean())

    task_rows = []
    for param_name, est in fe.items():
        if not param_name.startswith("C(task_id)["):
            continue
        task_id = param_name.split("[", 1)[1].rstrip("]")
        se_val = float(se[param_name])
        lo = float(ci.loc[param_name, 0]) - grand_mean
        hi = float(ci.loc[param_name, 1]) - grand_mean
        centered = float(est) - grand_mean
        task_rows.append(
            {
                "task_id": task_id,
                "estimated_mean": float(est),
                "friction_effect": -centered,  # higher friction -> lower tolerance
                "centered_effect": centered,
                "se": se_val,
                "ci_lo": lo,
                "ci_hi": hi,
                "n_attempts": int((df["task_id"] == task_id).sum()),
            }
        )
    task_effects = pd.DataFrame(task_rows).sort_values("friction_effect", ascending=False).reset_index(drop=True)

    student_var = float(res.cov_re.iloc[0, 0]) if res.cov_re.size > 0 else 0.0
    resid_var = float(res.scale)
    icc = student_var / (student_var + resid_var) if (student_var + resid_var) > 0 else 0.0

    re_rows = [
        {"student": str(sid), "eb_intercept": float(vals.iloc[0])}
        for sid, vals in res.random_effects.items()
    ]
    student_re_df = pd.DataFrame(re_rows)

    truth_corr: Optional[float] = None
    if task_friction_truth and not task_effects.empty:
        matched = task_effects[task_effects["task_id"].isin(task_friction_truth.keys())].copy()
        if len(matched) >= 3:
            true_vals = np.array([float(task_friction_truth[t]) for t in matched["task_id"]])
            est_vals = matched["friction_effect"].values
            if np.std(true_vals) > 0 and np.std(est_vals) > 0:
                truth_corr = float(np.corrcoef(true_vals, est_vals)[0, 1])

    return MixedEffectsSummary(
        task_effects=task_effects,
        student_random_intercepts=student_re_df,
        intercept=grand_mean,
        student_var=student_var,
        resid_var=resid_var,
        icc=icc,
        n_obs=n_obs,
        n_students=n_students,
        n_tasks=n_tasks,
        truth_correlation=truth_corr,
    )
