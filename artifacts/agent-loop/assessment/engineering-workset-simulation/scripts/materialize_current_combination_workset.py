#!/usr/bin/env python3
"""Project native pattern and Swarm descriptors into one run-private matrix."""

from __future__ import annotations

import argparse
import importlib.util
import json
from pathlib import Path


HERE = Path(__file__).resolve().parent
IMPLEMENTATION = HERE.parent / "algorithms/combination-workset-planning/implementation.py"
SPEC = importlib.util.spec_from_file_location("combination_workset_planning", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

CONTROLLER_REF = "artifacts/agents/evidence-governance/architectures/engineering-workset-structure-intervention.supervisor.json"


def _relative(root: Path, path: Path) -> str:
    return path.relative_to(root).as_posix()


def build_request(repository_root: Path, request_revision: str):
    patterns = []
    pattern_root = repository_root / "artifacts/loop-architecture/components/agentic-architecture/patterns"
    for path in sorted(pattern_root.glob("*/workflow-pattern.json")):
        record = json.loads(path.read_text(encoding="utf-8"))
        pattern_id = record.get("workflow", {}).get("patternId")
        if pattern_id:
            patterns.append({"id": pattern_id, "ref": _relative(repository_root, path)})

    swarms = []
    swarm_root = repository_root / "artifacts/agent-swarms"
    for path in sorted(swarm_root.glob("*/*/swarm.json")):
        record = json.loads(path.read_text(encoding="utf-8"))
        compatibility = record.get("topologyCompatibility", {})
        swarm_id = record["id"].removeprefix("agent-swarm:")
        swarms.append(
            {
                "id": swarm_id,
                "ref": _relative(repository_root, path),
                "agentArchitectureRef": record["agentArchitectureRef"],
                "compatibleModes": compatibility["compatibleModes"],
                "workflowPatternBindings": compatibility["workflowPatternBindings"],
            }
        )

    return {
        "kind": "engineering-workset-combination-plan-request/v1",
        "schemaVersion": 1,
        "requestRevision": request_revision,
        "modes": list(MODULE.MODES),
        "workflowPatterns": patterns,
        "subjectSwarms": swarms,
        "controllerTopologyRef": CONTROLLER_REF,
    }


def materialize(repository_root: Path, request_revision: str):
    request = build_request(repository_root, request_revision)
    return request, MODULE.resolve(request)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repository-root", default=".")
    parser.add_argument("--request-revision", required=True)
    parser.add_argument("--output-directory", required=True)
    args = parser.parse_args()

    repository_root = Path(args.repository_root).resolve()
    output_directory = Path(args.output_directory).resolve()
    request, plan = materialize(repository_root, args.request_revision)
    output_directory.mkdir(parents=True, exist_ok=True)
    (output_directory / "combination-workset-request.json").write_text(
        json.dumps(request, indent=2) + "\n", encoding="utf-8"
    )
    (output_directory / "combination-workset-plan.json").write_text(
        json.dumps(plan, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps({"unitCount": plan["unitCount"], "classificationCounts": plan["classificationCounts"], "laneCounts": plan["laneCounts"]}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
