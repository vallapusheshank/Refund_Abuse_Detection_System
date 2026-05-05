import React from "react";
import RiskBadge from "../ui/RiskBadge";

export default function LiveFeed({ rows = [] }) {
  const items = rows.slice(0, 8);

  return (
    <div className="panel">
      <div className="panelTitle">Live Prediction Feed</div>
      <div className="panelSub">Latest refund scoring activity</div>

      <div className="feedList">
        {!items.length ? <div className="muted">No activity yet.</div> : null}

        {items.map((row) => (
          <div key={row.prediction_id} className="feedItem">
            <div className="feedLeft">
              <div className="feedTitle mono">{row.prediction_id}</div>
              <div className="feedSub">
                Prob: {(Number(row.fraud_probability ?? row.probability ?? 0) * 100).toFixed(2)}% •
                Value: ₹{row.order_value}
              </div>
            </div>

            <RiskBadge level={row.risk_level} />
          </div>
        ))}
      </div>
    </div>
  );
}