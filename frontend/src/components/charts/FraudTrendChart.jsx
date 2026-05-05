import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export default function FraudTrendChart({ rows = [] }) {
  const data = rows
    .slice()
    .reverse()
    .slice(-12)
    .map((r, index) => ({
      name: `${index + 1}`,
      probability: Number(r.fraud_probability ?? r.probability ?? 0) * 100,
    }));

  return (
    <div className="chartBox">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="name" stroke="#64748b" />
          <YAxis stroke="#64748b" />
          <Tooltip formatter={(value) => [`${Number(value).toFixed(2)}%`, "Fraud Probability"]} />
          <Line
            type="monotone"
            dataKey="probability"
            stroke="#2563eb"
            strokeWidth={3}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}