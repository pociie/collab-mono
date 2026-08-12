#!/usr/bin/env python3
"""Tests for the knowledge context and change-set report-only checker."""

from __future__ import annotations

import copy
import importlib.util
import json
import unittest
from pathlib import Path


PACKAGE = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("knowledge_checker", Path(__file__).with_name("check_knowledge_contract.py"))
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKER)


def load_example(name: str) -> dict:
    return json.loads((PACKAGE / "examples" / name).read_text(encoding="utf-8"))


def redigest(packet: dict) -> None:
    field = {
        "knowledge-context/v2": "packetDigest",
        "knowledge-projection/v1": "projectionDigest",
        "execution-context/v1": "contextDigest",
    }[packet["kind"]]
    packet["integrity"][field] = CHECKER.computed_packet_digest(packet)


def check_execution(packet: dict) -> list[tuple[str, str]]:
    return CHECKER.check_context(packet, load_example("knowledge-projection.example.json"))


class KnowledgeContractTest(unittest.TestCase):
    def test_context_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check_context(load_example("task-context.example.json")))

    def test_change_set_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check_change_set(load_example("knowledge-change-set.example.json")))

    def test_context_v2_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check_context(load_example("task-context-v2.example.json")))

    def test_projection_example_is_valid(self) -> None:
        self.assertEqual([], CHECKER.check_context(load_example("knowledge-projection.example.json")))

    def test_execution_context_example_is_valid(self) -> None:
        self.assertEqual([], check_execution(load_example("execution-context.example.json")))

    def test_context_rejects_selected_identity_drift(self) -> None:
        packet = load_example("task-context.example.json")
        packet["composition"]["selectedIds"] = ["knowledge:other"]
        self.assertTrue(any("selectedIds" in message for _, message in CHECKER.check_context(packet)))

    def test_context_rejects_missing_fact_source(self) -> None:
        packet = load_example("task-context.example.json")
        packet["items"][0]["claims"][0]["sourceRefs"] = ["source:missing"]
        self.assertTrue(any("missing sources" in message for _, message in CHECKER.check_context(packet)))

    def test_context_rejects_stale_item_under_strict_policy(self) -> None:
        packet = load_example("task-context.example.json")
        packet["items"][0]["freshness"]["state"] = "stale"
        self.assertTrue(any("exclude_stale" in message for _, message in CHECKER.check_context(packet)))

    def test_context_rejects_absolute_locator(self) -> None:
        packet = load_example("task-context.example.json")
        packet["items"][0]["contentRef"]["locator"] = "/tmp/private.md"
        self.assertTrue(any("non-portable" in message for _, message in CHECKER.check_context(packet)))

    def test_add_rejects_expected_digest(self) -> None:
        packet = load_example("knowledge-change-set.example.json")
        packet["operations"][0]["targetContentRef"]["expectedDigest"] = "sha256:" + "a" * 64
        self.assertTrue(any("add must not" in message for _, message in CHECKER.check_change_set(packet)))

    def test_update_requires_expected_digest(self) -> None:
        packet = load_example("knowledge-change-set.example.json")
        packet["operations"][0]["action"] = "update"
        self.assertTrue(any("requires expectedDigest" in message for _, message in CHECKER.check_change_set(packet)))

    def test_validator_must_be_independent(self) -> None:
        packet = load_example("knowledge-change-set.example.json")
        packet["publication"]["validatorRef"] = packet["operations"][0]["authorAssignmentRef"]
        self.assertTrue(any("differ" in message for _, message in CHECKER.check_change_set(packet)))

    def test_sensitive_key_is_rejected(self) -> None:
        packet = copy.deepcopy(load_example("task-context.example.json"))
        packet["rawPrompt"] = "do the thing"
        self.assertTrue(any("forbidden sensitive" in message for _, message in CHECKER.check_context(packet)))

    def test_schema_rejects_unknown_context_property(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["implicitAuthority"] = "allowed"
        self.assertTrue(any("additional property" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_budget_overrun(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["composition"]["budgetUsage"]["tokens"] = packet["query"]["budget"]["maxTokens"] + 1
        self.assertTrue(any("maxTokens" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_claim_from_unknown_item(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["composition"]["selectedClaimRefs"].append("claim:missing")
        self.assertTrue(any("unknown claims" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_accepted_unresolved_material_conflict(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["composition"]["assuranceDecision"] = "accepted"
        packet["conflicts"] = [
            {
                "conflictId": "conflict:example",
                "claimRefs": [
                    "claim:reuse:separate-publication-composition",
                    "claim:reference:derived-view",
                ],
                "kind": "applicability",
                "material": True,
                "status": "unresolved",
                "disposition": "Requires an owner decision.",
                "ownerRef": "owner:knowledge-architecture",
            }
        ]
        self.assertTrue(any("unresolved material" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_high_risk_requires_safety_evaluations(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["purpose"]["riskClass"] = "high"
        self.assertTrue(any("privacy" in message and "safety" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_forged_packet_digest(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["integrity"]["packetDigest"] = "sha256:" + "9" * 64
        self.assertTrue(any("canonical packet" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_unbound_input_digests(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["provenance"]["inputDigests"] = ["sha256:" + "8" * 64]
        redigest(packet)
        self.assertTrue(any("catalog snapshot digest order" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_candidate_store_mismatch(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["retrieval"]["candidates"][0]["storeRef"] = "store:project-reference"
        redigest(packet)
        self.assertTrue(any("origin store" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_false_excerpt_budget(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["composition"]["budgetUsage"]["tokens"] = 0
        packet["composition"]["budgetUsage"]["bytes"] = 0
        redigest(packet)
        messages = [message for _, message in CHECKER.check_context(packet)]
        self.assertTrue(any("excerpt token counts" in message for message in messages))
        self.assertTrue(any("excerpt byte counts" in message for message in messages))

    def test_context_v2_rejects_unknown_transformation_input(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["transformations"][0]["inputRefs"] = ["claim:not-in-packet"]
        redigest(packet)
        self.assertTrue(any("unknown inputs" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_selected_claim_omitted_from_excerpts(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["composition"]["orderedExcerpts"] = packet["composition"]["orderedExcerpts"][:1]
        packet["composition"]["budgetUsage"].update({"tokens": 180, "bytes": 820})
        redigest(packet)
        self.assertTrue(any("exactly match" in message for _, message in CHECKER.check_context(packet)))

    def test_context_v2_rejects_accepted_failed_or_quarantined_safety(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet["evaluations"][0]["result"] = "fail"
        packet["safety"]["injectionDisposition"] = "quarantined"
        packet["composition"]["assuranceDecision"] = "accepted"
        redigest(packet)
        messages = [message for _, message in CHECKER.check_context(packet)]
        self.assertTrue(any("failed evaluation" in message for message in messages))
        self.assertTrue(any("quarantined injection" in message for message in messages))

    def test_projection_rejects_unknown_derivation_input(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["derivedClaims"][0]["derivedFromClaimRefs"] = ["claim:missing"]
        redigest(packet)
        self.assertTrue(any("unknown inputs" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_rejects_derivation_cycle(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["derivedClaims"][0]["derivedFromClaimRefs"] = [packet["derivedClaims"][0]["claimId"]]
        redigest(packet)
        messages = [message for _, message in CHECKER.check_context(packet)]
        self.assertTrue(any("derive from itself" in message for message in messages))
        self.assertTrue(any("acyclic" in message for message in messages))

    def test_projection_rejects_normative_derived_claim(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["derivedClaims"][0]["normativity"] = "normative"
        redigest(packet)
        self.assertTrue(any("normative authority" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_rejects_unknown_non_overridable_claim(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["authorityPolicy"]["nonOverridableClaimRefs"] = ["claim:missing"]
        redigest(packet)
        self.assertTrue(any("unknown non-overridable" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_requires_applicable_prohibited_constraint_in_non_overridable_claims(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["authorityPolicy"]["nonOverridableClaimRefs"] = []
        redigest(packet)
        self.assertTrue(any("applicable normative prohibited constraints" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_rejects_view_role_mismatch(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["view"]["interfaces"] = ["claim:projection:durable-view"]
        redigest(packet)
        self.assertTrue(any("lacks the interface role" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_requires_every_claim_to_be_selected_or_excluded(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        claim_id = "claim:projection:durable-view"
        packet["view"]["orderedClaimRefs"].remove(claim_id)
        packet["view"]["procedures"].remove(claim_id)
        redigest(packet)
        self.assertTrue(any("selected in the phase view or explicitly excluded" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_rejects_accepted_unresolved_material_conflict(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["assuranceDecision"] = "accepted"
        packet["conflicts"] = [
            {
                "conflictId": "conflict:projection-example",
                "claimRefs": ["claim:projection:authority-none", "claim:projection:durable-view"],
                "kind": "value_authority",
                "material": True,
                "status": "unresolved",
                "policyRef": packet["authorityPolicy"]["policyRef"],
                "resolutionAuthorityRef": "owner:knowledge-architecture",
                "disposition": "Owner resolution is required.",
            }
        ]
        redigest(packet)
        self.assertTrue(any("unresolved material" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_rejects_unbound_snapshot_digests(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["provenance"]["inputDigests"] = ["sha256:" + "8" * 64]
        redigest(packet)
        self.assertTrue(any("source snapshot digest order" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_rejects_forged_digest(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["integrity"]["projectionDigest"] = "sha256:" + "9" * 64
        self.assertTrue(any("canonical Projection" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_rejects_unrelated_authority_scope(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["authorityPolicy"]["governingScopeRefs"] = ["scope:unrelated"]
        redigest(packet)
        messages = [message for _, message in CHECKER.check_context(packet)]
        self.assertTrue(any("overlap task.scopeRefs" in message for message in messages))
        self.assertTrue(any("governing authority scope" in message for message in messages))

    def test_projection_rejects_rejected_selected_derivation(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["derivedClaims"][0]["verificationState"] = "rejected"
        redigest(packet)
        self.assertTrue(any("rejected derived claims" in message for _, message in CHECKER.check_context(packet)))

    def test_projection_rejects_incoherent_derivation_transformation(self) -> None:
        packet = load_example("knowledge-projection.example.json")
        packet["transformations"][0].update(
            {
                "semanticEffect": "preserving",
                "inputRefs": ["claim:projection:authority-none"],
                "methodRef": "method:contradictory",
            }
        )
        redigest(packet)
        messages = [message for _, message in CHECKER.check_context(packet)]
        self.assertTrue(any("derivation/deriving" in message for message in messages))
        self.assertTrue(any("inputs must match" in message for message in messages))
        self.assertTrue(any("method must match" in message for message in messages))

    def test_execution_context_rejects_unknown_projection_claim(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["selectedClaimRefs"].append("claim:missing")
        redigest(packet)
        self.assertTrue(any("unknown Projection claims" in message for _, message in check_execution(packet)))

    def test_execution_context_requires_bound_projection_record(self) -> None:
        packet = load_example("execution-context.example.json")
        self.assertTrue(any("bound Projection record" in message for _, message in CHECKER.check_context(packet)))

    def test_execution_context_rejects_forged_projection_binding(self) -> None:
        packet = load_example("execution-context.example.json")
        forged_digest = "sha256:" + "7" * 64
        packet["projection"]["projectionId"] = "knowledge-projection:forged"
        packet["projection"]["projectionDigest"] = forged_digest
        packet["provenance"]["inputDigests"] = [forged_digest]
        redigest(packet)
        messages = [message for _, message in check_execution(packet)]
        self.assertTrue(any("projectionId does not match" in message for message in messages))
        self.assertTrue(any("projectionDigest does not match" in message for message in messages))

    def test_execution_context_assurance_cannot_exceed_projection(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["assuranceDecision"] = "accepted"
        redigest(packet)
        self.assertTrue(any("assurance cannot exceed" in message for _, message in check_execution(packet)))

    def test_execution_context_rejects_rejected_compression(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["compressionTransformations"][0]["reviewState"] = "rejected"
        redigest(packet)
        self.assertTrue(any("rejected compression" in message for _, message in check_execution(packet)))

    def test_execution_context_requires_conflict_and_unknown_treatment(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["unknownTreatments"] = []
        redigest(packet)
        self.assertTrue(any("unknownTreatments must treat" in message for _, message in check_execution(packet)))

    def test_execution_context_requires_selection_omission_partition(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["omissions"] = []
        redigest(packet)
        self.assertTrue(any("must partition" in message for _, message in check_execution(packet)))

    def test_execution_context_rejects_false_budget(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["budget"]["usedTokens"] = 0
        redigest(packet)
        self.assertTrue(any("usedTokens" in message for _, message in check_execution(packet)))

    def test_execution_context_rejects_unqualified_material_omission(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["assuranceDecision"] = "accepted"
        packet["omissions"][0]["material"] = True
        redigest(packet)
        self.assertTrue(any("material omission" in message for _, message in check_execution(packet)))

    def test_execution_context_inherits_projection_quarantine(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["projection"]["assuranceDecision"] = "quarantine"
        redigest(packet)
        self.assertTrue(any("Quarantined Projection" in message or "quarantined Projection" in message for _, message in check_execution(packet)))

    def test_execution_context_rejects_unknown_compression_output(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["compressionTransformations"][0]["outputExcerptRef"] = "excerpt:missing"
        redigest(packet)
        self.assertTrue(any("outputExcerptRef is unknown" in message for _, message in check_execution(packet)))

    def test_execution_context_requires_compression_lineage_to_match_output_excerpt(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["compressionTransformations"][0]["inputClaimRefs"] = ["claim:projection:authority-none"]
        redigest(packet)
        self.assertTrue(any("inputs must exactly match output excerpt" in message for _, message in check_execution(packet)))

    def test_execution_context_rejects_forged_digest(self) -> None:
        packet = load_example("execution-context.example.json")
        packet["integrity"]["contextDigest"] = "sha256:" + "9" * 64
        self.assertTrue(any("canonical execution context" in message for _, message in check_execution(packet)))

    def test_schema_findings_are_deterministically_ordered(self) -> None:
        packet = load_example("task-context-v2.example.json")
        packet.update({"zetaUnknown": 1, "alphaUnknown": 2, "middleUnknown": 3})
        packet["purpose"]["riskClass"] = "invalid"
        packet["query"]["freshnessPolicy"] = "invalid"
        reordered = {key: packet[key] for key in reversed(packet)}
        reordered["purpose"] = {key: packet["purpose"][key] for key in reversed(packet["purpose"])}
        reordered["query"] = {key: packet["query"][key] for key in reversed(packet["query"])}
        self.assertEqual(CHECKER.check_schema(packet), CHECKER.check_schema(reordered))


if __name__ == "__main__":
    unittest.main()
