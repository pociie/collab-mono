#!/usr/bin/env python3
"""Focused tests for inferred delivery architecture registry handling."""

from __future__ import annotations

import importlib.util
import json
import tempfile
from copy import deepcopy
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_delivery_architecture_compatibility.py")
SPEC = importlib.util.spec_from_file_location("delivery_compatibility", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def extension(pattern_id: str, parent_id: str) -> dict:
    return {
        "adapterId": f"delivery.{pattern_id}.v1",
        "patternId": pattern_id,
        "extendsPatternId": parent_id,
        "dependencyShape": "iterative",
        "completionUnit": "revision",
        "aggregationRule": "quorum",
        "decisionAuthority": "debate_moderator",
        "commitAuthority": "delivery_owner",
        "partialCompletionPolicy": "retain_dissent_and_unresolved_rounds",
        "disagreementPolicy": "retain_dissent_and_apply_moderator_quorum",
        "interruptionPolicy": "checkpoint_round_and_vote_state",
        "resumePolicy": "resume_from_last_terminal_round",
        "objectiveChangePropagation": "notify_generator_and_validator_then_require_current_revision_quorum",
        "provenanceRetention": "retain_round_argument_vote_and_decision_refs",
        "recoveryScope": "revision",
        "contributionKinds": ["finding", "validation"],
        "requiredEvidenceKinds": ["round", "vote", "dissent"],
        "metricAggregation": ["round_labeled_rollup"],
        "inferredFromRefs": ["artifact:test-scenario"],
    }


def run() -> None:
    baseline = MODULE.check()
    assert not baseline["issues"], baseline["issues"]

    with tempfile.TemporaryDirectory(prefix="delivery-adapter-test-") as temp:
        temp_root = Path(temp)
        path = temp_root / "delivery-architecture-adapters.json"
        path.write_text(
            json.dumps({"adapters": [extension("moderated_debate", "generator_validator")]}),
            encoding="utf-8",
        )
        report = MODULE.check([path])
        assert not report["issues"], report["issues"]
        assert report["extensionAdapterPatterns"] == ["moderated_debate"]

        path.write_text(
            json.dumps(
                {
                    "adapters": [
                        extension("cycle_a", "cycle_b"),
                        extension("cycle_b", "cycle_a"),
                    ]
                }
            ),
            encoding="utf-8",
        )
        report = MODULE.check([path])
        assert any("cycle detected" in issue for issue in report["issues"]), report

        invalid = extension("missing_resume", "generator_validator")
        del invalid["resumePolicy"]
        path.write_text(json.dumps({"adapters": [invalid]}), encoding="utf-8")
        report = MODULE.check([path])
        assert any("missing fields: resumePolicy" in issue for issue in report["issues"]), report

        nested_root = temp_root / "nested"
        nested_root.mkdir()
        (nested_root / "loop.yaml").write_text(
            "architecture:\n  nestedPatterns:\n    - generator_validator\n    - expert_pool\n",
            encoding="utf-8",
        )
        nested = MODULE.discover_loop_yaml_patterns(nested_root)
        assert sorted(next(iter(nested.values()))) == ["expert_pool", "generator_validator"]

        original_registry_path = MODULE.REGISTRY
        corrupt_registry = deepcopy(json.loads(original_registry_path.read_text(encoding="utf-8")))
        corrupt_registry["supportedCommunicationMethods"].remove("final_synthesis")
        corrupt_registry["aggregationExtensions"].append("unknown_aggregation")
        corrupt_registry["laneModeNormalization"]["monitor"] = "unknown_contribution"
        corrupt_path = temp_root / "corrupt-registry.json"
        corrupt_path.write_text(json.dumps(corrupt_registry), encoding="utf-8")
        MODULE.REGISTRY = corrupt_path
        try:
            report = MODULE.check()
        finally:
            MODULE.REGISTRY = original_registry_path
        assert any("communication methods" in issue for issue in report["issues"]), report
        assert any("invalid aggregation extensions" in issue for issue in report["issues"]), report
        assert any("lane modes map to invalid" in issue for issue in report["issues"]), report

    print("delivery architecture compatibility tests: OK")


if __name__ == "__main__":
    run()
