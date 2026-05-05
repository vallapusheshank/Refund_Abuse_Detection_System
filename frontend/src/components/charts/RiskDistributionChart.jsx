import React from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Tooltip,
  Legend,
  Cell,
} from "recharts";

const COLORS = {
  HIGH: "#ef4444",
  MEDIUM: "#f59e0b",
  LOW: "#22c55e",
};

export default function RiskDistributionChart({ rows = [] }) {
  const high = rows.filter((r) => String(r.risk_level).toUpperCase() === "HIGH").length;
  const medium = rows.filter((r) => String(r.risk_level).toUpperCase() === "MEDIUM").length;
  const low = rows.filter((r) => String(r.risk_level).toUpperCase() === "LOW").length;

  const data = [
    { name: "HIGH", value: high },
    { name: "MEDIUM", value: medium },
    { name: "LOW", value: low },
  ];

  return (
    <div className="chartBox">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" outerRadius={90}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={COLORS[entry.name]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}