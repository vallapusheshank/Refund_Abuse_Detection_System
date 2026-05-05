import shap
import numpy as np
import pandas as pd


def build_explainer(model):
    """
    Build a SHAP explainer for XGBoost.
    Works with XGBClassifier loaded via joblib.
    """
    try:
        booster = model.get_booster()
        explainer = shap.TreeExplainer(booster)
    except Exception:
        explainer = shap.TreeExplainer(model)
    return explainer


def top_shap_reasons(explainer, df_row: pd.DataFrame, feature_order: list, top_k: int = 3):
    """
    Top-K SHAP reasons for a single-row dataframe.
    Returns list of dicts with direction and importance.
    """
    df_row = df_row[feature_order]

    shap_vals = explainer.shap_values(df_row)

    # Binary can return array, multiclass can return list
    if isinstance(shap_vals, list):
        shap_vals = shap_vals[1]  # positive class
    shap_vals = np.array(shap_vals).reshape(-1)

    idxs = np.argsort(np.abs(shap_vals))[::-1][:top_k]

    reasons = []
    for i in idxs:
        feat = feature_order[i]
        sv = float(shap_vals[i])
        fv = float(df_row.iloc[0][feat])

        direction = "increases_fraud_risk" if sv > 0 else "decreases_fraud_risk"

        reasons.append({
            "feature": feat,
            "feature_value": round(fv, 4),
            "shap_value": round(sv, 4),
            "direction": direction,
            "importance": round(abs(sv), 4)
        })

    return reasons