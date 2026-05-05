import React from "react";

export default function RiskBadge({ level }) {
  const value = String(level || "").toUpperCase();

  return (
    <span
      className={`riskBadge ${
        value === "HIGH" ? "riskHigh" : value === "MEDIUM" ? "riskMedium" : "riskLow"
      }`}
    >
      {value || "UNKNOWN"}
    </span>
  );
}