import React from "react";

export default function Button({
  children,
  className = "",
  variant = "primary",
  ...props
}) {
  return (
    <button
      {...props}
      className={`btn ${variant === "ghost" ? "btnGhost" : "btnPrimary"} ${className}`}
    >
      {children}
    </button>
  );
}