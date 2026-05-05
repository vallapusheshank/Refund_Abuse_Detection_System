import React from "react";
import Card from "../components/ui/Card";

export default function Profile() {
  const user = JSON.parse(
    localStorage.getItem("refundguard_user") ||
      '{"username":"admin","role":"admin"}'
  );

  return (
    <div className="pageGrid">
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Profile</h1>
          <p className="pageSub">Administrator account overview</p>
        </div>
      </div>

      <div className="detailsGrid">
        <Card className="panel">
          <div className="panelTitle">Admin Information</div>
          <div className="kvGrid">
            <div className="kvItem">
              <div className="kvKey">Username</div>
              <div className="kvVal">{user.username}</div>
            </div>
            <div className="kvItem">
              <div className="kvKey">Role</div>
              <div className="kvVal">{user.role}</div>
            </div>
            <div className="kvItem">
              <div className="kvKey">Workspace</div>
              <div className="kvVal">RefundGuard</div>
            </div>
            <div className="kvItem">
              <div className="kvKey">Environment</div>
              <div className="kvVal">Authenticated Admin Console</div>
            </div>
          </div>
        </Card>

        <Card className="panel">
          <div className="panelTitle">Session Overview</div>
          <div className="profileSummaryGrid">
            <div className="profileSummaryCard">
              <span>Login Status</span>
              <strong>Active</strong>
            </div>
            <div className="profileSummaryCard">
              <span>Theme</span>
              <strong>{localStorage.getItem("rg-theme") || "light"}</strong>
            </div>
            <div className="profileSummaryCard">
              <span>Route Security</span>
              <strong>Enabled</strong>
            </div>
            <div className="profileSummaryCard">
              <span>API Connectivity</span>
              <strong>Connected</strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}