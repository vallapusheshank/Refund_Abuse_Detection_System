import json
import numpy as np
import pandas as pd
from pathlib import Path
from xgboost import XGBClassifier
from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.metrics import roc_auc_score, average_precision_score

DATA_PATH = Path("backend/data/refund_data.csv")
SCHEMA_PATH = Path("ml_pipeline/feature_schema.json")

RANDOM_STATE = 42
N_SPLITS = 5

df = pd.read_csv(DATA_PATH)
with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
    FEATURES = json.load(f)

X = df[FEATURES]
y = df["fraud_label"].astype(int)

# Keep final holdout test set (20%)
X_trainval, X_test, y_trainval, y_test = train_test_split(
    X, y, test_size=0.20, random_state=RANDOM_STATE, stratify=y
)

skf = StratifiedKFold(n_splits=N_SPLITS, shuffle=True, random_state=RANDOM_STATE)

roc_scores = []
pr_scores = []

for fold, (tr_idx, va_idx) in enumerate(skf.split(X_trainval, y_trainval), start=1):
    X_tr, X_va = X_trainval.iloc[tr_idx], X_trainval.iloc[va_idx]
    y_tr, y_va = y_trainval.iloc[tr_idx], y_trainval.iloc[va_idx]

    neg = int((y_tr == 0).sum())
    pos = int((y_tr == 1).sum())
    spw = neg / pos

    model = XGBClassifier(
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
        early_stopping_rounds=100,
        random_state=RANDOM_STATE
    )

    model.fit(X_tr, y_tr, eval_set=[(X_va, y_va)], verbose=False)

    y_va_prob = model.predict_proba(X_va)[:, 1]
    roc = roc_auc_score(y_va, y_va_prob)
    pr = average_precision_score(y_va, y_va_prob)

    roc_scores.append(roc)
    pr_scores.append(pr)

    print(f"Fold {fold}: ROC-AUC={roc:.4f}, PR-AUC={pr:.4f}")

print("\n===== CROSS-VALIDATION SUMMARY (Train+Val) =====")
print(f"ROC-AUC: mean={np.mean(roc_scores):.4f}, std={np.std(roc_scores):.4f}")
print(f"PR-AUC : mean={np.mean(pr_scores):.4f}, std={np.std(pr_scores):.4f}")

# Optional: show your final holdout test distribution
print("\nHoldout Test Fraud Rate:", round(float(y_test.mean()), 4))