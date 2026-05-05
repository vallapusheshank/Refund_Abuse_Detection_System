import numpy as np
from typing import Sequence

from backend.app.infrastructure.model_loader import model_loader


class RefundRiskModelService:
    """
    Service layer responsible for ML inference.
    This is the ONLY place where the trained model is accessed.
    """

    def __init__(self, feature_order: Sequence[str]):
        self.feature_order = feature_order
        self._model = model_loader.load()

    def _to_feature_array(self, feature_dict: dict) -> np.ndarray:
        """
        Convert validated feature dictionary into
        model-ready NumPy array with strict feature ordering.
        """
        try:
            values = [feature_dict[name] for name in self.feature_order]
        except KeyError as exc:
            raise ValueError(f"Missing required feature: {exc}")

        return np.array(values, dtype=float).reshape(1, -1)

    def predict_probability(self, feature_dict: dict) -> float:
        """
        Predict refund abuse probability using the trained model.
        """
        features = self._to_feature_array(feature_dict)

        probability = self._model.predict_proba(features)[0][1]

        return float(probability)

    def predict_labels(self, X):
        """
        Used for evaluation endpoint.
        """
        return self._model.predict(X)

    def predict_probabilities(self, X):
        """
        Used for evaluation endpoint.
        """
        return self._model.predict_proba(X)[:, 1]

    def get_model(self):
        """
        Safely expose model for internal usage (evaluation only).
        """
        return self._model