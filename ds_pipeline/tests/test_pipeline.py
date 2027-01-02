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


def test_load_from_csv_dir_handles_week_and_v3_columns(tmp_path) -> None:
    from ds_pipeline.io_utils import load_from_csv_dir

    pd.DataFrame(
        [
            {"task_id": "t_deep", "version": 1, "format": "deep", "domain": "KHOA_HOC_KHAM_PHA", "n_steps": 4},
            {"task_id": "t_quick", "version": 1, "format": "dilemma", "domain": "KHOA_HOC_KHAM_PHA", "n_steps": 1},
        ]
    ).to_csv(tmp_path / "exploration_tasks.csv", index=False)

    pd.DataFrame(
        [
            {
                "attempt": "a1",
                "student": "s1",
                "task_id": "t_deep",
                "task_version": 1,
                "format": "deep",
                "domain": "KHOA_HOC_KHAM_PHA",
                "status": "completed",
                "total_active_sec": 180,
                "step_durations_ms": "[40000,45000,45000,50000]",
                "hint_clicks_per_step": "[0,1,0,0]",
                "hint_time_to_click_ms": "[null,20000,null,null]",
                "low_confidence": 0,
                "is_low_confidence": 1,
                "soft_disconfirmation": 0,
            }
        ]
    ).to_csv(tmp_path / "task_attempts.csv", index=False)

    # export-dataset.ts exports `week` (not `week_start`)
    pd.DataFrame(
        [
            {"student": "s1", "week": "2026-12-21", "score_KHOA_HOC_KHAM_PHA": 55.0},
            {"student": "s1", "week": "2026-12-28", "score_KHOA_HOC_KHAM_PHA": 68.0},
        ]
    ).to_csv(tmp_path / "profile_snapshots.csv", index=False)

    ds = load_from_csv_dir(tmp_path)
    assert ds.profiles.loc[0, "score_KHOA_HOC_KHAM_PHA"] == 68.0
    assert int(ds.attempts.loc[0, "low_confidence"]) == 1


def test_mixed_quick_and_deep_tasks_stratification() -> None:
    tasks, attempts, profiles = _synthetic_frames(n_students=60, seed=31)
    tasks["format"] = "deep"
    attempts["format"] = "deep"
    attempts["is_low_confidence"] = attempts["low_confidence"]

    # Append 1-step quick tasks (dilemma & spot_flaw) without Likert reflection
    quick_tasks = pd.DataFrame(
        [
            {"task_id": "q_dilemma", "version": 1, "format": "dilemma", "domain": "KHOA_HOC_KHAM_PHA", "n_steps": 1},
            {"task_id": "q_spot", "version": 1, "format": "spot_flaw", "domain": "KY_THUAT_CONG_NGHE", "n_steps": 1},
        ]
    )
    quick_attempts = pd.DataFrame(
        [
            {
                "attempt": f"qa_{i}",
                "student": f"s_{i % 60}",
                "task_id": "q_dilemma" if i % 2 == 0 else "q_spot",
                "task_version": 1,
                "format": "dilemma" if i % 2 == 0 else "spot_flaw",
                "domain": "KHOA_HOC_KHAM_PHA" if i % 2 == 0 else "KY_THUAT_CONG_NGHE",
                "status": "completed",
                "abandon_reason": "",
                "total_active_sec": 35.0,
                "step_durations_ms": [35000.0],
                "hint_clicks_per_step": [0],
                "hint_time_to_click_ms": [None],
                "revision_count": 0,
                "dropoff_step": np.nan,
                "return_latency_sec": np.nan,
                "offline_event_count": 0,
                "visibility_hidden_count": 0,
                "abandon_local_hour": np.nan,
                "friction_tolerance": np.nan,
                "perceived_difficulty": np.nan,
                "would_try_again": np.nan,
                "low_confidence": 0,
                "is_low_confidence": 0,
                "hint_separation": 0,
                "soft_disconfirmation": 0,
                "rec_policy": "thompson",
                "rec_propensity": 0.25,
                "n_matched": 0,
                "n_partial": 0,
                "n_missed": 0,
                "created_at": "",
            }
            for i in range(40)
        ]
    )

    mixed_tasks = pd.concat([tasks, quick_tasks], ignore_index=True)
    mixed_attempts = pd.concat([attempts, quick_attempts], ignore_index=True)

    surv_deep = run_survival_mnar_analysis(attempts, tasks)
    surv_mixed = run_survival_mnar_analysis(mixed_attempts, mixed_tasks)
    assert surv_mixed.n_total == surv_deep.n_total
    assert surv_mixed.n_events == surv_deep.n_events

    lme_deep = run_mixed_effects_calibration(attempts)
    lme_mixed = run_mixed_effects_calibration(mixed_attempts)
    assert lme_mixed.n_obs == lme_deep.n_obs

    clust_deep = run_behavioral_clustering(attempts, profiles, tasks, k_range=(2, 5), n_bootstraps=10, seed=31)
    clust_mixed = run_behavioral_clustering(attempts_ext := mixed_attempts, profiles, mixed_tasks, k_range=(2, 5), n_bootstraps=10, seed=31)
    assert len(clust_mixed.features) == len(clust_deep.features)
    del attempts_ext


