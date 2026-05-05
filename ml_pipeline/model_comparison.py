import json
import numpy as np
import pandas as pd
from pathlib import Path

from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score, average_precision_score

from xgboost import XGBClassifier

DATA_PATH = Path("backend/data/refund_data.csv")
SCHEMA_PATH = Path("ml_pipeline/feature_schema.json")

RANDOM_STATE = 42
N_SPLITS = 5

# ----------------------------
# Load data
# ----------------------------
df = pd.read_csv(DATA_PATH)
with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
    FEATURES = json.load(f)

X = df[FEATURES]
y = df["fraud_label"].astype(int)

# Keep a final 20% holdout test split (not used in CV)
X_trainval, X_test, y_trainval, y_test = train_test_split(
    X, y, test_size=0.20, random_state=RANDOM_STATE, stratify=y
)

skf = StratifiedKFold(n_splits=N_SPLITS, shuffle=True, random_state=RANDOM_STATE)

def eval_model_cv(model_name, make_model_fn):
    roc_scores, pr_scores = [], []
    for fold, (tr_idx, va_idx) in enumerate(skf.split(X_trainval, y_trainval), start=1):
        X_tr, X_va = X_trainval.iloc[tr_idx], X_trainval.iloc[va_idx]
        y_tr, y_va = y_trainval.iloc[tr_idx], y_trainval.iloc[va_idx]

        model = make_model_fn(y_tr)
        model.fit(X_tr, y_tr)

        # probability for class 1
        y_va_prob = model.predict_proba(X_va)[:, 1]

        roc = roc_auc_score(y_va, y_va_prob)
        pr = average_precision_score(y_va, y_va_prob)

        roc_scores.append(roc)
        pr_scores.append(pr)

        print(f"{model_name} | Fold {fold}: ROC-AUC={roc:.4f}, PR-AUC={pr:.4f}")

    return {
        "model": model_name,
        "roc_mean": float(np.mean(roc_scores)),
        "roc_std": float(np.std(roc_scores)),
        "pr_mean": float(np.mean(pr_scores)),
        "pr_std": float(np.std(pr_scores)),
    }

results = []

# ----------------------------
# 1) Logistic Regression baseline (scaled)
# ----------------------------
def make_logreg(_y_tr):
    return Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(
            max_iter=2000,
            class_weight="balanced",
            solver="lbfgs",
            random_state=RANDOM_STATE
        ))
    ])

results.append(eval_model_cv("LogisticRegression", make_logreg))

# ----------------------------
# 2) Random Forest baseline
# ----------------------------
def make_rf(_y_tr):
    return RandomForestClassifier(
        n_estimators=400,
        max_depth=None,
        min_samples_split=10,
        min_samples_leaf=5,
        class_weight="balanced",
        random_state=RANDOM_STATE,
        n_jobs=-1
    )

results.append(eval_model_cv("RandomForest", make_rf))

# ----------------------------
# 3) XGBoost (your main model)
# ----------------------------
def make_xgb(y_tr):
    neg = int((y_tr == 0).sum())
    pos = int((y_tr == 1).sum())
    spw = neg / pos

    return XGBClassifier(
        n_estimators=3000,
        learning_rate=0.03,
        max_depth=6,
        subsample=0.85,
        colsample_bytree=0.85,
        min_child_weight=3,
        reg_lambda=1.0,
        gamma=0.0,
        scale_pos_weight=spw,
        objective="binary:logistic",
        eval_metric="auc",
        tree_method="hist",
        random_state=RANDOM_STATE
    )

results.append(eval_model_cv("XGBoost", make_xgb))

# ----------------------------
# Print summary table
# ----------------------------
print("\n===== BASELINE COMPARISON (5-FOLD CV on Train+Val) =====")
results_sorted = sorted(results, key=lambda r: r["roc_mean"], reverse=True)

for r in results_sorted:
    print(
        f"{r['model']:<18} "
        f"ROC-AUC: {r['roc_mean']:.4f} ± {r['roc_std']:.4f} | "
        f"PR-AUC: {r['pr_mean']:.4f} ± {r['pr_std']:.4f}"
    )

print("\nHoldout Test Fraud Rate:", round(float(y_test.mean()), 4))