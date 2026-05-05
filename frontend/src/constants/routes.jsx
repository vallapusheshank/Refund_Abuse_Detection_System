import { Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout.jsx";

import Dashboard from "../pages/Dashboard.jsx";
import Predict from "../pages/Predict.jsx";
import History from "../pages/History.jsx";
import BatchUpload from "../pages/BatchUpload.jsx";
import CaseDetails from "../pages/CaseDetails.jsx";
import Metrics from "../pages/Metrics.jsx";
import Profile from "../pages/Profile.jsx";
import Settings from "../pages/Settings.jsx";
import NotFound from "../pages/NotFound.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/predict" element={<Predict />} />
        <Route path="/history" element={<History />} />
        <Route path="/batch" element={<BatchUpload />} />
        <Route path="/case/:id" element={<CaseDetails />} />
        <Route path="/metrics" element={<Metrics />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/404" element={<NotFound />} />
      </Route>

      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}