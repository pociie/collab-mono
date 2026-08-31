#!/usr/bin/env python3
"""Focused tests for typed Subject topology operation receipts."""

from __future__ import annotations

import importlib.util
import hashlib
import json
import tempfile
import unittest
from pathlib import Path


IMPLEMENTATION = Path(__file__).with_name("check_subject_topology_operation_receipt.py")
SPEC = importlib.util.spec_from_file_location("subject_topology_operation_receipt", IMPLEMENTATION)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


def digest(seed: str) -> str:
    return f"sha256:{seed * 64}"[:71]


def receipt(pattern: str = "pipeline") -> dict:
    required = sorted(MODULE.PATTERN_MINIMUMS[pattern])
    states = {
        "member_qualification": "acknowledged",
        "delegation_packet": "acknowledged",
        "assignment_acknowledgement": "acknowledged",
        "contribution_packet": "completed",
        "validation_packet": "completed",
        "aggregation": "completed",
        "handoff_packet": "acknowledged",
        "resource_settlement": "settled",
    }
    events = [
        {
            "eventFamily": family,
            "eventDigest": digest(chr(97 + index)),
            "actorRef": (
                "subject-agent:validator"
                if pattern == "generator_validator" and family == "validation_packet"
                else "subject-agent:worker"
            ),
            "roleId": (
                "validator"
                if pattern == "generator_validator" and family == "validation_packet"
                else "worker"
            ),
            "resourceRef": f"resource:{index}",
            "packetDigests": [],
            "state": states[family],
        }
        for index, family in enumerate(required)
    ]
    return {
        "kind": "subject-topology-operation-receipt/v1",
        "schemaVersion": 1,
        "receiptId": "receipt-1",
        "subject": {
            "matrixUnitId": "loop__pipeline__simulation",
            "mode": "loop",
            "workflowPatternId": pattern,
            "agentArchitectureRef": "artifacts/agents/engineering/architectures/pipeline.json",
            "agentArchitectureDigest": digest("1"),
            "agentSwarmRef": "artifacts/agent-swarms/simulation/agent-swarm.json",
            "agentSwarmDigest": digest("2"),
            "coordinationPolicyRef": "artifacts/loop-architecture/components/agentic-architecture/patterns/pipeline.json",
            "coordinationPolicyDigest": digest("3"),
            "roleBindings": [
                {
                    "roleId": "worker",
                    "actorRef": "subject-agent:worker",
                    "profileRef": "artifacts/agents/engineering/agents/bounded-source-implementer.yaml",
                    "profileApplicationEvidenceRef": ".collab/memory/test/worker-profile-application.json",
                    "profileApplicationEvidenceDigest": digest("5"),
                    "responsibilityClass": "domain_lead",
                },
                *(
                    [{
                        "roleId": "validator",
                        "actorRef": "subject-agent:validator",
                        "profileRef": "artifacts/agents/engineering/agents/quality-reviewer.yaml",
                        "profileApplicationEvidenceRef": ".collab/memory/test/validator-profile-application.json",
                        "profileApplicationEvidenceDigest": digest("6"),
                        "responsibilityClass": "validator",
                    }]
                    if pattern == "generator_validator"
                    else []
                ),
            ],
        },
        "controller": {
            "agentArchitectureRef": "artifacts/agents/evidence-governance/architectures/controller.json",
            "identityDigest": digest("4"),
            "countedAsSubjectOperation": False,
        },
        "events": events,
        "operation": {
            "status": "operated",
            "requiredEventFamilies": required,
            "observedEventFamilies": required,
            "eventDigests": sorted(event["eventDigest"] for event in events),
        },
        "settlement": {"state": "settled", "unsettledResourceRefs": []},
        "authorityEffect": "none",
    }


def profile_application_records(candidate: dict) -> dict:
    architecture_ref = candidate["subject"]["agentArchitectureRef"]
    return {
        binding["profileApplicationEvidenceRef"]: {
            "kind": "subject-agent-profile-application-evidence/v1",
            "schemaVersion": 1,
            "applicationId": f"application:{binding['roleId']}",
            "actorRef": binding["actorRef"],
            "roleId": binding["roleId"],
            "profileRef": binding["profileRef"],
            "responsibilityClass": binding["responsibilityClass"],
            "agentArchitectureRef": architecture_ref,
            "runtimeOperationRef": f"agent-runtime:{binding['roleId']}",
            "runtimeOperationDigest": digest("7"),
            "actorClass": "subject_agent",
            "profileApplied": True,
            "benchmarkVerifier": False,
            "authorityEffect": "none",
        }
        for binding in candidate["subject"].get("roleBindings", [])
        if "profileApplicationEvidenceRef" in binding
    }


