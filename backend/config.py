import os
from dotenv import load_dotenv
from pydantic import BaseModel

# Load environment variables (also loaded in main.py, but needed here for standalone imports)
load_dotenv()

class Settings(BaseModel):
    # Required fields (no defaults)
    DATABASE_URL: str
    SUPABASE_URL: str
    SUPABASE_KEY: str
    SUPABASE_ANON_KEY: str
    
    # Optional fields with defaults
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""
    JWT_SECRET: str = "change-in-production"
    ENVIRONMENT: str = "development"
    CORS_ORIGINS: str = "http://localhost:3000"

# Load settings from environment variables
settings = Settings(
    DATABASE_URL=os.getenv("DATABASE_URL", ""),
    SUPABASE_URL=os.getenv("SUPABASE_URL", ""),
    SUPABASE_KEY=os.getenv("SUPABASE_KEY", ""),
    SUPABASE_ANON_KEY=os.getenv("SUPABASE_ANON_KEY", ""),
    STRIPE_SECRET_KEY=os.getenv("STRIPE_SECRET_KEY", ""),
    STRIPE_WEBHOOK_SECRET=os.getenv("STRIPE_WEBHOOK_SECRET", ""),
    JWT_SECRET=os.getenv("JWT_SECRET", "change-in-production"),
    ENVIRONMENT=os.getenv("ENVIRONMENT", "development"),
    CORS_ORIGINS=os.getenv("CORS_ORIGINS", "http://localhost:3000"),
)
