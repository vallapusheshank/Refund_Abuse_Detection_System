import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.metrics import (
    roc_auc_score,
    average_precision_score,
    precision_recall_curve,
    classification_report,
    confusion_matrix
)

MODEL_PATH = Path("backend/models/xgboost_model.pkl")
X_TEST_PATH = Path("backend/models/X_test.csv")
Y_TEST_PATH = Path("backend/models/y_test.csv")

model = joblib.load(MODEL_PATH)
X_test = pd.read_csv(X_TEST_PATH)
y_test = pd.read_csv(Y_TEST_PATH)["fraud_label"].astype(int)

y_prob = model.predict_proba(X_test)[:, 1]

roc = roc_auc_score(y_test, y_prob)
pr_auc = average_precision_score(y_test, y_prob)

precision, recall, thresholds = precision_recall_curve(y_test, y_prob)
f1 = (2 * precision * recall) / (precision + recall + 1e-12)
best_idx = int(np.argmax(f1))
best_thr = float(thresholds[best_idx]) if best_idx < len(thresholds) else 0.5

y_pred = (y_prob >= best_thr).astype(int)

print("\n===== MODEL PERFORMANCE =====")
print(f"ROC-AUC  : {roc:.4f}")
print(f"PR-AUC   : {pr_auc:.4f}")
print(f"Best F1 threshold: {best_thr:.4f}")
print(f"Best F1 : {f1[best_idx]:.4f}")
print(f"Precision@best: {precision[best_idx]:.4f}")
print(f"Recall@best   : {recall[best_idx]:.4f}")

print("\nConfusion Matrix:")
print(confusion_matrix(y_test, y_pred))

print("\nClassification Report (Best-F1 threshold):")
print(classification_report(y_test, y_pred))

print("\nProbability Diagnostics:")
print(f"Min: {y_prob.min():.4f}  Max: {y_prob.max():.4f}  Mean: {y_prob.mean():.4f}")