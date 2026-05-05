import React from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <Card className="panel">
      <div className="panelTitle">Page Not Found</div>
      <div className="panelSub">The page you requested does not exist.</div>
      <div style={{ marginTop: 16 }}>
        <Button onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
      </div>
    </Card>
  );
}