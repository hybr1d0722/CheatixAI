from typing import List, Optional

from pydantic import BaseModel


# ---------- single game ----------


class AnalyzeGameRequest(BaseModel):
    pgn: str


class AnalyzeGameResponse(BaseModel):
    event: str
    site: str
    date: str
    round: str
    white: str
    black: str
    result: str
    eco: str
    opening: str
    moves_count: int


# ---------- opponent profile ----------


class OpponentProfileRequest(BaseModel):
    # основной ключ, который шлёт фронт
    pgn_batch: Optional[str] = None
    player_name: Optional[str] = None

    # запасной вариант на всякий случай
    pgns: Optional[str] = None


class GameSummary(BaseModel):
    game_index: int
    color: str  # "white" | "black"
    result: str
    opponent_name: str
    event: Optional[str] = None
    date: Optional[str] = None
    eco: Optional[str] = None
    opening: Optional[str] = None
    pgn: str


class FirstMoveStats(BaseModel):
    move: str
    games: int
    score_percent: float


class OpeningStats(BaseModel):
    eco: str
    opening: str
    games: int
    score_percent: float
    games_detail: List[GameSummary]


class OpponentProfileResponse(BaseModel):
    player_name: str
    total_games: int
    white_games: int
    black_games: int
    white_score_percent: float
    black_score_percent: float

    # пока оставляем – может пригодиться
    white_first_moves: List[FirstMoveStats]

    # новые поля – дебюты за белых / чёрных
    white_openings: List[OpeningStats]
    black_openings: List[OpeningStats]
