from fastapi import APIRouter
from backend.app.database import save_prediction

from backend.app.domain.schemas import RefundRequest
from backend.app.domain.decision_logic import RiskDecisionPolicy
from backend.app.services.model_service import RefundRiskModelService
from backend.app.services.explanation_service import RefundRiskExplanationService

router = APIRouter(prefix="/refunds", tags=["Refund Risk Assessment"])

# ---- Feature order must EXACTLY match training schema ----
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

# ---- Initialize services once (module-level singletons) ----
decision_policy = RiskDecisionPolicy(high_threshold=0.85, medium_threshold=0.40)
model_service = RefundRiskModelService(feature_order=FEATURE_ORDER)
explanation_service = RefundRiskExplanationService(feature_order=FEATURE_ORDER)


@router.post("/predict")
def assess_refund_risk(request: RefundRequest):
    """
    Assess refund abuse risk using ML + SHAP explainability.
    """

    # Convert validated request into feature dictionary
    feature_dict = request.dict()

    # 1️⃣ ML inference
    probability = model_service.predict_probability(feature_dict)

    # 2️⃣ Business decision
    decision = decision_policy.evaluate(probability)

    # 3️⃣ Explainability
    explanation = explanation_service.explain(feature_dict)

    # 4️⃣ Save prediction to database
    save_prediction(decision.probability, decision.label)

    # 5️⃣ Return structured response
    return {
        "fraud_probability": round(decision.probability, 4),
        "risk_level": decision.label,
        "risk_score": round(decision.probability * 100, 2),
        "recommended_action": decision.action,
        "explanation": explanation,
    }