"""Unit and invariant tests for the Potential Compass offline Python DS pipeline."""

from __future__ import annotations

import numpy as np
import pandas as pd

from ds_pipeline.behavioral_clustering import FEATURE_COLS, run_behavioral_clustering
from ds_pipeline.monte_carlo import run_monte_carlo_benchmark
from ds_pipeline.psychometrics_irt import run_mixed_effects_calibration
from ds_pipeline.survival_mnar import run_survival_mnar_analysis


def _synthetic_frames(n_students: int = 80, seed: int = 123) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    rng = np.random.default_rng(seed)
    tasks = pd.DataFrame(
        [
            {"task_id": "t_sci", "version": 1, "domain": "KHOA_HOC_KHAM_PHA", "n_steps": 4},
            {"task_id": "t_eng", "version": 1, "domain": "KY_THUAT_CONG_NGHE", "n_steps": 4},
            {"task_id": "t_art", "version": 1, "domain": "NGHE_THUAT_SANG_TAO", "n_steps": 4},
        ]
    )
    true_offsets = {"t_sci": 0.45, "t_eng": 0.0, "t_art": -0.45}
    att_rows = []
    prof_rows = []
    for i in range(n_students):
        sid = f"s_{i:03d}"
        prof_rows.append(
            {
                "student": sid,
                "score_KHOA_HOC_KHAM_PHA": float(np.clip(50 + rng.normal(0, 20), 5, 95)),
                "score_KY_THUAT_CONG_NGHE": float(np.clip(50 + rng.normal(0, 20), 5, 95)),
                "score_NGHE_THUAT_SANG_TAO": float(np.clip(50 + rng.normal(0, 20), 5, 95)),
            }
        )
        bias = float(rng.normal(0, 0.45))
        high_hint = i % 3 == 0
        for _, t in tasks.iterrows():
            drop = rng.random() < 0.16
            if drop:
                step = int(rng.choice([2, 3, 4]))
                att_rows.append(
                    {
                        "attempt": f"{sid}_{t['task_id']}",
                        "student": sid,
                        "task_id": t["task_id"],
                        "task_version": 1,
                        "domain": t["domain"],
                        "status": "abandoned",
                        "abandon_reason": "lost_interest_or_too_hard",
                        "total_active_sec": 110.0,
                        "step_durations_ms": [40000, 45000, 0, 0],
                        "hint_clicks_per_step": [1, 1, 0, 0] if high_hint else [0, 0, 0, 0],
                        "hint_time_to_click_ms": [28000, 25000, None, None] if high_hint else [None, None, None, None],
                        "revision_count": 1,
                        "dropoff_step": float(step),
                        "friction_tolerance": np.nan,
                        "perceived_difficulty": np.nan,
                        "would_try_again": np.nan,
                        "low_confidence": 0,
                        "hint_separation": 0,
                        "soft_disconfirmation": 1,
                    }
                )
            else:
                tol = int(np.clip(round(3.1 - true_offsets[t["task_id"]] + bias + rng.normal(0, 0.6)), 1, 5))
                att_rows.append(
                    {
                        "attempt": f"{sid}_{t['task_id']}",
                        "student": sid,
                        "task_id": t["task_id"],
                        "task_version": 1,
                        "domain": t["domain"],
                        "status": "completed",
                        "abandon_reason": "",
                        "total_active_sec": 240.0,
                        "step_durations_ms": [60000, 65000, 55000, 60000],
                        "hint_clicks_per_step": [1, 1, 0, 1] if high_hint else [0, 0, 0, 0],
                        "hint_time_to_click_ms": [30000, 26000, None, 22000] if high_hint else [None, None, None, None],
                        "revision_count": 2 if high_hint else 0,
                        "dropoff_step": np.nan,
                        "friction_tolerance": float(tol),
                        "perceived_difficulty": float(np.clip(round(3 + true_offsets[t["task_id"]]), 1, 5)),
                        "would_try_again": float(1 if tol >= 4 else 0),
                        "low_confidence": 0,
                        "hint_separation": 1 if (high_hint and tol >= 4) else 0,
                        "soft_disconfirmation": 0,
                    }
                )
    return tasks, pd.DataFrame(att_rows), pd.DataFrame(prof_rows)


