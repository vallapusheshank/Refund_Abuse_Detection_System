import React from "react";
import Button from "../ui/Button";

export default function HeroBanner({ onNewPrediction, onHistory }) {
  return (
    <div className="heroBanner">
      <div className="heroGlow" />
      <div className="heroContent">
        <div className="heroText">
          <div className="heroEyebrow">AI-Powered Fraud Operations</div>
          <h1 className="heroTitle">Refund Abuse Intelligence Console</h1>
          <p className="heroSub">
            Monitor fraud risk, review refund behavior, approve safe requests, and investigate suspicious activity with explainable AI.
          </p>

          <div className="btnRow">
            <Button onClick={onNewPrediction}>New Prediction</Button>
            <Button variant="ghost" onClick={onHistory}>
              Open History
            </Button>
          </div>
        </div>

        <div className="heroMiniStats">
          <div className="heroMiniCard">
            <span>Detection Engine</span>
            <strong>Active</strong>
          </div>
          <div className="heroMiniCard">
            <span>Explainability</span>
            <strong>SHAP Enabled</strong>
          </div>
          <div className="heroMiniCard">
            <span>Decision Flow</span>
            <strong>Auto + Manual</strong>
          </div>
        </div>
      </div>
    </div>
  );
}