def test_activity_audit_boundary_no_nan() -> None:
    from ds_pipeline.activity_audit import posterior_exceedance_prob, run_activity_audit_from_counts

    # All-zero boundary (k_rest=0 must not produce Beta(0, ...) or NaN)
    s_zero, p_zero, _ = posterior_exceedance_prob(0, 15, 0, 105, m0=5.0, delta=0.10)
    assert np.isfinite(s_zero) and 0.0 <= s_zero < 0.05
    assert 0.0 < p_zero < 0.01

    # Rare spike against zero-error peers
    s_spike, _, _ = posterior_exceedance_prob(4, 15, 0, 105, m0=5.0, delta=0.10)
    assert np.isfinite(s_spike) and s_spike > 0.75

    # All-ones boundary: must NOT false-alarm (integrated exceedance near 0.0)
    s_ones, _, _ = posterior_exceedance_prob(15, 15, 105, 105, m0=5.0, delta=0.10)
    assert np.isfinite(s_ones) and s_ones < 1e-4

    # Single-task format (n_rest == 0) -> Tier 2 marks insufficient_data cleanly
    single_df = pd.DataFrame(
        [
            {"task_id": "solo_task", "format": "deep", "signal": "unclear_rate", "k": 4, "n": 15},
            {"task_id": "solo_task", "format": "deep", "signal": "step1_bounce_rate", "k": 1, "n": 15},
            {"task_id": "solo_task", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 15},
        ]
    )
    res = run_activity_audit_from_counts(single_df)
    assert res.audit_queue.empty
    assert (res.task_summary["status"] == "insufficient_data").all()


def test_activity_audit_empty_queue_when_all_clean() -> None:
    from ds_pipeline.activity_audit import run_activity_audit_from_counts

    rows = []
    for i in range(8):
        tid = f"dilemma_{i}"
        rows.append({"task_id": tid, "format": "dilemma", "signal": "unclear_rate", "k": 1, "n": 20})
        rows.append({"task_id": tid, "format": "dilemma", "signal": "step1_bounce_rate", "k": 1, "n": 20})
        rows.append({"task_id": tid, "format": "dilemma", "signal": "task_difficulty_friction", "k": 3, "n": 20})
    res = run_activity_audit_from_counts(pd.DataFrame(rows))
    assert res.audit_queue.empty
    assert (res.task_summary["status"] == "ok").all()
    assert not res.format_alerts["alert"].any()


def test_activity_audit_tier1_systemic_format_alert_and_ceilings() -> None:
    from ds_pipeline.activity_audit import run_activity_audit_from_counts

    rows = []
    # 5 deep tasks, each 8/20 = 40% unclear AND 40% difficulty friction
    for i in range(5):
        rows.append({"task_id": f"deep_{i}", "format": "deep", "signal": "unclear_rate", "k": 8, "n": 20})
        rows.append({"task_id": f"deep_{i}", "format": "deep", "signal": "step1_bounce_rate", "k": 2, "n": 20})
        rows.append({"task_id": f"deep_{i}", "format": "deep", "signal": "task_difficulty_friction", "k": 8, "n": 20})
    # Tiny brand-new format: 2/4 unclear (N_format < 10 -> must NOT fire systemic alert)
    rows.append({"task_id": "new_0", "format": "spot_flaw", "signal": "unclear_rate", "k": 2, "n": 4})

    res = run_activity_audit_from_counts(pd.DataFrame(rows))
    fa = res.format_alerts.set_index(["format", "signal"])
    # 40% unclear exceeds c=0.30 ceiling -> systemic alert fires
    assert bool(fa.loc[("deep", "unclear_rate"), "alert"]) is True
    # 40% task_difficulty_friction is below c=0.60 ceiling -> no systemic alert
    assert bool(fa.loc[("deep", "task_difficulty_friction"), "alert"]) is False
    # Tiny format N=4 < 10 -> insufficient_data, no alert
    assert fa.loc[("spot_flaw", "unclear_rate"), "status"] == "insufficient_data"
    assert bool(fa.loc[("spot_flaw", "unclear_rate"), "alert"]) is False


