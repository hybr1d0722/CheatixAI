import math
import re
from typing import Dict, List, Tuple

from .schemas import (
    AnalyzeGameResponse,
    FirstMoveStats,
    GameSummary,
    OpeningStats,
    OpponentProfileResponse,
)


HEADER_RE = re.compile(r'^\[(\w+)\s+"(.*)"\]\s*$')


def split_pgn_games(pgn_batch: str) -> List[str]:
    """Грубое, но рабочее разбиение PGN-файла на отдельные партии."""
    if not pgn_batch:
        return []

    text = pgn_batch.strip()
    # разбиваем по [Event ...]
    parts = re.split(r'\s*(?=\[Event\b)', text)
    games = [p.strip() for p in parts if p.strip()]
    return games


def parse_headers_and_moves(game_text: str) -> Tuple[Dict[str, str], str]:
    """Парсим заголовки [Tag "Value"] и возвращаем (headers, moves_str)."""
    headers: Dict[str, str] = {}
    lines = game_text.splitlines()
    moves_start_idx = 0

    for idx, line in enumerate(lines):
        stripped = line.strip()
        if not stripped:
            moves_start_idx = idx + 1
            break
        m = HEADER_RE.match(stripped)
        if m:
            key, value = m.group(1), m.group(2)
            headers[key] = value
        else:
            # как только встретили не-заголовок, считаем, что дальше ходы
            moves_start_idx = idx
            break

    moves_str = "\n".join(lines[moves_start_idx:]).strip()
    return headers, moves_str


def extract_first_move(moves_str: str) -> str:
    """Пытаемся вытащить первый ход белых (типа 'e4')."""
    if not moves_str:
        return ""

    # убираем комментарии {...} и NAG ($1, $2 ...)
    cleaned = re.sub(r"\{[^}]*\}", " ", moves_str)
    cleaned = re.sub(r"\$\d+", " ", cleaned)
    tokens = cleaned.replace("\n", " ").split()

    # варианты записи "1." "e4", "1.e4", "1.e4!" и т.д.
    # сначала ищем чистый "1."
    try:
        idx = tokens.index("1.")
        if idx + 1 < len(tokens):
            move = tokens[idx + 1]
            move = re.sub(r"[?!+#]+", "", move)
            return move
    except ValueError:
        pass

    # затем ищем токен, начинающийся с "1."
    for tok in tokens:
        if tok.startswith("1."):
            move = tok[2:]
            move = re.sub(r"[?!+#]+", "", move)
            return move

    return ""


def estimate_moves_count(moves_str: str) -> int:
    """Примерная оценка количества ходов по количеству 'N.'."""
    if not moves_str:
        return 0
    cleaned = re.sub(r"\{[^}]*\}", " ", moves_str)
    matches = re.findall(r"\b\d+\.", cleaned)
    return len(matches)


def result_score_for_color(result: str, color: str) -> float:
    """Очки для данного цвета (white/black) по результату '1-0', '0-1', '1/2-1/2'."""
    result = (result or "").strip()
    if result == "1-0":
        return 1.0 if color == "white" else 0.0
    if result == "0-1":
        return 1.0 if color == "black" else 0.0
    if result in ("1/2-1/2", "½-½", "0.5-0.5"):
        return 0.5
    return 0.0


