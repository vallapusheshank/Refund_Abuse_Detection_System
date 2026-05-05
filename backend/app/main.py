from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
from pathlib import Path
import sqlite3
import json

from backend.app.services.fraud_predictor import predict_fraud
from backend.app.auth import router as auth_router, get_current_admin, init_auth_db
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="Refund Abuse Detection API",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://refund-abuse-project.vercel.app",
    ],
    allow_origin_regex=r"https://refund-abuse-project.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = Path("backend/data/predictions.db")
DB_PATH.parent.mkdir(parents=True, exist_ok=True)


def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
    CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prediction_id TEXT,
        timestamp_utc TEXT,
        model_version TEXT,
        fraud_probability REAL,
        fraud_prediction INTEGER,
        decision_threshold REAL,
        risk_level TEXT,
        recommended_actions TEXT,

        customer_id TEXT,
        order_id TEXT,
        order_value REAL,
        refund_requested_amount REAL,
        refund_reason TEXT,
        repeated_reason_count INTEGER,
        previous_refund_count INTEGER,
        total_orders INTEGER,
        refunds_last_30_days INTEGER,
        refund_time_gap_days REAL,
        account_age_days INTEGER,
        delivery_delay_days INTEGER,
        prior_fraud_flag INTEGER,
        customer_message TEXT,

        top_reasons_json TEXT,
        derived_features_json TEXT,

        admin_status TEXT DEFAULT 'pending',
        admin_note TEXT DEFAULT '',
        admin_updated_utc TEXT DEFAULT ''
    )
    """)

    conn.commit()
    conn.close()


init_db()


class CasePredictionRequest(BaseModel):
    customer_id: str
    order_id: str
    total_orders: int
    previous_refund_count: int
    refunds_last_30_days: int
    order_value: float
    refund_requested_amount: float
    refund_reason: str
    repeated_reason_count: int = 0
    refund_time_gap_days: float
    account_age_days: int
    delivery_delay_days: int
    prior_fraud_flag: int
    customer_message: str = ""


class DecisionRequest(BaseModel):
    status: str
    note: str = ""


@app.on_event("startup")
def startup_event():
    init_auth_db()


@app.get("/")
def root():
    return {"status": "ok", "message": "Refund Abuse Detection API running"}


@app.get("/health")
def health():
    model_exists = Path("backend/models/xgboost_model.pkl").exists()
    db_exists = Path("backend/data/predictions.db").exists()
    auth_db_exists = Path("backend/data/auth.db").exists()

    return {
        "status": "ok",
        "api": "running",
        "model_loaded": model_exists,
        "database_ready": db_exists,
        "auth_database_ready": auth_db_exists
    }


app.include_router(auth_router)


@app.post("/predict")
def predict(body: CasePredictionRequest, admin=Depends(get_current_admin)):
    case_data = body.model_dump()
    result = predict_fraud(case_data)

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
    INSERT INTO predictions (
        prediction_id, timestamp_utc, model_version, fraud_probability, fraud_prediction,
        decision_threshold, risk_level, recommended_actions,
        customer_id, order_id, order_value, refund_requested_amount, refund_reason,
        repeated_reason_count, previous_refund_count, total_orders, refunds_last_30_days,
        refund_time_gap_days, account_age_days, delivery_delay_days, prior_fraud_flag,
        customer_message, top_reasons_json, derived_features_json
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    """, (
        result["prediction_id"],
        result["timestamp_utc"],
        result["model_version"],
        result["fraud_probability"],
        result["fraud_prediction"],
        result["decision_threshold"],
        result["risk_level"],
        " | ".join(result["recommended_actions"]),
        case_data["customer_id"],
        case_data["order_id"],
        case_data["order_value"],
        case_data["refund_requested_amount"],
        case_data["refund_reason"],
        case_data["repeated_reason_count"],
        case_data["previous_refund_count"],
        case_data["total_orders"],
        case_data["refunds_last_30_days"],
        case_data["refund_time_gap_days"],
        case_data["account_age_days"],
        case_data["delivery_delay_days"],
        case_data["prior_fraud_flag"],
        case_data["customer_message"],
        json.dumps(result["top_reasons"]) if result.get("top_reasons") else None,
        json.dumps(result["derived_features"]) if result.get("derived_features") else None
    ))

    conn.commit()
    conn.close()

    return result


@app.get("/history")
def history(limit: int = 20, admin=Depends(get_current_admin)):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM predictions ORDER BY id DESC LIMIT ?", (limit,))
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()

    for row in rows:
        raw_reasons = row.get("top_reasons_json")
        row["top_reasons"] = json.loads(raw_reasons) if raw_reasons else []

        raw_features = row.get("derived_features_json")
        row["derived_features"] = json.loads(raw_features) if raw_features else {}

    return rows


@app.get("/metrics")
def metrics(admin=Depends(get_current_admin)):
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT COUNT(*) AS n FROM predictions")
    total = cur.fetchone()["n"]

    cur.execute("SELECT risk_level, COUNT(*) AS c FROM predictions GROUP BY risk_level")
    counts = {r["risk_level"]: r["c"] for r in cur.fetchall()}

    cur.execute("SELECT AVG(fraud_probability) AS avg_p FROM predictions")
    avg_p = cur.fetchone()["avg_p"] or 0.0

    cur.execute("SELECT timestamp_utc FROM predictions ORDER BY id DESC LIMIT 1")
    last = cur.fetchone()
    last_ts = last["timestamp_utc"] if last else None

    conn.close()

    def pct(x):
        return round((x / total) * 100, 2) if total else 0.0

    return {
        "total_predictions": total,
        "high_risk_pct": pct(counts.get("HIGH", 0)),
        "medium_risk_pct": pct(counts.get("MEDIUM", 0)),
        "low_risk_pct": pct(counts.get("LOW", 0)),
        "avg_fraud_probability": round(float(avg_p), 4),
        "last_prediction_timestamp": last_ts
    }


@app.put("/decision/{prediction_id}")
def update_decision(prediction_id: str, body: DecisionRequest, admin=Depends(get_current_admin)):
    allowed = {"approved", "manual_review", "rejected"}

    if body.status not in allowed:
        return {"ok": False, "message": "Invalid status"}

    now = datetime.utcnow().isoformat()

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        UPDATE predictions
        SET admin_status = ?, admin_note = ?, admin_updated_utc = ?
        WHERE prediction_id = ?
    """, (body.status, body.note, now, prediction_id))

    conn.commit()
    updated = cur.rowcount
    conn.close()

    if updated == 0:
        return {"ok": False, "message": "prediction_id not found"}

    return {
        "ok": True,
        "prediction_id": prediction_id,
        "admin_status": body.status,
        "admin_note": body.note
    }