import React from "react";
import Card from "./Card";

export default function StatCard({ title, value, subtitle }) {
  return (
    <Card className="statCard">
      <div className="statTitle">{title}</div>
      <div className="statValue">{value}</div>
      {subtitle ? <div className="statSub">{subtitle}</div> : null}
    </Card>
  );
}