import sqlite3
from pathlib import Path

DB_PATH = Path("backend/models/refund_history.db")

CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS predictions_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prediction_id TEXT,
    timestamp_utc TEXT,
    model_version TEXT,
    fraud_probability REAL,
    fraud_prediction INTEGER,
    decision_threshold REAL,
    risk_level TEXT,
    recommended_actions TEXT,

    -- SHAP top reasons as JSON string
    top_reasons_json TEXT,

    total_orders INTEGER,
    refund_count INTEGER,
    refund_rate REAL,
    refunds_last_30_days INTEGER,
    refund_time_gap REAL,
    account_age_days INTEGER,
    delivery_delay_days INTEGER,
    order_value REAL,
    refund_amount_ratio REAL,
    repeated_reason_flag INTEGER,
    prior_fraud_flag INTEGER,
    high_risk_return_reason_flag INTEGER,
    sentiment_score REAL
);
"""

INSERT_SQL = """
INSERT INTO predictions_log (
    prediction_id, timestamp_utc, model_version,
    fraud_probability, fraud_prediction, decision_threshold,
    risk_level, recommended_actions, top_reasons_json,
    total_orders, refund_count, refund_rate, refunds_last_30_days,
    refund_time_gap, account_age_days, delivery_delay_days,
    order_value, refund_amount_ratio, repeated_reason_flag,
    prior_fraud_flag, high_risk_return_reason_flag, sentiment_score
) VALUES (
    :prediction_id, :timestamp_utc, :model_version,
    :fraud_probability, :fraud_prediction, :decision_threshold,
    :risk_level, :recommended_actions, :top_reasons_json,
    :total_orders, :refund_count, :refund_rate, :refunds_last_30_days,
    :refund_time_gap, :account_age_days, :delivery_delay_days,
    :order_value, :refund_amount_ratio, :repeated_reason_flag,
    :prior_fraud_flag, :high_risk_return_reason_flag, :sentiment_score
);
"""


def init_db():
    """
    Creates DB/table if not present.
    Also performs a safe one-time migration if DB exists but column is missing.
    """
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(CREATE_TABLE_SQL)
        conn.commit()

        # Safe migration: add column if DB created before we introduced it
        try:
            conn.execute("ALTER TABLE predictions_log ADD COLUMN top_reasons_json TEXT;")
            conn.commit()
        except sqlite3.OperationalError:
            # Column already exists
            pass


def log_prediction(row: dict):
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(INSERT_SQL, row)
        conn.commit()


def fetch_last_predictions(limit: int = 20):
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT * FROM predictions_log ORDER BY id DESC LIMIT ?",
            (limit,)
        ).fetchall()
    return [dict(r) for r in rows]