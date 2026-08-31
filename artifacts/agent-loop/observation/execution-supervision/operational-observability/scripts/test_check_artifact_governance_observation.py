#!/usr/bin/env python3

from __future__ import annotations

import copy
import json
from pathlib import Path

from check_artifact_governance_observation import check

ROOT = Path(__file__).resolve().parents[1]
PROFILE = json.loads((ROOT / "vocabularies/artifact-governance-metric-profile.json").read_text())
EXAMPLE = json.loads((ROOT / "examples/artifact-governance-observation.example.json").read_text())


def assert_finding(candidate: dict, text: str) -> None:
    findings = check(candidate, PROFILE)
    assert any(text in finding for finding in findings), findings


assert check(EXAMPLE, PROFILE) == []

candidate = copy.deepcopy(EXAMPLE)
candidate["metrics"][0]["value"] = 0.5
assert_finding(candidate, "does not match")

candidate = copy.deepcopy(EXAMPLE)
candidate["metrics"][2]["value"] = 1
assert_finding(candidate, "non-observed value must be null")

candidate = copy.deepcopy(EXAMPLE)
candidate["metrics"][2]["limitationCodes"] = []
assert_finding(candidate, "requires a limitation code")

candidate = copy.deepcopy(EXAMPLE)
candidate["metrics"][0]["dimensions"]["worker"] = "person-1"
assert_finding(candidate, "forbidden high-cardinality dimension")

candidate = copy.deepcopy(EXAMPLE)
candidate["metrics"].append(copy.deepcopy(candidate["metrics"][0]))
assert_finding(candidate, "duplicates a metric/dimension identity")

candidate = copy.deepcopy(EXAMPLE)
candidate["observationId"] = "_".join(("term", "12345678-abcd"))
assert_finding(candidate, "runtime terminal handle")

profile = copy.deepcopy(PROFILE)
profile["dimensionPolicy"]["maxDimensions"] = 7
assert any("six-dimension" in finding for finding in check(EXAMPLE, profile))

print("artifact governance observation tests: PASS (ratios, unavailable values, cardinality, privacy)")
