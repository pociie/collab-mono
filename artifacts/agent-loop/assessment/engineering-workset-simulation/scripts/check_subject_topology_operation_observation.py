#!/usr/bin/env python3
"""Simulation-local adapter to the native Work Loop operation checker."""

import importlib.util
from pathlib import Path


NATIVE_CHECKER = (
    Path(__file__).resolve().parents[3]
    / "work/workflow-pattern-execution/scripts/check_subject_topology_operation_v2.py"
)
SPEC = importlib.util.spec_from_file_location("native_subject_operation_checker", NATIVE_CHECKER)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


check = MODULE.check
main = MODULE.main


if __name__ == "__main__":
    raise SystemExit(main())
