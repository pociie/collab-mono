from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "work_change_propagation_resolution",
    ROOT / "implementation.py",
)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
CASES = json.loads((ROOT / "evaluation/cases.json").read_text(encoding="utf-8"))[
    "cases"
]


def case(case_id: str) -> dict:
    return copy.deepcopy(next(item["input"] for item in CASES if item["id"] == case_id))


class WorkChangePropagationTests(unittest.TestCase):
    def test_direct_path_emits_provider_neutral_owner_acceptance_operation(self) -> None:
        result = MODULE.resolve(case("direct-runtime-ready-a"))
        self.assertEqual("ready_for_runtime", result["status"])
        self.assertEqual("accept_change", result["nextOperation"]["operation"])
        self.assertNotIn("adapterRef", result["nextOperation"])
        self.assertNotIn("mailboxRef", result["nextOperation"])

    def test_component_order_is_canonical(self) -> None:
        left = MODULE.resolve(case("direct-runtime-ready-a"))
        right = MODULE.resolve(case("direct-runtime-ready-b"))
        self.assertEqual(left, right)
        self.assertEqual(
            [
                "workflow-execution-coordination",
                "work-queue-coordination",
                "adaptive-execution-control",
            ],
            left["affectedComponentIds"],
        )

    def test_structure_change_precedes_owner_acceptance(self) -> None:
        result = MODULE.resolve(case("structure-change-awaiting-resolution"))
        self.assertEqual("awaiting_structure_resolution", result["status"])
        self.assertEqual(
            "resolve_structure_binding", result["nextOperation"]["operation"]
        )
        self.assertEqual("structure_resolution", result["rubricStage"])
        self.assertEqual(
            ["structure-view:workflow-evaluation:r3"],
            result["impactAssessment"]["structureAssessment"]["resolvedCurrentRefs"],
        )
        self.assertEqual(
            ["work-item:unrelated-documentation"],
            result["impactAssessment"]["unaffectedWorkItemRefs"],
        )

    def test_stale_candidate_structure_revision_holds(self) -> None:
        value = case("direct-runtime-ready-a")
        value["successorCandidate"]["structureRevision"] = "structure:r1"
        result = MODULE.resolve(value)
        self.assertEqual("hold", result["status"])
        self.assertIn(
            "successor_candidate_structure_revision_stale", result["reasonCodes"]
        )

    def test_exact_receipt_chain_is_required_for_completion(self) -> None:
        value = case("direct-runtime-ready-a")
        propagation_id = MODULE.resolve(value)["propagationId"]
        value["receipts"]["ownerAcceptance"] = {
            "ref": "receipt:owner-acceptance:r2",
            "propagationId": propagation_id,
            "successorRevision": "work:revision:2",
            "status": "accepted",
            "semanticDecisionDigest": value["semanticBoundary"]["decisionDigest"],
            "alignmentDecisionDigest": value["semanticBoundary"]["alignmentDecisionDigest"],
        }
        value["receipts"]["application"] = {
            "ref": "receipt:application:r2",
            "propagationId": propagation_id,
            "successorRevision": "work:revision:2",
            "status": "applied",
        }
        awaiting = MODULE.resolve(value)
        value["receipts"]["verification"] = {
            "ref": "receipt:verification:r2",
            "propagationId": propagation_id,
            "successorRevision": "work:revision:2",
            "status": "verified",
            "evidenceRefs": ["evidence:semantic-boundary-cases:r2"],
        }
        value["receipts"]["acceptedOutcomeJoin"] = {
            "ref": "receipt:accepted-outcome-join:r2",
            "propagationId": propagation_id,
            "successorRevision": "work:revision:2",
            "status": "accepted",
        }
        complete = MODULE.resolve(value)
        self.assertEqual("awaiting_verification", awaiting["status"])
        self.assertEqual("complete", complete["status"])
        self.assertEqual(
            [
                "owner_acceptance",
                "application",
                "verification",
                "accepted_outcome_join",
            ],
            complete["satisfiedReceiptKinds"],
        )

    def test_work_meaning_precedes_structure_view(self) -> None:
        result = MODULE.resolve(case("conflicting-work-relation-holds"))
        decision = result["impactAssessment"]["workItemDecisions"][0]
        self.assertEqual("hold", result["status"])
        self.assertEqual("hold", decision["disposition"])
        self.assertEqual(["objective"], decision["impactDimensions"])
        self.assertFalse(result["impactAssessment"]["structureAssessment"]["required"])

    def test_provider_specific_input_is_rejected(self) -> None:
        value = case("direct-runtime-ready-a")
        value["mailboxRef"] = "provider:mailbox"
        with self.assertRaisesRegex(ValueError, "unexpected mailboxRef"):
            MODULE.resolve(value)

    def test_open_gate_without_receiver_alignment_is_rejected(self) -> None:
        value = case("direct-runtime-ready-a")
        value["semanticBoundary"]["alignmentStatus"] = "clarification_required"
        with self.assertRaisesRegex(ValueError, "requires receiver-understanding alignment"):
            MODULE.resolve(value)

    def test_owner_acceptance_must_match_alignment_digest(self) -> None:
        value = case("direct-runtime-ready-a")
        propagation_id = MODULE.resolve(value)["propagationId"]
        value["receipts"]["ownerAcceptance"] = {
            "ref": "receipt:owner-acceptance:r2",
            "propagationId": propagation_id,
            "successorRevision": "work:revision:2",
            "status": "accepted",
            "semanticDecisionDigest": value["semanticBoundary"]["decisionDigest"],
            "alignmentDecisionDigest": "sha256:" + "f" * 64,
        }
        result = MODULE.resolve(value)
        self.assertEqual("hold", result["status"])
        self.assertIn(
            "owner_acceptance_alignment_digest_mismatch", result["reasonCodes"]
        )


if __name__ == "__main__":
    unittest.main()
