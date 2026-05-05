from pydantic import BaseModel, Field
from typing import Literal, Optional


class RefundRequest(BaseModel):
    """
    Domain-level input contract for refund abuse prediction.
    Keep this only if some internal service still uses it.
    """

    total_orders: int = Field(..., ge=0)
    refund_count: int = Field(..., ge=0)
    refund_rate: float = Field(..., ge=0.0, le=1.0)

    refund_time_gap: int = Field(..., ge=0)
    refunds_last_30_days: int = Field(..., ge=0)
    account_age_days: int = Field(..., ge=1)

    delivery_delay_days: int = Field(..., ge=0)
    order_value: float = Field(..., gt=0)
    refund_amount_ratio: float = Field(..., ge=0.0, le=1.0)

    sentiment_score: float = Field(..., ge=-1.0, le=1.0)

    repeated_reason_flag: Literal[0, 1]
    prior_fraud_flag: Literal[0, 1]
    high_risk_return_reason_flag: Literal[0, 1]


class LoginRequest(BaseModel):
    email: str
    password: str


class RequestOtpRequest(BaseModel):
    email: str


class VerifyOtpLoginRequest(BaseModel):
    email: str
    otp: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    new_password: str


class AuthResponse(BaseModel):
    success: bool
    message: str
    access_token: Optional[str] = None
    token_type: Optional[str] = None
    username: Optional[str] = None
    email: Optional[str] = None