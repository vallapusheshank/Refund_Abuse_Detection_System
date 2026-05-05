import shap
import numpy as np
from typing import Dict, Sequence

from backend.app.infrastructure.model_loader import model_loader


class RefundRiskExplanationService:
    """
    Service responsible for generating SHAP-based explanations
    for refund abuse predictions.
    """

    def __init__(self, feature_order: Sequence[str]):
        self.feature_order = feature_order
        self._model = model_loader.load()
        self._explainer = shap.TreeExplainer(self._model)

    def explain(self, feature_dict: dict):
        """
        Generate SHAP values mapped to feature names.
        Returns top 5 risk contributing features.
        """

        try:
            values = [feature_dict[name] for name in self.feature_order]
        except KeyError as exc:
            raise ValueError(f"Missing required feature for explanation: {exc}")

        feature_array = np.array(values, dtype=float).reshape(1, -1)

        shap_values = self._explainer.shap_values(feature_array)

        # Handle binary classifier case
        if isinstance(shap_values, list):
            shap_values = shap_values[1]

        contributions = shap_values[0]

        feature_contributions = {
            feature: float(contribution)
            for feature, contribution in zip(self.feature_order, contributions)
        }

        # Sort by absolute impact
        sorted_features = sorted(
            feature_contributions.items(),
            key=lambda x: abs(x[1]),
            reverse=True
        )

        # Return top 5 risk factors
        top_features = [
            {"feature": name, "impact": value}
            for name, value in sorted_features[:5]
        ]

        return top_features
