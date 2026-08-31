#!/usr/bin/env python3
"""Run every component-owned algorithm unit test module in isolation."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[5]
COMPONENTS_ROOT = REPO_ROOT / "artifacts/loop-architecture/components"


def main() -> int:
    tests = sorted(COMPONENTS_ROOT.glob("*/algorithms/*/tests/test_implementation.py"))
    failures: list[str] = []
    test_count = 0
    for test_file in tests:
        result = subprocess.run(
            [sys.executable, str(test_file)],
            cwd=REPO_ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        output = f"{result.stdout}\n{result.stderr}"
        for line in output.splitlines():
            if line.startswith("Ran ") and " test" in line:
                try:
                    test_count += int(line.split()[1])
                except (IndexError, ValueError):
                    pass
        if result.returncode:
            failures.append(f"{test_file.relative_to(REPO_ROOT)}\n{output.strip()}")
    if failures:
        print("\n\n".join(failures))
        return 1
    print(f"Component algorithm unit tests passed ({len(tests)} modules, {test_count} tests)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
