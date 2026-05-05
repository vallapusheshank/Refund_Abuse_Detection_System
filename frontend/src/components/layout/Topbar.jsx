import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import Button from "../ui/Button";

export default function Topbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [query, setQuery] = useState("");

  const onSearch = () => {
    const q = query.trim();
    navigate(q ? `/history?q=${encodeURIComponent(q)}` : "/history");
  };

  const onLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="topbar">
      <div className="topSearch">
        <input
          className="topSearchInput"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search customer / order / case id..."
          onKeyDown={(e) => {
            if (e.key === "Enter") onSearch();
          }}
        />
        <button className="searchBtn" type="button" onClick={onSearch}>
          Search
        </button>
      </div>

      <div className="topbarProfile">
        <div className="avatarCircle">A</div>
        <div className="topbarProfileText">
          <div className="topbarUser">{user?.username || "Admin"}</div>
          <div className="topbarUserSub">Fraud Analyst</div>
        </div>
        <Button variant="ghost" onClick={onLogout}>
          Logout
        </Button>
      </div>
    </header>
  );
}