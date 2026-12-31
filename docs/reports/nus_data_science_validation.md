# Potential Compass — Data Science & Statistical Validation Report (v2.0)

- **Generated:** 2026-12-31 05:02 UTC
- **Data source:** **SIMULATION BENCHMARK** (`sim-pilot/data` — synthetic data generated through real app logic for methodological validation, NOT real student outcomes).
- **Dataset size:** 140 students · 7 exploration tasks · 275 Work Sample attempts

> **Design Goal:** Replace heuristic weight-blending and cargo-cult ML with an orthogonal **Two-Axis Measurement Model** (`Interest × Friction Fit`), conjugate **Bayesian Updating**, an **Information-Gain Multi-Armed Bandit**, **MNAR Step-Level Survival Modeling** (with Sensitivity Bounds & Telemetry Corroboration), **Hierarchical Mixed-Effects Calibration**, and **Domain-Agnostic Behavioral Clustering** validated via **Bootstrap ARI**.

---

## 1. Monte Carlo Simulation & Bandit Convergence *(Synthetic Estimator Sanity Check)*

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

## 2. Step-Level Survival Analysis, Sensitivity Bounds & MNAR Handling

Models Work Sample drop-offs (`steps 1–4`) under **two sensitivity regimes** so conclusions do not rely blindly on uncorroborated self-reported `abandon_reason`:
- **Declared intentional (lower drop bound):** `event = 1` only for `lost_interest_or_too_hard` / `soft_disconfirmation`; declared objective interruptions right-censored.
- **All-cause step 2+ uncorroborated (upper drop bound):** `event = 1` for ANY step 2+ abandonment unless corroborated by objective browser telemetry (`offline_event_count > 0` for network claims; `visibility_hidden_count > 0` for time/interruption claims).
- Analyzed attempts (excluding `low_confidence`): **251** total · **39** declared events · **39** upper-bound events.
- **EPV >= 10 Guard:** 2-feature Cox PH (`ties='efron'`) runs only when `n_events >= 20`; otherwise falls back cleanly to Kaplan–Meier.

![Step-Level Survival & MNAR Bias](figures/fig2_survival_mnar_steps.svg)

### Censoring Sensitivity Bounds (Declared vs. All-Cause Step 2+)
| regime | n_events | event_rate | km_step4_survival | cox_fitted |
| --- | --- | --- | --- | --- |
| declared_intentional (lower_drop_bound) | 39 | 0.155 | 0.840 | 1 |
| all_cause_step2plus_uncorroborated (upper_drop_bound) | 39 | 0.155 | 0.840 | 1 |

### Objective Telemetry Corroboration Audit (`abandon_reason` vs. Browser Events)
| declared_reason | total_claims | corroborated | uncorroborated | corroboration_rate |
| --- | --- | --- | --- | --- |
| technical_or_network_issue | 4 | 4 | 0 | 1.000 |
| interrupted_or_no_time | 6 | 6 | 0 | 1.000 |

### Cox Proportional Hazards — Declared Intentional (`ties='efron'`, requires `n_events >= 20`)
| covariate | coef | hazard_ratio | ci_lo | ci_hi | p_value |
| --- | --- | --- | --- | --- | --- |
| mean_step_sec | -1.122 | 0.326 | 0.204 | 0.521 | 0.000 |
| hint_rate | 0.634 | 1.884 | 1.292 | 2.749 | 0.001 |

### Cox Proportional Hazards — Upper Drop Bound (`ties='efron'`, requires `n_events >= 20`)
| covariate | coef | hazard_ratio | ci_lo | ci_hi | p_value |
| --- | --- | --- | --- | --- | --- |
| mean_step_sec | -1.122 | 0.326 | 0.204 | 0.521 | 0.000 |
| hint_rate | 0.634 | 1.884 | 1.292 | 2.749 | 0.001 |

### Controlled MNAR Bias Comparison *(Synthetic Sanity Check)*
| strategy | estimated_mean | mean_bias | rmse_vs_truth | drop_rate |
| --- | --- | --- | --- | --- |
| complete_case_deletion | 0.486 | 0.506 | 0.490 | 0.473 |
| naive_zero_imputation | 0.256 | 0.276 | 0.800 | 0.473 |
| informative_mnar_bayes | -0.001 | 0.019 | 0.736 | 0.473 |

---

## 3. Hierarchical Linear Mixed-Effects Calibration (IRT / Alpha–Beta)

