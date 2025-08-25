"""Command-line interface utilities for Writers' Room X.

This CLI wraps common API calls (ingest, pass, apply, report) for power users.
Uses Typer to provide subcommands and options.
"""

import json
from typing import List, Optional

import typer
import requests

app = typer.Typer(help="Writers' Room X CLI")


def _api_base(api_port: int) -> str:
    return f"http://localhost:{api_port}"


@app.command()
def index(paths: List[str], reindex: bool = typer.Option(False, help="Re-index existing files"), api_port: int = 8080) -> None:
    """Index codex/manuscript files at the given paths."""
    url = f"{_api_base(api_port)}/ingest/index"
    payload = {"paths": paths, "reindex": reindex}
    resp = requests.post(url, json=payload)
    typer.echo(resp.text)


@app.command()
def run_pass(scene: str = typer.Option(..., "--scene", help="Scene ID"), agents: str = typer.Option("lore_archivist,grim_editor,tone_metrics", help="Comma-separated agents"), edge: int = typer.Option(1, help="Edge intensity"), api_port: int = 8080) -> None:
    """Run a pass of agents on a scene."""
    url = f"{_api_base(api_port)}/passes/run"
    payload = {"scene_id": scene, "agents": [a.strip() for a in agents.split(",") if a.strip()], "edge_intensity": edge}
    resp = requests.post(url, json=payload)
    typer.echo(resp.text)


@app.command()
def apply(scene: str = typer.Option(..., "--scene", help="Scene ID"), variant: str = typer.Option(..., "--variant", help="Patch variant"), msg: str = typer.Option(..., "--msg", help="Commit message"), api_port: int = 8080) -> None:
    """Apply a diff variant to a scene."""
    url = f"{_api_base(api_port)}/patches/apply"
    payload = {"scene_id": scene, "variant": variant, "commit_message": msg}
    resp = requests.post(url, json=payload)
    typer.echo(resp.text)


@app.command()
def report(chapter: int = typer.Option(..., "--chapter", help="Chapter number"), api_port: int = 8080) -> None:
    """Fetch a chapter report and write it to a file."""
    url = f"{_api_base(api_port)}/reports/chapter/{chapter}"
    resp = requests.get(url)
    if resp.status_code != 200:
        typer.echo(resp.text)
        return
    html = resp.text
    filename = f"ch{chapter}.html"
    with open(filename, "w", encoding="utf-8") as f:
        f.write(html)
    typer.echo(f"Report saved to {filename}")


if __name__ == "__main__":
    app()