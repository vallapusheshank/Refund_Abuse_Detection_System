import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Loader from "../components/ui/Loader";
import Toast from "../components/ui/Toast";
import RiskBadge from "../components/ui/RiskBadge";
import ReviewActions from "../components/review/ReviewActions";
import RiskDistributionChart from "../components/charts/RiskDistributionChart";
import FraudTrendChart from "../components/charts/FraudTrendChart";
import CountUpStat from "../components/dashboard/CountUpStat";
import LiveFeed from "../components/dashboard/LiveFeed";
import HeroBanner from "../components/dashboard/HeroBanner";
import { getHistory } from "../services/historyService";
import { getMetrics } from "../services/metricsService";
import { setAdminDecision } from "../services/predictionService";

export default function Dashboard() {
  const navigate = useNavigate();

  const [metrics, setMetrics] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [toast, setToast] = useState({ show: false, type: "success", message: "" });

  const showToast = (type, message) => {
    setToast({ show: true, type, message });
    setTimeout(() => setToast({ show: false, type: "success", message: "" }), 2200);
  };

  const loadAll = async () => {
    try {
      setLoading(true);
      const [m, h] = await Promise.all([getMetrics(), getHistory(60)]);
      setMetrics(m);
      setRows(Array.isArray(h) ? h : []);
    } catch {
      showToast("error", "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const quickDecision = async (predictionId, status) => {
    try {
      setSavingId(predictionId);
      await setAdminDecision(predictionId, status, "");
      showToast("success", `Updated: ${status}`);
      await loadAll();
    } catch {
      showToast("error", "Decision update failed");
    } finally {
      setSavingId(null);
    }
  };

  const recentRows = useMemo(() => rows.slice(0, 6), [rows]);
  const highRiskCount = useMemo(
    () => rows.filter((r) => String(r.risk_level).toUpperCase() === "HIGH").length,
    [rows]
  );
  const mediumRiskCount = useMemo(
    () => rows.filter((r) => String(r.risk_level).toUpperCase() === "MEDIUM").length,
    [rows]
  );

  if (loading) return <Loader />;

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="pageGrid">
      {toast.show ? <Toast type={toast.type} message={toast.message} /> : null}

      <HeroBanner
        onNewPrediction={() => navigate("/predict")}
        onHistory={() => navigate("/history")}
      />

      <div className="statsGrid">
        <CountUpStat
          title="Total Cases"
          value={metrics?.total_predictions ?? 0}
          subtitle="Prediction records"
        />
        <CountUpStat
          title="High Risk Cases"
          value={highRiskCount}
          subtitle="Immediate investigation"
        />
        <CountUpStat
          title="Manual Review Queue"
          value={mediumRiskCount}
          subtitle="Needs verification"
        />
        <CountUpStat
          title="Avg Fraud Probability"
          value={(metrics?.avg_fraud_probability ?? 0) * 100}
          suffix="%"
          subtitle="Recent average"
        />
      </div>

      <div className="dashboardCharts">
        <Card className="panel">
          <div className="panelTitle">Risk Distribution</div>
          <div className="panelSub">High, medium, and low case mix</div>
          <RiskDistributionChart rows={rows} />
        </Card>

        <Card className="panel">
          <div className="panelTitle">Fraud Probability Trend</div>
          <div className="panelSub">Latest prediction behavior over time</div>
          <FraudTrendChart rows={rows} />
        </Card>
      </div>

      <div className="dashboardLowerGrid">
        <LiveFeed rows={rows} />

        <Card className="panel">
          <div className="panelHead">
            <div>
              <div className="panelTitle">Recent Cases</div>
              <div className="panelSub">Fast decisions from dashboard</div>
            </div>
            <Button variant="ghost" onClick={() => navigate("/history")}>
              View All
            </Button>
          </div>

          <div className="rowStack">
            {recentRows.map((row) => (
              <div key={row.prediction_id} className="caseRow">
                <div className="caseInfo">
                  <div className="caseTitleWrap">
                    <div className="caseTitle">{row.prediction_id}</div>
                    <RiskBadge level={row.risk_level} />
                  </div>
                  <div className="caseMeta">
                    Probability: {(Number(row.fraud_probability ?? row.probability ?? 0) * 100).toFixed(2)}% •
                    Order Value: ₹{row.order_value}
                  </div>
                </div>

                <div className="caseActions">
                  <Button variant="ghost" onClick={() => navigate(`/cases/${row.prediction_id}`)}>
                    Details
                  </Button>

                  <ReviewActions
                    riskLevel={row.risk_level}
                    disabled={savingId === row.prediction_id}
                    onApprove={() => quickDecision(row.prediction_id, "approved")}
                    onManualReview={() => quickDecision(row.prediction_id, "manual_review")}
                    onReject={() => quickDecision(row.prediction_id, "rejected")}
                  />
                </div>
              </div>
            ))}

            {!recentRows.length ? <div className="muted">No recent cases found.</div> : null}
          </div>
        </Card>
      </div>
    </motion.div>
  );
}