# Potential Compass — Data Science & Statistical Validation Report (v2.0)

- **Generated:** 2026-12-30 04:50 UTC
- **Data source:** **SIMULATION BENCHMARK** (`sim-pilot/data` — synthetic data generated through real app logic for methodological validation, NOT real student outcomes).
- **Dataset size:** 140 students · 7 exploration tasks · 253 Work Sample attempts

> **Design Goal:** Replace heuristic weight-blending and cargo-cult ML with an orthogonal **Two-Axis Measurement Model** (`Interest × Friction Fit`), conjugate **Bayesian Updating**, an **Information-Gain Multi-Armed Bandit**, **MNAR Step-Level Survival Modeling**, **Hierarchical Mixed-Effects Calibration**, and **Domain-Agnostic Behavioral Clustering** validated via **Bootstrap ARI**.

---

## 1. Monte Carlo Simulation & Bandit Convergence

Benchmarks 5 policies across `N = 600` simulated students spanning 4 behavioral archetypes (`low_confidence`, `hint_separation`, `ultra_sparse`, `mnar_dropoff`) over `T = 6` Work Sample attempts.

![Monte Carlo Convergence](figures/fig1_monte_carlo_convergence.svg)

### Final Metrics at T = 6 Attempts
| policy | rmse | top1_acc | top3_acc |
| --- | --- | --- | --- |
| survey_only | 0.914 | 0.387 | 0.725 |
| naive_heuristic | 0.907 | 0.473 | 0.777 |
| bayesian_random | 0.759 | 0.473 | 0.792 |
| bayesian_thompson | 0.761 | 0.508 | 0.810 |
| bayesian_ucb | 0.769 | 0.513 | 0.815 |

### Observation Precision Sensitivity (`tau_obs` sweep, Thompson Sampling)
| tau_obs | rmse_final | top1_final | top3_final |
| --- | --- | --- | --- |
| 0.500 | 0.761 | 0.497 | 0.817 |
| 1.000 | 0.693 | 0.580 | 0.850 |
| 1.250 | 0.669 | 0.583 | 0.847 |
| 2.000 | 0.634 | 0.627 | 0.883 |

---

## 2. Step-Level Survival Analysis & MNAR Handling

Models Work Sample drop-offs (`steps 1–4`) as **Missing Not At Random (MNAR)**:
- `event = 1`: intentional drop-off (`lost_interest_or_too_hard` / `soft_disconfirmation`)
- `event = 0` (right-censored): task completed or interrupted by network/time constraints.
- Analyzed attempts (excluding `low_confidence`): **222** total, **37** intentional drop-off events.

![Step-Level Survival & MNAR Bias](figures/fig2_survival_mnar_steps.svg)

### Cox Proportional Hazards (`ties='efron'`)
| covariate | coef | hazard_ratio | ci_lo | ci_hi | p_value |
| --- | --- | --- | --- | --- | --- |
| mean_step_sec | -1.188 | 0.305 | 0.197 | 0.471 | 0.000 |
| hint_rate | 1.021 | 2.775 | 1.937 | 3.975 | 0.000 |

### Controlled MNAR Bias Comparison
| strategy | estimated_mean | mean_bias | rmse_vs_truth | drop_rate |
| --- | --- | --- | --- | --- |
| complete_case_deletion | 0.486 | 0.506 | 0.490 | 0.473 |
| naive_zero_imputation | 0.256 | 0.276 | 0.800 | 0.473 |
| informative_mnar_bayes | -0.001 | 0.019 | 0.736 | 0.473 |

---

## 3. Hierarchical Linear Mixed-Effects Calibration (IRT / Alpha–Beta)

Fits `friction_tolerance ~ 0 + C(task_id) + (1 | student)` on valid completed attempts (`n_obs = 169`, `n_students = 89`, `n_tasks = 7`):
- **Student rating severity variance** (`Var(b_s)`): `0.179`
- **Residual variance** (`Var(eps)`): `0.929`
- **Intraclass Correlation (ICC):** `0.162`
- **Ground-truth task friction correlation:** `0.678`

![Mixed-Effects Task Friction Offsets](figures/fig3_mixed_effects_calibration.svg)

