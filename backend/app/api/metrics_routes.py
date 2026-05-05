from fastapi import APIRouter
import pandas as pd
from sklearn.metrics import classification_report, roc_auc_score

from backend.app.database import get_summary
from backend.app.services.model_service import RefundRiskModelService

router = APIRouter(prefix="/metrics", tags=["Model Evaluation"])

# ---- Feature order must match training ----
FEATURE_ORDER = [
    "total_orders",
    "refund_rate",
    "refund_time_gap",
    "account_age_days",
    "delivery_delay_days",
    "order_value",
    "repeated_reason_flag",
    "high_risk_return_reason_flag",
]

# ---- Initialize model service once ----
model_service = RefundRiskModelService(feature_order=FEATURE_ORDER)


# 🔹 1️⃣ Analytics Summary Endpoint
@router.get("/analytics/summary")
def analytics_summary():
    return get_summary()


# 🔹 2️⃣ Model Evaluation Endpoint
@router.get("/evaluation")
def evaluate_model():
    X_test = pd.read_csv("backend/models/X_test.csv")
    y_test = pd.read_csv("backend/models/y_test.csv").values.ravel()

    # Use model properly via service methods
    y_pred = model_service.predict_labels(X_test)
    y_prob = model_service.predict_probabilities(X_test)

    return {
        "roc_auc": float(roc_auc_score(y_test, y_prob)),
        "classification_report": classification_report(
            y_test, y_pred, output_dict=True
        )
    }