"""Module 4: Domain-Agnostic Behavioral Clustering (GMM + BIC + Mixed-Type LCA + Bootstrap ARI).

Why NOT K-Means on the sparse `student x 8-domain` matrix:
  - 60-80% missing entries cause Euclidean distance to cluster by "which task was tried"
    rather than latent behavioral disposition.

Instead, we construct a 4D dense, domain-agnostic feature vector per student:
  1. mean_expectation_gap: standardized survey prior minus standardized frictionTolerance
  2. persistence_index: log1p(mean pre-hint struggle latency in seconds, or difficult step duration)
  3. hint_dependency_rate: total hint clicks per attempted step
  4. intentional_abandonment_rate: share of attempts flagged as soft_disconfirmation

Validation:
  - Objective K selection via minimum BIC across K=2..7 for Gaussian Mixture Models (GMM).
  - Mixed-feature Bernoulli EM Latent Class Analysis (LCA) concordance check (ARI vs GMM).
  - Mandatory Bootstrap Resampling (B=200..500) computing out-of-sample/co-sampled
    Adjusted Rand Index (ARI) mean, median, and 95% CI.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd
from sklearn.metrics import adjusted_rand_score
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import StandardScaler

FEATURE_COLS = [
    "mean_expectation_gap",
    "persistence_index",
    "hint_dependency_rate",
    "intentional_abandonment_rate",
]


@dataclass
class ClusteringSummary:
    features: pd.DataFrame
    bic_table: pd.DataFrame
    optimal_k: int
    cluster_profiles: pd.DataFrame
    bootstrap_ari: np.ndarray
    ari_mean: float
    ari_median: float
    ari_ci_lo: float
    ari_ci_hi: float
    gmm_vs_lca_ari: float
    n_students: int
    small_sample_mode: bool = False
    covariance_type: str = "full"


def extract_dense_behavioral_features(
    attempts: pd.DataFrame,
    profiles: pd.DataFrame,
    tasks: pd.DataFrame,
) -> pd.DataFrame:
    """Build the 4D dense domain-agnostic feature vector per student (deep multi-step tasks, zero domain imputation)."""
    step_map = {
        (r["task_id"], int(r["version"])): int(r["n_steps"])
        for _, r in tasks.iterrows()
    }
    format_map = {
        (r["task_id"], int(r["version"])): str(r.get("format", "deep") or "deep")
        for _, r in tasks.iterrows()
    }
    score_lookup: dict[tuple[str, str], float] = {}
    if not profiles.empty:
        for _, pr in profiles.iterrows():
            sid = str(pr["student"])
            for col in profiles.columns:
                if col.startswith("score_") and pd.notna(pr[col]):
                    dom = col.replace("score_", "", 1)
                    score_lookup[(sid, dom)] = float(pr[col])

    df = attempts.copy()
    is_lc = df["low_confidence"].fillna(0).astype(int) == 1
    if "is_low_confidence" in df.columns:
        is_lc = is_lc | (df["is_low_confidence"].fillna(0).astype(int) == 1)
    is_deep = df.apply(
        lambda r: (
            str(r.get("format") or format_map.get((r["task_id"], int(r["task_version"])), "deep")) == "deep"
            and step_map.get((r["task_id"], int(r["task_version"])), 4) > 1
        ),
        axis=1,
    )
    df = df[(df["status"] != "in_progress") & (~is_lc) & is_deep].copy()

    rows: list[dict[str, Any]] = []
    for sid, grp in df.groupby("student"):
        sid_str = str(sid)
        n_att = len(grp)
        gaps: list[float] = []
        persist_secs: list[float] = []
        total_hints = 0.0
        total_steps = 0.0
        n_soft = int(grp["soft_disconfirmation"].sum())
        would_try_vals: list[float] = []
        tol_vals: list[float] = []

        for _, a in grp.iterrows():
            n_steps = step_map.get((a["task_id"], int(a["task_version"])), 4)
            steps_seen = int(a["dropoff_step"]) if pd.notna(a.get("dropoff_step")) else n_steps
            steps_seen = max(1, min(n_steps, steps_seen))
            total_steps += steps_seen

            hints = a.get("hint_clicks_per_step") or []
            total_hints += float(sum(float(h) for h in hints[:steps_seen])) if hints else 0.0

            wait_ms = a.get("hint_time_to_click_ms") or []
            valid_waits = [float(w) / 1000.0 for w in wait_ms if w is not None and pd.notna(w) and float(w) >= 0]
            if valid_waits:
                persist_secs.extend(valid_waits)
            else:
                durs = a.get("step_durations_ms") or []
                pos_durs = [float(d) / 1000.0 for d in durs[:steps_seen] if isinstance(d, (int, float)) and d > 0]
                if pos_durs:
                    # Fallback persistence proxy for students who solved without needing hints
                    persist_secs.append(float(np.median(pos_durs)))

            if pd.notna(a.get("friction_tolerance")):
                tol = float(a["friction_tolerance"])
                tol_vals.append(tol)
                z_tol = (tol - 3.0) / 1.15
                prior_score = score_lookup.get((sid_str, str(a.get("domain", ""))), 50.0)
                z_prior = (prior_score - 50.0) / 28.0
                gaps.append(z_prior - z_tol)

            if pd.notna(a.get("would_try_again")):
                would_try_vals.append(float(a["would_try_again"]))

        mean_gap = float(np.mean(gaps)) if gaps else 0.0
        persistence_idx = float(np.log1p(np.mean(persist_secs))) if persist_secs else 0.0
        hint_rate = float(total_hints / max(1.0, total_steps))
        abandon_rate = float(n_soft / max(1, n_att))

        rows.append(
            {
                "student": sid_str,
                "n_attempts": n_att,
                "mean_expectation_gap": mean_gap,
                "persistence_index": persistence_idx,
                "hint_dependency_rate": hint_rate,
                "intentional_abandonment_rate": abandon_rate,
                # Mixed binary indicators for auxiliary Latent Class Analysis (LCA)
                "ind_high_gap": int(mean_gap > 0.35),
                "ind_high_persistence": int(persistence_idx > np.log1p(22.0)),
                "ind_hint_used": int(hint_rate >= 0.25),
                "ind_soft_disconf": int(abandon_rate > 0.0),
                "ind_would_try": int(np.mean(would_try_vals) >= 0.5) if would_try_vals else 0,
            }
        )
    return pd.DataFrame(rows)


def _fit_bernoulli_lca(X_bin: np.ndarray, n_classes: int, max_iter: int = 80, seed: int = 42) -> np.ndarray:
    """Lightweight EM Latent Class Analysis (LCA) for binary/discretized behavioral indicators."""
    rng = np.random.default_rng(seed)
    n, d = X_bin.shape
    pi = np.full(n_classes, 1.0 / n_classes)
    theta = np.clip(rng.uniform(0.25, 0.75, size=(n_classes, d)), 1e-3, 1 - 1e-3)

    for _ in range(max_iter):
        # E-step in log space
        log_resp = np.zeros((n, n_classes))
        for k in range(n_classes):
            log_p = X_bin * np.log(theta[k]) + (1.0 - X_bin) * np.log(1.0 - theta[k])
            log_resp[:, k] = np.log(pi[k] + 1e-12) + np.sum(log_p, axis=1)
        log_resp -= np.max(log_resp, axis=1, keepdims=True)
        resp = np.exp(log_resp)
        resp /= np.sum(resp, axis=1, keepdims=True)

        # M-step with Laplace smoothing to avoid degenerate probabilities
        nk = np.sum(resp, axis=0)
        pi = (nk + 0.5) / (n + 0.5 * n_classes)
        theta = np.clip((resp.T @ X_bin + 0.5) / (nk[:, None] + 1.0), 1e-3, 1.0 - 1e-3)

    return np.argmax(resp, axis=1)


def run_behavioral_clustering(
    attempts: pd.DataFrame,
    profiles: pd.DataFrame,
    tasks: pd.DataFrame,
    k_range: tuple[int, int] = (2, 7),
    n_bootstraps: int = 200,
    seed: int = 42,
) -> ClusteringSummary:
    """Run GMM with BIC model selection, LCA concordance check, and Bootstrap ARI stability."""
    feat_df = extract_dense_behavioral_features(attempts, profiles, tasks)
    n_students = len(feat_df)
    if n_students < 15:
        raise ValueError(f"Need at least 15 students with valid Work Samples for clustering (got {n_students}).")

    scaler = StandardScaler()
    X_std = scaler.fit_transform(feat_df[FEATURE_COLS].values.astype(float))

    # Small-sample anti-overfitting guard for pilot scale (N < 150)
    small_sample_mode = n_students < 150
    cov_type = "diag" if small_sample_mode else "full"
    k_lo, k_hi = k_range
    if small_sample_mode:
        k_hi = min(k_hi, 3)
    k_hi = min(k_hi, max(k_lo, n_students // 5))
    bic_rows: list[dict[str, Any]] = []
    models: dict[int, GaussianMixture] = {}
    for k in range(k_lo, k_hi + 1):
        gm = GaussianMixture(
            n_components=k,
            covariance_type=cov_type,
            reg_covar=1e-4,
            n_init=10,
            random_state=seed,
        )
        gm.fit(X_std)
        models[k] = gm
        bic_rows.append(
            {
                "k": k,
                "bic": float(gm.bic(X_std)),
                "aic": float(gm.aic(X_std)),
                "log_lik": float(gm.score(X_std) * n_students),
            }
        )
    bic_table = pd.DataFrame(bic_rows)
    optimal_k = int(bic_table.loc[bic_table["bic"].idxmin(), "k"])
    best_gmm = models[optimal_k]
    labels_full = best_gmm.predict(X_std)
    feat_df = feat_df.copy()
    feat_df["cluster"] = labels_full

    cluster_profiles = (
        feat_df.groupby("cluster", as_index=False)[FEATURE_COLS + ["n_attempts"]]
        .mean()
        .merge(feat_df.groupby("cluster").size().rename("n_students"), on="cluster")
    )

    # Auxiliary mixed-feature Bernoulli LCA concordance check
    lca_cols = ["ind_high_gap", "ind_high_persistence", "ind_hint_used", "ind_soft_disconf", "ind_would_try"]
    lca_labels = _fit_bernoulli_lca(feat_df[lca_cols].values.astype(float), n_classes=optimal_k, seed=seed)
    gmm_vs_lca_ari = float(adjusted_rand_score(labels_full, lca_labels))

    # Mandatory Bootstrap Resampling Stability Validation (ARI on co-sampled indices)
    rng = np.random.default_rng(seed)
    ari_scores: list[float] = []
    for b in range(n_bootstraps):
        idx = rng.integers(0, n_students, size=n_students)
        unique_idx = np.unique(idx)
        X_boot = X_std[idx]
        try:
            gm_b = GaussianMixture(
                n_components=optimal_k,
                covariance_type=cov_type,
                reg_covar=1e-4,
                n_init=3,
                random_state=seed + b + 1,
            )
            gm_b.fit(X_boot)
            pred_unique = gm_b.predict(X_std[unique_idx])
            ari_scores.append(float(adjusted_rand_score(labels_full[unique_idx], pred_unique)))
        except Exception:
            continue

    ari_arr = np.array(ari_scores, dtype=float) if ari_scores else np.array([0.0])
    return ClusteringSummary(
        features=feat_df,
        bic_table=bic_table,
        optimal_k=optimal_k,
        cluster_profiles=cluster_profiles,
        bootstrap_ari=ari_arr,
        ari_mean=float(np.mean(ari_arr)),
        ari_median=float(np.median(ari_arr)),
        ari_ci_lo=float(np.percentile(ari_arr, 2.5)),
        ari_ci_hi=float(np.percentile(ari_arr, 97.5)),
        gmm_vs_lca_ari=gmm_vs_lca_ari,
        n_students=n_students,
        small_sample_mode=small_sample_mode,
        covariance_type=cov_type,
    )
