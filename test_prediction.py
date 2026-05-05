from backend.app.services.fraud_predictor import predict_fraud

sample_input = {
    "total_orders": 25,
    "refund_count": 8,
    "refund_rate": 0.32,
    "refunds_last_30_days": 6,
    "refund_time_gap": 2.1,
    "account_age_days": 120,
    "delivery_delay_days": 1,
    "order_value": 3500,
    "refund_amount_ratio": 0.40,
    "repeated_reason_flag": 1,
    "prior_fraud_flag": 1,
    "high_risk_return_reason_flag": 1,
    "sentiment_score": -0.6
}

result = predict_fraud(sample_input)
print(result)