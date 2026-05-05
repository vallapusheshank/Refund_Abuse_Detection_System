import React, { useState } from "react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Toast from "../components/ui/Toast";

export default function Settings() {
  const [toast, setToast] = useState({
    show: false,
    type: "success",
    message: "",
  });

  const currentTheme = localStorage.getItem("rg-theme") || "light";
  const [theme, setTheme] = useState(currentTheme);

  const showToast = (type, message) => {
    setToast({ show: true, type, message });
    setTimeout(() => {
      setToast({ show: false, type: "success", message: "" });
    }, 2200);
  };

  const applyTheme = (nextTheme) => {
    setTheme(nextTheme);
    localStorage.setItem("rg-theme", nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    showToast("success", `Theme changed to ${nextTheme}`);
  };

  return (
    <div className="pageGrid">
      {toast.show ? <Toast type={toast.type} message={toast.message} /> : null}

      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Settings</h1>
          <p className="pageSub">Interface and workflow preferences</p>
        </div>
      </div>

      <div className="detailsGrid">
        <Card className="panel">
          <div className="panelTitle">Appearance</div>
          <div className="panelSub">Switch between light and dark workspace themes</div>

          <div className="settingsThemeGrid">
            <button
              type="button"
              className={`themeChoice ${theme === "light" ? "themeChoiceActive" : ""}`}
              onClick={() => applyTheme("light")}
            >
              <div className="themePreview lightPreview" />
              <div className="themeChoiceTitle">Light Mode</div>
              <div className="themeChoiceSub">Clean and bright analytics view</div>
            </button>

            <button
              type="button"
              className={`themeChoice ${theme === "dark" ? "themeChoiceActive" : ""}`}
              onClick={() => applyTheme("dark")}
            >
              <div className="themePreview darkPreview" />
              <div className="themeChoiceTitle">Dark Mode</div>
              <div className="themeChoiceSub">Focused low-glare monitoring view</div>
            </button>
          </div>
        </Card>

        <Card className="panel">
          <div className="panelTitle">System Capabilities</div>
          <div className="settingsList">
            <div className="settingsListItem">
              <span>History Filters</span>
              <strong>Enabled</strong>
            </div>
            <div className="settingsListItem">
              <span>CSV Export</span>
              <strong>Enabled</strong>
            </div>
            <div className="settingsListItem">
              <span>Batch Predictions</span>
              <strong>Enabled</strong>
            </div>
            <div className="settingsListItem">
              <span>SHAP Explanations</span>
              <strong>Enabled</strong>
            </div>
            <div className="settingsListItem">
              <span>Decision Workflow</span>
              <strong>Approve / Review / Reject</strong>
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <Button variant="ghost" onClick={() => showToast("success", "Settings are saved locally")}>
              Save Preferences
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}