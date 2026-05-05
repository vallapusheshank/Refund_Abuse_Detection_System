import sqlite3
from datetime import datetime

DB_PATH = "backend/models/refund_history.db"


def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        fraud_probability REAL,
        risk_level TEXT,
        timestamp TEXT
    )
    """)

    conn.commit()
    conn.close()


def save_prediction(probability, risk_level):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
    INSERT INTO predictions (fraud_probability, risk_level, timestamp)
    VALUES (?, ?, ?)
    """, (probability, risk_level, datetime.now().isoformat()))

    conn.commit()
    conn.close()


def get_summary():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM predictions")
    total = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM predictions WHERE risk_level='Suspicious'")
    suspicious = cursor.fetchone()[0]

    cursor.execute("SELECT AVG(fraud_probability) FROM predictions")
    avg_prob = cursor.fetchone()[0]

    conn.close()

    return {
        "total_predictions": total,
        "suspicious_count": suspicious,
        "average_probability": round(avg_prob, 4) if avg_prob else 0
    }