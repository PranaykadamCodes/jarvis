from pydantic_settings import BaseSettings
from pydantic import Field
from typing import List


class Settings(BaseSettings):
    cors_allow_origins: List[str] = Field(default_factory=lambda: ["*"])

    # OAuth placeholders (use .env in Render)
    google_client_id: str | None = None
    google_client_secret: str | None = None
    slack_client_id: str | None = None
    slack_client_secret: str | None = None
    slack_team_id: str | None = None
    taiga_base_url: str = "https://api.taiga.io"  # public SaaS API base
    taiga_client_id: str | None = None
    taiga_client_secret: str | None = None

    # Storage
    supabase_url: str | None = None
    supabase_anon_key: str | None = None
    qdrant_url: str = "http://localhost:6333"

    # LLM / local services
    OLLAMA_BASE_URL: str = "http://localhost:11434"

    # Google Cloud Text-to-Speech
    google_tts_enabled: bool = False
    google_tts_credentials_json: str | None = None  # path or raw json
    google_tts_language_code: str = "en-US"
    google_tts_voice_name: str | None = None  # e.g., en-US-Neural2-D (male)
    google_tts_audio_encoding: str = "LINEAR16"  # WAV
    google_tts_speaking_rate: float = 1.0
    google_tts_pitch: float = 0.0

    # Coqui TTS
    coqui_tts_enabled: bool = False
    coqui_tts_model: str = "tts_models/en/vctk/vits"  # lightweight multi-speaker English
    coqui_tts_speaker: str | None = None  # e.g., 'p273' (male), depends on model
    coqui_tts_speed: float = 1.0
    coqui_tts_sample_rate: int | None = None  # let model decide if None

    # Coqui CLI fallback
    coqui_cli_enabled: bool = True
    coqui_cli_venv_path: str = ".coqui-venv"

    # Scheduler
    scheduler_timezone: str = "UTC"

    # Gemini
    gemini_api_key: str | None = None

    # ElevenLabs TTS
    elevenlabs_enabled: bool = False
    elevenlabs_api_key: str | None = None
    elevenlabs_voice_id: str = "P7vsEyTOpZ6YUTulin8m"  # Default voice from your link
    elevenlabs_model: str = "eleven_multilingual_v2"
    elevenlabs_stability: float = 0.5
    elevenlabs_similarity_boost: float = 0.5

    class Config:
        env_file = ".env"


settings = Settings()


