#!/usr/bin/env python3
"""Tests for the report-only generation-fenced write-baton checker."""

from __future__ import annotations

import copy
import importlib.util
import json
import subprocess
import sys
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_generation_fenced_write_baton.py")
PACKAGE = SCRIPT.parent.parent
SCHEMA = PACKAGE / "schemas" / "generation-fenced-write-baton.schema.json"
VALID_EXAMPLE = PACKAGE / "examples" / "generation-fenced-write-baton.valid.json"
INVALID_EXAMPLE = PACKAGE / "examples" / "generation-fenced-write-baton.invalid-stale-generation.json"
SPEC = importlib.util.spec_from_file_location("check_generation_fenced_write_baton", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def load_example(path: Path = VALID_EXAMPLE) -> dict[str, object]:
    return json.loads(path.read_text(encoding="utf-8"))


def finding_codes(report: object) -> set[str]:
    return {item.code for item in report.findings}


def refresh_scope(data: dict[str, object]) -> None:
    scope = data["proposed"]["scope"]
    scope["digest"] = MODULE.digest_json(MODULE.scope_material(scope))


def refresh_predecessors(data: dict[str, object]) -> None:
    data["baton"]["predecessorSetDigest"] = MODULE.digest_json(
        MODULE.predecessor_material(data["semanticPredecessors"])
    )


def refresh_cas(data: dict[str, object]) -> None:
    data["proposed"]["cas"]["receiptDigest"] = MODULE.digest_json(MODULE.cas_material(data))


def held_input(operation: str = "write") -> dict[str, object]:
    data = load_example()
    data["operation"] = operation
    data["baton"].update(
        {
            "state": "held",
            "generation": 4,
            "holderAssignmentRevision": "writer-1/rev-1",
            "scopeDigest": data["proposed"]["scope"]["digest"],
        }
    )
    data["proposed"]["expectedGeneration"] = 4
    data["proposed"]["requestedGeneration"] = None
    data["proposed"]["cas"] = None
    data["physicalCheckout"]["activeWriters"] = [
        {
            "assignmentRevision": "writer-1/rev-1",
            "generation": 4,
            "scopeDigest": data["proposed"]["scope"]["digest"],
        }
    ]
    return data


def add_frozen_candidate(data: dict[str, object]) -> None:
    scope = data["proposed"]["scope"]
    candidate = {
        "state": "frozen",
        "freezeDigest": "0" * 64,
        "commit": "c" * 40,
        "tree": "d" * 40,
        "parentCommit": scope["baselineCommit"],
        "changedPaths": list(scope["writePaths"]),
        "changedPathsDigest": MODULE.digest_json(sorted(scope["writePaths"])),
        "semanticDomains": list(scope["semanticDomains"]),
        "governingContractsDigest": MODULE.digest_json(
            MODULE.contracts_material(data["governingContracts"])
        ),
        "assignmentRevision": data["proposed"]["assignmentRevision"],
        "generation": data["baton"]["generation"],
        "scopeDigest": scope["digest"],
        "preflightDigest": scope["preflightDigest"],
        "predecessorSetDigest": data["baton"]["predecessorSetDigest"],
        "validationReceiptDigests": ["e" * 64],
    }
    candidate["freezeDigest"] = MODULE.digest_json(MODULE.candidate_material(candidate))
    data["candidate"] = candidate
    data["physicalCheckout"]["observedHead"] = candidate["commit"]
    data["physicalCheckout"]["observedTree"] = candidate["tree"]


def add_validator_eligibility(data: dict[str, object], reviewer_id: str = "reviewer-1") -> None:
    candidate = data["candidate"]
    eligibility = {
        "reviewerId": reviewer_id,
        "candidateAuthorAssignmentRevision": candidate["assignmentRevision"],
        "subjectFreezeDigest": candidate["freezeDigest"],
        "criteriaRevision": data["reviewCriteria"]["revision"],
        "policyDigest": "1" * 64,
        "capabilityEvidenceDigest": "2" * 64,
        "independenceEvidenceDigest": "3" * 64,
        "correlationEvidenceDigest": "4" * 64,
        "authorizedMode": "read_only",
        "decision": "eligible",
        "digest": "0" * 64,
    }
    eligibility["digest"] = MODULE.digest_json(MODULE.validator_eligibility_material(eligibility))
    data["validatorEligibility"] = eligibility


def freeze_input() -> dict[str, object]:
    data = held_input("freeze")
    add_frozen_candidate(data)
    return data


def review_input(operation: str = "review") -> dict[str, object]:
    data = freeze_input()
    data["operation"] = operation
    data["baton"]["state"] = "frozen"
    data["physicalCheckout"]["activeWriters"] = []
    candidate = data["candidate"]
    add_validator_eligibility(data)
    data["review"] = {
        "reviewerId": "reviewer-1",
        "independent": True,
        "readOnly": True,
        "authoredCandidate": False,
        "validatorEligibilityDigest": data["validatorEligibility"]["digest"],
        "subjectFreezeDigest": candidate["freezeDigest"],
        "candidateCommit": candidate["commit"],
        "candidateTree": candidate["tree"],
        "assignmentRevision": candidate["assignmentRevision"],
        "generation": candidate["generation"],
        "scopeDigest": candidate["scopeDigest"],
        "criteriaRevision": data["reviewCriteria"]["revision"],
        "criteriaDigest": data["reviewCriteria"]["digest"],
        "validationReceiptDigests": list(candidate["validationReceiptDigests"]),
        "decision": "accepted",
    }
    return data


def reopen_acquire(data: dict[str, object]) -> None:
    scope = data["proposed"]["scope"]
    data["operation"] = "acquire"
    data["baton"].update(
        {
            "state": "available",
            "holderAssignmentRevision": None,
            "scopeDigest": None,
        }
    )
    data["physicalCheckout"]["activeWriters"] = []
    data["physicalCheckout"]["observedHead"] = scope["baselineCommit"]
    data["physicalCheckout"]["observedTree"] = scope["baselineTree"]
    data["proposed"]["expectedGeneration"] = data["baton"]["generation"]
    data["proposed"]["requestedGeneration"] = data["baton"]["generation"] + 1
    data["proposed"]["cas"] = {
        "contenders": [data["proposed"]["assignmentRevision"]],
        "winnerAssignmentRevision": data["proposed"]["assignmentRevision"],
        "receiptDigest": "0" * 64,
    }
    refresh_cas(data)


def waiter_input(operation: str = "wait") -> dict[str, object]:
    data = load_example()
    data["operation"] = operation
    data["proposed"]["requestedGeneration"] = None
    data["proposed"]["cas"] = None
    waiter = {
        "state": "registered",
        "key": None,
        "assignmentRevision": data["proposed"]["assignmentRevision"],
        "condition": "baton_generation_advanced",
        "evidenceCursor": "cursor-7",
        "registeredGeneration": data["baton"]["generation"],
        "lastEventSequence": 7,
        "seenEventIds": ["event-7"],
        "observedEvent": None,
    }
    waiter["key"] = MODULE.digest_json(MODULE.waiter_material(waiter))
    data["waiter"] = waiter
    return data


class SchemaAndExampleTests(unittest.TestCase):
    def test_schema_is_closed_and_report_only(self) -> None:
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        self.assertFalse(schema["additionalProperties"])
        for name, definition in schema["$defs"].items():
            if definition.get("type") == "object":
                self.assertFalse(definition.get("additionalProperties", True), name)
        authority = schema["$defs"]["authority"]["properties"]
        self.assertEqual("none", authority["authorityEffect"]["const"])
        self.assertIs(False, authority["acceptedAsEvidence"]["const"])

    def test_positive_example_observes_one_cas_winner(self) -> None:
        report = MODULE.evaluate(load_example())
        self.assertEqual("write_candidate", report.decision)
        self.assertEqual("none", report.authority_effect)
        self.assertFalse(report.accepted_as_evidence)
        self.assertIn("parent_drift_non_overlapping", finding_codes(report))

    def test_negative_example_denies_stale_generation(self) -> None:
        report = MODULE.evaluate(load_example(INVALID_EXAMPLE))
        self.assertEqual("deny_generation", report.decision)
        self.assertIn("generation_stale", finding_codes(report))

    def test_cli_exit_codes_match_candidate_and_blocked_decisions(self) -> None:
        accepted = subprocess.run(
            [sys.executable, str(SCRIPT), "--input", str(VALID_EXAMPLE), "--format", "json"],
            check=False,
            capture_output=True,
            text=True,
        )
        blocked = subprocess.run(
            [sys.executable, str(SCRIPT), "--input", str(INVALID_EXAMPLE), "--format", "json"],
            check=False,
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, accepted.returncode)
        self.assertEqual(1, blocked.returncode)
        self.assertEqual("write_candidate", json.loads(accepted.stdout)["decision"])
        self.assertEqual("deny_generation", json.loads(blocked.stdout)["decision"])


class GenerationAndOwnershipTests(unittest.TestCase):
    def test_one_exact_physical_writer_may_continue(self) -> None:
        self.assertEqual("write_candidate", MODULE.evaluate(held_input()).decision)

    def test_simultaneous_cas_has_one_winner_and_one_waiter(self) -> None:
        winner = load_example()
        winner["proposed"]["cas"]["contenders"] = ["writer-1/rev-1", "writer-2/rev-1"]
        refresh_cas(winner)
        loser = copy.deepcopy(winner)
        loser["proposed"]["assignmentRevision"] = "writer-2/rev-1"
        self.assertEqual("write_candidate", MODULE.evaluate(winner).decision)
        report = MODULE.evaluate(loser)
        self.assertEqual("wait_required", report.decision)
        self.assertIn("cas_lost", finding_codes(report))

    def test_acquisition_generation_must_increment_by_one(self) -> None:
        data = load_example()
        data["proposed"]["requestedGeneration"] = 5
        report = MODULE.evaluate(data)
        self.assertIn("generation_not_monotonic", finding_codes(report))

    def test_stale_generation_is_denied(self) -> None:
        data = held_input()
        data["proposed"]["expectedGeneration"] = 3
        self.assertIn("generation_stale", finding_codes(MODULE.evaluate(data)))

    def test_future_generation_is_denied(self) -> None:
        data = held_input()
        data["proposed"]["expectedGeneration"] = 5
        self.assertIn("generation_future", finding_codes(MODULE.evaluate(data)))

    def test_null_generation_is_denied(self) -> None:
        data = held_input()
        data["proposed"]["expectedGeneration"] = None
        self.assertIn("generation_missing", finding_codes(MODULE.evaluate(data)))

    def test_missing_generation_field_is_invalid(self) -> None:
        data = held_input()
        del data["proposed"]["expectedGeneration"]
        with self.assertRaises(MODULE.InputError):
            MODULE.evaluate(data)

    def test_unknown_writer_is_fail_closed(self) -> None:
        data = load_example()
        data["physicalCheckout"]["activeWriterState"] = "unknown"
        self.assertEqual("require_owner_resolution", MODULE.evaluate(data).decision)

    def test_unknown_dirty_owner_is_fail_closed(self) -> None:
        data = load_example()
        data["physicalCheckout"]["dirtyOwnershipState"] = "unknown"
        self.assertEqual("require_owner_resolution", MODULE.evaluate(data).decision)

    def test_duplicate_scope_writer_is_fail_closed(self) -> None:
        data = held_input()
        data["physicalCheckout"]["activeWriters"].append(
            {
                "assignmentRevision": "writer-2/rev-1",
                "generation": 4,
                "scopeDigest": data["proposed"]["scope"]["digest"],
            }
        )
        self.assertIn("duplicate_scope_writer", finding_codes(MODULE.evaluate(data)))

    def test_disjoint_scope_writer_does_not_block_current_baton(self) -> None:
        data = held_input()
        data["physicalCheckout"]["activeWriters"].append(
            {
                "assignmentRevision": "writer-2/rev-1",
                "generation": 8,
                "scopeDigest": "f" * 64,
            }
        )
        self.assertEqual("write_candidate", MODULE.evaluate(data).decision)

    def test_unrelated_review_backlog_allows_acquire_below_capacity(self) -> None:
        data = load_example()
        data["capacity"]["frozenCandidateDigestsAwaitingReview"] = ["a" * 64]
        report = MODULE.evaluate(data)
        self.assertEqual("write_candidate", report.decision)
        self.assertIn("unrelated_candidate_backlog_observed", finding_codes(report))

    def test_unrelated_integration_backlog_allows_acquire_below_capacity(self) -> None:
        data = load_example()
        data["capacity"]["acceptedCandidateDigestsAwaitingIntegration"] = ["b" * 64]
        report = MODULE.evaluate(data)
        self.assertEqual("write_candidate", report.decision)
        self.assertIn("unrelated_candidate_backlog_observed", finding_codes(report))

    def test_frozen_candidate_packet_cannot_report_write_candidate(self) -> None:
        data = freeze_input()
        reopen_acquire(data)
        report = MODULE.evaluate(data)
        self.assertEqual("deny_backpressure", report.decision)
        self.assertIn("frozen_candidate_awaiting_review", finding_codes(report))

    def test_accepted_review_packet_cannot_report_write_candidate(self) -> None:
        data = review_input()
        reopen_acquire(data)
        report = MODULE.evaluate(data)
        self.assertEqual("deny_backpressure", report.decision)
        self.assertIn("accepted_integration_backlog", finding_codes(report))


class ExactBindingAndFreezeTests(unittest.TestCase):
    def test_scope_digest_binds_exact_paths(self) -> None:
        data = load_example()
        data["proposed"]["scope"]["writePaths"] = ["src/other.ts"]
        self.assertIn("scope_digest_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_preflight_digest_mismatch_is_denied(self) -> None:
        data = load_example()
        data["baton"]["preflightDigest"] = "f" * 64
        self.assertIn("preflight_digest_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_baseline_commit_mismatch_is_denied(self) -> None:
        data = load_example()
        data["baton"]["baselineCommit"] = "f" * 40
        self.assertIn("baseline_commit_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_physical_checkout_must_match_assignment_baseline(self) -> None:
        data = load_example()
        data["physicalCheckout"]["observedTree"] = "f" * 40
        self.assertIn("checkout_baseline_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_aliased_parent_overlap_path_is_structurally_invalid(self) -> None:
        for path in ("src/./owner.ts", "src//owner.ts", " src/owner.ts"):
            with self.subTest(path=path):
                data = load_example()
                data["parent"]["driftPaths"] = [path]
                with self.assertRaises(MODULE.InputError):
                    MODULE.evaluate(data)

    def test_cas_receipt_binds_checkout_generation_scope_and_winner(self) -> None:
        data = load_example()
        data["proposed"]["cas"]["receiptDigest"] = "f" * 64
        self.assertIn("cas_receipt_digest_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_valid_freeze_binds_commit_tree_scope_and_receipts(self) -> None:
        report = MODULE.evaluate(freeze_input())
        self.assertEqual("candidate_frozen", report.decision)
        self.assertIn("candidate_exactly_frozen", finding_codes(report))

    def test_freeze_digest_tampering_is_denied(self) -> None:
        data = freeze_input()
        data["candidate"]["freezeDigest"] = "f" * 64
        self.assertIn("candidate_freeze_digest_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_post_freeze_mutation_requires_new_generation(self) -> None:
        data = freeze_input()
        data["operation"] = "write"
        report = MODULE.evaluate(data)
        self.assertEqual("deny_frozen_mutation", report.decision)
        self.assertIn("post_freeze_mutation", finding_codes(report))


class ReviewAndPredecessorTests(unittest.TestCase):
    def test_exact_read_only_review_matches_frozen_candidate(self) -> None:
        report = MODULE.evaluate(review_input())
        self.assertEqual("review_matches_frozen_candidate", report.decision)
        self.assertFalse(report.accepted_as_evidence)

    def test_exact_review_is_denied_while_physical_writer_remains(self) -> None:
        data = review_input()
        data["physicalCheckout"]["activeWriters"] = [
            {
                "assignmentRevision": data["proposed"]["assignmentRevision"],
                "generation": data["baton"]["generation"],
                "scopeDigest": data["proposed"]["scope"]["digest"],
            }
        ]
        report = MODULE.evaluate(data)
        self.assertEqual("deny_review", report.decision)
        self.assertIn("physical_writer_still_active", finding_codes(report))

    def test_exact_review_allows_unrelated_active_scope(self) -> None:
        data = review_input()
        data["physicalCheckout"]["activeWriters"] = [
            {
                "assignmentRevision": "writer-2/rev-1",
                "generation": 8,
                "scopeDigest": "f" * 64,
            }
        ]
        self.assertEqual("review_matches_frozen_candidate", MODULE.evaluate(data).decision)

    def test_candidate_author_cannot_validate_own_candidate(self) -> None:
        data = review_input()
        data["review"]["authoredCandidate"] = True
        self.assertIn("reviewer_not_independent", finding_codes(MODULE.evaluate(data)))

    def test_writer_identity_cannot_be_reviewer_identity(self) -> None:
        data = review_input()
        data["review"]["reviewerId"] = data["proposed"]["assignmentRevision"]
        add_validator_eligibility(data, data["proposed"]["assignmentRevision"])
        data["review"]["validatorEligibilityDigest"] = data["validatorEligibility"]["digest"]
        self.assertIn("validator_not_eligible", finding_codes(MODULE.evaluate(data)))

    def test_review_requires_closed_validator_eligibility(self) -> None:
        data = review_input()
        data["validatorEligibility"] = None
        self.assertIn("review_subject_missing", finding_codes(MODULE.evaluate(data)))

    def test_review_binds_validator_eligibility_digest(self) -> None:
        data = review_input()
        data["review"]["validatorEligibilityDigest"] = "f" * 64
        self.assertIn("review_binding_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_review_commit_drift_is_denied(self) -> None:
        data = review_input()
        data["review"]["candidateCommit"] = "f" * 40
        self.assertIn("review_binding_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_review_criteria_drift_is_denied(self) -> None:
        data = review_input()
        data["review"]["criteriaRevision"] = "criteria/v2"
        self.assertIn("review_binding_mismatch", finding_codes(MODULE.evaluate(data)))

    def test_unsettled_semantic_predecessor_fences_writer(self) -> None:
        data = load_example()
        data["semanticPredecessors"][0]["state"] = "unsettled"
        refresh_predecessors(data)
        self.assertIn("semantic_predecessor_unsettled", finding_codes(MODULE.evaluate(data)))

    def test_changed_semantic_predecessor_fences_writer(self) -> None:
        data = load_example()
        data["semanticPredecessors"][0]["state"] = "changed"
        refresh_predecessors(data)
        self.assertIn("semantic_predecessor_changed", finding_codes(MODULE.evaluate(data)))

    def test_unsettled_semantic_predecessor_waiter_is_registrable(self) -> None:
        data = waiter_input()
        data["semanticPredecessors"][0]["state"] = "unsettled"
        refresh_predecessors(data)
        data["waiter"]["condition"] = "semantic_predecessor_settled"
        data["waiter"]["key"] = MODULE.digest_json(MODULE.waiter_material(data["waiter"]))
        report = MODULE.evaluate(data)
        self.assertEqual("wait_registered", report.decision)

    def test_review_capacity_applies_backpressure(self) -> None:
        data = review_input()
        data["capacity"]["pendingReviews"] = 1
        self.assertEqual("deny_backpressure", MODULE.evaluate(data).decision)

    def test_integration_capacity_applies_backpressure(self) -> None:
        data = review_input("integrate")
        data["parent"].update(
            {
                "coordinatorState": "settled",
                "expectedTargetCommit": data["parent"]["observedTargetCommit"],
                "expectedTargetTree": data["parent"]["observedTargetTree"],
                "driftPaths": [],
                "driftSemanticDomains": [],
                "driftGoverningContractIds": [],
                "settlementDigest": "9" * 64,
            }
        )
        data["capacity"]["pendingIntegrations"] = 1
        self.assertEqual("deny_backpressure", MODULE.evaluate(data).decision)


class WaiterAndDriftTests(unittest.TestCase):
    def test_one_deduplicated_waiter_is_registered(self) -> None:
        self.assertEqual("wait_registered", MODULE.evaluate(waiter_input()).decision)

    def test_matching_event_only_requests_recheck(self) -> None:
        data = waiter_input("wake")
        data["waiter"]["observedEvent"] = {
            "id": "event-8",
            "kind": "baton_generation_advanced",
            "assignmentRevision": "writer-1/rev-1",
            "evidenceCursor": "cursor-7",
            "sequence": 8,
            "evidenceDigest": "8" * 64,
        }
        report = MODULE.evaluate(data)
        self.assertEqual("wake_recheck_required", report.decision)
        self.assertIn("wake_is_not_authority", finding_codes(report))

    def test_duplicate_event_does_not_wake(self) -> None:
        data = waiter_input("wake")
        data["waiter"]["observedEvent"] = {
            "id": "event-7",
            "kind": "baton_generation_advanced",
            "assignmentRevision": "writer-1/rev-1",
            "evidenceCursor": "cursor-7",
            "sequence": 8,
            "evidenceDigest": "8" * 64,
        }
        self.assertIn("wake_event_duplicate", finding_codes(MODULE.evaluate(data)))

    def test_out_of_order_event_does_not_wake(self) -> None:
        data = waiter_input("wake")
        data["waiter"]["observedEvent"] = {
            "id": "event-6",
            "kind": "baton_generation_advanced",
            "assignmentRevision": "writer-1/rev-1",
            "evidenceCursor": "cursor-7",
            "sequence": 6,
            "evidenceDigest": "8" * 64,
        }
        self.assertIn("wake_event_out_of_order", finding_codes(MODULE.evaluate(data)))

    def test_unrelated_event_does_not_wake(self) -> None:
        data = waiter_input("wake")
        data["waiter"]["observedEvent"] = {
            "id": "event-8",
            "kind": "review_capacity_available",
            "assignmentRevision": "writer-1/rev-1",
            "evidenceCursor": "cursor-7",
            "sequence": 8,
            "evidenceDigest": "8" * 64,
        }
        self.assertIn("wake_event_unrelated", finding_codes(MODULE.evaluate(data)))

    def test_disjoint_parent_drift_does_not_block_isolated_preparation(self) -> None:
        report = MODULE.evaluate(load_example())
        self.assertEqual("write_candidate", report.decision)
        self.assertIn("parent_drift_non_overlapping", finding_codes(report))

    def test_overlapping_parent_drift_fences_preparation(self) -> None:
        data = load_example()
        data["parent"]["driftPaths"] = list(data["proposed"]["scope"]["writePaths"])
        data["parent"]["pathOrDomainOverlap"] = True
        self.assertEqual("fence_parent_drift", MODULE.evaluate(data).decision)

    def test_overlap_evidence_fences_without_scalar_target_drift(self) -> None:
        data = load_example()
        parent = data["parent"]
        parent["expectedTargetCommit"] = parent["observedTargetCommit"]
        parent["expectedTargetTree"] = parent["observedTargetTree"]
        parent["expectedDirtyManifestDigest"] = parent["observedDirtyManifestDigest"]
        parent["driftPaths"] = list(data["proposed"]["scope"]["writePaths"])
        parent["pathOrDomainOverlap"] = True
        self.assertEqual("fence_parent_drift", MODULE.evaluate(data).decision)

    def test_each_non_empty_parent_evidence_dimension_is_drift(self) -> None:
        cases = {
            "path": ("driftPaths", "src/disjoint.ts"),
            "domain": ("driftSemanticDomains", "disjoint-domain"),
            "contract": ("driftGoverningContractIds", "disjoint-contract"),
        }
        for label, (field, value) in cases.items():
            with self.subTest(label=label):
                data = load_example()
                parent = data["parent"]
                parent["expectedTargetCommit"] = parent["observedTargetCommit"]
                parent["expectedTargetTree"] = parent["observedTargetTree"]
                parent["expectedDirtyManifestDigest"] = parent["observedDirtyManifestDigest"]
                parent["driftPaths"] = []
                parent[field] = [value]
                report = MODULE.evaluate(data)
                self.assertEqual("write_candidate", report.decision)
                self.assertIn("parent_drift_non_overlapping", finding_codes(report))

    def test_each_parent_overlap_dimension_is_recomputed(self) -> None:
        seed = load_example()
        cases = {
            "path": ("driftPaths", seed["proposed"]["scope"]["writePaths"][0]),
            "domain": ("driftSemanticDomains", seed["proposed"]["scope"]["semanticDomains"][0]),
            "contract": ("driftGoverningContractIds", seed["governingContracts"][0]["id"]),
        }
        for label, (field, value) in cases.items():
            with self.subTest(label=label):
                data = load_example()
                parent = data["parent"]
                parent["expectedTargetCommit"] = parent["observedTargetCommit"]
                parent["expectedTargetTree"] = parent["observedTargetTree"]
                parent["expectedDirtyManifestDigest"] = parent["observedDirtyManifestDigest"]
                parent["driftPaths"] = []
                parent["driftSemanticDomains"] = []
                parent["driftGoverningContractIds"] = []
                parent[field] = [value]
                parent["pathOrDomainOverlap"] = True
                self.assertEqual("fence_parent_drift", MODULE.evaluate(data).decision)

    def test_parent_settlement_is_required_for_integration_only(self) -> None:
        data = review_input("integrate")
        report = MODULE.evaluate(data)
        self.assertIn("parent_integration_predecessor_unsettled", finding_codes(report))

    def test_governing_contract_drift_fences_candidate(self) -> None:
        data = load_example()
        data["governingContracts"][0]["observedDigest"] = "f" * 64
        self.assertEqual("fence_contract_drift", MODULE.evaluate(data).decision)


class CompatibilityPrivacyAndAuthorityTests(unittest.TestCase):
    def test_request_coordination_v1_is_legacy_unfenced(self) -> None:
        data = load_example()
        data["compatibility"].update(
            {
                "source": "worktree_request_coordination_v1",
                "generationEvidence": False,
                "candidateFreezeEvidence": False,
                "exactReviewEvidence": False,
                "eventWakeEvidence": False,
            }
        )
        self.assertEqual("legacy_unfenced", MODULE.evaluate(data).decision)

    def test_unaccepted_claim_registry_concepts_are_legacy_unfenced(self) -> None:
        data = load_example()
        data["compatibility"].update(
            {
                "source": "claim_registry_v1",
                "candidateFreezeEvidence": False,
                "exactReviewEvidence": False,
                "eventWakeEvidence": False,
            }
        )
        self.assertEqual("legacy_unfenced", MODULE.evaluate(data).decision)

    def test_terminal_identifier_content_is_denied(self) -> None:
        data = load_example()
        data["evidenceRefs"].append("term" + "_private")
        self.assertEqual("deny_privacy", MODULE.evaluate(data).decision)

    def test_absolute_local_path_content_is_denied(self) -> None:
        data = load_example()
        data["evidenceRefs"].append("/" + "private/evidence")
        self.assertEqual("deny_privacy", MODULE.evaluate(data).decision)

    def test_embedded_absolute_evidence_locator_is_denied(self) -> None:
        data = load_example()
        data["evidenceRefs"].append("evidence:file:///Users/example/private.json")
        self.assertEqual("deny_privacy", MODULE.evaluate(data).decision)

    def test_embedded_runtime_prompt_transcript_and_secret_content_is_denied(self) -> None:
        values = (
            "evidence:ctx_private-handle",
            "evidence:prompt=do-not-track",
            "evidence:transcript=do-not-track",
            "evidence:api_key=do-not-track",
        )
        for value in values:
            with self.subTest(value=value):
                data = load_example()
                data["evidenceRefs"].append(value)
                self.assertEqual("deny_privacy", MODULE.evaluate(data).decision)

    def test_authority_effect_cannot_be_widened(self) -> None:
        data = load_example()
        data["authority"]["authorityEffect"] = "write"
        with self.assertRaises(MODULE.InputError):
            MODULE.evaluate(data)

    def test_packet_cannot_claim_acceptance(self) -> None:
        data = load_example()
        data["authority"]["acceptedAsEvidence"] = True
        with self.assertRaises(MODULE.InputError):
            MODULE.evaluate(data)

    def test_closed_packet_rejects_unknown_fields(self) -> None:
        data = load_example()
        data["runtimeMutation"] = True
        with self.assertRaises(MODULE.InputError):
            MODULE.evaluate(data)


if __name__ == "__main__":
    unittest.main()
