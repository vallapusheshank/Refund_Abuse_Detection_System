import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import Card from "../components/ui/Card";
import Loader from "../components/ui/Loader";
import Toast from "../components/ui/Toast";
import RiskBadge from "../components/ui/RiskBadge";
import Button from "../components/ui/Button";
import { getHistory } from "../services/historyService";
import { setAdminDecision } from "../services/predictionService";

function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function toCSV(rows) {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const s = String(row[h] ?? "");
          return s.includes(",") || s.includes('"')
            ? `"${s.replaceAll('"', '""')}"`
            : s;
        })
        .join(",")
    ),
  ];
  return lines.join("\n");
}

function getDecisionStatus(row) {
  const v = String(row.admin_status || "pending").toLowerCase();

  if (v === "approved") return { label: "Approved", cls: "statusApproved" };
  if (v === "manual_review") return { label: "Manual Review", cls: "statusReview" };
  if (v === "rejected") return { label: "Rejected", cls: "statusRejected" };
  return { label: "Pending", cls: "statusPending" };
}

export default function History() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const q = (searchParams.get("q") || "").toLowerCase();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [risk, setRisk] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [sortDir, setSortDir] = useState("desc");

  const [toast, setToast] = useState({ show: false, type: "success", message: "" });

  const showToast = (type, message) => {
    setToast({ show: true, type, message });
    setTimeout(() => setToast({ show: false, type: "success", message: "" }), 2200);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getHistory(200);
      setRows(Array.isArray(data) ? data : []);
    } catch {
      showToast("error", "Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const date = new Date(r.timestamp_utc);

      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (date < start) return false;
      }

      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (date > end) return false;
      }

      if (risk !== "all" && String(r.risk_level).toLowerCase() !== risk) return false;

      if (q) {
        const joined = [
          r.prediction_id,
          r.risk_level,
          r.order_value,
          r.total_orders,
          r.refund_count,
          r.admin_status,
        ]
          .join(" ")
          .toLowerCase();

        if (!joined.includes(q)) return false;
      }

      return true;
    });
  }, [rows, startDate, endDate, risk, q]);

  const sorted = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;

    return [...filtered].sort((a, b) => {
      if (sortBy === "date") {
        return (new Date(a.timestamp_utc) - new Date(b.timestamp_utc)) * dir;
      }
      if (sortBy === "risk") {
        return ((a.fraud_probability ?? 0) - (b.fraud_probability ?? 0)) * dir;
      }
      if (sortBy === "value") {
        return ((a.order_value ?? 0) - (b.order_value ?? 0)) * dir;
      }
      return 0;
    });
  }, [filtered, sortBy, sortDir]);

  const onExport = () => {
    const csv = toCSV(sorted);
    if (!csv) {
      showToast("error", "No data to export");
      return;
    }

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `refund_history_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", "CSV exported");
  };

  const quickDecision = async (predictionId, status) => {
    try {
      await setAdminDecision(predictionId, status, "");
      setRows((prev) =>
        prev.map((row) =>
          row.prediction_id === predictionId
            ? { ...row, admin_status: status }
            : row
        )
      );
      showToast("success", `Updated: ${status}`);
    } catch {
      showToast("error", "Failed to update decision");
    }
  };

  if (loading) return <Loader />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="pageGrid"
    >
      {toast.show ? <Toast type={toast.type} message={toast.message} /> : null}

      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">History</h1>
          <p className="pageSub">
            Filter by date, sort by risk, and take decisions instantly
          </p>
        </div>

        <div className="btnRow">
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </Button>
          <Button onClick={onExport}>Export CSV</Button>
        </div>
      </div>

      <Card className="panel">
        <div className="filterGrid">
          <div className="field">
            <label>Start Date</label>
            <input
              className="input"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label>End Date</label>
            <input
              className="input"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Risk Level</label>
            <select
              className="input"
              value={risk}
              onChange={(e) => setRisk(e.target.value)}
            >
              <option value="all">All</option>
              <option value="low">LOW</option>
              <option value="medium">MEDIUM</option>
              <option value="high">HIGH</option>
            </select>
          </div>

          <div className="field">
            <label>Sort By</label>
            <select
              className="input"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="date">Date</option>
              <option value="risk">Fraud Probability</option>
              <option value="value">Order Value</option>
            </select>
          </div>

          <div className="field">
            <label>Direction</label>
            <select
              className="input"
              value={sortDir}
              onChange={(e) => setSortDir(e.target.value)}
            >
              <option value="desc">Desc</option>
              <option value="asc">Asc</option>
            </select>
          </div>
        </div>
      </Card>

      <Card className="panel">
        <div className="tableWrap">
          <table className="table">
            <thead className="thead">
              <tr>
                <th className="th">Case</th>
                <th className="th">Date</th>
                <th className="th">Risk</th>
                <th className="th">Fraud Probability</th>
                <th className="th">Order Value</th>
                <th className="th">Decision</th>
                <th className="th">Actions</th>
              </tr>
            </thead>

            <tbody>
              {sorted.map((row) => {
                const decision = getDecisionStatus(row);

                return (
                  <tr key={row.prediction_id} className="trHover">
                    <td className="td">
                      <div className="tablePrimary mono">{row.prediction_id}</div>
                      <div className="tableSecondary">
                        Orders: {row.total_orders} • Refunds: {row.refund_count}
                      </div>
                    </td>

                    <td className="td">{formatDate(row.timestamp_utc)}</td>

                    <td className="td">
                      <RiskBadge level={row.risk_level} />
                    </td>

                    <td className="td">
                      <div className="tablePrimary">
                        {(Number(row.fraud_probability ?? row.probability ?? 0) * 100).toFixed(2)}%
                      </div>
                    </td>

                    <td className="td">
                      <div className="tablePrimary">₹{row.order_value}</div>
                    </td>

                    <td className="td">
                      <span className={`statusChip ${decision.cls}`}>
                        {decision.label}
                      </span>
                    </td>

                    <td className="td">
                      <div className="historyActionWrap">
                        <Button
  variant="ghost"
  className="btnApprove"
  onClick={() => quickDecision(row.prediction_id, "approved")}
>
  Approve
</Button>

<Button
  variant="ghost"
  className="btnReview"
  onClick={() => quickDecision(row.prediction_id, "manual_review")}
>
  Review
</Button>

<Button
  variant="ghost"
  className="btnReject"
  onClick={() => quickDecision(row.prediction_id, "rejected")}
>
  Reject
</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!sorted.length ? (
                <tr>
                  <td className="td" colSpan="7">
                    No records found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </motion.div>
  );
}