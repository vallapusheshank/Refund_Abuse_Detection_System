# Refund Abuse Detection System

## Dataset
- 500,000 rows
- 80/20 fraud distribution

## Model
- XGBoost (Histogram tree method)
- Regularized
- Class-balanced
- SHAP explainability

## Architecture
API → Domain → Services → Model Loader → XGBoost → SHAP

## Endpoints
- POST /refunds/predict
- GET /metrics/evaluation
- GET /health
