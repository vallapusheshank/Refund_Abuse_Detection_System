import sqlite3
from pathlib import Path

DB_PATH = Path("backend/models/refund_history.db")


def get_metrics():
    """
    Returns monitoring statistics from prediction history.
    """

    if not DB_PATH.exists():
        return {
            "total_predictions": 0,
            "high_risk_pct": 0,
            "medium_risk_pct": 0,
            "low_risk_pct": 0,
            "avg_fraud_probability": 0,
            "last_prediction_timestamp": None
        }

    with sqlite3.connect(DB_PATH) as conn:
        cursor = conn.cursor()

        # Total predictions
        cursor.execute("SELECT COUNT(*) FROM predictions_log")
        total = cursor.fetchone()[0]

        if total == 0:
            return {
                "total_predictions": 0,
                "high_risk_pct": 0,
                "medium_risk_pct": 0,
                "low_risk_pct": 0,
                "avg_fraud_probability": 0,
                "last_prediction_timestamp": None
            }

        # Aggregate metrics
        cursor.execute("""
            SELECT 
                SUM(CASE WHEN risk_level='HIGH' THEN 1 ELSE 0 END),
                SUM(CASE WHEN risk_level='MEDIUM' THEN 1 ELSE 0 END),
                SUM(CASE WHEN risk_level='LOW' THEN 1 ELSE 0 END),
                AVG(fraud_probability),
                MAX(timestamp_utc)
            FROM predictions_log
        """)

        high, medium, low, avg_prob, last_ts = cursor.fetchone()

        return {
            "total_predictions": total,
            "high_risk_pct": round((high / total) * 100, 2),
            "medium_risk_pct": round((medium / total) * 100, 2),
            "low_risk_pct": round((low / total) * 100, 2),
            "avg_fraud_probability": round(avg_prob, 4),
            "last_prediction_timestamp": last_ts
        }