def test_activity_audit_per_signal_guards_margins_and_deterministic_tiebreak() -> None:
    from ds_pipeline.activity_audit import posterior_exceedance_prob, run_activity_audit_from_counts

    # Per-signal margin check: delta=0.10 (unclear) vs delta=0.15 (difficulty)
    s_unclear, _, _ = posterior_exceedance_prob(5, 15, 16, 105, m0=5.0, delta=0.10)
    s_diff, _, _ = posterior_exceedance_prob(5, 15, 16, 105, m0=5.0, delta=0.15)
    assert s_unclear > s_diff

    # Symmetric counts so t_u1, t_u2 (unclear 8/15) and t_b1 (bounce 8/15) have IDENTICAL s_star,
    # plus t_u_top (unclear 10/15) to exceed top_k=3 cap.
    # Also test partial-signal guard (t_partial) and all-insufficient guard (t_tiny).
    rows = [
        # t_u_top: highest unclear (10/15) -> rank 1
        {"task_id": "t_u_top", "format": "deep", "signal": "unclear_rate", "k": 10, "n": 15},
        {"task_id": "t_u_top", "format": "deep", "signal": "step1_bounce_rate", "k": 10, "n": 15},
        {"task_id": "t_u_top", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 15},
        # t_z_unclear & t_a_unclear: identical unclear 8/15, bounce 1/15 -> tie on s_star & signal_priority & n_i_max
        # Lexicographic task_id tie-breaker must place t_a_unclear before t_z_unclear
        {"task_id": "t_z_unclear", "format": "deep", "signal": "unclear_rate", "k": 8, "n": 15},
        {"task_id": "t_z_unclear", "format": "deep", "signal": "step1_bounce_rate", "k": 1, "n": 15},
        {"task_id": "t_z_unclear", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 15},
        {"task_id": "t_a_unclear", "format": "deep", "signal": "unclear_rate", "k": 8, "n": 15},
        {"task_id": "t_a_unclear", "format": "deep", "signal": "step1_bounce_rate", "k": 1, "n": 15},
        {"task_id": "t_a_unclear", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 15},
        # t_0_bounce: symmetric bounce 8/15, unclear 1/15 -> identical s_star to t_a_unclear/t_z_unclear,
        # but lower signal_priority (1 vs 0) -> must lose tie-break despite lexicographically smaller task_id!
        {"task_id": "t_0_bounce", "format": "deep", "signal": "unclear_rate", "k": 1, "n": 15},
        {"task_id": "t_0_bounce", "format": "deep", "signal": "step1_bounce_rate", "k": 8, "n": 15},
        {"task_id": "t_0_bounce", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 15},
        # Mirror task to keep total format k identical for unclear_rate and step1_bounce_rate
        {"task_id": "t_mirror_bounce", "format": "deep", "signal": "unclear_rate", "k": 1, "n": 15},
        {"task_id": "t_mirror_bounce", "format": "deep", "signal": "step1_bounce_rate", "k": 8, "n": 15},
        {"task_id": "t_mirror_bounce", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 15},
        # t_partial: valid unclear/bounce (n=15), insufficient difficulty (n=2 < 5)
        {"task_id": "t_partial", "format": "deep", "signal": "unclear_rate", "k": 1, "n": 15},
        {"task_id": "t_partial", "format": "deep", "signal": "step1_bounce_rate", "k": 1, "n": 15},
        {"task_id": "t_partial", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 2},
        # t_tiny: all 3 signals < 5
        {"task_id": "t_tiny", "format": "deep", "signal": "unclear_rate", "k": 2, "n": 3},
        {"task_id": "t_tiny", "format": "deep", "signal": "step1_bounce_rate", "k": 2, "n": 3},
        {"task_id": "t_tiny", "format": "deep", "signal": "task_difficulty_friction", "k": 1, "n": 3},
        # Clean peers to keep baseline low
        {"task_id": "t_clean1", "format": "deep", "signal": "unclear_rate", "k": 0, "n": 30},
        {"task_id": "t_clean1", "format": "deep", "signal": "step1_bounce_rate", "k": 0, "n": 30},
        {"task_id": "t_clean1", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 30},
        {"task_id": "t_clean2", "format": "deep", "signal": "unclear_rate", "k": 0, "n": 30},
        {"task_id": "t_clean2", "format": "deep", "signal": "step1_bounce_rate", "k": 0, "n": 30},
        {"task_id": "t_clean2", "format": "deep", "signal": "task_difficulty_friction", "k": 2, "n": 30},
    ]
    res = run_activity_audit_from_counts(pd.DataFrame(rows), top_k=3)
    tsum = res.task_summary.set_index("task_id")

    assert tsum.loc["t_partial", "status"] == "ok"
    assert int(tsum.loc["t_partial", "valid_signals"]) == 2
    assert tsum.loc["t_tiny", "status"] == "insufficient_data"
    assert int(tsum.loc["t_tiny", "valid_signals"]) == 0

    # Exact tie verification: t_u_top > t_a_unclear > t_z_unclear (all outrank t_0_bounce due to signal_priority)
    assert len(res.audit_queue) == 3
    assert res.audit_queue["task_id"].tolist() == ["t_u_top", "t_a_unclear", "t_z_unclear"]
    # Verify t_u_top winning signal broke tie in favor of unclear_rate (prio 0) over step1_bounce_rate (prio 1)
    assert res.audit_queue.iloc[0]["top_signal"] == "unclear_rate"


