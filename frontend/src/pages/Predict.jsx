import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Tooltip,
  Legend,
  Cell,
} from "recharts";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Pill from "../components/ui/Pill";
import Toast from "../components/ui/Toast";
import FeatureImportanceChart from "../components/charts/FeatureImportanceChart";
import { predictRefund } from "../services/predictionService";

const initial = {
  customer_id: "CUST1001",
  order_id: "ORD9001",
  total_orders: 12,
  previous_refund_count: 3,
  refunds_last_30_days: 1,
  order_value: 1299,
  refund_requested_amount: 999,
  refund_reason: "item_not_as_described",
  repeated_reason_count: 1,
  refund_time_gap_days: 7,
  account_age_days: 180,
  delivery_delay_days: 1,
  prior_fraud_flag: 0,
  customer_message: "Product quality was not as expected and I want a refund.",
};

const COLORS = {
  HIGH: "#ef4444",
  MEDIUM: "#f59e0b",
  LOW: "#22c55e",
  UNKNOWN: "#94a3b8",
};

const INTEGER_FIELDS = new Set([
  "total_orders",
  "previous_refund_count",
  "refunds_last_30_days",
  "repeated_reason_count",
  "refund_time_gap_days",
  "account_age_days",
  "delivery_delay_days",
  "prior_fraud_flag",
]);

const NUMBER_FIELDS = new Set([
  "total_orders",
  "previous_refund_count",
  "refunds_last_30_days",
  "order_value",
  "refund_requested_amount",
  "repeated_reason_count",
  "refund_time_gap_days",
  "account_age_days",
  "delivery_delay_days",
  "prior_fraud_flag",
]);

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toInt(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? n : 0;
}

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

function actionsToList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((x) => String(x));
  return String(val)
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

function friendlyError(error) {
  const msg = String(error?.message || "");
  if (msg.includes("422")) {
    return "Some input values are invalid. Please review the form and try again.";
  }
  return msg || "Prediction failed";
}