def check(candidate: dict, evidence=None):
    return MODULE.check(
        candidate,
        profile_application_records(candidate) if evidence is None else evidence,
    )


class SubjectTopologyOperationReceiptTests(unittest.TestCase):
    def test_accepts_complete_pipeline_operation(self):
        self.assertEqual(check(receipt()), [])

    def test_operated_requires_pattern_minimum(self):
        candidate = receipt("generator_validator")
        candidate["events"] = [
            item for item in candidate["events"] if item["eventFamily"] != "validation_packet"
        ]
        candidate["operation"]["observedEventFamilies"] = sorted(
            item["eventFamily"] for item in candidate["events"]
        )
        candidate["operation"]["eventDigests"] = sorted(
            item["eventDigest"] for item in candidate["events"]
        )
        self.assertIn(
            "operated claim lacks complete typed event and settlement evidence",
            check(candidate),
        )

    def test_controller_identity_cannot_collapse_into_subject(self):
        candidate = receipt()
        candidate["controller"]["agentArchitectureRef"] = candidate["subject"]["agentArchitectureRef"]
        self.assertIn("controller and subject topology identities are collapsed", check(candidate))

    def test_not_operated_cannot_retain_subject_events(self):
        candidate = receipt()
        candidate["operation"]["status"] = "not_operated"
        self.assertIn("not-operated claim cannot carry subject events", check(candidate))

    def test_hierarchical_delegation_requires_delegation_and_handoff(self):
        candidate = receipt("hierarchical_delegation")
        self.assertEqual(check(candidate), [])

    def test_operated_receipt_rejects_unbound_benchmark_verifier_actor(self):
        candidate = receipt("generator_validator")
        validation = next(
            item for item in candidate["events"] if item["eventFamily"] == "validation_packet"
        )
        validation["actorRef"] = "provider:benchmark-verifier"
        self.assertIn(
            "subject event actor is not bound to the reported role and Agent profile",
            check(candidate),
        )

    def test_generator_validator_rejects_same_operation_actor(self):
        candidate = receipt("generator_validator")
        validation = next(
            item for item in candidate["events"] if item["eventFamily"] == "validation_packet"
        )
        validation["actorRef"] = "subject-agent:worker"
        validation["roleId"] = "worker"
        self.assertIn(
            "generator and validator operation actors must be distinct",
            check(candidate),
        )

    def test_operated_receipt_rejects_profile_name_without_application_evidence(self):
        candidate = receipt("generator_validator")
        candidate["subject"]["roleBindings"][1].pop("profileApplicationEvidenceDigest")
        self.assertIn(
            "subject role binding identity is invalid or duplicated",
            check(candidate),
        )

    def test_operated_receipt_rejects_unresolved_profile_application_evidence(self):
        candidate = receipt("generator_validator")
        self.assertIn(
            "subject role profile application evidence is missing or invalid",
            check(candidate, {}),
        )

    def test_benchmark_verifier_cannot_bind_as_subject_agent(self):
        candidate = receipt("generator_validator")
        binding = candidate["subject"]["roleBindings"][1]
        binding["actorRef"] = "provider:benchmark-verifier"
        validation = next(
            item for item in candidate["events"] if item["eventFamily"] == "validation_packet"
        )
        validation["actorRef"] = "provider:benchmark-verifier"
        self.assertIn(
            "subject role binding identity is invalid or duplicated",
            check(candidate),
        )

    def test_profile_application_ref_is_content_digest_verified(self):
        candidate = receipt()
        evidence = next(iter(profile_application_records(candidate).values()))
        raw = f"{json.dumps(evidence, indent=2)}\n".encode()
        binding = candidate["subject"]["roleBindings"][0]
        binding["profileApplicationEvidenceDigest"] = f"sha256:{hashlib.sha256(raw).hexdigest()}"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            path = root / binding["profileApplicationEvidenceRef"]
            path.parent.mkdir(parents=True)
            path.write_bytes(raw)
            records, findings = MODULE.load_profile_application_records(candidate, root)
            self.assertEqual(findings, [])
            self.assertIn(binding["profileApplicationEvidenceRef"], records)
            binding["profileApplicationEvidenceDigest"] = digest("9")
            _, findings = MODULE.load_profile_application_records(candidate, root)
            self.assertIn(
                "subject role profile application evidence digest does not match content",
                findings,
            )


if __name__ == "__main__":
    unittest.main()
