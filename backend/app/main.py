from fastapi import FastAPI
from app.database import Base, engine
from app.routers import admin, agents, auth, health

# Create tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Agent Guardrail & Audit Gateway", version="1.0.0")

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(agents.router)
app.include_router(admin.router)