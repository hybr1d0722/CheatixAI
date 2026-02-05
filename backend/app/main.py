from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .schemas import (
    AnalyzeGameRequest,
    AnalyzeGameResponse,
    OpponentProfileRequest,
    OpponentProfileResponse,
)
from .services import analyze_single_game, build_opponent_profile

app = FastAPI(title="Cheatix.ai backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "Cheatix.ai backend running"}


@app.post("/analyze-game", response_model=AnalyzeGameResponse)
def api_analyze_game(req: AnalyzeGameRequest):
    if not req.pgn.strip():
        raise HTTPException(status_code=400, detail="PGN is empty")
    return analyze_single_game(req.pgn)


from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .schemas import (
    AnalyzeGameRequest,
    AnalyzeGameResponse,
    OpponentProfileRequest,
    OpponentProfileResponse,
)
from .services import analyze_single_game, build_opponent_profile

# ... остальной код выше без изменений ...


@app.post("/opponent/profile", response_model=OpponentProfileResponse)
def api_opponent_profile(req: OpponentProfileRequest):
    # поддерживаем и новый ключ pgn_batch, и старый pgns
    pgn_batch = (req.pgn_batch or req.pgns or "").strip()
    player = (req.player_name or "").strip()

    if not pgn_batch:
        raise HTTPException(status_code=400, detail="PGN batch is empty")
    if not player:
        raise HTTPException(status_code=400, detail="Player name is empty")

    return build_opponent_profile(pgn_batch, player)

