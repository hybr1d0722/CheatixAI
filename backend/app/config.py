from typing import List


class Settings:
    PROJECT_NAME: str = "Cheatix.ai API"
    CORS_ORIGINS: List[str] = [
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ]


settings = Settings()
