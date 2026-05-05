import React, { useRef, useState } from "react";

export default function DropZone({ onFile }) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const openPicker = () => {
    inputRef.current?.click();
  };

  const onChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      className={`dropZone ${drag ? "dropZoneActive" : ""}`}
      onClick={openPicker}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onFile(file);
      }}
      role="button"
      tabIndex={0}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={onChange}
        style={{ display: "none" }}
      />

      <div className="dropZoneIcon">⬆</div>
      <div className="dropZoneTitle">Drag & Drop CSV / Excel File</div>
      <div className="dropZoneSub">or click to browse from your device</div>
    </div>
  );
}