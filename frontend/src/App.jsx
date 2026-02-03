import React, { useState } from "react";
import GameResultPanel from "./components/GameResultPanel";
import OpponentProfilePanel from "./components/OpponentProfilePanel";
import ChessBoardViewer from "./components/ChessBoardViewer";
import { Chess } from "chess.js";

const API_BASE_URL = "http://127.0.0.1:8000";

export default function App() {
  const [mode, setMode] = useState("single"); // "single" | "opponent"

  // Single game analysis
  const [pgn, setPgn] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Opponent profile
  const [pgnBatch, setPgnBatch] = useState("");
  const [pgnBatchPreview, setPgnBatchPreview] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

  // Global board
  const [boardPgn, setBoardPgn] = useState("");
  const [boardOrientation, setBoardOrientation] = useState("white");
  const [boardLabel, setBoardLabel] = useState("Live board");

  const [selectedGame, setSelectedGame] = useState(null);
  const [selectedOpening, setSelectedOpening] = useState(null);

  // ---------- file uploads ----------

  const handleSingleFileChange = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === "string") {
        setPgn(text);
        setError("");
      }
    };
    reader.onerror = () => {
      setError("Could not read this file.");
    };
    reader.readAsText(file);
  };

  const handleBatchFileChange = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const MAX_MB = 3;
    if (file.size > MAX_MB * 1024 * 1024) {
      setProfileError(
        `File is too large (${(file.size / 1024 / 1024).toFixed(
          1
        )} MB). Please split PGN into chunks of about ${MAX_MB} MB.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === "string") {
        setPgnBatch(text);

        const MAX_PREVIEW_CHARS = 5000;
        if (text.length > MAX_PREVIEW_CHARS) {
          setPgnBatchPreview(
            text.slice(0, MAX_PREVIEW_CHARS) +
              "\n\n...[preview truncated, full PGN will still be sent to server]"
          );
        } else {
          setPgnBatchPreview(text);
        }

        setProfileError("");
      }
    };
    reader.onerror = () => {
      setProfileError("Could not read this file.");
    };
    reader.readAsText(file);
  };

  // ---------- API calls ----------

  const handleAnalyze = async () => {
    setError("");
    setResult(null);

    if (!pgn.trim()) {
      setError("Please paste a PGN or upload a file first.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/analyze-game`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pgn })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Server returned an error.");
      }

      const data = await res.json();
      setResult(data);

      // push to board
      setBoardPgn(pgn);
      setBoardOrientation("white");
      setBoardLabel(
        data && data.white && data.black
          ? `${data.white} vs ${data.black} (${data.result || ""})`
          : "Single game"
      );
    } catch (err) {
      console.error("Analyze error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleBuildProfile = async () => {
    setProfileError("");
    setProfile(null);

    if (!pgnBatch.trim()) {
      setProfileError("Please paste multiple PGNs or upload a PGN file first.");
      return;
    }
    if (!playerName.trim()) {
      setProfileError("Please enter the opponent's name (exactly as in PGN).");
      return;
    }

    try {
      setProfileLoading(true);
      const res = await fetch(`${API_BASE_URL}/opponent/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pgn_batch: pgnBatch,
          player_name: playerName
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || `Server returned status ${res.status}`);
      }

      const data = await res.json();
      setProfile(data);
    } catch (err) {
      console.error("Profile error:", err);
      setProfileError(err.message || "Something went wrong.");
    } finally {
      setProfileLoading(false);
    }
  };

  // When user clicks a game in opponent panel
  const handleSelectOpponentGame = (game, opening) => {
    if (!game || !game.pgn) return;
  
    // ✅ вот это нужно для доски
    setSelectedGame(game);
    setSelectedOpening(opening || null);
  
    // (опционально) если хочешь сохранять label/ориентацию отдельно — можно оставить
    setBoardPgn(game.pgn);
    setBoardOrientation(game.color === "black" ? "black" : "white");
    const oppName = game.opponent_name || "opponent";
    const labelOpening = opening?.opening || "";
    setBoardLabel(`vs ${oppName} as ${game.color} · ${labelOpening} (${game.result})`);
  };

  const tabButtonStyle = (isActive) => ({
    padding: "0.5rem 1rem",
    borderRadius: "999px",
    border: isActive ? "1px solid #60a5fa" : "1px solid #1f2937",
    backgroundColor: isActive ? "rgba(37,99,235,0.25)" : "rgba(15,23,42,0.9)",
    color: "#e5e7eb",
    fontSize: "0.85rem",
    cursor: "pointer",
    fontWeight: isActive ? 600 : 400
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        margin: 0,
        padding: "2rem 1.5rem 3rem",
        background:
          "radial-gradient(circle at top left, #1d4ed8 0, #020617 40%, #000 100%)",
        color: "#e5e7eb",
        fontFamily:
          "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        display: "flex",
        justifyContent: "center"
      }}
    >
      <div style={{ width: "100%", maxWidth: "1120px" }}>
        {/* Hero */}
        <header style={{ marginBottom: "1.8rem" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.25rem 0.75rem",
              borderRadius: "999px",
              border: "1px solid rgba(148,163,184,0.4)",
              backgroundColor: "rgba(15,23,42,0.8)",
              fontSize: "0.75rem",
              marginBottom: "0.75rem"
            }}
          >
            <span
              style={{
                width: "0.5rem",
                height: "0.5rem",
                borderRadius: "999px",
                background: "#22c55e"
              }}
            />
            Cheatix.ai · PGN lab
          </div>
          <h1
            style={{
              fontSize: "2.2rem",
              lineHeight: 1.1,
              marginBottom: "0.6rem"
            }}
          >
            Turn raw PGNs into{" "}
            <span style={{ color: "#60a5fa" }}>instant prep insight</span>.
          </h1>
          <p
            style={{
              maxWidth: "640px",
              color: "#9ca3af",
              fontSize: "0.98rem"
            }}
          >
            Analyze single games or build an opening profile for your opponent.
            Paste your games or upload PGN files – focus on prep, not data
            cleaning.
          </p>
        </header>

        {/* Mode switch */}
        <div
          style={{
            marginBottom: "1.2rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap"
          }}
        >
          <div
            style={{
              display: "inline-flex",
              gap: "0.5rem",
              padding: "0.3rem",
              borderRadius: "999px",
              backgroundColor: "rgba(15,23,42,0.9)",
              border: "1px solid #1f2937"
            }}
          >
            <button
              type="button"
              style={tabButtonStyle(mode === "single")}
              onClick={() => setMode("single")}
            >
              Single game
            </button>
            <button
              type="button"
              style={tabButtonStyle(mode === "opponent")}
              onClick={() => setMode("opponent")}
            >
              Opponent profile
            </button>
          </div>
          <p style={{ fontSize: "0.8rem", color: "#9ca3af" }}>
            v1: structure · v2: openings prep · board always on
          </p>
        </div>

        {/* Main two-column layout */}
        {mode === "single" ? (
          // ---------- SINGLE GAME ----------
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 0.9fr)",
              gap: "1.5rem",
              alignItems: "flex-start"
            }}
          >
            {/* Left: PGN input */}
            <div
              style={{
                backgroundColor: "rgba(15,23,42,0.95)",
                borderRadius: "1.2rem",
                padding: "1.2rem",
                border: "1px solid rgba(31,41,55,0.9)",
                boxShadow: "0 24px 60px rgba(15,23,42,0.9)"
              }}
            >
              <h2
                style={{
                  fontSize: "1.05rem",
                  marginBottom: "0.6rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}
              >
                <span>1. Load your PGN</span>
                <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                  Single game view
                </span>
              </h2>

              <div
                style={{
                  marginBottom: "0.7rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.25rem"
                }}
              >
                <label
                  style={{
                    fontSize: "0.8rem",
                    color: "#9ca3af"
                  }}
                >
                  Upload PGN file (single game):
                </label>
                <input
                  type="file"
                  accept=".pgn,.txt"
                  onChange={handleSingleFileChange}
                  style={{
                    fontSize: "0.8rem",
                    color: "#e5e7eb",
                    backgroundColor: "transparent"
                  }}
                />
              </div>

              <textarea
                  value={pgn}
                  onChange={(e) => setPgn(e.target.value)}
                  placeholder={
                    '[Event "..."]\n[Site "..."]\n...\n\n1. e4 e5 2. Nf3 Nc6 ...'
                  }
                  spellCheck={false}
                  style={{
                      width: "100%",
                      minHeight: "260px",
                      borderRadius: "0.9rem",
                      padding: "0.75rem 0.9rem",
                      border: "1px solid #374151",
                      backgroundColor: "#020617",
                      color: "#e5e7eb",
                      resize: "vertical",
                      fontFamily:
                      "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace",
                      fontSize: "0.86rem",
                      lineHeight: 1.4,
                      outline: "none"
                      }}
                />


              {error && (
                <p style={{ color: "#f97373", marginTop: "0.5rem" }}>{error}</p>
              )}

              <div
                style={{
                  marginTop: "0.8rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  flexWrap: "wrap"
                }}
              >
                <button
                  onClick={handleAnalyze}
                  disabled={loading}
                  style={{
                    padding: "0.65rem 1.3rem",
                    borderRadius: "999px",
                    border: "none",
                    background: loading
                      ? "rgba(37,99,235,0.6)"
                      : "linear-gradient(90deg, #2563eb, #22c55e)",
                    color: "white",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                    letterSpacing: "0.02em",
                    cursor: loading ? "default" : "pointer",
                    boxShadow: "0 18px 40px rgba(37,99,235,0.7)"
                  }}
                >
                  {loading ? "Analyzing..." : "Analyze game"}
                </button>

                <p style={{ fontSize: "0.8rem", color: "#6b7280" }}>
                  We parse the game on the server and send back clean JSON –
                  board updates automatically.
                </p>
              </div>
            </div>

            {/* Right: game result */}
            <div
              style={{
                backgroundColor: "rgba(15,23,42,0.95)",
                borderRadius: "1.2rem",
                padding: "1.2rem",
                border: "1px solid rgba(31,41,55,0.9)",
                boxShadow: "0 24px 60px rgba(15,23,42,0.9)",
                maxHeight: "80vh",
                overflow: "auto"
              }}
            >
              <h2 style={{ fontSize: "1.05rem", marginBottom: "0.6rem" }}>
                2. Game overview
              </h2>
              <GameResultPanel result={result} />
            </div>
          </section>
        ) : (
          // ---------- OPPONENT PROFILE ----------
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 0.9fr)",
              gap: "1.5rem",
              alignItems: "flex-start"
            }}
          >
            {/* Left: PGN batch + name */}
            <div
              style={{
                backgroundColor: "rgba(15,23,42,0.95)",
                borderRadius: "1.2rem",
                padding: "1.2rem",
                border: "1px solid rgba(31,41,55,0.9)",
                boxShadow: "0 24px 60px rgba(15,23,42,0.9)"
              }}
            >
              <h2
                style={{
                  fontSize: "1.05rem",
                  marginBottom: "0.6rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}
              >
                <span>1. Load many PGNs</span>
                <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>
                  One opponent, many games
                </span>
              </h2>

              <div
                style={{
                  marginBottom: "0.7rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.25rem"
                }}
              >
                <label
                  style={{
                    fontSize: "0.8rem",
                    color: "#9ca3af"
                  }}
                >
                  Upload PGN file (multiple games):
                </label>
                <input
                  type="file"
                  accept=".pgn,.txt"
                  onChange={handleBatchFileChange}
                  style={{
                    fontSize: "0.8rem",
                    color: "#e5e7eb",
                    backgroundColor: "transparent"
                  }}
                />
              </div>

              <textarea
                value={pgnBatchPreview}
                onChange={(e) => {
                  setPgnBatch(e.target.value);
                  setPgnBatchPreview(e.target.value);
                }}
                placeholder={`Paste multiple PGNs here, one after another.

[Event "..."]
[Site "..."]
[Date "..."]
[White "Opponent, Name"]
[Black "You"]
[Result "1-0"]

1. d4 d5 2. c4 ...

[Event "..."]
[Site "..."]
...
`}
                spellCheck={false}
                style={{
                  width: "100%",
                  minHeight: "220px",
                  borderRadius: "0.9rem",
                  padding: "0.75rem 0.9rem",
                  border: "1px solid #374151",
                  backgroundColor: "#020617",
                  color: "#e5e7eb",
                  resize: "vertical",
                  fontFamily:
                    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace",
                  fontSize: "0.86rem",
                  lineHeight: 1.4,
                  outline: "none"
                }}
              />

              <div style={{ marginTop: "0.75rem", marginBottom: "0.5rem" }}>
                <label
                  style={{
                    fontSize: "0.85rem",
                    color: "#9ca3af",
                    display: "block",
                    marginBottom: "0.3rem"
                  }}
                >
                  Opponent name (exactly as in PGN headers):
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder='e.g. "Carlsen, Magnus"'
                  style={{
                    width: "100%",
                    borderRadius: "999px",
                    padding: "0.5rem 0.9rem",
                    border: "1px solid #374151",
                    backgroundColor: "#020617",
                    color: "#e5e7eb",
                    fontSize: "0.85rem",
                    outline: "none"
                  }}
                />
              </div>

              {profileError && (
                <p style={{ color: "#f97373", marginTop: "0.25rem" }}>
                  {profileError}
                </p>
              )}

              <div
                style={{
                  marginTop: "0.8rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  flexWrap: "wrap"
                }}
              >
                <button
                  onClick={handleBuildProfile}
                  disabled={profileLoading}
                  style={{
                    padding: "0.65rem 1.3rem",
                    borderRadius: "999px",
                    border: "none",
                    background: profileLoading
                      ? "rgba(34,197,94,0.6)"
                      : "linear-gradient(90deg, #22c55e, #2563eb)",
                    color: "white",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                    letterSpacing: "0.02em",
                    cursor: profileLoading ? "default" : "pointer",
                    boxShadow: "0 18px 40px rgba(34,197,94,0.7)"
                  }}
                >
                  {profileLoading ? "Building profile..." : "Build profile"}
                </button>

                <p style={{ fontSize: "0.8rem", color: "#6b7280" }}>
                  Click openings + games to push them onto the board below.
                </p>
              </div>
            </div>

            {/* Right: profile */}
            <div
              style={{
                backgroundColor: "rgba(15,23,42,0.95)",
                borderRadius: "1.2rem",
                padding: "1.2rem",
                border: "1px solid rgba(31,41,55,0.9)",
                boxShadow: "0 24px 60px rgba(15,23,42,0.9)",
                maxHeight: "80vh",
                overflow: "auto"
              }}
            >
              <h2 style={{ fontSize: "1.05rem", marginBottom: "0.6rem" }}>
                2. Opening profile
              </h2>

              <OpponentProfilePanel
                profile={profile}
                onSelectGame={handleSelectOpponentGame}
              />
            </div>
          </section>
        )}

        {/* Always-visible board */}
        <section style={{ marginTop: "2rem" }}>
          <ChessBoardViewer
            game={selectedGame}
            opening={selectedOpening}
            playerName={profile?.player_name || ""}
/>

        </section>
      </div>
    </div>
  );
}