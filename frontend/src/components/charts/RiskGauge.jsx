import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

export default function RiskGauge({ value = 0 }) {

  const data = [
    { name: "Low", value: 0.4 },
    { name: "Medium", value: 0.35 },
    { name: "High", value: 0.25 }
  ];

  const COLORS = ["#22c55e", "#f59e0b", "#ef4444"];

  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            startAngle={180}
            endAngle={0}
            innerRadius={80}
            outerRadius={100}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={index} fill={COLORS[index]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>

      <div
        style={{
          textAlign: "center",
          marginTop: "-140px",
          fontWeight: 900,
          fontSize: "26px"
        }}
      >
        {(value * 100).toFixed(1)}%
      </div>

      <div
        style={{
          textAlign: "center",
          color: "#64748b",
          fontWeight: 600
        }}
      >
        Fraud Risk
      </div>
    </div>
  );
}