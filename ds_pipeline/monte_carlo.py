"""Module 1: Monte Carlo Simulation & Sensitivity Analysis.

Benchmarks 4 estimators/policies across 4 behavioral archetypes:
  1. low_confidence (speed-click noise)
  2. hint_separation (high latent fit, lacks foundation knowledge)
  3. ultra_sparse (only 1-3 tasks observed across 8 domains)
  4. mnar_dropoff (Missing Not At Random drop-offs at steps 2-4)

Compares:
  - survey_only: Thurstonian prior alone
  - naive_heuristic: unfiltered + zero-imputed drop-offs + random order
  - bayesian_random: conjugate Gaussian update (filtered QC) + uniform random order
  - bayesian_thompson: conjugate Gaussian update + Information-Gain Thompson Sampling
  - bayesian_ucb: conjugate Gaussian update + Upper Confidence Bound (UCB)
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd

K_DOMAINS = 8


@dataclass
class MonteCarloSummary:
    curves: pd.DataFrame
    archetype_breakdown: pd.DataFrame
    sensitivity: pd.DataFrame


def _sigmoid(x: float | np.ndarray) -> float | np.ndarray:
    return 1.0 / (1.0 + np.exp(-np.clip(x, -20.0, 20.0)))


def _rank_metrics(true_theta: np.ndarray, est_theta: np.ndarray) -> tuple[float, float, float]:
    rmse = float(np.sqrt(np.mean((est_theta - true_theta) ** 2)))
    true_top1 = int(np.argmax(true_theta))
    est_top1 = int(np.argmax(est_theta))
    top1_hit = 1.0 if est_top1 == true_top1 else 0.0
    est_top3 = np.argsort(est_theta)[-3:]
    top3_hit = 1.0 if true_top1 in est_top3 else 0.0
    return rmse, top1_hit, top3_hit


def run_monte_carlo_benchmark(
    n_students: int = 600,
    max_tasks: int = 6,
    tau_obs: float = 1.25,
    seed: int = 20261233,
) -> MonteCarloSummary:
    """Run controlled Monte Carlo simulation comparing Bayesian + Bandit vs baselines."""
    rng = np.random.default_rng(seed)
    archetypes = np.array(
        ["low_confidence", "hint_separation", "ultra_sparse", "mnar_dropoff"]
    )
    probs = np.array([0.20, 0.25, 0.25, 0.30])
    student_arch = rng.choice(archetypes, size=n_students, p=probs)

    # Prior noise represents gap between self-reported survey and real work-sample friction fit
    true_theta_all = rng.normal(0.0, 1.0, size=(n_students, K_DOMAINS))
    prior_mu_all = 0.55 * true_theta_all + rng.normal(0.0, 0.85, size=(n_students, K_DOMAINS))
    prior_var_init = 0.72

    policies = ["survey_only", "naive_heuristic", "bayesian_random", "bayesian_thompson", "bayesian_ucb"]
    curve_records: list[dict[str, Any]] = []
    arch_records: list[dict[str, Any]] = []

    for policy in policies:
        rmses = np.zeros((n_students, max_tasks + 1))
        top1s = np.zeros((n_students, max_tasks + 1))
        top3s = np.zeros((n_students, max_tasks + 1))

        for s in range(n_students):
            true_theta = true_theta_all[s]
            arch = str(student_arch[s])
            mu = prior_mu_all[s].copy()
            var = np.full(K_DOMAINS, prior_var_init)
            # Separate unfiltered heuristic state for fair comparison
            naive_sum = np.zeros(K_DOMAINS)
            naive_cnt = np.zeros(K_DOMAINS)

            r0, t10, t30 = _rank_metrics(true_theta, mu)
            rmses[s, 0], top1s[s, 0], top3s[s, 0] = r0, t10, t30

            # Ultra-sparse students only complete 1-3 tasks
            student_budget = int(rng.integers(1, 4)) if arch == "ultra_sparse" else max_tasks
            tried: set[int] = set()

            for step in range(1, max_tasks + 1):
                if step <= student_budget and len(tried) < K_DOMAINS:
                    candidates = [d for d in range(K_DOMAINS) if d not in tried]
                    if policy == "survey_only":
                        chosen = None
                    elif policy in ("naive_heuristic", "bayesian_random"):
                        chosen = int(rng.choice(candidates))
                    elif policy == "bayesian_thompson":
                        ig = 0.5 * np.log2(1.0 + tau_obs * var[candidates])
                        draws = rng.normal(mu[candidates], np.sqrt(var[candidates])) + 0.35 * ig
                        chosen = candidates[int(np.argmax(draws))]
                    else:  # bayesian_ucb
                        ig = 0.5 * np.log2(1.0 + tau_obs * var[candidates])
                        scores = mu[candidates] + 1.28 * np.sqrt(var[candidates]) + 0.75 * ig
                        chosen = candidates[int(np.argmax(scores))]

                    if chosen is not None:
                        tried.add(chosen)
                        t_val = true_theta[chosen]
                        is_speed_click = arch == "low_confidence" and rng.random() < 0.65
                        is_mnar_drop = (
                            arch == "mnar_dropoff"
                            and rng.random() < float(_sigmoid(0.45 - 1.35 * t_val))
                        )
                        is_hint_sep = (
                            arch == "hint_separation" and (not is_mnar_drop) and t_val > -0.2 and rng.random() < 0.75
                        )

                        if is_speed_click:
                            y_raw = float(rng.uniform(-1.8, 1.8))
                            # Naive includes speed-click noise; Bayesian filters it out (tau=0)
                            naive_sum[chosen] += y_raw
                            naive_cnt[chosen] += 1
                        elif is_mnar_drop:
                            # Naive zero-imputes dropped attempt as 0 (or -1.5 hard penalty); we simulate naive hard zero
                            naive_sum[chosen] += 0.0
                            naive_cnt[chosen] += 1
                            # Proposed Bayesian treats step 2-4 drop-off as soft MNAR negative evidence
                            tau_d = 0.55
                            y_d = -0.85
                            prec_post = (1.0 / var[chosen]) + tau_d
                            mu[chosen] = ((mu[chosen] / var[chosen]) + tau_d * y_d) / prec_post
                            var[chosen] = 1.0 / prec_post
                        else:
                            y_obs = float(t_val + rng.normal(0.0, 0.55))
                            if is_hint_sep:
                                # Naive misreads hint dependency as struggle penalty (-0.9)
                                naive_sum[chosen] += y_obs - 0.9
                                naive_cnt[chosen] += 1
                                y_bayes = max(0.65, y_obs)
                            else:
                                naive_sum[chosen] += y_obs
                                naive_cnt[chosen] += 1
                                y_bayes = y_obs
                            prec_post = (1.0 / var[chosen]) + tau_obs
                            mu[chosen] = ((mu[chosen] / var[chosen]) + tau_obs * y_bayes) / prec_post
                            var[chosen] = 1.0 / prec_post

                if policy == "naive_heuristic":
                    est = prior_mu_all[s].copy()
                    mask = naive_cnt > 0
                    est[mask] = np.clip(est[mask] + 0.85 * (naive_sum[mask] / (1.0 + naive_cnt[mask])), -3.5, 3.5)
                elif policy == "survey_only":
                    est = prior_mu_all[s]
                else:
                    est = mu

                rk, t1k, t3k = _rank_metrics(true_theta, est)
                rmses[s, step], top1s[s, step], top3s[s, step] = rk, t1k, t3k

        for step in range(max_tasks + 1):
            curve_records.append(
                {
                    "policy": policy,
                    "step": step,
                    "rmse": float(np.mean(rmses[:, step])),
                    "top1_acc": float(np.mean(top1s[:, step])),
                    "top3_acc": float(np.mean(top3s[:, step])),
                }
            )
        for arch in archetypes:
            m = student_arch == arch
            arch_records.append(
                {
                    "policy": policy,
                    "archetype": str(arch),
                    "n": int(np.sum(m)),
                    "rmse_final": float(np.mean(rmses[m, -1])),
                    "top1_final": float(np.mean(top1s[m, -1])),
                    "top3_final": float(np.mean(top3s[m, -1])),
                }
            )

    # Parameter sensitivity sweep over observation precision tau_obs for Thompson Sampling
    sens_records: list[dict[str, Any]] = []
    for tau_grid in (0.5, 1.0, 1.25, 2.0):
        grid_rmse = []
        grid_top1 = []
        grid_top3 = []
        for s in range(min(300, n_students)):
            true_theta = true_theta_all[s]
            mu = prior_mu_all[s].copy()
            var = np.full(K_DOMAINS, prior_var_init)
            tried = set()
            for _ in range(max_tasks):
                cands = [d for d in range(K_DOMAINS) if d not in tried]
                ig = 0.5 * np.log2(1.0 + tau_grid * var[cands])
                draws = rng.normal(mu[cands], np.sqrt(var[cands])) + 0.35 * ig
                chosen = cands[int(np.argmax(draws))]
                tried.add(chosen)
                y = float(true_theta[chosen] + rng.normal(0.0, 0.55))
                prec_post = (1.0 / var[chosen]) + tau_grid
                mu[chosen] = ((mu[chosen] / var[chosen]) + tau_grid * y) / prec_post
                var[chosen] = 1.0 / prec_post
            r, t1, t3 = _rank_metrics(true_theta, mu)
            grid_rmse.append(r)
            grid_top1.append(t1)
            grid_top3.append(t3)
        sens_records.append(
            {
                "tau_obs": tau_grid,
                "rmse_final": float(np.mean(grid_rmse)),
                "top1_final": float(np.mean(grid_top1)),
                "top3_final": float(np.mean(grid_top3)),
            }
        )

    return MonteCarloSummary(
        curves=pd.DataFrame(curve_records),
        archetype_breakdown=pd.DataFrame(arch_records),
        sensitivity=pd.DataFrame(sens_records),
    )
