import React from "react";

export default function Pill({ value }) {
  const v = String(value || "").toUpperCase();

  return (
    <span
      className={`pill ${
        v === "HIGH" ? "pillHigh" : v === "MEDIUM" ? "pillMedium" : "pillLow"
      }`}
    >
      {v || "UNKNOWN"}
    </span>
  );
}