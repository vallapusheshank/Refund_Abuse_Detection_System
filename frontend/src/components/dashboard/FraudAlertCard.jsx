export default function FraudAlertCard({ alerts }) {

  return (
    <div className="panel">

      <div className="panelTitle">
        Real-time Fraud Alerts
      </div>

      <div className="rowStack">

        {alerts.length === 0 && (
          <div className="muted">
            No high-risk alerts detected
          </div>
        )}

        {alerts.map((a, i) => (

          <div className="alertCard" key={i}>

            <div className="alertDot"></div>

            <div>
              <div className="alertTitle">
                High risk refund detected
              </div>

              <div className="alertSub">
                Order ID: {a.prediction_id}
              </div>

              <div className="alertSub">
                Fraud probability: {(a.probability * 100).toFixed(1)}%
              </div>
            </div>

          </div>

        ))}

      </div>

    </div>
  );
}