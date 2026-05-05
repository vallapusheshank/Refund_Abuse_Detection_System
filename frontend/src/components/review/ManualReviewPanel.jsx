import React, { useMemo, useState } from "react";
import Card from "../ui/Card";
import Button from "../ui/Button";

export default function ManualReviewPanel({
  row,
  onApproveAfterReview,
  onRejectAfterReview,
  saving,
}) {
  const [note, setNote] = useState("");

  const reasons = useMemo(() => {
    try {
      if (!row?.top_reasons_json) return [];
      return JSON.parse(row.top_reasons_json);
    } catch {
      return [];
    }
  }, [row]);

  return (
    <Card className="panel">
      <div className="panelTitle">Manual Review Verification</div>
      <div className="panelSub">
        Review order behavior, delivery pattern, and SHAP reasons before final action.
      </div>

      <div className="manualGrid">
        <div className="manualCard">
          <div><b>Total Orders:</b> {row.total_orders}</div>
          <div><b>Refund Count:</b> {row.refund_count}</div>
          <div><b>Refund Rate:</b> {row.refund_rate}</div>
          <div><b>Refund Time Gap:</b> {row.refund_time_gap} days</div>
          <div><b>Account Age:</b> {row.account_age_days} days</div>
          <div><b>Delivery Delay:</b> {row.delivery_delay_days} days</div>
          <div><b>Order Value:</b> ₹{row.order_value}</div>
        </div>

        <div className="manualCard">
          <div className="sectionMiniTitle">Top SHAP Reasons</div>
          <div className="reasonList">
            {reasons.length ? (
              reasons.slice(0, 5).map((r, i) => (
                <div key={i} className="reasonItem">
                  <div className="reasonTitle">{r.feature}</div>
                  <div className="reasonSub">
                    value: {String(r.feature_value)} • shap: {String(r.shap_value)}
                  </div>
                </div>
              ))
            ) : (
              <div className="muted">No reasons available.</div>
            )}
          </div>
        </div>
      </div>

      <div className="field" style={{ marginTop: 16 }}>
        <label>Admin Note</label>
        <textarea
          className="textarea"
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a review note before final decision..."
        />
      </div>

      <div className="reviewActions" style={{ marginTop: 16 }}>
        <Button
          disabled={saving || note.trim().length < 8}
          onClick={() => onApproveAfterReview(note)}
        >
          Approve After Review
        </Button>

        <Button
          disabled={saving || note.trim().length < 8}
          onClick={() => onRejectAfterReview(note)}
        >
          Reject After Review
        </Button>
      </div>
    </Card>
  );
}