def pretty_opening_name(eco: str, opening_header: str) -> str:
    """
    Улучшаем названия дебютов, особенно для ECO 'A..',
    чтобы вместо везде 'Flank Opening' были нормальные имена.
    """
    eco = (eco or "").upper().strip()
    opening_header = (opening_header or "").strip()

    # если в PGN уже нормальное имя, оставляем его
    if opening_header and opening_header.lower() not in {"flank opening"}:
        return opening_header

    # без ECO – только то, что было в header'е
    if not eco or eco == "?":
        return opening_header or "Unknown"

    # ------------ ECO 'A..' – фланговые/редкие, делим по диапазонам ------------

    if eco == "A00":
        return "Uncommon Opening"
    if eco == "A01":
        return "Nimzowitsch-Larsen Attack"
    if eco in {"A02", "A03"}:
        return "Bird's Opening"
    if eco in {"A04", "A05", "A06", "A07", "A08", "A09"}:
        return "Reti Opening"

    # A10–A39: Английское начало
    if eco[0] == "A" and eco[1] in {"1", "2", "3"}:
        return "English Opening"

    # A40–A44: 1.d4 без c4
    if eco in {"A40", "A41", "A42", "A43", "A44"}:
        return "Queen's Pawn Game"

    # A45–A46: Тромповский / система Тромповского / Торе / Лондон
    if eco in {"A45", "A46"}:
        return "Trompowsky / Torre / London systems"

    # A47–A49: другие системы 1.d4 Nf6 без c4
    if eco in {"A47", "A48", "A49"}:
        return "Queen's Pawn (1.d4 Nf6 systems)"

    # A50–A59: Индийские / староиндийская / Бенони
    if eco[0] == "A" and eco[1] == "5":
        return "Indian / Benoni / Old Indian systems"

    # A60–A79: Бенони и Бенони-подобные
    if eco[0] == "A" and eco[1] == "6":
        return "Benoni Defence"

    # A80–A99: голландская / ленинградская и т.д.
    if eco[0] == "A" and eco[1] in {"8", "9"}:
        return "Dutch Defence"

    # ------------ остальные группы по первой букве ------------

    if eco[0] == "B":
        return opening_header or "Semi-open games (1.e4)"
    if eco[0] == "C":
        return opening_header or "Open games / French / Caro-Kann"
    if eco[0] == "D":
        return opening_header or "Closed games / Queen's Gambit"
    if eco[0] == "E":
        return opening_header or "Indian Defences"

    return opening_header or f"Unknown ({eco})"


# ---------- публичные функции для main.py ----------


def analyze_single_game(pgn_text: str) -> AnalyzeGameResponse:
    games = split_pgn_games(pgn_text)
    if not games:
        raise ValueError("Could not parse any games from PGN.")

    # берём первую партию
    game_text = games[0]
    headers, moves_str = parse_headers_and_moves(game_text)

    event = headers.get("Event", "?")
    site = headers.get("Site", "?")
    date = headers.get("Date", "?")
    rnd = headers.get("Round", "?")
    white = headers.get("White", "?")
    black = headers.get("Black", "?")
    result = headers.get("Result", "?")
    eco = headers.get("ECO", "?")
    opening_header = headers.get("Opening", "")

    opening_name = pretty_opening_name(eco, opening_header)
    moves_count = estimate_moves_count(moves_str)

    return AnalyzeGameResponse(
        event=event,
        site=site,
        date=date,
        round=rnd,
        white=white,
        black=black,
        result=result,
        eco=eco or "?",
        opening=opening_name,
        moves_count=moves_count,
    )


