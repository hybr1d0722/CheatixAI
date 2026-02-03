import React from "react";

export default function GameResultPanel({ result }) {
  if (!result) {
    return (
      <p style={{ color: "#9ca3af" }}>
        Paste a PGN on the left and click &quot;Analyze game&quot; to see the
        summary here.
      </p>
    );
  }

  const field = (label, value) => (
    <div style={{ marginBottom: "0.25rem" }}>
      <span
        style={{
          fontSize: "0.78rem",
          color: "#9ca3af",
          textTransform: "uppercase"
        }}
      >
        {label}
      </span>
      <div style={{ fontSize: "0.9rem" }}>{value || "—"}</div>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <div
        style={{
          padding: "0.75rem",
          borderRadius: "0.9rem",
          background:
            "radial-gradient(circle at top left, #2563eb, #020617 65%)",
          border: "1px solid #1f2937",
          boxShadow: "0 18px 40px rgba(15,23,42,0.9)"
        }}
      >
        <div style={{ fontSize: "0.9rem", marginBottom: "0.2rem" }}>
          <strong>{result.white || "White"}</strong> vs{" "}
          <strong>{result.black || "Black"}</strong>
        </div>
        <div style={{ fontSize: "0.85rem", color: "#e5e7eb" }}>
          Result: <strong>{result.result || "?"}</strong> ·{" "}
          {result.opening || "Opening unknown"}{" "}
          {result.eco && result.eco !== "?" && `(${result.eco})`}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: "0.75rem"
        }}
      >
        <div
          style={{
            padding: "0.6rem 0.7rem",
            borderRadius: "0.75rem",
            backgroundColor: "#020617",
            border: "1px solid #1f2937"
          }}
        >
          {field("Event", result.event)}
          {field("Site", result.site)}
          {field("Date", result.date)}
          {field("Round", result.round)}
        </div>

        <div
          style={{
            padding: "0.6rem 0.7rem",
            borderRadius: "0.75rem",
            backgroundColor: "#020617",
            border: "1px solid #1f2937"
          }}
        >
          {field("White", result.white)}
          {field("Black", result.black)}
          {field("ECO", result.eco)}
          {field("Moves", result.moves_count)}
        </div>
      </div>
    </div>
  );
}
