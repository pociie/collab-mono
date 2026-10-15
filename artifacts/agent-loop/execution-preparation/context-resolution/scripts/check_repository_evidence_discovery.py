#!/usr/bin/env python3
"""Loop-level entrypoint for the repository evidence discovery checker."""

from pathlib import Path
import runpy


CHECKER = (
    Path(__file__).resolve().parents[1]
    / "repository-evidence-discovery"
    / "scripts"
    / "check_repository_evidence_discovery.py"
)
runpy.run_path(str(CHECKER), run_name="__main__")
