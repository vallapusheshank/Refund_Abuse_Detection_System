import React from "react";
import Button from "../ui/Button";

export default function ReviewActions({
  riskLevel,
  onApprove,
  onManualReview,
  onReject,
  disabled,
}) {
  const r = String(riskLevel || "").toLowerCase();

  return (
    <div className="reviewActions">
      {r === "low" ? (
        <Button
          disabled={disabled}
          onClick={onApprove}
          className="btnApprove"
          variant="ghost"
        >
          Auto Approve
        </Button>
      ) : null}

      {r === "medium" ? (
        <Button
          disabled={disabled}
          onClick={onManualReview}
          className="btnReview"
          variant="ghost"
        >
          Manual Review
        </Button>
      ) : null}

      {r === "high" ? (
        <Button
          disabled={disabled}
          onClick={onReject}
          className="btnReject"
          variant="ghost"
        >
          Reject
        </Button>
      ) : null}
    </div>
  );
}