### Task Friction Estimates
| task_id | estimated_mean | friction_effect | centered_effect | se | ci_lo | ci_hi | n_attempts |
| --- | --- | --- | --- | --- | --- | --- | --- |
| task_nong_lam_o_nhiem_kenh | 3.227 | 0.408 | -0.408 | 0.227 | -0.854 | 0.038 | 21 |
| task_xa_hoi_hoa_giai_san | 3.235 | 0.400 | -0.400 | 0.233 | -0.857 | 0.057 | 20 |
| task_suc_khoe_phong_y_te | 3.610 | 0.025 | -0.025 | 0.229 | -0.473 | 0.423 | 21 |
| task_kinh_doanh_du_toan_hoi_trai | 3.712 | -0.077 | 0.077 | 0.188 | -0.291 | 0.445 | 31 |
| task_khoa_hoc_rain_log | 3.782 | -0.147 | 0.147 | 0.188 | -0.222 | 0.516 | 31 |
| task_ky_thuat_cb_xuong_may | 3.828 | -0.193 | 0.193 | 0.200 | -0.199 | 0.585 | 27 |
| task_nghe_thuat_to_roi_den_trang | 4.051 | -0.416 | 0.416 | 0.245 | -0.064 | 0.896 | 18 |

---

## 4. Domain-Agnostic Behavioral Clustering (GMM + BIC + LCA + Bootstrap ARI)

Rather than imputing zeros into a 60–80% sparse `student × 8-domain` matrix, clustering uses a **4D dense, domain-agnostic vector** (`n_students = 99`):
1. `mean_expectation_gap` — standardized survey prior minus standardized `frictionTolerance`
2. `persistence_index` — `log1p(mean pre-hint struggle latency in seconds)`
3. `hint_dependency_rate` — total hint clicks per attempted step
4. `intentional_abandonment_rate` — share of `soft_disconfirmation` attempts

- **BIC-selected optimal clusters:** `K* = 5`
- **GMM vs. Bernoulli EM LCA concordance (ARI):** `0.403`
- **Bootstrap stability (`B = 200`):** Mean ARI = `0.506`, Median ARI = `0.448`, 95% CI = `[0.312, 0.894]`

![GMM BIC & Bootstrap ARI](figures/fig4_gmm_bic_bootstrap_ari.svg)

### BIC Model Selection Table
| k | bic | aic | log_lik |
| --- | --- | --- | --- |
| 2.00 | 581.55 | 506.29 | -224.15 |
| 3.00 | 605.61 | 491.43 | -201.71 |
| 4.00 | 603.91 | 450.79 | -166.40 |
| 5.00 | 538.86 | 346.82 | -99.41 |
| 6.00 | 574.76 | 343.79 | -82.89 |
| 7.00 | 579.51 | 309.62 | -50.81 |

### Cluster Behavioral Profiles (Raw Feature Means)
| cluster | mean_expectation_gap | persistence_index | hint_dependency_rate | intentional_abandonment_rate | n_attempts | n_students |
| --- | --- | --- | --- | --- | --- | --- |
| 0.000 | 0.356 | 3.331 | 0.785 | 0.000 | 1.881 | 42.000 |
| 1.000 | 0.907 | 3.809 | 0.133 | 0.000 | 2.069 | 29.000 |
| 2.000 | 0.000 | 2.878 | 0.700 | 1.000 | 1.000 | 5.000 |
| 3.000 | -0.392 | 3.609 | 0.412 | 0.296 | 4.250 | 8.000 |
| 4.000 | 1.182 | 3.177 | 0.535 | 0.503 | 2.933 | 15.000 |

---

## 5. Methodological Pitfalls Explicitly Avoided

1. **No Cargo-Cult Supervised ML:** Avoids training XGBoost / deep networks on small `N` with no 5-year career outcome labels (`y`).
2. **No Survey Fatigue / Multicollinearity:** Minimized post-task reflection to strictly 3 one-tap items (`frictionTolerance`, `perceivedDifficulty`, `wouldTryAgain`), removing redundant 1–5 star ratings and free-text notes.
3. **No Sparse Matrix Imputation Bias:** Clusters on dense cross-domain behavioral dispositions instead of zero-imputed `student × 8-domain` vectors.
4. **No Legacy Data Contamination:** Keeps `activity_logs` (3–5 min micro-activities) read-only and architecturally isolated from `task_attempts`.
5. **Child Data Privacy Preserved:** Zero raw free-text student responses or PII are exported to CSV or passed to offline models.