def test_monte_carlo_bandit_beats_survey_only() -> None:
    res = run_monte_carlo_benchmark(n_students=160, max_tasks=6, seed=7)
    final = res.curves[res.curves["step"] == 6].set_index("policy")
    assert final.loc["bayesian_thompson", "rmse"] < final.loc["survey_only", "rmse"]
    assert final.loc["bayesian_thompson", "rmse"] < final.loc["naive_heuristic", "rmse"]
    assert set(res.sensitivity["tau_obs"]) == {0.5, 1.0, 1.25, 2.0}


def test_survival_mnar_pipeline() -> None:
    tasks, attempts, _ = _synthetic_frames(n_students=70, seed=11)
    # Inject 3 uncorroborated network drop-offs at step 2-3 (offline_event_count=0)
    extra = attempts.iloc[:3].copy()
    extra["status"] = "abandoned"
    extra["abandon_reason"] = "technical_or_network_issue"
    extra["dropoff_step"] = 3.0
    extra["soft_disconfirmation"] = 0
    extra["offline_event_count"] = 0
    extra["visibility_hidden_count"] = 0
    attempts_ext = pd.concat([attempts, extra], ignore_index=True)

    summary = run_survival_mnar_analysis(attempts_ext, tasks)
    assert summary.n_total > 100
    assert summary.n_events > 10
    assert summary.n_events_upper_bound >= summary.n_events + 3
    assert not summary.km_overall.empty
    assert not summary.km_upper_bound.empty
    assert len(summary.sensitivity_bounds) == 2
    corr = summary.corroboration_summary.set_index("declared_reason")
    assert corr.loc["technical_or_network_issue", "uncorroborated"] >= 3
    # Informative MNAR Bayes should reduce absolute mean bias vs complete-case deletion
    mb = summary.mnar_bias.set_index("strategy")
    assert abs(mb.loc["informative_mnar_bayes", "mean_bias"]) < abs(mb.loc["complete_case_deletion", "mean_bias"])


def test_cox_guard_skips_when_events_below_20() -> None:
    tasks, attempts, _ = _synthetic_frames(n_students=25, seed=31)
    # Cap intentional drop-offs to 5 (< 20 threshold)
    ab_idx = attempts[attempts["status"] == "abandoned"].index
    if len(ab_idx) > 5:
        attempts = attempts.drop(index=ab_idx[5:]).reset_index(drop=True)
    summary = run_survival_mnar_analysis(attempts, tasks)
    assert summary.n_events < 20
    assert summary.cox_results.empty
    assert not summary.km_overall.empty


def test_mixed_effects_recovers_task_friction_order() -> None:
    _, attempts, _ = _synthetic_frames(n_students=90, seed=19)
    truth = {"t_sci": 0.45, "t_eng": 0.0, "t_art": -0.45}
    lme = run_mixed_effects_calibration(attempts, task_friction_truth=truth)
    assert lme.n_tasks == 3
    assert lme.icc > 0.0
    assert lme.truth_correlation is not None and lme.truth_correlation > 0.85


def test_behavioral_clustering_dense_and_bootstrap_ari() -> None:
    tasks, attempts, profiles = _synthetic_frames(n_students=75, seed=23)
    res = run_behavioral_clustering(attempts, profiles, tasks, k_range=(2, 7), n_bootstraps=20, seed=23)
    # Small-sample guard must activate for N=75 < 150
    assert res.small_sample_mode is True
    assert res.covariance_type == "diag"
    assert 2 <= res.optimal_k <= 3
    assert not res.features[FEATURE_COLS].isna().any().any()
    assert len(res.bootstrap_ari) == 20
    assert -1.0 <= res.ari_median <= 1.0
    assert -1.0 <= res.gmm_vs_lca_ari <= 1.0
