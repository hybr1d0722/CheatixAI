import React, { useEffect, useMemo, useState } from "react";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";

// стартовая позиция (FEN)
const START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/**
 * Props:
 *  - game: GameSummary | null  (из OpponentProfilePanel)
 *  - opening: OpeningStats | null
 *  - playerName: string (profile.player_name)
 */
export default function GameBoardPanel({ game, opening, playerName }) {
  const [moves, setMoves] = useState([]); // [{fen, san, fullLabel, ply}]
  const [currentIndex, setCurrentIndex] = useState(0); // 0 = начальная позиция
  const [autoPlay, setAutoPlay] = useState(false);
  const [orientation, setOrientation] = useState("white"); // "white" | "black"

  // создаём Chess один раз (для автосоздания FEN не нужно – мы используем только готовые FEN)
  const baseFen = useMemo(() => START_FEN, []);

  // ---------- разбор PGN при смене партии ----------
  useEffect(() => {
    if (!game || !game.pgn) {
      setMoves([]);
      setCurrentIndex(0);
      setOrientation("white");
      setAutoPlay(false);
      return;
    }

    const chess = new Chess();
    try {
      chess.loadPgn(game.pgn, { sloppy: true });
    } catch (err) {
      console.error("Failed to load PGN in chess.js", err);
      setMoves([]);
      setCurrentIndex(0);
      setOrientation("white");
      setAutoPlay(false);
      return;
    }

    const verboseMoves = chess.history({ verbose: true });
    const tmp = new Chess();
    const list = [];

    // 0-й элемент – стартовая позиция
    list.push({
      fen: tmp.fen(),
      san: null,
      fullLabel: "Start position",
      ply: 0
    });

    verboseMoves.forEach((mv, idx) => {
      tmp.move(mv);
      const ply = idx + 1;
      const moveNumber = Math.ceil(ply / 2); // 1,1,2,2,...
      const isWhiteMove = mv.color === "w";

      const label = `${moveNumber}${isWhiteMove ? "." : "..."} ${mv.san}`;

      list.push({
        fen: tmp.fen(),
        san: mv.san,
        fullLabel: label,
        ply
      });
    });

    setMoves(list);
    setCurrentIndex(list.length - 1); // по умолчанию – конечная позиция
    setAutoPlay(false);

    // ориентация доски по цвету нашего игрока
    if (game.color === "white") {
      setOrientation("white");
    } else if (game.color === "black") {
      setOrientation("black");
    } else {
      setOrientation("white");
    }
  }, [game]);

  // ---------- автопроигрыватель ----------
  useEffect(() => {
    if (!autoPlay) return;
    if (!moves.length) return;

    const id = setInterval(() => {
      setCurrentIndex((idx) => {
        if (idx >= moves.length - 1) {
          // дошли до конца — стоп
          setAutoPlay(false);
          return idx;
        }
        return idx + 1;
      });
    }, 900);

    return () => clearInterval(id);
  }, [autoPlay, moves.length]);

  // ---------- управление с клавиатуры (стрелки) ----------
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIndex((idx) => Math.max(0, idx - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIndex((idx) =>
          Math.min(moves.length - 1, idx + 1)
        );
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [moves.length]);

  // ---------- данные для шапки партии ----------
  let whiteName = "";
  let blackName = "";
  let resultText = "";
  let openingText = "";

  if (game) {
    resultText = game.result || "";
    // имя нашего игрока приходит сверху
    if (game.color === "white") {
      whiteName = playerName || "White";
      blackName = game.opponent_name || "Black";
    } else if (game.color === "black") {
      whiteName = game.opponent_name || "White";
      blackName = playerName || "Black";
    } else {
      // fallback, если цвет неизвестен
      whiteName = playerName || "White";
      blackName = game.opponent_name || "Black";
    }
  }

  if (opening) {
    const parts = [];
    if (opening.opening) parts.push(opening.opening);
    if (game?.eco && game.eco !== "?") parts.push(game.eco);
    if (resultText) parts.push(resultText);
    openingText = parts.join(" · ");
  } else if (game) {
    const parts = [];
    if (game.opening) parts.push(game.opening);
    if (game.eco && game.eco !== "?") parts.push(game.eco);
    if (resultText) parts.push(resultText);
    openingText = parts.join(" · ");
  }

  const currentFen =
    moves[currentIndex]?.fen || baseFen;
  const maxMoveIndex = Math.max(moves.length - 1, 0);

  // ---------- обработчики кнопок ----------
  const goStart = () => {
    setCurrentIndex(0);
  };

  const goPrev = () => {
    setCurrentIndex((idx) => Math.max(0, idx - 1));
  };

  const goNext = () => {
    setCurrentIndex((idx) =>
      Math.min(moves.length - 1, idx + 1)
    );
  };

  const goEnd = () => {
    setCurrentIndex(moves.length ? moves.length - 1 : 0);
  };

  const toggleAutoPlay = () => {
    setAutoPlay((v) => !v);
  };

  const flipBoard = () => {
    setOrientation((o) => (o === "white" ? "black" : "white"));
  };

  // ---------- если партия не выбрана ----------
  if (!game) {
    return (
      <div
        style={{
          height: "100%",
          borderRadius: "1rem",
          border: "1px solid #1f2937",
          background:
            "radial-gradient(circle at top left, #0f172a, #020617 60%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#9ca3af",
          fontSize: "0.9rem",
          boxShadow: "0 18px 45px rgba(15,23,42,0.9)"
        }}
      >
        Click a game in the tables above to load it on the board.
      </div>
    );
  }

  return (
    <div
      style={{
        borderRadius: "1rem",
        border: "1px solid #1f2937",
        background:
          "radial-gradient(circle at top left, #020617, #020617 60%)",
        padding: "1rem",
        boxShadow: "0 18px 45px rgba(15,23,42,0.9)",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        height: "100%"
      }}
    >
      {/* заголовок партии */}
      <div>
        <h4
          style={{
            margin: 0,
            marginBottom: "0.25rem",
            fontSize: "1rem"
          }}
        >
          {whiteName} vs {blackName}
        </h4>
        {openingText && (
          <p
            style={{
              margin: 0,
              fontSize: "0.85rem",
              color: "#9ca3af"
            }}
          >
            {openingText}
          </p>
        )}
      </div>

      <div
        style={{
          display: "flex",
          gap: "1rem",
          alignItems: "stretch",
          minHeight: "320px"
        }}
      >
        {/* доска */}
        <div
          style={{
            flex: "0 0 320px",
            maxWidth: "360px"
          }}
        >
          <Chessboard
            position={currentFen}
            boardOrientation={orientation}
            areArrowsAllowed={false}
            arePiecesDraggable={false}
            animationDuration={200}
            customBoardStyle={{
              borderRadius: "0.9rem",
              boxShadow: "0 18px 45px rgba(15,23,42,0.9)"
            }}
          />
        </div>

        {/* панель управления + список ходов */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem"
          }}
        >
          {/* кнопки управления */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              flexWrap: "wrap"
            }}
          >
            <button
              type="button"
              onClick={goStart}
              style={controlButtonStyle}
            >
              ⏮
            </button>
            <button
              type="button"
              onClick={goPrev}
              style={controlButtonStyle}
            >
              ◀
            </button>
            <button
              type="button"
              onClick={goNext}
              style={controlButtonStyle}
            >
              ▶
            </button>
            <button
              type="button"
              onClick={goEnd}
              style={controlButtonStyle}
            >
              ⏭
            </button>
            <button
              type="button"
              onClick={toggleAutoPlay}
              style={controlButtonStyle}
            >
              {autoPlay ? "⏸" : "▶ Auto"}
            </button>
            <button
              type="button"
              onClick={flipBoard}
              style={controlButtonStyle}
            >
              ↕ Flip
            </button>

            <span
              style={{
                fontSize: "0.8rem",
                color: "#9ca3af",
                marginLeft: "0.4rem"
              }}
            >
              Move {currentIndex}/{maxMoveIndex} · Use ←/→ arrows
            </span>
          </div>

          {/* список ходов – кликабелен */}
          <div
            style={{
              flex: 1,
              borderRadius: "0.8rem",
              border: "1px solid #1f2937",
              padding: "0.5rem 0.6rem",
              backgroundColor: "#020617",
              overflow: "auto",
              fontSize: "0.8rem",
              lineHeight: 1.4
            }}
          >
            {moves.length <= 1 ? (
              <p
                style={{
                  margin: 0,
                  color: "#9ca3af"
                }}
              >
                No moves parsed from PGN.
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap"
                }}
              >
                {moves.slice(1).map((mv, idx) => {
                  const realIndex = idx + 1;
                  const isCurrent = realIndex === currentIndex;
                  return (
                    <button
                      key={realIndex}
                      type="button"
                      onClick={() => setCurrentIndex(realIndex)}
                      style={{
                        border: "none",
                        backgroundColor: isCurrent
                          ? "#2563eb"
                          : "transparent",
                        color: isCurrent ? "#ffffff" : "#e5e7eb",
                        borderRadius: "0.4rem",
                        padding: "0.12rem 0.35rem",
                        margin: "0.06rem 0.15rem",
                        cursor: "pointer",
                        fontSize: "0.8rem"
                      }}
                    >
                      {mv.fullLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// общий стиль кнопок управления
const controlButtonStyle = {
  borderRadius: "999px",
  border: "1px solid #1f2937",
  backgroundColor: "#0f172a",
  color: "#e5e7eb",
  padding: "0.25rem 0.55rem",
  fontSize: "0.8rem",
  cursor: "pointer"
};
