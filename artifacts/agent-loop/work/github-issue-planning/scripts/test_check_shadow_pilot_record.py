#!/usr/bin/env python3
"""Regression tests for the GitHub work-item shadow-pilot checker."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[5]
SCRIPT = Path(__file__).with_name("check_shadow_pilot_record.py")
EXAMPLE = Path(__file__).resolve().parents[1] / "examples/github-shadow-pilot-pre-entry.example.json"
HOOK_SET = Path(__file__).resolve().parents[1] / "hooks/github-work-item-hook-set.json"
SPEC = importlib.util.spec_from_file_location("check_shadow_pilot_record", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class ShadowPilotRecordTest(unittest.TestCase):
    def setUp(self) -> None:
        self.record = json.loads(EXAMPLE.read_text(encoding="utf-8"))
        self.hook_set = json.loads(HOOK_SET.read_text(encoding="utf-8"))

    def result(self, record: dict) -> dict:
        return MODULE.report(record, self.hook_set, ROOT)

    def finding_ids(self, record: dict) -> set[str]:
        return {finding["id"] for finding in self.result(record)["findings"]}

    def terminal_record(self) -> dict:
        record = copy.deepcopy(self.record)
        record["status"] = "terminal"
        record["entryGate"] = {
            "phase30Acceptance": "accepted",
            "independentReview": "accepted",
            "mainlineContract": "verified",
            "resourceSettlement": "settled",
            "hookSetValidation": "accepted",
            "intakeDecision": "execute_now",
        }
        record["pilotPayload"] = {
            "selection": "post_merge_child",
            "issueRef": "github:pociie/collab-mono#pilot-child",
            "outcome": "validate one bounded documentation handoff",
            "riskClass": "low",
            "pathRefs": ["docs/reference/operations/pilot-child.md"],
            "validationRefs": ["command:npm-run-fitness"],
        }
        bindings = {binding["id"]: binding for binding in self.hook_set["bindings"]}
        record["invocations"] = []
        for sequence, binding_id in enumerate(MODULE.EXPECTED_HOOK_SEQUENCE, start=1):
            binding = bindings[binding_id]
            invocation = {
                "receiptId": f"receipt:{sequence}",
                "bindingId": binding_id,
                "sequence": sequence,
                "timing": binding["timing"],
                "boundary": binding["boundary"],
                "triggeredAt": f"2026-08-13T02:{sequence:02d}:00+09:00",
                "inputDigest": f"sha256:input-{sequence}",
                "idempotencyKey": f"pilot-key-{sequence}",
                "handlerRevision": "git:accepted-hook-handler",
                "executionOutcome": "completed",
                "normalizedDecision": (
                    "continue" if binding["timing"] == "pre" else "record_only"
                ),
                "failureOrLimitation": "report-only observation",
                "sideEffectPolicy": "none",
                "evidenceRefs": [f"evidence:hook-{sequence}"],
            }
            if binding["timing"] == "post":
                invocation["operationDigest"] = f"sha256:operation-{sequence}"
                invocation["readBackDigest"] = f"sha256:read-back-{sequence}"
            record["invocations"].append(invocation)
        for scenario in record["failureScenarios"]:
            scenario["status"] = "passed"
            scenario["evidenceRefs"] = [f"fixture:{scenario['id']}"]
        record["measures"] = {
            "triggerCoverage": "8/8",
            "receiptLatency": "within-60-seconds",
            "falseHoldOrContinue": "0",
            "duplicateSuppression": "passed",
            "postEffectDrift": "0",
            "operatorCost": "bounded",
        }
        for axis in record["stateAxes"]:
            axis["state"] = "not_applicable" if axis["axis"] == "runtime_effect" else "settled"
        for resource in record["resources"]:
            resource["settlement"] = (
                "not_applicable"
                if resource["id"] == "provider-runtime-adapter"
                else "settled"
            )
        record["blockers"] = []
        record["decision"] = {
            "disposition": "accepted",
            "authorityRef": "decision:owner-accepted-pilot",
            "limitations": ["report-only; provider adapter inactive"],
        }
        return record

    def test_accepts_truthful_pre_entry_record(self) -> None:
        result = self.result(self.record)
        self.assertTrue(result["acceptedAsEvidence"])
        self.assertFalse(result["pilotExecutable"])
        self.assertFalse(result["pilotComplete"])
        self.assertEqual(len(result["externalBlockers"]), 1)

    def test_accepts_complete_terminal_record(self) -> None:
        result = self.result(self.terminal_record())
        self.assertTrue(result["acceptedAsEvidence"])
        self.assertTrue(result["pilotExecutable"])
        self.assertTrue(result["pilotComplete"])

    def test_rejects_active_closed_gate(self) -> None:
        candidate = copy.deepcopy(self.record)
        candidate["status"] = "active"
        self.assertIn("entry_gate_not_open", self.finding_ids(candidate))

    def test_rejects_pre_entry_invocation(self) -> None:
        candidate = copy.deepcopy(self.record)
        candidate["invocations"] = self.terminal_record()["invocations"][:1]
        self.assertIn("invocation_before_entry", self.finding_ids(candidate))

    def test_rejects_incomplete_terminal_sequence(self) -> None:
        candidate = self.terminal_record()
        candidate["invocations"].pop()
        self.assertIn("incomplete_terminal_hook_sequence", self.finding_ids(candidate))

    def test_rejects_duplicate_idempotency_key(self) -> None:
        candidate = self.terminal_record()
        candidate["invocations"][1]["idempotencyKey"] = candidate["invocations"][0][
            "idempotencyKey"
        ]
        self.assertIn("duplicate_idempotency_key", self.finding_ids(candidate))

    def test_rejects_post_effect_authority_claim(self) -> None:
        candidate = self.terminal_record()
        post = next(item for item in candidate["invocations"] if item["timing"] == "post")
        post["failureOrLimitation"] = "the hook rolled back the provider effect"
        self.assertIn("post_effect_authority_claim", self.finding_ids(candidate))

    def test_rejects_provider_adapter_activation(self) -> None:
        candidate = copy.deepcopy(self.record)
        candidate["providerAdapterState"] = "active"
        self.assertIn("provider_adapter_activation", self.finding_ids(candidate))

    def test_rejects_unobserved_terminal_measure(self) -> None:
        candidate = self.terminal_record()
        candidate["measures"]["operatorCost"] = "not_observed"
        self.assertIn("unobserved_terminal_measure", self.finding_ids(candidate))

    def test_rejects_schema_extension(self) -> None:
        candidate = copy.deepcopy(self.record)
        candidate["undeclaredRuntimeAuthority"] = True
        self.assertIn("schema_violation", self.finding_ids(candidate))


if __name__ == "__main__":
    unittest.main()
