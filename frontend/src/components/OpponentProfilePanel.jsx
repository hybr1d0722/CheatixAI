import React, { useEffect, useMemo, useState } from "react";

/**
 * Props:
 *  - profile: data from /opponent/profile
 *  - onSelectGame: (gameSummary, opening) => void
 *      gameSummary: { game_index, color, result, opponent_name, event, date, eco, opening, pgn }
 */

export default function OpponentProfilePanel({ profile, onSelectGame }) {
  // ---------- state ----------
  const [selectedColor, setSelectedColor] = useState("black"); // "white" | "black"
  const [selectedOpeningIndex, setSelectedOpeningIndex] = useState(null);
  const [selectedGameKey, setSelectedGameKey] = useState(null);
  const [search, setSearch] = useState("");
  const [gamesSortKey, setGamesSortKey] = useState("index"); // index | color | opponent | date
  const [gamesSortDir, setGamesSortDir] = useState("asc"); // asc | desc

  // ---------- реакция на смену профиля ----------
  useEffect(() => {
    if (!profile) {
      // сбрасываем всё, когда профиля нет
      setSelectedOpeningIndex(null);
      setSelectedGameKey(null);
      setSearch("");
      setGamesSortKey("index");
      setGamesSortDir("asc");
      return;
    }

    const whiteOpenings = profile.white_openings || [];
    const blackOpenings = profile.black_openings || [];

    // по умолчанию фокус на чёрных (обычно готовимся против них как белыми)
    if (blackOpenings.length > 0) {
      setSelectedColor("black");
      setSelectedOpeningIndex(0);
      setSearch("");
      setGamesSortKey("index");
      setGamesSortDir("asc");

      const firstOpening = blackOpenings[0];
      const firstGame =
        firstOpening.games_detail && firstOpening.games_detail[0];

      if (firstGame && onSelectGame) {
        setSelectedGameKey(makeGameKey(firstGame));
        onSelectGame(firstGame, firstOpening);
      } else {
        setSelectedGameKey(null);
      }
    } else if (whiteOpenings.length > 0) {
      setSelectedColor("white");
      setSelectedOpeningIndex(0);
      setSearch("");
      setGamesSortKey("index");
      setGamesSortDir("asc");

      const firstOpening = whiteOpenings[0];
      const firstGame =
        firstOpening.games_detail && firstOpening.games_detail[0];

      if (firstGame && onSelectGame) {
        setSelectedGameKey(makeGameKey(firstGame));
        onSelectGame(firstGame, firstOpening);
      } else {
        setSelectedGameKey(null);
      }
    } else {
      setSelectedOpeningIndex(null);
      setSelectedGameKey(null);
    }
    // profile в зависимостях достаточно – onSelectGame менять не будем
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  // ---------- производные данные из профиля (безусловно, чтобы не ломать хуки) ----------

  const {
    player_name = "",
    total_games = 0,
    white_games = 0,
    black_games = 0,
    white_score_percent = 0,
    black_score_percent = 0
  } = profile || {};

  const whiteOpenings = profile?.white_openings || [];
  const blackOpenings = profile?.black_openings || [];

  // какая сейчас выбрана группа дебютов + конкретный дебют
  let selectedOpening = null;
  if (selectedOpeningIndex !== null) {
    const openingsList =
      selectedColor === "white" ? whiteOpenings : blackOpenings;
    if (
      openingsList &&
      selectedOpeningIndex >= 0 &&
      selectedOpeningIndex < openingsList.length
    ) {
      selectedOpening = openingsList[selectedOpeningIndex];
    }
  }

  const gamesInOpening = selectedOpening?.games_detail || [];

  // поиск
  const searchLower = search.trim().toLowerCase();
  const filteredGames = useMemo(() => {
    if (!searchLower) return gamesInOpening;
    return gamesInOpening.filter((g) => {
      const blob = `${g.game_index} ${g.color || ""} ${
        g.opponent_name || ""
      } ${g.event || ""} ${g.date || ""} ${g.result || ""} ${
        g.eco || ""
      } ${g.opening || ""}`.toLowerCase();
      return blob.includes(searchLower);
    });
  }, [gamesInOpening, searchLower]);

  // сортировка
  const sortedGames = useMemo(() => {
    const base = filteredGames.slice();

    base.sort((a, b) => {
      let va;
      let vb;

      switch (gamesSortKey) {
        case "color":
          va = (a.color || "").toLowerCase();
          vb = (b.color || "").toLowerCase();
          break;
        case "opponent":
          va = (a.opponent_name || "").toLowerCase();
          vb = (b.opponent_name || "").toLowerCase();
          break;
        case "date":
          va = dateKey(a.date);
          vb = dateKey(b.date);
          break;
        case "index":
        default:
          va = a.game_index || 0;
          vb = b.game_index || 0;
          break;
      }

      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    });

    if (gamesSortDir === "desc") base.reverse();
    return base;
  }, [filteredGames, gamesSortKey, gamesSortDir]);

  // ---------- обработчики кликов ----------

  const handleOpeningClick = (color, index, opening) => {
    setSelectedColor(color);
    setSelectedOpeningIndex(index);
    setSearch("");

    const firstGame = opening.games_detail && opening.games_detail[0];
    if (firstGame) {
      const key = makeGameKey(firstGame);
      setSelectedGameKey(key);
      if (onSelectGame) {
        onSelectGame(firstGame, opening);
      }
    } else {
      setSelectedGameKey(null);
    }
  };

  const handleGameClick = (game) => {
    const key = makeGameKey(game);
    setSelectedGameKey(key);
    if (onSelectGame) {
      onSelectGame(game, selectedOpening);
    }
  };

  // ---------- РЕНДЕР ----------

  // ВАЖНО: тут уже НЕТ хуков, только условный JSX.
  if (!profile) {
    return (
      <p style={{ color: "#9ca3af" }}>
        Paste multiple PGNs or upload a PGN file, then click{" "}
        <strong>Build profile</strong> to see opponent openings and games here.
      </p>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Summary card */}
      <div
        style={{
          padding: "0.9rem",
          borderRadius: "0.9rem",
          background:
            "radial-gradient(circle at top left, #22c55e, #020617 60%)",
          border: "1px solid #1f2937",
          boxShadow: "0 18px 45px rgba(15,23,42,0.9)"
        }}
      >
        <h3 style={{ marginTop: 0, marginBottom: "0.4rem" }}>
          Opponent profile: {player_name}
        </h3>
        <p style={{ margin: 0 }}>
          <strong>Total games:</strong> {total_games}
        </p>
        <p style={{ margin: 0 }}>
          <strong>As White:</strong> {white_games} games, score{" "}
          {white_score_percent}%
        </p>
        <p style={{ margin: 0 }}>
          <strong>As Black:</strong> {black_games} games, score{" "}
          {black_score_percent}%
        </p>
      </div>

      {/* As White – openings */}
      <div>
        <h4 style={{ marginBottom: "0.4rem" }}>
          As White – openings (click to inspect)
        </h4>
        {whiteOpenings.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: "0.85rem" }}>
            No games as White found.
          </p>
        ) : (
          <div
            style={{
              borderRadius: "0.75rem",
              border: "1px solid #1f2937",
              overflow: "auto",
              maxHeight: "22vh",
              boxShadow: "0 18px 45px rgba(15,23,42,0.9)"
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.85rem",
                background: "#020617"
              }}
            >
              <thead>
                <tr>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.4rem 0.6rem",
                      borderBottom: "1px solid #1f2937"
                    }}
                  >
                    Opening
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.4rem 0.6rem",
                      borderBottom: "1px solid #1f2937"
                    }}
                  >
                    Games
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.4rem 0.6rem",
                      borderBottom: "1px solid #1f2937"
                    }}
                  >
                    Score %
                  </th>
                </tr>
              </thead>
              <tbody>
                {whiteOpenings.map((item, idx) => {
                  const isSelected =
                    selectedColor === "white" && idx === selectedOpeningIndex;
                  return (
                    <tr
                      key={`${item.eco}-w-${idx}`}
                      onClick={() => handleOpeningClick("white", idx, item)}
                      style={{
                        cursor: "pointer",
                        backgroundColor: isSelected
                          ? "rgba(37,99,235,0.25)"
                          : "transparent"
                      }}
                    >
                      <td
                        style={{
                          padding: "0.3rem 0.6rem",
                          borderBottom: "1px solid #020617"
                        }}
                      >
                        {item.opening}{" "}
                        {item.eco && item.eco !== "?" && (
                          <span style={{ color: "#9ca3af" }}>({item.eco})</span>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "0.3rem 0.6rem",
                          borderBottom: "1px solid #020617"
                        }}
                      >
                        {item.games}
                      </td>
                      <td
                        style={{
                          padding: "0.3rem 0.6rem",
                          borderBottom: "1px solid #020617"
                        }}
                      >
                        {item.score_percent}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* As Black – openings */}
      <div>
        <h4 style={{ marginBottom: "0.4rem" }}>
          As Black – openings (click to inspect)
        </h4>
        {blackOpenings.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: "0.85rem" }}>
            No games as Black found.
          </p>
        ) : (
          <div
            style={{
              borderRadius: "0.75rem",
              border: "1px solid #1f2937",
              overflow: "auto",
              maxHeight: "26vh",
              boxShadow: "0 18px 45px rgba(15,23,42,0.9)"
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.85rem",
                background: "#020617"
              }}
            >
              <thead>
                <tr>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.4rem 0.6rem",
                      borderBottom: "1px solid #1f2937"
                    }}
                  >
                    Opening
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.4rem 0.6rem",
                      borderBottom: "1px solid #1f2937"
                    }}
                  >
                    Games
                  </th>
                  <th
                    style={{
                      textAlign: "left",
                      padding: "0.4rem 0.6rem",
                      borderBottom: "1px solid #1f2937"
                    }}
                  >
                    Score %
                  </th>
                </tr>
              </thead>
              <tbody>
                {blackOpenings.map((item, idx) => {
                  const isSelected =
                    selectedColor === "black" && idx === selectedOpeningIndex;
                  return (
                    <tr
                      key={`${item.eco}-b-${idx}`}
                      onClick={() => handleOpeningClick("black", idx, item)}
                      style={{
                        cursor: "pointer",
                        backgroundColor: isSelected
                          ? "rgba(37,99,235,0.25)"
                          : "transparent"
                      }}
                    >
                      <td
                        style={{
                          padding: "0.3rem 0.6rem",
                          borderBottom: "1px solid #020617"
                        }}
                      >
                        {item.opening}{" "}
                        {item.eco && item.eco !== "?" && (
                          <span style={{ color: "#9ca3af" }}>({item.eco})</span>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "0.3rem 0.6rem",
                          borderBottom: "1px solid #020617"
                        }}
                      >
                        {item.games}
                      </td>
                      <td
                        style={{
                          padding: "0.3rem 0.6rem",
                          borderBottom: "1px solid #020617"
                        }}
                      >
                        {item.score_percent}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Games list по выбранному дебюту */}
      {selectedOpening && (
        <div style={{ marginTop: "0.9rem" }}>
          <div
            style={{
              marginBottom: "0.4rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.6rem",
              flexWrap: "wrap"
            }}
          >
            <h5
              style={{
                marginTop: 0,
                marginBottom: 0,
                fontSize: "0.9rem"
              }}
            >
              Games in this opening (click to load on board)
            </h5>

            {/* сортировка */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.35rem",
                flexWrap: "wrap"
              }}
            >
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "#9ca3af"
                }}
              >
                Sort:
              </span>
              <select
                value={gamesSortKey}
                onChange={(e) => setGamesSortKey(e.target.value)}
                style={{
                  borderRadius: "999px",
                  padding: "0.25rem 0.6rem",
                  border: "1px solid #1f2937",
                  backgroundColor: "#020617",
                  color: "#e5e7eb",
                  fontSize: "0.78rem",
                  outline: "none"
                }}
              >
                <option value="index">#</option>
                <option value="color">Color</option>
                <option value="opponent">Opponent</option>
                <option value="date">Year</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setGamesSortDir((dir) => (dir === "asc" ? "desc" : "asc"))
                }
                style={{
                  padding: "0.2rem 0.5rem",
                  borderRadius: "999px",
                  border: "1px solid #1f2937",
                  backgroundColor: "#111827",
                  color: "#e5e7eb",
                  fontSize: "0.78rem",
                  cursor: "pointer"
                }}
              >
                {gamesSortDir === "asc" ? "↑" : "↓"}
              </button>
            </div>
          </div>

          {/* поиск */}
          <div style={{ marginBottom: "0.4rem" }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by opponent, event, result, ECO or # ..."
              style={{
                width: "100%",
                borderRadius: "999px",
                padding: "0.4rem 0.75rem",
                border: "1px solid #1f2937",
                backgroundColor: "#020617",
                color: "#e5e7eb",
                fontSize: "0.8rem",
                outline: "none"
              }}
            />
          </div>

          <div
            style={{
              borderRadius: "0.75rem",
              border: "1px solid #1f2937",
              backgroundColor: "#020617",
              maxHeight: "14rem",
              overflow: "auto",
              boxShadow: "0 18px 45px rgba(15,23,42,0.9)"
            }}
          >
            {sortedGames.length === 0 ? (
              <p
                style={{
                  color: "#9ca3af",
                  fontSize: "0.8rem",
                  padding: "0.5rem 0.7rem",
                  margin: 0
                }}
              >
                No games match this search.
              </p>
            ) : (
              sortedGames.map((g) => {
                const key = makeGameKey(g);
                const isCurrent = key === selectedGameKey;
                return (
                  <div
                    key={key}
                    onClick={() => handleGameClick(g)}
                    style={{
                      padding: "0.45rem 0.7rem",
                      borderBottom: "1px solid #0b1120",
                      cursor: "pointer",
                      backgroundColor: isCurrent
                        ? "rgba(37,99,235,0.3)"
                        : "transparent"
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.85rem",
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "0.5rem"
                      }}
                    >
                      <span>
                        #{g.game_index} vs {g.opponent_name}
                      </span>
                      <span style={{ color: "#9ca3af" }}>
                        {g.color} · {g.result}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "0.78rem",
                        color: "#9ca3af",
                        marginTop: "0.15rem"
                      }}
                    >
                      {g.eco && g.eco !== "?" ? `${g.eco} · ` : ""}
                      {g.opening || "Opening unknown"} · {g.event || "event"} ·{" "}
                      {g.date || "date"}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- helpers ----------

function makeGameKey(g) {
  return `${g.game_index}-${g.result || ""}-${g.opponent_name || ""}-${
    g.event || ""
  }-${g.date || ""}`;
}

function dateKey(dateStr) {
  if (!dateStr) return 0;
  const parts = dateStr.split(/[^0-9]/).filter(Boolean);
  const year = parseInt(parts[0] || "0", 10);
  const month = parseInt(parts[1] || "0", 10);
  const day = parseInt(parts[2] || "0", 10);
  if (!year) return 0;
  return year * 10000 + month * 100 + day;
}