def test_activity_audit_rank_stability_and_raw_attempts() -> None:
    from ds_pipeline.activity_audit import run_activity_audit

    # Build raw attempts DataFrame across 6 deep tasks (1 clearly unclear, 1 step1-bounce heavy, 4 clean)
    att_rows = []
    configs = [
        ("t_unclear", 18, 7, 1, 1),
        ("t_bounce", 18, 1, 7, 1),
        ("t_clean_1", 18, 1, 1, 2),
        ("t_clean_2", 18, 1, 0, 2),
        ("t_clean_3", 18, 0, 1, 1),
        ("t_clean_4", 18, 1, 1, 1),
    ]
    idx = 0
    for tid, n, n_unc, n_bnc, n_err in configs:
        for j in range(n):
            idx += 1
            if j < n_unc:
                att_rows.append({"attempt": f"a{idx}", "task_id": tid, "format": "deep", "status": "abandoned", "exit_reason": "prompt_too_long_or_unclear", "dropoff_step": 2.0, "low_confidence": 0, "n_matched": 0, "n_partial": 0, "n_missed": 0})
            elif j < n_unc + n_bnc:
                att_rows.append({"attempt": f"a{idx}", "task_id": tid, "format": "deep", "status": "abandoned", "exit_reason": "mismatch_work_style", "dropoff_step": 1.0, "low_confidence": 0, "n_matched": 0, "n_partial": 0, "n_missed": 0})
            elif j < n_unc + n_bnc + n_err:
                att_rows.append({"attempt": f"a{idx}", "task_id": tid, "format": "deep", "status": "completed", "exit_reason": "", "dropoff_step": np.nan, "low_confidence": 0, "n_matched": 1, "n_partial": 0, "n_missed": 3})
            else:
                att_rows.append({"attempt": f"a{idx}", "task_id": tid, "format": "deep", "status": "completed", "exit_reason": "", "dropoff_step": np.nan, "low_confidence": 0, "n_matched": 3, "n_partial": 1, "n_missed": 0})
        # Add an in_progress row that MUST be ignored
        idx += 1
        att_rows.append({"attempt": f"a{idx}", "task_id": tid, "format": "deep", "status": "in_progress", "exit_reason": "prompt_too_long_or_unclear", "dropoff_step": 1.0, "low_confidence": 0, "n_matched": 0, "n_partial": 0, "n_missed": 0})

    res = run_activity_audit(pd.DataFrame(att_rows), sensitivity_m0_values=(3.0, 5.0, 10.0, 20.0))
    assert set(res.audit_queue["task_id"]) == {"t_unclear", "t_bounce"}
    # Rank stability across M0 in {3, 5, 10, 20} must remain high (Spearman >= 0.85)
    assert not res.rank_stability.empty
    assert (res.rank_stability["spearman_rho"] >= 0.85).all()


