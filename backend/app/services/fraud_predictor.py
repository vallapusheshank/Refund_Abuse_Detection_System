import json
import joblib
import pandas as pd
from pathlib import Path
from datetime import datetime
import uuid

from backend.app.services.shap_explainer import build_explainer, top_shap_reasons

MODEL_PATH = Path("backend/models/xgboost_model.pkl")
SCHEMA_PATH = Path("ml_pipeline/feature_schema.json")

MODEL_VERSION = "xgboost_v1.0"

model = joblib.load(MODEL_PATH)
explainer = build_explainer(model)

with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
    FEATURE_ORDER = json.load(f)

DEFAULT_THRESHOLD = 0.6765

HIGH_RISK_REASONS = {
    "item_not_received",
    "empty_box",
    "wrong_item",
    "damaged_item",
    "fake_product",
    "missing_parts"
}

NEGATIVE_WORDS = {
    "angry", "fraud", "worst", "bad", "refund", "complaint",
    "broken", "fake", "missing", "damaged", "cheated", "late"
}


def simple_sentiment_score(text: str) -> float:
    if not text or not text.strip():
        return 0.0

    text = text.lower()
    hits = sum(1 for word in NEGATIVE_WORDS if word in text)

    if hits >= 4:
        return -0.8
    if hits >= 2:
        return -0.5
    if hits == 1:
        return -0.2
    return 0.2


def build_features_from_case(case_data: dict) -> dict:
    total_orders = max(int(case_data.get("total_orders", 0)), 1)
    refund_count = max(int(case_data.get("previous_refund_count", 0)), 0)
    refunds_last_30_days = max(int(case_data.get("refunds_last_30_days", 0)), 0)

    order_value = float(case_data.get("order_value", 0))
    refund_requested_amount = float(case_data.get("refund_requested_amount", 0))

    refund_reason = str(case_data.get("refund_reason", "")).strip().lower()
    repeated_reason_count = int(case_data.get("repeated_reason_count", 0))
    refund_time_gap = float(case_data.get("refund_time_gap_days", 0))
    account_age_days = int(case_data.get("account_age_days", 0))
    delivery_delay_days = int(case_data.get("delivery_delay_days", 0))
    prior_fraud_flag = int(case_data.get("prior_fraud_flag", 0))
    customer_message = str(case_data.get("customer_message", "")).strip()

    refund_rate = refund_count / max(total_orders, 1)
    refund_amount_ratio = refund_requested_amount / max(order_value, 1)

    repeated_reason_flag = 1 if repeated_reason_count > 0 else 0
    high_risk_return_reason_flag = 1 if refund_reason in HIGH_RISK_REASONS else 0
    sentiment_score = simple_sentiment_score(customer_message)

    features = {
        "total_orders": total_orders,
        "refund_count": refund_count,
        "refund_rate": round(refund_rate, 4),
        "refunds_last_30_days": refunds_last_30_days,
        "refund_time_gap": refund_time_gap,
        "account_age_days": account_age_days,
        "delivery_delay_days": delivery_delay_days,
        "order_value": order_value,
        "refund_amount_ratio": round(refund_amount_ratio, 4),
        "repeated_reason_flag": repeated_reason_flag,
        "prior_fraud_flag": prior_fraud_flag,
        "high_risk_return_reason_flag": high_risk_return_reason_flag,
        "sentiment_score": sentiment_score
    }

    return features


def predict_from_features(feature_data: dict, threshold: float = DEFAULT_THRESHOLD) -> dict:
    pred_id = str(uuid.uuid4())
    ts = datetime.utcnow().isoformat()

    df = pd.DataFrame([feature_data])[FEATURE_ORDER]

    fraud_prob = float(model.predict_proba(df)[0][1])
    fraud_flag = int(fraud_prob >= threshold)

    if fraud_prob >= 0.85:
        risk_level = "HIGH"
        recommended_actions = [
            "Hold the refund for manual investigation",
            "Request additional customer verification",
            "Check device/IP consistency and account history",
            "Flag account for enhanced monitoring"
        ]
        action = "BLOCK / INVESTIGATE"
    elif fraud_prob >= 0.60:
        risk_level = "MEDIUM"
        recommended_actions = [
            "Send refund to manual review queue",
            "Request supporting evidence",
            "Delay refund until return inspection"
        ]
        action = "MANUAL REVIEW"
    else:
        risk_level = "LOW"
        recommended_actions = [
            "Auto-approve refund",
            "Process refund normally",
            "Continue routine monitoring"
        ]
        action = "APPROVE"

    shap_reasons = top_shap_reasons(
        explainer=explainer,
        df_row=df,
        feature_order=FEATURE_ORDER,
        top_k=3
    )

    return {
        "prediction_id": pred_id,
        "timestamp_utc": ts,
        "model_version": MODEL_VERSION,
        "fraud_probability": round(fraud_prob, 4),
        "fraud_prediction": fraud_flag,
        "decision_threshold": float(threshold),
        "risk_level": risk_level,
        "recommended_actions": recommended_actions,
        "top_reasons": shap_reasons,
        "probability": round(fraud_prob, 4),
        "action": action,
        "derived_features": feature_data
    }


def predict_fraud(case_data: dict, threshold: float = DEFAULT_THRESHOLD) -> dict:
    features = build_features_from_case(case_data)
    return predict_from_features(features, threshold=threshold)