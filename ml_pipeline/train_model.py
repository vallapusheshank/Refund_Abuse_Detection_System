import json
import joblib
import pandas as pd
from pathlib import Path
from xgboost import XGBClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, roc_auc_score

DATA_PATH = Path("backend/data/refund_data.csv")
MODEL_PATH = Path("backend/models/xgboost_model.pkl")
X_TEST_PATH = Path("backend/models/X_test.csv")
Y_TEST_PATH = Path("backend/models/y_test.csv")
SCHEMA_PATH = Path("ml_pipeline/feature_schema.json")

df = pd.read_csv(DATA_PATH)

with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
    FEATURE_ORDER = json.load(f)

X = df[FEATURE_ORDER]
y = df["fraud_label"].astype(int)

# Train/Val/Test = 70/10/20
X_train, X_temp, y_train, y_temp = train_test_split(
    X, y, test_size=0.30, random_state=42, stratify=y
)
X_val, X_test, y_val, y_test = train_test_split(
    X_temp, y_temp, test_size=0.6667, random_state=42, stratify=y_temp
)

neg = int((y_train == 0).sum())
pos = int((y_train == 1).sum())
scale_pos_weight = neg / pos  # ✅ correct

# ✅ IMPORTANT: do NOT use use_label_encoder anywhere
model = XGBClassifier(
    n_estimators=3000,
    learning_rate=0.03,
    max_depth=6,
    subsample=0.85,
    colsample_bytree=0.85,
    min_child_weight=3,
    reg_lambda=1.0,
    gamma=0.0,
    scale_pos_weight=scale_pos_weight,
    objective="binary:logistic",
    eval_metric="auc",
    tree_method="hist",
    early_stopping_rounds=100,
    random_state=42
)

model.fit(X_train, y_train, eval_set=[(X_val, y_val)], verbose=False)

y_prob = model.predict_proba(X_test)[:, 1]
roc = roc_auc_score(y_test, y_prob)

print("\nClassification Report (threshold=0.5):")
print(classification_report(y_test, (y_prob >= 0.5).astype(int)))
print("ROC-AUC:", round(float(roc), 4))

MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
joblib.dump(model, MODEL_PATH)

X_test.to_csv(X_TEST_PATH, index=False)
pd.DataFrame({"fraud_label": y_test}).to_csv(Y_TEST_PATH, index=False)

print("\nSaved:", MODEL_PATH)
print("Saved:", X_TEST_PATH)
print("Saved:", Y_TEST_PATH)
print("Model training complete.")