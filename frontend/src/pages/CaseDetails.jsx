import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import Card from "../components/ui/Card";
import Loader from "../components/ui/Loader";
import Toast from "../components/ui/Toast";
import Button from "../components/ui/Button";
import RiskBadge from "../components/ui/RiskBadge";
import ReviewActions from "../components/review/ReviewActions";
import ManualReviewPanel from "../components/review/ManualReviewPanel";
import FeatureImportanceChart from "../components/charts/FeatureImportanceChart";
import { getHistory } from "../services/historyService";
import { setAdminDecision } from "../services/predictionService";

function parseReasons(val) {
  if (!val) return [];
  try {
    if (Array.isArray(val)) return val;
    if (typeof val === "string") return JSON.parse(val);
    return [];
  } catch {
    return [];
  }
}

function parseActionList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(String);
  return String(value)
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean);
}

function getDecisionStatus(row) {
  const v = String(row?.admin_status || "pending").toLowerCase();
  if (v === "approved") return { label: "Approved", cls: "statusApproved" };
  if (v === "manual_review") return { label: "Manual Review", cls: "statusReview" };
  if (v === "rejected") return { label: "Rejected", cls: "statusRejected" };
  return { label: "Pending", cls: "statusPending" };
}

function getProbability(row) {
  return Number(row?.fraud_probability ?? row?.probability ?? 0);
}

export default function CaseDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ show: false, type: "success", message: "" });

  const showToast = (type, message) => {
    setToast({ show: true, type, message });
    setTimeout(() => setToast({ show: false, type: "success", message: "" }), 2200);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getHistory(500);
      const found = (Array.isArray(data) ? data : []).find(
        (x) => String(x.prediction_id) === String(id)
      );
      setRow(found || null);
    } catch {
      showToast("error", "Failed to load case");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const risk = useMemo(() => String(row?.risk_level || "").toLowerCase(), [row]);
  const reasons = useMemo(() => parseReasons(row?.top_reasons_json), [row]);
  const actions = useMemo(
    () => parseActionList(row?.recommended_actions || row?.action),
    [row]
  );
  const decision = useMemo(() => getDecisionStatus(row), [row]);
  const probability = useMemo(() => getProbability(row), [row]);

  const doDecision = async (status, note = "") => {
    try {
      setSaving(true);
      await setAdminDecision(id, status, note);
      setRow((prev) => (prev ? { ...prev, admin_status: status, admin_note: note || prev.admin_note } : prev));
      showToast("success", `Updated: ${status}`);
    } catch {
      showToast("error", "Failed to update decision");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  if (!row) {
    return (
      <Card className="panel">
        <div className="panelTitle">Case not found</div>
        <div className="panelSub mono">{id}</div>
        <div style={{ marginTop: 16 }}>
          <Button onClick={() => navigate("/history")}>Back to History</Button>
        </div>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="pageGrid"
    >
      {toast.show ? <Toast type={toast.type} message={toast.message} /> : null}

      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Case Investigation</h1>
          <p className="pageSub mono">{row.prediction_id}</p>
        </div>
        <div className="btnRow">
          <Button variant="ghost" onClick={() => navigate("/history")}>
            Back to History
          </Button>
        </div>
      </div>

      <div className="investigationHero">
        <div className="investigationHeroMain">
          <div className="investigationLabel">Fraud Probability</div>
          <div className="investigationProbability">
            {(probability * 100).toFixed(2)}%
          </div>
          <div className="investigationMeta">
            <RiskBadge level={row.risk_level} />
            <span className={`statusChip ${decision.cls}`}>{decision.label}</span>
          </div>
        </div>

        <div className="investigationHeroSide">
          <div className="heroStatBox">
            <span>Order Value</span>
            <strong>₹{row.order_value}</strong>
          </div>
          <div className="heroStatBox">
            <span>Refund Count</span>
            <strong>{row.refund_count}</strong>
          </div>
          <div className="heroStatBox">
            <span>Account Age</span>
            <strong>{row.account_age_days} days</strong>
          </div>
        </div>
      </div>

      <div className="detailsGrid">
        <Card className="panel">
          <div className="panelTitle">Behavioral Inputs</div>
          <div className="panelSub">Core fields used by the model for scoring</div>

          <div className="kvGrid">
            {[
              ["total_orders", row.total_orders],
              ["refund_count", row.refund_count],
              ["refund_rate", row.refund_rate],
              ["refunds_last_30_days", row.refunds_last_30_days],
              ["refund_time_gap", row.refund_time_gap],
              ["account_age_days", row.account_age_days],
              ["delivery_delay_days", row.delivery_delay_days],
              ["order_value", `₹${row.order_value}`],
              ["refund_amount_ratio", row.refund_amount_ratio],
              ["repeated_reason_flag", row.repeated_reason_flag],
              ["prior_fraud_flag", row.prior_fraud_flag],
              ["high_risk_return_reason_flag", row.high_risk_return_reason_flag],
              ["sentiment_score", row.sentiment_score],
            ].map(([k, v]) => (
              <div key={k} className="kvItem">
                <div className="kvKey">{k}</div>
                <div className="kvVal">{String(v)}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="panel">
          <div className="panelTitle">Decision Console</div>
          <div className="panelSub">Use actions based on current model risk</div>

          <div className="caseInfoBlock">
            <div className="sectionMiniTitle">Recommended Actions</div>
            {actions.length ? (
              <ul className="actionList">
                {actions.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <div className="muted">No recommendations available.</div>
            )}

            <div style={{ marginTop: 18 }}>
              <ReviewActions
                riskLevel={row.risk_level}
                disabled={saving}
                onApprove={() => doDecision("approved")}
                onManualReview={() => doDecision("manual_review")}
                onReject={() => doDecision("rejected")}
              />
            </div>

            {row.admin_note ? (
              <div className="adminNoteBox">
                <div className="sectionMiniTitle">Latest Admin Note</div>
                <div className="adminNoteText">{row.admin_note}</div>
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      <div className="dashboardCharts">
        <Card className="panel">
          <div className="panelTitle">SHAP Contribution Graph</div>
          <div className="panelSub">
            Red bars raise fraud risk and green bars reduce it
          </div>
          <FeatureImportanceChart reasons={reasons} />
        </Card>

        <Card className="panel">
          <div className="panelTitle">Top SHAP Reasons</div>
          <div className="tableWrap">
            <table className="table">
              <thead className="thead">
                <tr>
                  <th className="th">Feature</th>
                  <th className="th">Value</th>
                  <th className="th">Direction</th>
                  <th className="th">SHAP</th>
                </tr>
              </thead>
              <tbody>
                {reasons.length ? (
                  reasons.map((r, i) => (
                    <tr key={i} className="trHover">
                      <td className="td mono">{r.feature ?? "-"}</td>
                      <td className="td">{String(r.feature_value ?? "-")}</td>
                      <td className="td">{String(r.direction ?? "-").replaceAll("_", " ")}</td>
                      <td className="td">{String(r.shap_value ?? r.importance ?? "-")}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="td" colSpan="4">
                      No SHAP reasons returned.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {risk === "medium" ? (
        <ManualReviewPanel
          row={row}
          saving={saving}
          onApproveAfterReview={(note) => doDecision("approved", note)}
          onRejectAfterReview={(note) => doDecision("rejected", note)}
        />
      ) : null}
    </motion.div>
  );
}