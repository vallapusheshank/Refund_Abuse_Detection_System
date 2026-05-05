from dataclasses import dataclass


@dataclass(frozen=True)
class RiskDecision:
    """
    Represents the final business decision for a refund request.
    """
    label: str
    probability: float
    action: str


class RiskDecisionPolicy:
    """
    Business policy for converting ML probability
    into a structured multi-tier decision.
    """

    def __init__(self, high_threshold: float = 0.85, medium_threshold: float = 0.40):
        self.high_threshold = high_threshold
        self.medium_threshold = medium_threshold

    def evaluate(self, probability: float) -> RiskDecision:
        """
        Evaluate refund risk probability and return
        a structured business decision.
        """

        if probability >= self.high_threshold:
            return RiskDecision(
                label="High Risk",
                probability=probability,
                action="Reject or Escalate for Investigation"
            )

        elif probability >= self.medium_threshold:
            return RiskDecision(
                label="Medium Risk",
                probability=probability,
                action="Send for Manual Review"
            )

        else:
            return RiskDecision(
                label="Low Risk",
                probability=probability,
                action="Auto Approve Refund"
            )