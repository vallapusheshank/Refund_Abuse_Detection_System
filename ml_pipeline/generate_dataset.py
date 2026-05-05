import numpy as np
import pandas as pd
from pathlib import Path

OUT_PATH = Path("backend/data/refund_data.csv")

N = 500000
SEED = 42
TARGET_FRAUD_RATE = 0.20

# ----------------------------
# Difficulty controls (ONLY knobs)
# ----------------------------
# Higher SIGNAL_MULT => easier => higher ROC-AUC
# Higher NOISE_STD   => harder => lower ROC-AUC
SIGNAL_MULT = 2.6
NOISE_STD = 0.35

rng = np.random.default_rng(SEED)

# ----------------------------
# Observable features (X)
# ----------------------------
total_orders = rng.integers(1, 200, N)

refund_count = rng.binomial(total_orders, 0.10)
refund_rate = refund_count / total_orders

refunds_last_30_days = np.clip(
    rng.poisson(lam=np.maximum(0.2, 3.0 * refund_rate * (total_orders / 60)), size=N),
    0, 30
).astype(int)

refund_time_gap = rng.exponential(scale=7, size=N)
account_age_days = rng.integers(1, 2500, N)
delivery_delay_days = rng.poisson(lam=2.5, size=N)

order_value = rng.gamma(shape=2, scale=1100, size=N)

refund_amount_ratio = np.clip(refund_rate + rng.normal(0, 0.06, N), 0, 1)

repeated_reason_flag = rng.binomial(1, np.clip(0.20 + 0.35 * refund_rate, 0, 0.95))
prior_fraud_flag = rng.binomial(1, np.clip(0.04 + 0.55 * refund_rate, 0, 0.95))
high_risk_return_reason_flag = rng.binomial(1, np.clip(0.08 + 0.45 * refund_rate, 0, 0.95))

sentiment_score = np.clip(rng.normal(-0.35 * refund_rate, 0.45, N), -1, 1)

norm_time_gap = 1 / (refund_time_gap + 1)
norm_account_age = 1 / (account_age_days + 1)

# ----------------------------
# Unobserved factor (kept small)
# ----------------------------
hidden_risk = rng.normal(0, 1.0, N)

# ----------------------------
# Latent fraud score from OBSERVED signals
# ----------------------------
score_base = (
    2.0 * refund_rate
    + 1.6 * refund_amount_ratio
    + 0.9 * repeated_reason_flag
    + 1.6 * prior_fraud_flag
    + 1.3 * high_risk_return_reason_flag
    + 0.8 * norm_time_gap
    + 0.7 * norm_account_age
    + 0.8 * (refunds_last_30_days / 30.0)
    - 0.15 * sentiment_score
    - 0.15 * delivery_delay_days
    + 0.12 * hidden_risk
)

# Apply signal-to-noise control (research-clean)
score = (SIGNAL_MULT * score_base) + rng.normal(0, NOISE_STD, N)

def sigmoid(x):
    return 1 / (1 + np.exp(-x))

# ----------------------------
# Solve intercept to force ~20% fraud rate (class prior control)
# ----------------------------
lo, hi = -15.0, 15.0
for _ in range(70):
    mid = (lo + hi) / 2
    mean_rate = sigmoid(score + mid).mean()
    if mean_rate > TARGET_FRAUD_RATE:
        hi = mid
    else:
        lo = mid

intercept = (lo + hi) / 2
fraud_probability = sigmoid(score + intercept)

# Probabilistic sampling (NOT deterministic cutoff)
fraud_label = rng.binomial(1, fraud_probability)

df = pd.DataFrame({
    "total_orders": total_orders,
    "refund_count": refund_count,
    "refund_rate": refund_rate,
    "refunds_last_30_days": refunds_last_30_days,
    "refund_time_gap": refund_time_gap,
    "account_age_days": account_age_days,
    "delivery_delay_days": delivery_delay_days,
    "order_value": order_value,
    "refund_amount_ratio": refund_amount_ratio,
    "repeated_reason_flag": repeated_reason_flag,
    "prior_fraud_flag": prior_fraud_flag,
    "high_risk_return_reason_flag": high_risk_return_reason_flag,
    "sentiment_score": sentiment_score,
    "fraud_label": fraud_label
})

OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
df.to_csv(OUT_PATH, index=False)

print("Total records:", len(df))
print("Fraud rate:", round(df["fraud_label"].mean(), 4))
print("Dataset generated successfully ->", OUT_PATH)
print(f"INFO: SIGNAL_MULT={SIGNAL_MULT}, NOISE_STD={NOISE_STD}")