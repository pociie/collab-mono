#!/usr/bin/env python3
"""Focused positive and mutation tests for repository evidence discovery."""

from __future__ import annotations

import copy
import importlib.util
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CHECKER_PATH = ROOT / "scripts" / "check_repository_evidence_discovery.py"
SPEC = importlib.util.spec_from_file_location("repository_evidence_discovery_checker", CHECKER_PATH)
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)

BASELINE = json.loads(
    (ROOT / "examples" / "repository-evidence-discovery.example.json").read_text(encoding="utf-8")
)


def finalized(candidate: dict) -> dict:
    candidate["digest"] = CHECKER.canonical_digest(candidate)
    return candidate


def expect_valid(name: str, candidate: dict) -> None:
    findings = CHECKER.check_record(finalized(candidate))
    assert not findings, f"{name}: {findings}"


def expect_finding(name: str, candidate: dict, finding: str) -> None:
    findings = CHECKER.check_record(finalized(candidate))
    assert finding in findings, f"{name}: expected {finding}, got {findings}"


def main() -> None:
    expect_valid("valid conceptual discovery", copy.deepcopy(BASELINE))

    broad_or = copy.deepcopy(BASELINE)
    broad_or["steps"][0]["query"] = (
        "Orca|orca|terminal|pane|layout|visibility|projection|observer|handoff|spawn|session"
    )
    expect_finding("rejects broad OR discovery", broad_or, "broad_or_pattern_forbidden")

    literal_without_declaration = copy.deepcopy(BASELINE)
    literal_without_declaration["steps"][0].update(
        {
            "capabilityRef": "capability:fixed-literal-search",
            "capabilityClass": "exact_literal_search",
            "queryForm": "exact_literal",
            "matchMode": "literal",
            "query": "AgentObserver",
            "expectedOutput": "literal_locations",
        }
    )
    expect_finding(
        "rejects undeclared literal",
        literal_without_declaration,
        "literal_not_declared",
    )

    skips_semantic = copy.deepcopy(BASELINE)
    skips_semantic["steps"] = skips_semantic["steps"][1:]
    for index, step in enumerate(skips_semantic["steps"], start=1):
        step["sequence"] = index
        step["dependsOn"] = [] if index == 1 else [skips_semantic["steps"][index - 2]["id"]]
    expect_finding(
        "requires semantic first when available",
        skips_semantic,
        "conceptual_discovery_must_prefer_semantic",
    )

    remote_without_admission = copy.deepcopy(BASELINE)
    remote_without_admission["capabilities"][0]["locality"] = "remote"
    remote_without_admission["request"]["privacy"]["externalTransmission"] = "prohibited"
    expect_finding(
        "rejects remote semantic retrieval without admission",
        remote_without_admission,
        "semantic_external_transmission_not_admitted",
    )

    privacy_fallback = copy.deepcopy(BASELINE)
    privacy_fallback["capabilities"][0]["locality"] = "remote"
    privacy_fallback["request"]["privacy"]["externalTransmission"] = "prohibited"
    privacy_fallback["steps"] = privacy_fallback["steps"][1:]
    for index, step in enumerate(privacy_fallback["steps"], start=1):
        step["sequence"] = index
        step["dependsOn"] = [] if index == 1 else [privacy_fallback["steps"][index - 2]["id"]]
    privacy_fallback["steps"][0]["targetRefs"] = ["artifacts/loop-architecture", "apps"]
    expect_valid("allows bounded local fallback when remote semantic retrieval is not admitted", privacy_fallback)

    repeated_literals = copy.deepcopy(BASELINE)
    repeated_literals["request"]["knownLiterals"] = ["AgentObserver", "SessionProjection"]
    for sequence, literal in ((4, "AgentObserver"), (5, "SessionProjection")):
        repeated_literals["steps"].append(
            {
                "id": f"step:literal-{sequence}",
                "sequence": sequence,
                "capabilityRef": "capability:fixed-literal-search",
                "capabilityClass": "exact_literal_search",
                "queryForm": "exact_literal",
                "matchMode": "literal",
                "query": literal,
                "targetRefs": ["apps"],
                "maxResults": 12,
                "dependsOn": [repeated_literals["steps"][-1]["id"]],
                "expectedOutput": "literal_locations",
                "onFailure": "narrow_scope",
            }
        )
    expect_finding(
        "rejects speculative literal sequence",
        repeated_literals,
        "speculative_literal_sequence_forbidden",
    )

    symbol_navigation = copy.deepcopy(BASELINE)
    symbol_navigation["request"]["intent"] = "known_symbol_navigation"
    symbol_navigation["request"]["knownSymbols"] = ["AgentObserver"]
    symbol_navigation["capabilities"].append(
        {
            "id": "capability:lsp-references",
            "class": "references",
            "status": "available",
            "locality": "local",
            "freshnessRef": "observation:lsp-workspace-current",
            "toolBindingRef": "tool-binding:lsp-references",
            "limitations": [],
        }
    )
    symbol_navigation["steps"] = [
        {
            "id": "step:find-agent-observer-references",
            "sequence": 1,
            "capabilityRef": "capability:lsp-references",
            "capabilityClass": "references",
            "queryForm": "known_symbol",
            "matchMode": "symbol",
            "query": "AgentObserver",
            "targetRefs": ["apps"],
            "maxResults": 12,
            "dependsOn": [],
            "expectedOutput": "reference_locations",
            "onFailure": "continue_to_declared_fallback",
        }
    ]
    expect_valid("accepts known-symbol navigation", symbol_navigation)

    collected_without_source_binding = copy.deepcopy(BASELINE)
    collected_without_source_binding["lifecycleState"] = "evidence_collected"
    collected_without_source_binding["evidenceCandidates"] = [
        {
            "id": "evidence:agent-observer",
            "stepRef": "step:semantic-question",
            "sourceRef": "apps/agent-observer.ts",
            "sourceRevisionRef": "",
            "rangeRef": "",
            "relevanceBasis": "Semantic result",
            "verification": "verified",
            "disposition": "selected",
        }
    ]
    expect_finding(
        "requires revision and range for verified evidence",
        collected_without_source_binding,
        "verified_candidate_requires_revision_and_range",
    )

    wrong_digest = copy.deepcopy(BASELINE)
    wrong_digest["digest"] = "sha256:" + "f" * 64
    findings = CHECKER.check_record(wrong_digest)
    assert "digest_mismatch" in findings, findings

    print("[repository evidence discovery tests] ok (10 cases)")


if __name__ == "__main__":
    main()
