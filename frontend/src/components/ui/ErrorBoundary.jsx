// src/components/ui/ErrorBoundary.jsx ✅ NEW FILE (Copy paste exactly)
import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("UI crashed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 24, fontFamily: "Inter, system-ui, Arial" }}>
          <div
            style={{
              maxWidth: 900,
              margin: "40px auto",
              background: "white",
              borderRadius: 18,
              border: "1px solid rgba(148,163,184,0.25)",
              boxShadow: "0 12px 40px rgba(2,6,23,0.12)",
              padding: 18,
            }}
          >
            <div style={{ fontWeight: 950, fontSize: 18, marginBottom: 6 }}>
              Something crashed in the UI
            </div>
            <div style={{ color: "#64748b", fontWeight: 700 }}>
              Check the browser Console for the real error line. Copy that line and send it to me.
            </div>

            <pre
              style={{
                marginTop: 14,
                padding: 12,
                background: "rgba(2,6,23,0.06)",
                borderRadius: 14,
                border: "1px solid rgba(148,163,184,0.25)",
                overflow: "auto",
                fontSize: 12,
              }}
            >
              {String(this.state.error || "Unknown error")}
            </pre>

            <button
              onClick={() => window.location.reload()}
              style={{
                marginTop: 14,
                padding: "10px 14px",
                borderRadius: 12,
                border: "1px solid rgba(148,163,184,0.35)",
                background: "#0b5fff",
                color: "white",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}