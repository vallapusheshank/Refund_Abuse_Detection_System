import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { motion } from "framer-motion";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Toast from "../components/ui/Toast";
import Loader from "../components/ui/Loader";
import RiskBadge from "../components/ui/RiskBadge";
import DropZone from "../components/uploads/DropZone";
import { predictRefund } from "../services/predictionService";

const REQUIRED_COLUMNS = [
  "customer_id",
  "order_id",
  "total_orders",
  "previous_refund_count",
  "refunds_last_30_days",
  "order_value",
  "refund_requested_amount",
  "refund_reason",
  "repeated_reason_count",
  "refund_time_gap_days",
  "account_age_days",
  "delivery_delay_days",
  "prior_fraud_flag",
  "customer_message",
];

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

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toInt(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? n : 0;
}

function normalizeRow(row) {
  const normalized = {};

  REQUIRED_COLUMNS.forEach((key) => {
    if (key === "customer_id" || key === "order_id" || key === "refund_reason" || key === "customer_message") {
      normalized[key] = String(row[key] ?? "").trim();
    } else if (INTEGER_FIELDS.has(key)) {
      normalized[key] = toInt(row[key]);
    } else {
      normalized[key] = toNum(row[key]);
    }
  });

  return normalized;
}

function exportCSV(rows, filename = "batch_predictions.csv") {
  if (!rows.length) return;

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

  const blob = new Blob([lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BatchUpload() {
  const [fileName, setFileName] = useState("");
  const [parsedRows, setParsedRows] = useState([]);
  const [results, setResults] = useState([]);
  const [missingColumns, setMissingColumns] = useState([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  const [toast, setToast] = useState({
    show: false,
    type: "success",
    message: "",
  });

  const showToast = (type, message) => {
    setToast({ show: true, type, message });
    setTimeout(() => {
      setToast({ show: false, type: "success", message: "" });
    }, 2200);
  };

  const processFile = async (file) => {
    if (!file) return;

    try {
      setFileName(file.name);
      setResults([]);
      setProgress(0);
      setMissingColumns([]);
      setParsedRows([]);

      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];
      const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });

      if (!json.length) {
        setMissingColumns(REQUIRED_COLUMNS);
        showToast("error", "Uploaded file is empty");
        return;
      }

      const cols = Object.keys(json[0]);
      const missing = REQUIRED_COLUMNS.filter((c) => !cols.includes(c));
      setMissingColumns(missing);

      if (missing.length) {
        showToast("error", "Required columns are missing");
        return;
      }

      const normalized = json.map(normalizeRow);
      setParsedRows(normalized);
      showToast("success", "File loaded successfully");
    } catch {
      showToast("error", "Failed to read file");
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    await processFile(file);
  };

  const runBatchPrediction = async () => {
    if (!parsedRows.length) {
      showToast("error", "No valid rows to predict");
      return;
    }

    try {
      setRunning(true);
      setResults([]);
      setProgress(0);

      const output = [];

      for (let i = 0; i < parsedRows.length; i += 1) {
        const row = parsedRows[i];

        try {
          const response = await predictRefund(row);

          output.push({
            ...row,
            prediction_id: response.prediction_id ?? "",
            fraud_probability:
              response.fraud_probability ?? response.probability ?? "",
            risk_level: response.risk_level ?? "",
            action: response.action ?? "",
          });
        } catch {
          output.push({
            ...row,
            prediction_id: "",
            fraud_probability: "",
            risk_level: "ERROR",
            action: "Prediction failed",
          });
        }

        setProgress(Math.round(((i + 1) / parsedRows.length) * 100));
      }

      setResults(output);
      showToast("success", "Batch prediction completed");
    } finally {
      setRunning(false);
    }
  };

  const summary = useMemo(() => {
    const total = results.length;
    const high = results.filter(
      (r) => String(r.risk_level).toUpperCase() === "HIGH"
    ).length;
    const medium = results.filter(
      (r) => String(r.risk_level).toUpperCase() === "MEDIUM"
    ).length;
    const low = results.filter(
      (r) => String(r.risk_level).toUpperCase() === "LOW"
    ).length;

    return { total, high, medium, low };
  }, [results]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="pageGrid"
    >
      {toast.show ? <Toast type={toast.type} message={toast.message} /> : null}

      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Batch Upload</h1>
          <p className="pageSub">
            Upload CSV or XLSX files, validate columns, run refund abuse
            predictions, and export results.
          </p>
        </div>
      </div>

      <Card className="panel">
        <div className="panelHead">
          <div>
            <div className="panelTitle">Upload Prediction File</div>
            <div className="panelSub">
              Supported formats: CSV, XLSX. File must include all required model
              columns.
            </div>
          </div>

          <div className="btnRow">
            <label className="uploadBtn">
              Choose File
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFile}
                style={{ display: "none" }}
              />
            </label>

            <Button
              onClick={runBatchPrediction}
              disabled={running || !parsedRows.length}
            >
              {running ? "Running..." : "Run Batch Prediction"}
            </Button>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <DropZone onFile={processFile} />
        </div>

        <div className="batchMetaGrid">
          <div className="metaBox">
            <div className="metaLabel">Selected File</div>
            <div className="metaValue">{fileName || "No file selected"}</div>
          </div>

          <div className="metaBox">
            <div className="metaLabel">Rows Loaded</div>
            <div className="metaValue">{parsedRows.length}</div>
          </div>

          <div className="metaBox">
            <div className="metaLabel">Progress</div>
            <div className="metaValue">{progress}%</div>
          </div>
        </div>

        {missingColumns.length ? (
          <div className="errorText" style={{ marginTop: 14 }}>
            Missing required columns: {missingColumns.join(", ")}
          </div>
        ) : null}

        {running ? (
          <div style={{ marginTop: 18 }}>
            <Loader />
          </div>
        ) : null}
      </Card>

      {parsedRows.length ? (
        <Card className="panel">
          <div className="panelTitle">Preview</div>
          <div className="panelSub">
            First 5 validated rows before prediction
          </div>

          <div className="tableWrap">
            <table className="table">
              <thead className="thead">
                <tr>
                  {REQUIRED_COLUMNS.map((col) => (
                    <th key={col} className="th">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parsedRows.slice(0, 5).map((row, idx) => (
                  <tr key={idx} className="trHover">
                    {REQUIRED_COLUMNS.map((col) => (
                      <td key={col} className="td">
                        {String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {results.length ? (
        <>
          <div className="statsGrid">
            <Card className="statCard">
              <div className="statTitle">Total Processed</div>
              <div className="statValue">{summary.total}</div>
            </Card>
            <Card className="statCard">
              <div className="statTitle">High Risk</div>
              <div className="statValue">{summary.high}</div>
            </Card>
            <Card className="statCard">
              <div className="statTitle">Medium Risk</div>
              <div className="statValue">{summary.medium}</div>
            </Card>
            <Card className="statCard">
              <div className="statTitle">Low Risk</div>
              <div className="statValue">{summary.low}</div>
            </Card>
          </div>

          <Card className="panel">
            <div className="panelHead">
              <div>
                <div className="panelTitle">Prediction Results</div>
                <div className="panelSub">
                  Export the predicted batch after review
                </div>
              </div>

              <Button onClick={() => exportCSV(results)}>
                Export Results CSV
              </Button>
            </div>

            <div className="tableWrap">
              <table className="table">
                <thead className="thead">
                  <tr>
                    <th className="th">Prediction ID</th>
                    <th className="th">Customer ID</th>
                    <th className="th">Order ID</th>
                    <th className="th">Risk</th>
                    <th className="th">Fraud Probability</th>
                    <th className="th">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((row, idx) => (
                    <tr key={idx} className="trHover">
                      <td className="td mono">{row.prediction_id || "-"}</td>
                      <td className="td">{row.customer_id}</td>
                      <td className="td">{row.order_id}</td>
                      <td className="td">
                        {row.risk_level === "ERROR" ? (
                          <span className="riskBadge riskHigh">ERROR</span>
                        ) : (
                          <RiskBadge level={row.risk_level} />
                        )}
                      </td>
                      <td className="td">
                        {row.fraud_probability !== ""
                          ? `${(
                              Number(row.fraud_probability) * 100
                            ).toFixed(2)}%`
                          : "-"}
                      </td>
                      <td className="td">{row.action || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : null}
    </motion.div>
  );
}