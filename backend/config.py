"""Configuration management for the HrEye backend."""

import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
load_dotenv()


class Config:
    """Application configuration."""

    # API Keys
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    # Model configuration
    MODEL_PATH: str = os.getenv(
        "MODEL_PATH",
        str(Path(__file__).parent.parent / "ML_MODEL" / "attrition_pipeline.pkl")
    )

    # Server configuration
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    # CORS configuration
    CORS_ORIGINS: list[str] = [
        "http://localhost:8080",
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    @classmethod
    def validate(cls) -> None:
        """Validate required configuration."""
        if not cls.GEMINI_API_KEY:
            print("Warning: GEMINI_API_KEY not set. Explanation feature will be unavailable.")

        if not Path(cls.MODEL_PATH).exists():
            raise FileNotFoundError(f"ML model not found at: {cls.MODEL_PATH}")


config = Config()
