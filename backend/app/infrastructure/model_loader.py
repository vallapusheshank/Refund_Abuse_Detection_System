import joblib
from pathlib import Path
from typing import Optional


class ModelLoader:
    """
    Singleton-style loader for the trained ML model.
    Ensures the model is loaded once and reused safely.
    """

    _model = None

    def __init__(self, model_path: Path):
        self.model_path = model_path

    def load(self):
        if self._model is None:
            if not self.model_path.exists():
                raise FileNotFoundError(
                    f"Trained model not found at {self.model_path}"
                )

            self._model = joblib.load(self.model_path)

        return self._model


# ---- Global loader instance (infrastructure-level singleton) ----

MODEL_PATH = Path("backend/models/xgboost_model.pkl")
model_loader = ModelLoader(MODEL_PATH)
