import React from "react";

export default function Loader() {
  return (
    <div className="loaderWrap">
      <div className="loaderSpinner" />
      <div className="loaderText">Loading...</div>
    </div>
  );
}