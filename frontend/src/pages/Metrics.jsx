import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Loader from "../components/ui/Loader";
import Toast from "../components/ui/Toast";
import StatCard from "../components/ui/StatCard";
import { getMetrics } from "../services/metricsService";

export default function Metrics() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ show: false, type: "success", message: "" });

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const data = await getMetrics();
        if (!active) return;
        setMetrics(data);
      } catch {
        setToast({ show: true, type: "error", message: "Failed to load metrics" });
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Loader />;

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="pageGrid">
      {toast.show ? <Toast type={toast.type} message={toast.message} /> : null}

      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Metrics</h1>
          <p className="pageSub">Overall fraud analytics overview</p>
        </div>
      </div>

      <div className="statsGrid">
        <StatCard title="Total Predictions" value={metrics?.total_predictions ?? 0} />
        <StatCard title="High Risk %" value={`${metrics?.high_risk_pct ?? 0}%`} />
        <StatCard title="Medium Risk %" value={`${metrics?.medium_risk_pct ?? 0}%`} />
        <StatCard title="Low Risk %" value={`${metrics?.low_risk_pct ?? 0}%`} />
        <StatCard title="Avg Fraud Probability" value={Number(metrics?.avg_fraud_probability ?? 0).toFixed(4)} />
        <StatCard title="Last Prediction" value={metrics?.last_prediction_timestamp ?? "-"} />
      </div>
    </motion.div>
  );
}