def build_opponent_profile(
    pgn_batch: str, player_name: str
) -> OpponentProfileResponse:
    games_texts = split_pgn_games(pgn_batch)

    total_games = 0
    white_games = 0
    black_games = 0
    white_score_sum = 0.0
    black_score_sum = 0.0

    # для первых ходов
    white_first_moves_counter: Dict[str, Dict[str, float]] = {}

    # дебюты за белых и чёрных
    white_openings_map: Dict[Tuple[str, str], Dict[str, object]] = {}
    black_openings_map: Dict[Tuple[str, str], Dict[str, object]] = {}

    for idx, game_text in enumerate(games_texts, start=1):
        headers, moves_str = parse_headers_and_moves(game_text)

        white_name = headers.get("White", "").strip()
        black_name = headers.get("Black", "").strip()
        result = headers.get("Result", "?").strip()

        if white_name != player_name and black_name != player_name:
            continue  # эта партия не нашего игрока

        total_games += 1

        if white_name == player_name:
          color = "white"
          opponent_name = black_name or "?"
        else:
          color = "black"
          opponent_name = white_name or "?"

        score = result_score_for_color(result, color)

        if color == "white":
            white_games += 1
            white_score_sum += score
        else:
            black_games += 1
            black_score_sum += score

        eco = headers.get("ECO", "?") or "?"
        opening_header = headers.get("Opening", "")
        opening_name = pretty_opening_name(eco, opening_header)

        event = headers.get("Event", "?")
        date = headers.get("Date", "?")

        # полный PGN – берём как есть
        pgn_full = game_text.strip()

        summary = GameSummary(
            game_index=idx,
            color=color,
            result=result or "?",
            opponent_name=opponent_name or "?",
            event=event,
            date=date,
            eco=eco or "?",
            opening=opening_name,
            pgn=pgn_full,
        )

        # белые: собираем статистику первых ходов и дебютов
        if color == "white":
            first_move = extract_first_move(moves_str) or "?"
            fm_entry = white_first_moves_counter.setdefault(
                first_move, {"games": 0, "score_sum": 0.0}
            )
            fm_entry["games"] += 1
            fm_entry["score_sum"] += score

            key = (eco or "?", opening_name)
            bucket = white_openings_map.setdefault(
                key,
                {
                    "games": 0,
                    "score_sum": 0.0,
                    "details": [],
                },
            )
            bucket["games"] += 1
            bucket["score_sum"] += score
            bucket["details"].append(summary)

        # чёрные: дебюты
        else:
            key = (eco or "?", opening_name)
            bucket = black_openings_map.setdefault(
                key,
                {
                    "games": 0,
                    "score_sum": 0.0,
                    "details": [],
                },
            )
            bucket["games"] += 1
            bucket["score_sum"] += score
            bucket["details"].append(summary)

    # ---------- собираем ответ ----------

    def make_opening_list(
        mapping: Dict[Tuple[str, str], Dict[str, object]]
    ) -> List[OpeningStats]:
        out: List[OpeningStats] = []
        for (eco, opening_name), data in mapping.items():
            games = int(data["games"])
            score_sum = float(data["score_sum"])
            score_percent = (
                round(100.0 * score_sum / games, 1) if games > 0 else 0.0
            )
            out.append(
                OpeningStats(
                    eco=eco,
                    opening=opening_name,
                    games=games,
                    score_percent=score_percent,
                    games_detail=list(data["details"]),
                )
            )

        # по умолчанию сортируем по убыванию количества партий
        out.sort(key=lambda o: o.games, reverse=True)
        return out

    white_openings = make_opening_list(white_openings_map)
    black_openings = make_opening_list(black_openings_map)

    white_first_moves: List[FirstMoveStats] = []
    for move, data in white_first_moves_counter.items():
        games = int(data["games"])
        score_sum = float(data["score_sum"])
        score_percent = (
            round(100.0 * score_sum / games, 1) if games > 0 else 0.0
        )
        white_first_moves.append(
            FirstMoveStats(
                move=move,
                games=games,
                score_percent=score_percent,
            )
        )
    # сортируем по количеству партий
    white_first_moves.sort(key=lambda f: f.games, reverse=True)

    white_score_percent = (
        round(100.0 * white_score_sum / white_games, 1)
        if white_games > 0
        else 0.0
    )
    black_score_percent = (
        round(100.0 * black_score_sum / black_games, 1)
        if black_games > 0
        else 0.0
    )

    return OpponentProfileResponse(
        player_name=player_name,
        total_games=total_games,
        white_games=white_games,
        black_games=black_games,
        white_score_percent=white_score_percent,
        black_score_percent=black_score_percent,
        white_first_moves=white_first_moves,
        white_openings=white_openings,
        black_openings=black_openings,
    )
