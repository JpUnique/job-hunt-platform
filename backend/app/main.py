"""Wiring only: create the app and attach routers."""

from fastapi import FastAPI

from app.api import health

app = FastAPI(title="cv-forge backend")
app.include_router(health.router)
