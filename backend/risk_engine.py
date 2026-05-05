def generate_risk_decision(probability: float) -> dict:
    """
    Converts fraud probability into risk score,
    risk level, and recommended action.
    """

    risk_score = round(probability * 100, 2)

    if probability < 0.40:
        risk_level = "Low"
        action = "Auto Approve Refund"

    elif probability < 0.75:
        risk_level = "Medium"
        action = "Send for Manual Review"

    else:
        risk_level = "High"
        action = "Reject or Escalate for Investigation"

    return {
        "risk_score": risk_score,
        "risk_level": risk_level,
        "recommended_action": action
    }