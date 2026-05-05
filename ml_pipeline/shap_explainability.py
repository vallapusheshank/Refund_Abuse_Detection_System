import joblib
import shap
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from pathlib import Path

# ----------------------------
# Paths
# ----------------------------
MODEL_PATH = Path("backend/models/xgboost_model.pkl")
DATA_PATH = Path("backend/data/refund_data.csv")
SCHEMA_PATH = Path("ml_pipeline/feature_schema.json")
OUTPUT_DIR = Path("backend/shap_outputs")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# ----------------------------
# Load model
# ----------------------------
model = joblib.load(MODEL_PATH)

# ----------------------------
# Load dataset
# ----------------------------
df = pd.read_csv(DATA_PATH)

import json
with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
    FEATURES = json.load(f)

X = df[FEATURES]

# To make SHAP faster, sample subset
X_sample = X.sample(n=5000, random_state=42)

print("Computing SHAP values...")

# ----------------------------
# SHAP Explainer
# ----------------------------
explainer = shap.TreeExplainer(model)
shap_values = explainer.shap_values(X_sample)

# ----------------------------
# 1) Global Feature Importance (Bar Plot)
# ----------------------------
plt.figure()
shap.summary_plot(shap_values, X_sample, plot_type="bar", show=False)
plt.tight_layout()
plt.savefig(OUTPUT_DIR / "shap_feature_importance_bar.png")
plt.close()

# ----------------------------
# 2) SHAP Summary Plot (Impact Distribution)
# ----------------------------
plt.figure()
shap.summary_plot(shap_values, X_sample, show=False)
plt.tight_layout()
plt.savefig(OUTPUT_DIR / "shap_summary_plot.png")
plt.close()

# ----------------------------
# 3) Mean Absolute SHAP Values Table
# ----------------------------
mean_abs_shap = np.abs(shap_values).mean(axis=0)
feature_importance = pd.DataFrame({
    "feature": FEATURES,
    "mean_abs_shap": mean_abs_shap
}).sort_values(by="mean_abs_shap", ascending=False)

feature_importance.to_csv(OUTPUT_DIR / "shap_feature_importance.csv", index=False)

print("\nTop 10 Most Important Features:")
print(feature_importance.head(10))

print("\nSHAP outputs saved to:", OUTPUT_DIR)