from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+psycopg://gateway_user:gateway_pass@127.0.0.1:5432/gateway_db"
    JWT_SECRET: str = "change-me-in-production-super-secret-jwt-key-32chars"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    ENCRYPTION_KEY: str = ""
    COOKIE_SECURE: bool = False
    LAB_IP: str = "127.0.0.1"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()