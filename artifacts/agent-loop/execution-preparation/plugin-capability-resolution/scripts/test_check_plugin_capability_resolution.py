#!/usr/bin/env python3
"""Unit checks for Plugin Capability Resolution invariants."""

from __future__ import annotations

import copy
import importlib.util
import json
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_plugin_capability_resolution.py")
SPEC = importlib.util.spec_from_file_location("check_plugin_capability_resolution", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

ROOT = Path(__file__).resolve().parents[5]
REQUEST_PATH = ROOT / "artifacts/agent-loop/execution-preparation/plugin-capability-resolution/examples/plugin-capability-resolution-request.example.json"
RESULT_PATH = ROOT / "artifacts/agent-loop/execution-preparation/plugin-capability-resolution/examples/plugin-capability-resolution.example.json"
REQUEST = json.loads(REQUEST_PATH.read_text(encoding="utf-8"))
RESULT = json.loads(RESULT_PATH.read_text(encoding="utf-8"))


def with_digest(record: dict, key: str) -> dict:
    record[key] = MODULE.canonical_digest(record, key)
    return record


assert MODULE.validate_request(REQUEST) == []
assert MODULE.validate_result(REQUEST, RESULT) == []

over_budget = with_digest(copy.deepcopy(RESULT), "digest")
over_budget["discovery"]["budget"]["frontMatterReadCount"] = 9
with_digest(over_budget, "digest")
assert "frontmatter_read_count_mismatch" in MODULE.validate_result(REQUEST, over_budget)

native_direct = copy.deepcopy(RESULT)
native_direct["dependencyDisposition"] = "native_capability_direct"
native_direct["selection"] = None
with_digest(native_direct, "digest")
assert "non_plugin_disposition_disclosed_descriptor" in MODULE.validate_result(
    REQUEST, native_direct
)

missing_required = copy.deepcopy(RESULT)
missing_required["selection"]["requiredMembershipClosure"]["requiredKeys"] = []
with_digest(missing_required, "digest")
assert "required_membership_closure_mismatch" in MODULE.validate_result(
    REQUEST, missing_required
)

dishonest_tool = copy.deepcopy(RESULT)
dishonest_tool["toolBoundary"]["invocationAdmitted"] = True
with_digest(dishonest_tool, "digest")
assert "tool_boundary_invalid" in MODULE.validate_result(REQUEST, dishonest_tool)

failed_but_eligible = copy.deepcopy(RESULT)
failed_but_eligible["assessment"][0]["status"] = "fail"
with_digest(failed_but_eligible, "digest")
assert "eligible_with_failed_criterion" in MODULE.validate_result(
    REQUEST, failed_but_eligible
)

unchecked = copy.deepcopy(RESULT)
unchecked["selection"]["validationStatus"] = "unknown"
with_digest(unchecked, "digest")
assert "qualified_without_checker_pass" in MODULE.validate_result(REQUEST, unchecked)
assert "eligible_without_qualified_selection" in MODULE.validate_result(REQUEST, unchecked)

external = copy.deepcopy(RESULT)
external_package = "artifacts/plugins/tooling/source-collaboration"
external_descriptor = json.loads(
    (ROOT / external_package / "artifact-plugin.json").read_text(encoding="utf-8")
)
external["discovery"]["frontMatterRefs"] = [f"{external_package}/plugin.md"]
external["discovery"]["disclosedDescriptorRefs"] = [f"{external_package}/artifact-plugin.json"]
external["discovery"]["rejected"] = []
external["discovery"]["budget"]["frontMatterReadCount"] = 1
external["selection"] = {
    "pluginId": external_descriptor["id"],
    "packageRef": external_package,
    "version": external_descriptor["version"],
    "rubricRef": external_descriptor["qualification"]["rubricRef"],
    "checkerRef": f"{external_package}/scripts/check-artifact-plugin.cjs",
    "validationStatus": "pass",
    "selectedCapabilities": [
        {
            "key": "tool:observe-repository-state",
            "kind": "tool",
            **next(
                item
                for item in external_descriptor["capabilities"]["tools"]
                if item["id"] == "observe-repository-state"
            ),
        }
    ],
    "requiredMembershipClosure": {
        "requiredKeys": sorted(
            key
            for key, item in MODULE.capability_map(external_descriptor).items()
            if item.get("membership") == "required"
        ),
        "missingKeys": [],
        "status": "pass",
    },
    "status": "qualified",
}
with_digest(external, "digest")
assert MODULE.validate_result(REQUEST, external) == []

print("Plugin Capability Resolution checker tests passed (8 cases)")
