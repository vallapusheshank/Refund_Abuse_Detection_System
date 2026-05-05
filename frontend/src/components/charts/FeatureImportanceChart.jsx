import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from "recharts";

function normalizeReasons(reasons = []) {
  return reasons
    .map((r) => {
      const shap = Number(r.shap_value ?? r.importance ?? 0);
      return {
        feature: String(r.feature ?? "unknown"),
        shap,
        absValue: Math.abs(shap),
      };
    })
    .sort((a, b) => b.absValue - a.absValue)
    .slice(0, 8);
}

export default function FeatureImportanceChart({ reasons = [] }) {
  const data = normalizeReasons(reasons);

  if (!data.length) {
    return <div className="muted">No SHAP contribution data available.</div>;
  }

  return (
    <div className="chartBox chartTall">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 10, right: 20, left: 40, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis type="number" stroke="#64748b" />
          <YAxis
            type="category"
            dataKey="feature"
            width={140}
            stroke="#64748b"
          />
          <Tooltip formatter={(value) => [Number(value).toFixed(4), "SHAP"]} />
          <Bar dataKey="shap" radius={[0, 10, 10, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.shap >= 0 ? "#ef4444" : "#22c55e"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}