Fits `friction_tolerance ~ 0 + C(task_id) + (1 | student)` on valid completed attempts (`n_obs = 202`, `n_students = 101`, `n_tasks = 7`):
- **Student rating severity variance** (`Var(b_s)`): `0.312`
- **Residual variance** (`Var(eps)`): `0.753`
- **Intraclass Correlation (ICC):** `0.293`
- **Ground-truth task friction correlation:** `0.866`

![Mixed-Effects Task Friction Offsets](figures/fig3_mixed_effects_calibration.svg)

### Task Friction Estimates
| task_id | estimated_mean | friction_effect | centered_effect | se | ci_lo | ci_hi | n_attempts |
| --- | --- | --- | --- | --- | --- | --- | --- |
| task_nong_lam_o_nhiem_kenh | 3.162 | 0.578 | -0.578 | 0.206 | -0.982 | -0.175 | 23 |
| task_xa_hoi_hoa_giai_san | 3.594 | 0.146 | -0.146 | 0.196 | -0.529 | 0.238 | 26 |
| task_ky_thuat_cb_xuong_may | 3.745 | -0.004 | 0.004 | 0.196 | -0.379 | 0.388 | 26 |
| task_nghe_thuat_to_roi_den_trang | 3.806 | -0.066 | 0.066 | 0.191 | -0.308 | 0.440 | 27 |
| task_kinh_doanh_du_toan_hoi_trai | 3.821 | -0.081 | 0.081 | 0.166 | -0.245 | 0.407 | 36 |
| task_suc_khoe_phong_y_te | 3.997 | -0.257 | 0.257 | 0.176 | -0.088 | 0.602 | 32 |
| task_khoa_hoc_rain_log | 4.055 | -0.315 | 0.315 | 0.176 | -0.029 | 0.660 | 32 |

---

## 4. Domain-Agnostic Behavioral Clustering (GMM + BIC + LCA + Bootstrap ARI)

Rather than imputing zeros into a 60–80% sparse `student × 8-domain` matrix, clustering uses a **4D dense, domain-agnostic vector** (`n_students = 107`):
1. `mean_expectation_gap` — standardized survey prior minus standardized `frictionTolerance`
2. `persistence_index` — `log1p(mean pre-hint struggle latency in seconds)`
3. `hint_dependency_rate` — total hint clicks per attempted step
4. `intentional_abandonment_rate` — share of `soft_disconfirmation` attempts

- **Small-sample anti-overfitting guard (`N < 150`):** `ACTIVE (covariance_type='diag', K in 2..3)`
- **BIC-selected optimal clusters:** `K* = 3` (`covariance_type = diag`)
- **GMM vs. Bernoulli EM LCA concordance (ARI):** `0.002`
- **Bootstrap stability (`B = 200`):** Mean ARI = `0.766`, Median ARI = `0.824`, 95% CI = `[0.422, 1.000]`

![GMM BIC & Bootstrap ARI](figures/fig4_gmm_bic_bootstrap_ari.svg)

### BIC Model Selection Table
| k | bic | aic | log_lik |
| --- | --- | --- | --- |
| 2.00 | 626.92 | 581.48 | -273.74 |
| 3.00 | 576.63 | 507.14 | -227.57 |

### Cluster Behavioral Profiles (Raw Feature Means)
| cluster | mean_expectation_gap | persistence_index | hint_dependency_rate | intentional_abandonment_rate | n_attempts | n_students |
| --- | --- | --- | --- | --- | --- | --- |
| 0.000 | 0.385 | 3.386 | 0.273 | 0.000 | 1.982 | 56.000 |
| 1.000 | 0.084 | 3.642 | 1.119 | 0.000 | 2.095 | 21.000 |
| 2.000 | 0.262 | 3.484 | 0.498 | 0.497 | 3.200 | 30.000 |

---

## 5. Methodological Pitfalls Explicitly Avoided

1. **No Cargo-Cult Supervised ML:** Avoids training XGBoost / deep networks on small `N` with no 5-year career outcome labels (`y`).
2. **No Survey Fatigue / Multicollinearity:** Minimized post-task reflection to strictly 3 one-tap items (`frictionTolerance`, `perceivedDifficulty`, `wouldTryAgain`), removing redundant 1–5 star ratings and free-text notes.
3. **No Sparse Matrix Imputation Bias:** Clusters on dense cross-domain behavioral dispositions instead of zero-imputed `student × 8-domain` vectors.
4. **No Legacy Data Contamination:** Keeps `activity_logs` (3–5 min micro-activities) read-only and architecturally isolated from `task_attempts`.
5. **Child Data Privacy Preserved:** Zero raw free-text student responses or PII are exported to CSV or passed to offline models.