export default function Predict() {
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("summary");
  const [toast, setToast] = useState({
    show: false,
    type: "success",
    message: "",
  });

  const showToast = (type, message) => {
    setToast({ show: true, type, message });
    setTimeout(
      () => setToast({ show: false, type: "success", message: "" }),
      2200
    );
  };

  const change = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const blurNormalize = (name) => {
    if (!NUMBER_FIELDS.has(name)) return;

    setForm((prev) => {
      const raw = prev[name];
      const nextValue = INTEGER_FIELDS.has(name) ? toInt(raw) : toNum(raw);
      return { ...prev, [name]: nextValue };
    });
  };

  const submit = async () => {
    try {
      setErr("");
      setLoading(true);

      const payload = {
        customer_id: String(form.customer_id || "").trim(),
        order_id: String(form.order_id || "").trim(),
        total_orders: toInt(form.total_orders),
        previous_refund_count: toInt(form.previous_refund_count),
        refunds_last_30_days: toInt(form.refunds_last_30_days),
        order_value: toNum(form.order_value),
        refund_requested_amount: toNum(form.refund_requested_amount),
        refund_reason: String(form.refund_reason || "").trim(),
        repeated_reason_count: toInt(form.repeated_reason_count),
        refund_time_gap_days: toInt(form.refund_time_gap_days),
        account_age_days: toInt(form.account_age_days),
        delivery_delay_days: toInt(form.delivery_delay_days),
        prior_fraud_flag: toInt(form.prior_fraud_flag),
        customer_message: String(form.customer_message || "").trim(),
      };

      setForm((prev) => ({
        ...prev,
        ...payload,
      }));

      const data = await predictRefund(payload);
      setRes(data);
      setTab("summary");
      showToast("success", "Prediction generated successfully");
    } catch (e) {
      const clean = friendlyError(e);
      setErr(clean);
      showToast("error", clean);
    } finally {
      setLoading(false);
    }
  };

  const probRaw = res?.fraud_probability ?? res?.probability ?? 0;
  const prob = probRaw > 1 ? probRaw / 100 : probRaw;
  const risk = String(res?.risk_level ?? "UNKNOWN").toUpperCase();
  const actions = actionsToList(res?.recommended_actions ?? res?.action ?? "");
  const reasons = parseReasons(res?.top_reasons_json ?? res?.top_reasons);

  const pie = [
    { name: "HIGH", value: risk === "HIGH" ? 1 : 0 },
    { name: "MEDIUM", value: risk === "MEDIUM" ? 1 : 0 },
    { name: "LOW", value: risk === "LOW" ? 1 : 0 },
    {
      name: "UNKNOWN",
      value: !["HIGH", "MEDIUM", "LOW"].includes(risk) ? 1 : 0,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="predictGrid"
    >
      {toast.show ? <Toast type={toast.type} message={toast.message} /> : null}

      <Card className="panel">
        <div className="panelHead">
          <div>
            <div className="panelTitle">New Refund Analysis</div>
            <div className="panelSub">
              Enter case details for refund abuse scoring
            </div>
          </div>

          <div className="btnRow">
            <Button
              variant="ghost"
              onClick={() => {
                setForm(initial);
                setRes(null);
                setErr("");
              }}
            >
              Reset
            </Button>
            <Button onClick={submit} disabled={loading}>
              {loading ? "Analyzing..." : "Analyze Refund"}
            </Button>
          </div>
        </div>

        <div className="formGrid formGrid2">
          <div className="field">
            <label>Customer ID</label>
            <input
              className="input"
              name="customer_id"
              type="text"
              value={form.customer_id}
              onChange={change}
            />
          </div>

          <div className="field">
            <label>Order ID</label>
            <input
              className="input"
              name="order_id"
              type="text"
              value={form.order_id}
              onChange={change}
            />
          </div>

          <div className="field">
            <label>Total Orders</label>
            <input
              className="input"
              name="total_orders"
              type="number"
              step="1"
              value={form.total_orders}
              onChange={change}
              onBlur={() => blurNormalize("total_orders")}
            />
          </div>

          <div className="field">
            <label>Previous Refund Count</label>
            <input
              className="input"
              name="previous_refund_count"
              type="number"
              step="1"
              value={form.previous_refund_count}
              onChange={change}
              onBlur={() => blurNormalize("previous_refund_count")}
            />
          </div>

          <div className="field">
            <label>Refunds Last 30 Days</label>
            <input
              className="input"
              name="refunds_last_30_days"
              type="number"
              step="1"
              value={form.refunds_last_30_days}
              onChange={change}
              onBlur={() => blurNormalize("refunds_last_30_days")}
            />
          </div>

          <div className="field">
            <label>Order Value</label>
            <input
              className="input"
              name="order_value"
              type="number"
              step="0.01"
              value={form.order_value}
              onChange={change}
              onBlur={() => blurNormalize("order_value")}
            />
          </div>

          <div className="field">
            <label>Refund Requested Amount</label>
            <input
              className="input"
              name="refund_requested_amount"
              type="number"
              step="0.01"
              value={form.refund_requested_amount}
              onChange={change}
              onBlur={() => blurNormalize("refund_requested_amount")}
            />
          </div>

          <div className="field">
            <label>Refund Reason</label>
            <select
              className="input"
              name="refund_reason"
              value={form.refund_reason}
              onChange={change}
            >
              <option value="item_not_as_described">item_not_as_described</option>
              <option value="damaged_item">damaged_item</option>
              <option value="empty_box">empty_box</option>
              <option value="wrong_item_received">wrong_item_received</option>
              <option value="late_delivery">late_delivery</option>
              <option value="quality_issue">quality_issue</option>
              <option value="changed_mind">changed_mind</option>
              <option value="other">other</option>
            </select>
          </div>

          <div className="field">
            <label>Repeated Reason Count</label>
            <input
              className="input"
              name="repeated_reason_count"
              type="number"
              step="1"
              value={form.repeated_reason_count}
              onChange={change}
              onBlur={() => blurNormalize("repeated_reason_count")}
            />
          </div>

          <div className="field">
            <label>Refund Time Gap (days)</label>
            <input
              className="input"
              name="refund_time_gap_days"
              type="number"
              step="1"
              value={form.refund_time_gap_days}
              onChange={change}
              onBlur={() => blurNormalize("refund_time_gap_days")}
            />
          </div>

          <div className="field">
            <label>Account Age (days)</label>
            <input
              className="input"
              name="account_age_days"
              type="number"
              step="1"
              value={form.account_age_days}
              onChange={change}
              onBlur={() => blurNormalize("account_age_days")}
            />
          </div>

          <div className="field">
            <label>Delivery Delay (days)</label>
            <input
              className="input"
              name="delivery_delay_days"
              type="number"
              step="1"
              value={form.delivery_delay_days}
              onChange={change}
              onBlur={() => blurNormalize("delivery_delay_days")}
            />
          </div>

          <div className="field">
            <label>Prior Fraud Flag (0/1)</label>
            <input
              className="input"
              name="prior_fraud_flag"
              type="number"
              step="1"
              value={form.prior_fraud_flag}
              onChange={change}
              onBlur={() => blurNormalize("prior_fraud_flag")}
            />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>Customer Message</label>
            <textarea
              className="textarea"
              name="customer_message"
              rows="4"
              value={form.customer_message}
              onChange={change}
              placeholder="Enter customer complaint or refund message"
            />
          </div>
        </div>

        {err ? <div className="errorText">{err}</div> : null}
      </Card>

      <Card className="panel">
        <div className="panelHead">
          <div>
            <div className="panelTitle">Prediction Result</div>
            <div className="panelSub">
              Explainable output and SHAP contribution analysis
            </div>
          </div>

          <div className="btnRow">
            <Button
              variant={tab === "summary" ? "primary" : "ghost"}
              onClick={() => setTab("summary")}
            >
              Summary
            </Button>
            <Button
              variant={tab === "json" ? "primary" : "ghost"}
              onClick={() => setTab("json")}
            >
              Raw JSON
            </Button>
          </div>
        </div>

        {!res ? (
          <div className="muted">
            Run analysis to view probability, recommendations, SHAP reasons, and contribution graph.
          </div>
        ) : tab === "summary" ? (
          <div className="resultStack">
            <Card className="resultHero">
              <div>
                <div className="muted">Fraud Probability</div>
                <div className="resultBig">
                  {(toNum(prob) * 100).toFixed(2)}%
                </div>
              </div>
              <Pill value={risk} />
            </Card>

            <Card className="panel">
              <div className="panelTitle">Recommended Actions</div>
              {actions.length ? (
                <ul className="actionList">
                  {actions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              ) : (
                <div className="muted">No actions returned</div>
              )}
            </Card>

            <Card className="panel">
              <div className="panelTitle">Risk Distribution</div>
              <div className="chartBox">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pie} dataKey="value" nameKey="name" outerRadius={90}>
                      {pie.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={COLORS[entry.name] || "#94a3b8"}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="panel">
              <div className="panelTitle">SHAP Contribution Graph</div>
              <div className="panelSub">
                Red bars increase fraud risk and green bars reduce fraud risk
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
                          <td className="td">
                            {String(r.feature_value ?? "-")}
                          </td>
                          <td className="td">
                            {String(r.direction ?? "-").replaceAll("_", " ")}
                          </td>
                          <td className="td">
                            {String(r.shap_value ?? r.importance ?? "-")}
                          </td>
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
        ) : (
          <pre className="jsonBlock">{JSON.stringify(res, null, 2)}</pre>
        )}
      </Card>
    </motion.div>
  );
}