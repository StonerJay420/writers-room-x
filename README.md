# Writers' Room X Monorepo

This repository contains the source code for **Writers’ Room X**, a demo application for collaboratively editing and enhancing manuscripts with the help of AI agents.

## Overview

The monorepo is split into two primary packages:

- **`api/`** – a Python backend built with FastAPI, providing REST endpoints and agent orchestration.
- **`ui/`** – a Next.js frontend that consumes the API and presents a modern user interface.

Support directories include `configs/` for YAML configuration files, `docker/` for container definitions, and `scripts/` for automation.

## Quickstart

1. Install Docker and Docker Compose if you don't already have them.
2. Copy `.env.example` to `.env` and set any required values (e.g. `OPENROUTER_API_KEY`).
3. Bring up the development stack:

   ```bash
   docker compose up -d --build
   ```

4. Once running, visit `http://localhost:3000` for the UI and `http://localhost:8080/health` for the API health check.

### Environment variables

Configuration values are loaded from a `.env` file in the repository root. See
`.env.example` for the list of supported keys. **Never commit your real
secrets** (e.g. `OPENROUTER_API_KEY`) to version control. Copy the
`.env.example` to `.env` and fill in your own values locally. When the
`OPENROUTER_API_KEY` is not provided, endpoints that depend on language
models will return a `503` error with `{ "error": "LLM_DISABLED" }`.

### Local development

For local development outside Docker:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r api/requirements.txt
uvicorn api/app.main:app --reload
```

Then, in another terminal:

```bash
cd ui
npm install
npm run dev

## Acceptance Test

This repository includes an automated acceptance script located at
`scripts/acceptance.sh`. This script exercises the end‑to‑end functionality of
Writers' Room X using Docker Compose. To run it, ensure that Docker and
Docker Compose are installed, then execute:

```bash
bash scripts/acceptance.sh
```

The script will:

1. Build and start the Chroma, API, and UI services via Docker Compose.
2. Wait for the API health endpoint to report ready.
3. Index the sample codex and manuscript into the database and Chroma.
4. Fetch the first scene, run a pass on it, apply a dummy patch, and
   generate a chapter report.

On success it prints `DONE: MVP PASSED` and leaves behind a generated
`artifacts/reports/ch1.html` file containing the chapter report.
```

## Directory structure

```
writers-room-x/
  api/            # FastAPI backend application
  ui/             # Next.js frontend
  configs/        # YAML configuration files
  docker/         # Dockerfiles used by docker compose
  artifacts/      # Generated artifacts (ignored in git)
  data/           # Database and Chroma data (ignored in git)
  scripts/        # Utility scripts
  .env.example    # Sample environment variables
  docker-compose.yml
  README.md       # This file
```

See the individual subdirectories for more detailed instructions.

## Architecture Overview

Writers’ Room X is composed of three major components arranged in a service
oriented architecture:

```
            +---------------+
            |    Browser    |
            +-------+-------+
                    |
                HTTPS
                    v
  +-------+   +------------+   +-------------------+
  | Chroma|<->|   API      |<->|    SQLite DB      |
  | Vector|   | FastAPI    |   | (Scenes, Jobs...) |
  +-------+   +------------+   +-------------------+
                    ^
                    |
                HTTP
                    |
              +-------------+
              |    UI      |
              | Next.js    |
              +-------------+
```

* **UI** (Next.js) presents the scenes list, diff viewer, metrics panels and
  action buttons. It communicates with the API via JSON endpoints.
* **API** (FastAPI) exposes routes for ingestion, scene retrieval, agent
  passes, patch application and reporting. It stores metadata in a
  SQLite database and uses a Chroma server for vector search. Agents run
  asynchronously within the API process.
* **Chroma** stores vector embeddings of codex and manuscript documents for
  retrieval (RAG). The API upserts and queries embeddings via HTTP.
* **Database** uses SQLite by default. Scenes, jobs and other entities
  reside here. Configuration files are loaded from YAML at startup.

## Endpoint Reference

| Method | Path                         | Description |
|-------:|------------------------------|-------------|
| GET    | `/health`                    | Healthcheck and config status |
| POST   | `/ingest/index`              | Index codex/manuscript paths; body: `{ "paths": ["codex","manuscript"], "reindex": true }` |
| GET    | `/scenes`                    | List scenes; optional `chapter` and `search` query params |
| GET    | `/scenes/{scene_id}`         | Fetch scene metadata and text |
| POST   | `/passes/run`                | Run selected agents on a scene; body: `{ "scene_id": "ch01_s01", "agents": ["lore_archivist", "grim_editor", "tone_metrics"], "edge_intensity": 1 }` |
| POST   | `/patches/apply`             | Apply a generated diff to the underlying file and commit via Git |
| GET    | `/reports/chapter/{chapter}` | Generate chapter report (HTML/JSON) |

Additional endpoints introduced in later prompts (e.g. debate transcripts,
voice simulation, beatmap reports) follow similar patterns and are
documented inline in their respective routers.

## Configuration Reference

The application uses three YAML configuration files located in the
`configs/` directory:

- **`agents.yaml`** – defines default model, temperature, max tokens and
  tool usage for each agent. You can override these values per agent. For
  example:

  ```yaml
  grim_editor:
    model: "stylist-1"
    temperature: 0.7
    tools:
      - diff
      - metrics
  ```

- **`metrics.yaml`** – specifies min/max target bands for each style metric.
  The metrics module computes actual values and assigns a green/yellow/red
  status based on where the value falls in the band. Example:

  ```yaml
  flesch:
    min: 50
    max: 80
  avg_sentence_length:
    min: 8
    max: 18
  ```

- **`project.yaml`** – global settings like the default edge intensity dial,
  which patch variants are generated, percentages for chapter reversal
  points and a list of banned words. Example:

  ```yaml
  edge_intensity: 1
  patch_variants: ["safe","bold","red_team"]
  chapter_reversal_percent: [8, 11, 50]
  banned_global: ["neon","echoes","symphony"]
  ```

Refer to `api/app/utils/config_loader.py` for how these files are loaded and
validated at startup.

## Troubleshooting

* **LLM disabled** – If you have not configured an
  `OPENROUTER_API_KEY` in your `.env` file, endpoints that depend on
  language models (e.g. `/passes/run`, `/voices`) will return `503` with
  `{ "error": "LLM_DISABLED" }`. Provide a valid API key to enable
  agent functionality.
* **Database file missing** – Ensure the `data/` directory is writable
  and that the `DATABASE_URL` points to a valid SQLite path. The
  application creates the database automatically at startup.
* **Chroma not available** – The default `docker-compose.yml` starts a
  Chroma container. If you run the API outside Docker, set
  `CHROMA_HOST` and `CHROMA_PORT` accordingly or disable RAG.

See `CONTRIBUTING.md` for development guidelines and additional
troubleshooting tips.