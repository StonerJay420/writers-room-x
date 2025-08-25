"""Main entrypoint for the FastAPI application.

This module creates the FastAPI app, wires in routers, configures CORS for
development, and exposes a simple healthcheck endpoint. When the module is
imported, it also initializes the database schema.
"""

from fastapi import FastAPI, Response, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
import uuid
import logging

from .deps import get_settings_dep
from .db import init_db
from .utils.logging import setup_logging


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application instance."""
    app = FastAPI(title="Writers' Room X API")

    # CORS – allow everything in development; tighten in production
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Structured logging
    setup_logging()

    # Request ID middleware
    @app.middleware("http")
    async def request_id_middleware(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    # Middleware to enforce presence of LLM API key for certain routes
    @app.middleware("http")
    async def llm_guard(request, call_next):
        # Endpoints that require the LLM should not execute when disabled
        path = request.url.path
        cfg = get_settings_dep()
        if cfg.llm_disabled and any(
            path.startswith(prefix)
            for prefix in ("/passes", "/creative", "/voices")
        ):
            return Response(
                content='{"error":"LLM_DISABLED"}',
                status_code=503,
                media_type="application/json",
            )
        response = await call_next(request)
        return response

    # Global exception handler
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        logger = logging.getLogger("api")
        request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
        logger.error(str(exc), extra={"route": str(request.url), "request_id": request_id})
        return Response(
            content=f'{{"error": "{str(exc)}", "code": "INTERNAL_ERROR", "request_id": "{request_id}"}}',
            status_code=500,
            media_type="application/json",
        )

    # Initialize DB and load configurations on startup
    init_db()
    configs_ok = False
    try:
        from .utils.config_loader import load_agents_cfg, load_metrics_cfg, load_project_cfg
        # Trigger load to validate
        load_agents_cfg()
        load_metrics_cfg()
        load_project_cfg()
        configs_ok = True
    except Exception:
        configs_ok = False

    # Import and include routers (currently stubs)
    from .routers import (
        ingest,
        scenes,
        passes,
        patches,
        reports,
        voices,
        characters,
        search,
        batch,
        export,
        settings,
        commits,
        creative,
        configs,
    )  # noqa: F401

    app.include_router(ingest.router, prefix="/ingest", tags=["ingest"])
    app.include_router(scenes.router, prefix="/scenes", tags=["scenes"])
    app.include_router(passes.router, prefix="/passes", tags=["passes"])
    app.include_router(patches.router, prefix="/patches", tags=["patches"])
    app.include_router(reports.router, prefix="/reports", tags=["reports"])
    app.include_router(voices.router, prefix="/voices", tags=["voices"])
    app.include_router(characters.router, prefix="/characters", tags=["characters"])
    app.include_router(search.router, prefix="", tags=["search"])
    app.include_router(batch.router, prefix="", tags=["batch"])
    app.include_router(export.router, prefix="", tags=["export"])
    app.include_router(settings.router, prefix="", tags=["settings"])
    app.include_router(commits.router, prefix="", tags=["commits"])

    # Creative and configuration routes
    app.include_router(creative.router, prefix="", tags=["creative"])
    app.include_router(configs.router, prefix="", tags=["configs"])

    @app.get("/health")
    def healthcheck(settings=Depends(get_settings_dep)):
        """Return health information including configuration load status."""
        return {"status": "ok", "configs": "ok" if configs_ok else "error"}

    return app


app = create_app()