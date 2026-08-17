#!/usr/bin/env python3
"""Adversarial tests for the report-only private-overlay evaluator."""

from __future__ import annotations

import copy
import hashlib
import importlib.util
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any


SCRIPT_DIR = Path(__file__).resolve().parent
CHECKER_PATH = SCRIPT_DIR / "check_private_overlay_preparation.py"
SCHEMA_PATH = SCRIPT_DIR.parent / "schemas" / "private-overlay-preparation.schema.json"
VALID_EXAMPLE = SCRIPT_DIR.parent / "examples" / "private-overlay-preparation.valid.json"
STALE_EXAMPLE = SCRIPT_DIR.parent / "examples" / "private-overlay-preparation.invalid-stale-base.json"
SPEC = importlib.util.spec_from_file_location("private_overlay_checker", CHECKER_PATH)
assert SPEC and SPEC.loader
CHECKER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = CHECKER
SPEC.loader.exec_module(CHECKER)


def git_blob_id(content: bytes) -> str:
    header = f"blob {len(content)}\0".encode()
    return hashlib.sha1(header + content).hexdigest()


class PrivateOverlayPreparationTests(unittest.TestCase):
    maxDiff = None

    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.repo = Path(self.tempdir.name)
        self.git("init", "-q")
        self.git("config", "user.email", "overlay-tests@example.invalid")
        self.git("config", "user.name", "Overlay Tests")
        (self.repo / "contract.md").write_text("coordination contract v1\n", encoding="utf-8")
        (self.repo / "unrelated.txt").write_text("base\n", encoding="utf-8")
        self.git("add", "contract.md", "unrelated.txt")
        self.git("commit", "-qm", "base")
        self.base_commit = self.git("rev-parse", "HEAD")
        self.base_tree = self.git("rev-parse", "HEAD^{tree}")
        self.contract_blob = self.git("rev-parse", "HEAD:contract.md")
        self.desired_content = b"prepared private result\n"
        self.desired_blob = git_blob_id(self.desired_content)
        self.packet = self.make_packet()

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def git(self, *args: str) -> str:
        result = subprocess.run(
            ["git", *args],
            cwd=self.repo,
            check=True,
            capture_output=True,
            text=True,
        )
        return result.stdout.strip()

    def make_packet(self) -> dict[str, Any]:
        empty = CHECKER.digest_json([])
        overlay_digest = hashlib.sha256(b"opaque private overlay manifest").hexdigest()
        contract_content_digest = hashlib.sha256(b"coordination contract v1\n").hexdigest()
        packet: dict[str, Any] = {
            "schemaVersion": "private-overlay-preparation/v1",
            "operation": "prepare",
            "authority": {
                "controlStrength": "report_only",
                "authorityEffect": "none",
                "acceptedAsEvidence": False,
                "runtimeAdapterAccepted": False,
                "disjointLiveWritersEnabled": False,
            },
            "subject": {
                "objectiveRevision": "objective-overlay-v1",
                "assignmentRevision": "assignment-overlay-v1",
                "overlayRevision": 1,
                "criteriaRevision": "criteria-overlay-v1",
                "baseCommit": self.base_commit,
                "baseTree": self.base_tree,
            },
            "bindings": {
                "pathBindings": [
                    {
                        "path": "contract.md",
                        "baseState": "blob",
                        "baseBlob": self.contract_blob,
                        "baseMode": "100644",
                        "desiredState": "blob",
                        "desiredBlob": self.contract_blob,
                        "desiredMode": "100644",
                        "role": "read",
                    },
                    {
                        "path": "src/new.txt",
                        "baseState": "absent",
                        "baseBlob": None,
                        "baseMode": None,
                        "desiredState": "blob",
                        "desiredBlob": self.desired_blob,
                        "desiredMode": "100644",
                        "role": "write",
                    },
                ],
                "pathBindingSetDigest": empty,
                "readSet": ["contract.md"],
                "readSetDigest": empty,
                "writeSet": ["src/new.txt"],
                "writeSetDigest": empty,
                "semanticDomains": ["coordination:private-overlay"],
                "semanticDomainDigest": empty,
                "governingContracts": [
                    {
                        "id": "contract:shared-worktree-coordination/v1",
                        "path": "contract.md",
                        "blob": self.contract_blob,
                        "contentDigest": contract_content_digest,
                    }
                ],
                "governingContractSetDigest": empty,
                "generatedOutputPolicies": [
                    {
                        "id": "generated:fixture-output",
                        "pathRoots": ["generated"],
                        "producerCommandDigest": hashlib.sha256(b"fixture-producer-v1").hexdigest(),
                        "sourceBase": self.base_commit,
                        "reproducibility": "reproducible",
                        "trackingRule": "private_only",
                        "settlementPolicy": "remove",
                        "evidenceRef": "receipt:generated-policy-v1",
                    }
                ],
                "generatedOutputPolicyDigest": empty,
                "predecessors": [
                    {
                        "id": "predecessor:writer-a",
                        "state": "settled",
                        "evidenceDigest": hashlib.sha256(b"writer-a-settled").hexdigest(),
                    }
                ],
                "predecessorSetDigest": empty,
                "pathLeases": [
                    {
                        "id": "lease:overlay-write-set",
                        "state": "released",
                        "writeSetDigest": empty,
                        "evidenceDigest": hashlib.sha256(b"lease-released").hexdigest(),
                    }
                ],
                "pathLeaseSetDigest": empty,
            },
            "overlay": {
                "locator": "overlay:fixture001",
                "digest": overlay_digest,
                "observedDigest": overlay_digest,
                "state": "frozen",
                "createdAt": "2026-08-18T00:00:00Z",
                "observedAt": "2026-08-18T00:05:00Z",
                "expiresAt": "2026-08-18T01:00:00Z",
                "maximumLifetimeSeconds": 7200,
                "materialization": {
                    "mode": "private_scratch_tree",
                    "privateRootRef": "private-root:fixture001",
                    "privateIndex": False,
                    "privateWritableObjectDirectory": False,
                    "sharedObjectDatabaseReadOnly": True,
                    "liveWorktreeAddressed": False,
                    "boundaryEvidenceComplete": True,
                },
                "invalidation": {
                    "objectiveSelected": True,
                    "assignmentCurrent": True,
                    "baseCurrent": True,
                    "contractsCurrent": True,
                    "criteriaCurrent": True,
                    "predecessorsCurrent": True,
                    "leasesCurrent": True,
                    "locatorResolvable": True,
                    "unknownEffect": False,
                },
            },
            "effects": {
                "liveCheckout": "unchanged",
                "liveIndex": "unchanged",
                "head": "unchanged",
                "refs": "unchanged",
                "sharedObjects": "unchanged",
                "sharedCaches": "unchanged",
                "undeclaredGeneratedOutputs": "none",
                "declaredGeneratedOutputsPrivate": True,
            },
            "wake": {"waiter": None, "events": []},
            "reobservation": None,
            "promotion": {
                "requested": False,
                "newGenerationAcquired": False,
                "previousGeneration": None,
                "acquiredGeneration": None,
                "revalidatedUnderGeneration": False,
                "targetBindingsCurrent": False,
                "liveMutationObserved": False,
                "liveCandidateFreezeDigest": None,
            },
            "review": {
                "present": False,
                "reviewerId": None,
                "preparerId": "agent:overlay-preparer",
                "integrationOwnerId": "agent:integration-owner",
                "readOnly": True,
                "authoredOrRepairedCandidate": False,
                "subjectDigest": None,
                "currentSubjectDigest": empty,
                "criteriaDigest": empty,
                "currentCriteriaDigest": empty,
                "targetRevisionMatches": False,
                "eligibility": {
                    "authorizedMode": "read_only",
                    "policyDigest": hashlib.sha256(b"review-policy-v1").hexdigest(),
                    "capabilityDigest": hashlib.sha256(b"read-only-capability-v1").hexdigest(),
                    "correlationDigest": hashlib.sha256(b"independent-correlation-v1").hexdigest(),
                    "evidenceDigest": hashlib.sha256(b"eligibility-evidence-v1").hexdigest(),
                    "recordDigest": empty,
                },
            },
            "gc": {
                "requested": False,
                "terminalState": "not_terminal",
                "pendingReview": False,
                "pendingPromotion": False,
                "pendingRecovery": False,
                "pendingLegalRetention": False,
                "predecessorsSettled": True,
                "locatorOwnerKnown": True,
                "policyCurrent": True,
                "outcome": "not_requested",
                "receiptDigest": None,
                "resources": {
                    "privateScratch": "retained",
                    "privateIndex": "not_applicable",
                    "privateObjects": "not_applicable",
                    "generatedOutputs": "retained",
                    "waiterReleased": True,
                    "leaseReleased": True,
                    "processesSettled": True,
                    "liveSurfacesUnchanged": True,
                },
            },
            "compatibility": {
                "generationBatonV1Present": True,
                "overlayEvidenceRequired": True,
                "overlayEvidencePresent": True,
                "legacyClassification": "not_applicable",
            },
            "correction": {
                "attempt": 0,
                "maximumCorrections": 1,
                "rejectionCount": 0,
                "failedInvariant": "not_applicable",
                "failedOperation": "prepare",
                "evaluatorRevision": "private-overlay-evaluator/v1",
                "failureFingerprint": None,
                "priorFailureFingerprint": None,
                "criteriaUnchanged": True,
                "originalCandidateImmutable": True,
            },
            "privacy": {
                "containsOverlayContent": False,
                "containsStorageMapping": False,
                "containsPromptOrTranscript": False,
                "containsSecret": False,
                "containsRuntimeHandle": False,
                "containsAbsoluteLocalPath": False,
            },
            "evidenceRefs": ["receipt:effect-boundary-v1"],
        }
        self.refresh_bindings(packet)
        self.refresh_review(packet, present=False)
        return packet

    def refresh_bindings(self, packet: dict[str, Any]) -> None:
        bindings = packet["bindings"]
        bindings["pathBindings"] = CHECKER.path_binding_material(bindings["pathBindings"])
        bindings["readSet"] = sorted(bindings["readSet"])
        bindings["writeSet"] = sorted(bindings["writeSet"])
        bindings["semanticDomains"] = sorted(bindings["semanticDomains"])
        bindings["governingContracts"] = CHECKER.contracts_material(bindings["governingContracts"])
        bindings["generatedOutputPolicies"] = CHECKER.generated_policy_material(bindings["generatedOutputPolicies"])
        bindings["predecessors"] = CHECKER.predecessor_material(bindings["predecessors"])
        bindings["pathLeases"] = CHECKER.lease_material(bindings["pathLeases"])
        bindings["pathBindingSetDigest"] = CHECKER.digest_json(bindings["pathBindings"])
        bindings["readSetDigest"] = CHECKER.digest_json(bindings["readSet"])
        bindings["writeSetDigest"] = CHECKER.digest_json(bindings["writeSet"])
        bindings["semanticDomainDigest"] = CHECKER.digest_json(bindings["semanticDomains"])
        bindings["governingContractSetDigest"] = CHECKER.digest_json(bindings["governingContracts"])
        bindings["generatedOutputPolicyDigest"] = CHECKER.digest_json(bindings["generatedOutputPolicies"])
        bindings["predecessorSetDigest"] = CHECKER.digest_json(bindings["predecessors"])
        for lease in bindings["pathLeases"]:
            lease["writeSetDigest"] = bindings["writeSetDigest"]
        bindings["pathLeaseSetDigest"] = CHECKER.digest_json(bindings["pathLeases"])

    def refresh_review(self, packet: dict[str, Any], *, present: bool = True) -> None:
        review = packet["review"]
        review["present"] = present
        review["reviewerId"] = "agent:independent-validator" if present else None
        review["currentSubjectDigest"] = CHECKER.digest_json(CHECKER.subject_material(packet))
        review["currentCriteriaDigest"] = CHECKER.digest_json(
            {"criteriaRevision": packet["subject"]["criteriaRevision"]}
        )
        review["subjectDigest"] = review["currentSubjectDigest"] if present else None
        review["criteriaDigest"] = review["currentCriteriaDigest"]
        review["targetRevisionMatches"] = present
        review["eligibility"]["recordDigest"] = CHECKER.digest_json(
            CHECKER.eligibility_material(packet)
        )

    def tree_entry(self, treeish: str, path: str) -> tuple[str, str] | None:
        result = subprocess.run(
            ["git", "ls-tree", treeish, "--", path],
            cwd=self.repo,
            check=True,
            capture_output=True,
            text=True,
        ).stdout.strip()
        if not result:
            return None
        metadata, _ = result.split("\t", 1)
        mode, _, blob = metadata.split(" ")
        return mode, blob

    def add_reobservation(
        self,
        packet: dict[str, Any],
        *,
        target_commit: str | None = None,
        settled: bool = True,
        semantic_changes: list[str] | None = None,
        contract_changes: list[str] | None = None,
        generated_changes: list[str] | None = None,
        unique: bool = False,
    ) -> None:
        target_commit = target_commit or self.base_commit
        target_tree = self.git("rev-parse", f"{target_commit}^{{tree}}")
        changed_paths_output = self.git("diff", "--name-only", "--no-renames", f"{self.base_commit}..{target_commit}", "--")
        changed_paths = sorted(line for line in changed_paths_output.splitlines() if line)
        path_states = []
        for binding in packet["bindings"]["pathBindings"]:
            entry = self.tree_entry(target_tree, binding["path"])
            path_states.append(
                {
                    "path": binding["path"],
                    "state": "absent" if entry is None else "blob",
                    "blob": None if entry is None else entry[1],
                    "mode": None if entry is None else entry[0],
                }
            )
        contract_states = []
        for contract in packet["bindings"]["governingContracts"]:
            entry = self.tree_entry(target_tree, contract["path"])
            assert entry is not None
            content = subprocess.run(
                ["git", "cat-file", "blob", entry[1]],
                cwd=self.repo,
                check=True,
                capture_output=True,
            ).stdout
            contract_states.append(
                {
                    "id": contract["id"],
                    "path": contract["path"],
                    "blob": entry[1],
                    "contentDigest": hashlib.sha256(content).hexdigest(),
                }
            )
        semantic_changes = semantic_changes or []
        contract_changes = contract_changes or []
        generated_changes = generated_changes or []
        read_overlap = any(
            CHECKER.paths_overlap(changed, claimed)
            for changed in changed_paths
            for claimed in packet["bindings"]["readSet"]
        )
        any_overlap = any(
            CHECKER.paths_overlap(changed, claimed)
            for changed in changed_paths
            for claimed in packet["bindings"]["readSet"] + packet["bindings"]["writeSet"]
        )
        semantic_conflict = bool(set(semantic_changes) & set(packet["bindings"]["semanticDomains"]))
        contract_conflict = bool(
            set(contract_changes) & {item["id"] for item in packet["bindings"]["governingContracts"]}
        )
        generated_conflict = bool(
            set(generated_changes) & {item["id"] for item in packet["bindings"]["generatedOutputPolicies"]}
        )
        states = {item["path"]: item for item in path_states}
        desired_present = all(
            (
                binding["desiredState"] == "absent"
                and states[binding["path"]]["state"] == "absent"
            )
            or (
                binding["desiredState"] == "blob"
                and states[binding["path"]]["state"] == "blob"
                and states[binding["path"]]["blob"] == binding["desiredBlob"]
                and states[binding["path"]]["mode"] == binding["desiredMode"]
            )
            for binding in packet["bindings"]["pathBindings"]
            if binding["role"] in {"write", "read_write"}
        )
        packet["reobservation"] = {
            "writerA": {
                "assignmentRevision": "assignment-writer-a-v1",
                "generation": 8,
                "candidateDisposition": "integrated",
                "releaseDigest": hashlib.sha256(b"writer-a-release").hexdigest(),
                "settled": settled,
                "changedPaths": changed_paths,
                "changedSemanticDomains": sorted(semantic_changes),
                "changedContractIds": sorted(contract_changes),
                "changedGeneratedPolicyIds": sorted(generated_changes),
            },
            "targetCommit": target_commit,
            "targetTree": target_tree,
            "targetDirtyManifestDigest": hashlib.sha256(b"clean-target-manifest").hexdigest(),
            "activeWriterState": "known",
            "dirtyOwnerState": "known",
            "pathStates": path_states,
            "contractStates": sorted(contract_states, key=lambda item: item["id"]),
            "reviewCapacityAvailable": True,
            "integrationCapacityAvailable": True,
            "requiredObjectsPresent": True,
            "ancestryProven": True,
            "targetMatchesBase": target_commit == self.base_commit,
            "desiredPostImagesPresent": desired_present,
            "interveningChangesDisjoint": not (
                any_overlap or semantic_conflict or contract_conflict or generated_conflict
            ),
            "uniqueThreeWayResult": unique,
            "readWriteConflict": read_overlap,
            "semanticConflict": semantic_conflict,
            "contractConflict": contract_conflict,
            "generatedEffectConflict": generated_conflict,
            "intendedBehaviorConflict": False,
            "renameDeleteConflict": False,
            "textualConflict": False,
        }
        self.refresh_review(packet, present=packet["review"]["present"])

    def commit_files(self, files: dict[str, str], message: str) -> str:
        for path, content in files.items():
            target = self.repo / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding="utf-8")
        self.git("add", *files)
        self.git("commit", "-qm", message)
        return self.git("rev-parse", "HEAD")

    def decision(self, packet: dict[str, Any] | None = None) -> str:
        return CHECKER.evaluate(packet or self.packet, self.repo).decision

    def finding(self, packet: dict[str, Any]) -> str:
        report = CHECKER.evaluate(packet, self.repo)
        self.assertTrue(report.findings)
        return report.findings[0].code

    def test_exact_binding_and_absent_addition_prepare(self) -> None:
        report = CHECKER.evaluate(self.packet, self.repo)
        self.assertEqual(report.decision, "preparation_candidate")
        self.assertEqual(report.authority_effect, "none")
        self.assertFalse(report.accepted_as_evidence)
        self.assertFalse(report.runtime_mutation_performed)
        self.assertFalse(report.disjoint_live_writers_enabled)

    def test_schema_and_evaluator_are_closed(self) -> None:
        schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        self.assertFalse(schema["additionalProperties"])

        def assert_closed(node: Any) -> None:
            if isinstance(node, dict):
                if node.get("type") == "object":
                    self.assertIs(node.get("additionalProperties"), False, node)
                for value in node.values():
                    assert_closed(value)
            elif isinstance(node, list):
                for value in node:
                    assert_closed(value)

        assert_closed(schema)
        packet = copy.deepcopy(self.packet)
        packet["unexpected"] = True
        with self.assertRaises(CHECKER.InputError):
            CHECKER.evaluate(packet, self.repo)

    def test_git_object_ids_are_exactly_40_or_64_lowercase_hex(self) -> None:
        schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        object_id_pattern = schema["$defs"]["objectId"]["pattern"]
        invalid_ids = {
            "abbreviated": "deadbee",
            "length_39": "a" * 39,
            "length_41_reproduction": "a" * 41,
            "length_63": "a" * 63,
            "length_65": "a" * 65,
            "uppercase": "A" * 40,
            "non_hex": "g" * 40,
        }
        valid_ids = {"sha1_full": "a" * 40, "sha256_full": "b" * 64}

        for name, object_id in valid_ids.items():
            with self.subTest(layer="schema", name=name):
                self.assertIsNotNone(re.fullmatch(object_id_pattern, object_id))
                self.assertEqual(CHECKER.require_object_id(object_id, name), object_id)
            with self.subTest(layer="desiredBlob_prepare", name=name):
                packet = copy.deepcopy(self.packet)
                packet["bindings"]["pathBindings"][1]["desiredBlob"] = object_id
                self.refresh_bindings(packet)
                self.assertEqual(self.decision(packet), "preparation_candidate")

        for name, object_id in invalid_ids.items():
            with self.subTest(layer="schema", name=name):
                self.assertIsNone(re.fullmatch(object_id_pattern, object_id))
                with self.assertRaises(CHECKER.InputError):
                    CHECKER.require_object_id(object_id, name)
            with self.subTest(layer="desiredBlob_prepare", name=name):
                packet = copy.deepcopy(self.packet)
                packet["bindings"]["pathBindings"][1]["desiredBlob"] = object_id
                self.refresh_bindings(packet)
                with self.assertRaises(CHECKER.InputError):
                    CHECKER.evaluate(packet, self.repo)

        packet = copy.deepcopy(self.packet)
        self.add_reobservation(packet)
        object_id_fields = (
            ("subject.baseCommit", ("subject", "baseCommit")),
            ("subject.baseTree", ("subject", "baseTree")),
            ("pathBinding.baseBlob", ("bindings", "pathBindings", 0, "baseBlob")),
            ("pathBinding.desiredBlob", ("bindings", "pathBindings", 0, "desiredBlob")),
            ("governingContract.blob", ("bindings", "governingContracts", 0, "blob")),
            ("generatedPolicy.sourceBase", ("bindings", "generatedOutputPolicies", 0, "sourceBase")),
            ("reobservation.targetCommit", ("reobservation", "targetCommit")),
            ("reobservation.targetTree", ("reobservation", "targetTree")),
            ("pathState.blob", ("reobservation", "pathStates", 0, "blob")),
            ("contractState.blob", ("reobservation", "contractStates", 0, "blob")),
        )
        for name, field_path in object_id_fields:
            with self.subTest(layer="all_object_id_fields", name=name):
                field_packet = copy.deepcopy(packet)
                owner = field_packet
                for key in field_path[:-1]:
                    owner = owner[key]
                owner[field_path[-1]] = "a" * 41
                with self.assertRaises(CHECKER.InputError):
                    CHECKER.validate_structure(field_packet)

        self.assertIsNone(CHECKER.require_nullable_object_id(None, "nullable"))
        CHECKER.validate_structure(self.packet)
        for field in ("digest", "contentDigest"):
            with self.subTest(layer="digest_separation", field=field):
                digest_packet = copy.deepcopy(self.packet)
                if field == "digest":
                    digest_packet["overlay"]["digest"] = "a" * 40
                else:
                    digest_packet["bindings"]["governingContracts"][0]["contentDigest"] = "a" * 40
                with self.assertRaises(CHECKER.InputError):
                    CHECKER.validate_structure(digest_packet)

    def test_stale_base_tree_blob_absence_and_contract_content(self) -> None:
        mutations = [
            (
                "baseCommit",
                lambda packet: (
                    packet["subject"].__setitem__("baseCommit", "f" * 40),
                    packet["bindings"]["generatedOutputPolicies"][0].__setitem__(
                        "sourceBase", "f" * 40
                    ),
                ),
            ),
            ("baseTree", lambda packet: packet["subject"].__setitem__("baseTree", "e" * 40)),
            ("baseBlob", lambda packet: packet["bindings"]["pathBindings"][0].__setitem__("baseBlob", "d" * 40)),
            ("absence", lambda packet: packet["bindings"]["pathBindings"][0].update({"baseState": "absent", "baseBlob": None, "baseMode": None})),
            ("contractContent", lambda packet: packet["bindings"]["governingContracts"][0].__setitem__("contentDigest", "c" * 64)),
        ]
        for name, mutate in mutations:
            with self.subTest(name=name):
                packet = copy.deepcopy(self.packet)
                mutate(packet)
                self.refresh_bindings(packet)
                self.assertEqual(self.decision(packet), "stale")

    def test_widened_or_noncanonical_binding_is_denied(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["bindings"]["writeSet"].append("extra.txt")
        self.assertEqual(self.decision(packet), "deny_binding")
        packet = copy.deepcopy(self.packet)
        packet["bindings"]["semanticDomains"].append("coordination:extra")
        self.assertEqual(self.decision(packet), "deny_binding")
        packet = copy.deepcopy(self.packet)
        packet["bindings"]["pathBindings"].reverse()
        self.assertEqual(self.decision(packet), "deny_binding")

    def test_invalid_path_forms_and_duplicates_fail_closed(self) -> None:
        invalid_values = ["src/../escape", "src/*.txt", "/tmp/private", "src//new.txt", "src/./new.txt"]
        for value in invalid_values:
            with self.subTest(value=value):
                packet = copy.deepcopy(self.packet)
                packet["bindings"]["writeSet"] = [value]
                with self.assertRaises(CHECKER.InputError):
                    CHECKER.evaluate(packet, self.repo)
        packet = copy.deepcopy(self.packet)
        packet["bindings"]["writeSet"].append("src/new.txt")
        with self.assertRaises(CHECKER.InputError):
            CHECKER.evaluate(packet, self.repo)

    def test_locator_privacy_and_digest_integrity(self) -> None:
        invalid_locators = ["overlay:/private/path", "overlay:patch:content"]
        for locator in invalid_locators:
            with self.subTest(locator=locator):
                packet = copy.deepcopy(self.packet)
                packet["overlay"]["locator"] = locator
                with self.assertRaises(CHECKER.InputError):
                    CHECKER.evaluate(packet, self.repo)
        packet = copy.deepcopy(self.packet)
        packet["overlay"]["locator"] = "overlay:" + "term_" + "deadbeef"
        self.assertEqual(self.decision(packet), "deny_privacy")
        packet = copy.deepcopy(self.packet)
        packet["evidenceRefs"] = ["/private/storage/overlay"]
        self.assertEqual(self.decision(packet), "deny_privacy")
        packet = copy.deepcopy(self.packet)
        packet["overlay"]["observedDigest"] = "a" * 64
        self.assertEqual(self.decision(packet), "deny_binding")

    def test_every_forbidden_live_surface_is_contained(self) -> None:
        for field in ("liveCheckout", "liveIndex", "head", "refs", "sharedObjects", "sharedCaches"):
            for state in ("changed", "unknown"):
                with self.subTest(field=field, state=state):
                    packet = copy.deepcopy(self.packet)
                    packet["effects"][field] = state
                    self.assertEqual(self.decision(packet), "contain_unknown_effect")
        for state in ("present", "unknown"):
            packet = copy.deepcopy(self.packet)
            packet["effects"]["undeclaredGeneratedOutputs"] = state
            self.assertEqual(self.decision(packet), "contain_unknown_effect")

    def test_private_materialization_boundaries(self) -> None:
        self.assertEqual(self.decision(), "preparation_candidate")
        packet = copy.deepcopy(self.packet)
        materialization = packet["overlay"]["materialization"]
        materialization.update(
            {
                "mode": "private_git_index",
                "privateIndex": True,
                "privateWritableObjectDirectory": True,
            }
        )
        self.assertEqual(self.decision(packet), "preparation_candidate")
        packet["overlay"]["materialization"]["sharedObjectDatabaseReadOnly"] = False
        self.assertEqual(self.decision(packet), "deny_materialization")
        packet = copy.deepcopy(self.packet)
        packet["overlay"]["materialization"]["liveWorktreeAddressed"] = True
        self.assertEqual(self.decision(packet), "deny_materialization")

    def test_expiry_and_invalidation_stop_without_gc(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["overlay"]["observedAt"] = packet["overlay"]["expiresAt"]
        self.assertEqual(self.decision(packet), "expired")
        packet = copy.deepcopy(self.packet)
        packet["overlay"]["invalidation"]["objectiveSelected"] = False
        self.assertEqual(self.decision(packet), "expired")
        packet = copy.deepcopy(self.packet)
        packet["overlay"]["invalidation"]["contractsCurrent"] = False
        self.assertEqual(self.decision(packet), "stale")

    def waiter_packet(self) -> dict[str, Any]:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "wake"
        packet["wake"]["waiter"] = {
            "key": "waiter:lease-v1",
            "assignmentRevision": packet["subject"]["assignmentRevision"],
            "condition": "path_lease_released",
            "subjectRef": "lease:overlay-write-set",
            "registeredGeneration": 8,
            "evidenceCursor": "cursor:lease-v1",
            "lastEventSequence": 10,
            "state": "registered",
        }
        return packet

    def wake_event(self, sequence: int = 11) -> dict[str, Any]:
        return {
            "sequence": sequence,
            "condition": "path_lease_released",
            "assignmentRevision": self.packet["subject"]["assignmentRevision"],
            "subjectRef": "lease:overlay-write-set",
            "evidenceCursor": "cursor:lease-v1",
        }

    def test_wake_events_are_ordered_deduplicated_and_exact(self) -> None:
        packet = self.waiter_packet()
        packet["wake"]["events"] = [self.wake_event(11), self.wake_event(11)]
        self.assertEqual(self.decision(packet), "wait_unchanged")
        packet["wake"]["events"] = [self.wake_event(12), self.wake_event(11)]
        self.assertEqual(self.decision(packet), "wait_unchanged")
        packet["wake"]["events"] = [self.wake_event(10)]
        self.assertEqual(self.decision(packet), "wait_unchanged")
        packet["wake"]["events"] = [self.wake_event(11)]
        packet["wake"]["events"][0]["subjectRef"] = "lease:other"
        self.assertEqual(self.decision(packet), "wait_unchanged")
        packet["wake"]["events"] = [self.wake_event(11)]
        self.assertEqual(self.decision(packet), "wake_recheck_required")

    def test_worker_completion_without_settlement_waits(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "reobserve"
        self.add_reobservation(packet, settled=False)
        self.assertEqual(self.decision(packet), "wait_registered")

    def test_reobservation_fast_forward_on_unchanged_target(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "reobserve"
        self.add_reobservation(packet)
        self.assertEqual(self.decision(packet), "fast_forward")

    def test_reobservation_fast_forward_on_disjoint_target_advance(self) -> None:
        target = self.commit_files({"unrelated.txt": "advanced\n"}, "unrelated advance")
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "reobserve"
        self.add_reobservation(packet, target_commit=target)
        self.assertEqual(self.decision(packet), "fast_forward")

    def test_no_op_has_first_precedence_and_needs_no_generation(self) -> None:
        target = self.commit_files({"src/new.txt": self.desired_content.decode()}, "desired state exists")
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "reobserve"
        self.add_reobservation(packet, target_commit=target, unique=True)
        report = CHECKER.evaluate(packet, self.repo)
        self.assertEqual(report.decision, "no_op")
        self.assertIn("acquire no generation", report.next_action)

    def test_stale_precedes_rebase_when_objects_or_ancestry_unproven(self) -> None:
        target = self.commit_files({"src/new.txt": "different\n"}, "overlap")
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "reobserve"
        self.add_reobservation(packet, target_commit=target, unique=True)
        packet["reobservation"]["requiredObjectsPresent"] = False
        self.assertEqual(self.decision(packet), "stale")
        packet["reobservation"]["requiredObjectsPresent"] = True
        packet["reobservation"]["ancestryProven"] = False
        self.assertEqual(self.decision(packet), "stale")

    def test_unique_write_only_overlap_selects_three_way_rebase(self) -> None:
        target = self.commit_files({"src/new.txt": "different\n"}, "overlap")
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "reobserve"
        self.add_reobservation(packet, target_commit=target, unique=True)
        self.assertEqual(self.decision(packet), "three_way_rebase")

    def test_textual_semantic_contract_and_intent_conflicts_escalate(self) -> None:
        target = self.commit_files({"src/new.txt": "different\n"}, "overlap")
        cases = (
            ("textualConflict", None, None),
            (None, ["coordination:private-overlay"], None),
            (None, None, ["contract:shared-worktree-coordination/v1"]),
            ("intendedBehaviorConflict", None, None),
        )
        for flag, domains, contracts in cases:
            with self.subTest(flag=flag, domains=domains, contracts=contracts):
                packet = copy.deepcopy(self.packet)
                packet["operation"] = "reobserve"
                self.add_reobservation(
                    packet,
                    target_commit=target,
                    semantic_changes=domains,
                    contract_changes=contracts,
                    unique=True,
                )
                if flag:
                    packet["reobservation"][flag] = True
                self.assertEqual(self.decision(packet), "conflict")

    def promotable_packet(self) -> dict[str, Any]:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "promote"
        packet["promotion"]["requested"] = True
        self.add_reobservation(packet)
        self.refresh_review(packet)
        return packet

    def test_promotion_requires_new_exact_generation(self) -> None:
        packet = self.promotable_packet()
        self.assertEqual(self.decision(packet), "deny_promotion")
        packet["promotion"].update(
            {"newGenerationAcquired": True, "previousGeneration": 8, "acquiredGeneration": 10}
        )
        self.assertEqual(self.decision(packet), "deny_promotion")

    def test_promotion_drift_contains_generation_and_success_stays_report_only(self) -> None:
        packet = self.promotable_packet()
        packet["promotion"].update(
            {
                "newGenerationAcquired": True,
                "previousGeneration": 8,
                "acquiredGeneration": 9,
                "revalidatedUnderGeneration": False,
                "targetBindingsCurrent": True,
            }
        )
        self.assertEqual(self.decision(packet), "contain_generation")
        packet["promotion"]["revalidatedUnderGeneration"] = True
        report = CHECKER.evaluate(packet, self.repo)
        self.assertEqual(report.decision, "promotion_candidate")
        self.assertEqual(report.authority_effect, "none")
        self.assertFalse(report.runtime_mutation_performed)
        self.assertFalse(report.accepted_as_evidence)

    def test_review_independence_and_immutable_subject(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "review"
        self.refresh_review(packet)
        self.assertEqual(self.decision(packet), "review_matches_overlay")
        packet["review"]["authoredOrRepairedCandidate"] = True
        self.assertEqual(self.decision(packet), "validator_ineligible")
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "review"
        self.refresh_review(packet)
        packet["review"]["eligibility"]["capabilityDigest"] = "f" * 64
        self.assertEqual(self.decision(packet), "validator_ineligible")
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "review"
        self.refresh_review(packet)
        packet["subject"]["overlayRevision"] = 2
        self.assertEqual(self.decision(packet), "review_stale")

    def test_rebase_invalidates_existing_review(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "review"
        self.refresh_review(packet)
        target = self.commit_files({"unrelated.txt": "advanced\n"}, "advance after review")
        self.add_reobservation(packet, target_commit=target)
        packet["review"]["subjectDigest"] = "b" * 64
        self.assertEqual(self.decision(packet), "review_stale")

    def test_gc_requires_terminal_clear_known_settlement(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "gc"
        packet["gc"].update({"requested": True, "terminalState": "stale", "pendingReview": True})
        self.assertEqual(self.decision(packet), "deny_gc")
        packet["gc"]["pendingReview"] = False
        packet["gc"]["outcome"] = "unknown"
        self.assertEqual(self.decision(packet), "gc_unknown")
        packet["gc"].update(
            {
                "outcome": "deleted",
                "receiptDigest": hashlib.sha256(b"gc-receipt").hexdigest(),
            }
        )
        packet["gc"]["resources"].update(
            {
                "privateScratch": "absent",
                "generatedOutputs": "absent",
            }
        )
        self.assertEqual(self.decision(packet), "gc_settlement_candidate")

    def test_generation_baton_v1_compatibility_and_overlay_unproven(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "compatibility"
        packet["compatibility"].update(
            {"overlayEvidenceRequired": False, "overlayEvidencePresent": False}
        )
        self.assertEqual(self.decision(packet), "compatible_v1_report_only")
        packet = copy.deepcopy(self.packet)
        packet["compatibility"]["overlayEvidencePresent"] = False
        self.assertEqual(self.decision(packet), "overlay_unproven")

    def test_legacy_unfenced_remains_legacy_unfenced(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "compatibility"
        packet["compatibility"].update(
            {
                "generationBatonV1Present": False,
                "overlayEvidenceRequired": False,
                "overlayEvidencePresent": False,
                "legacyClassification": "legacy_unfenced",
            }
        )
        self.assertEqual(self.decision(packet), "legacy_unfenced")

    def test_authority_acceptance_adapter_and_disjoint_writer_claims_fail_closed(self) -> None:
        fields = ("acceptedAsEvidence", "runtimeAdapterAccepted", "disjointLiveWritersEnabled")
        for field in fields:
            with self.subTest(field=field):
                packet = copy.deepcopy(self.packet)
                packet["authority"][field] = True
                with self.assertRaises(CHECKER.InputError):
                    CHECKER.evaluate(packet, self.repo)
        packet = copy.deepcopy(self.packet)
        packet["authority"]["authorityEffect"] = "write"
        with self.assertRaises(CHECKER.InputError):
            CHECKER.evaluate(packet, self.repo)

    def test_bounded_correction_and_stop_policy(self) -> None:
        packet = copy.deepcopy(self.packet)
        packet["operation"] = "correct"
        packet["subject"]["assignmentRevision"] = "assignment-overlay-v2"
        packet["subject"]["overlayRevision"] = 2
        packet["overlay"]["locator"] = "overlay:fixture002"
        packet["correction"].update(
            {
                "attempt": 1,
                "rejectionCount": 1,
                "priorFailureFingerprint": "1" * 64,
            }
        )
        packet["correction"]["failureFingerprint"] = CHECKER.digest_json(
            CHECKER.correction_material(packet)
        )
        self.assertEqual(self.decision(packet), "correction_candidate")
        packet["correction"]["priorFailureFingerprint"] = packet["correction"]["failureFingerprint"]
        self.assertEqual(self.decision(packet), "stop_replan")
        packet["correction"].update(
            {"attempt": 2, "rejectionCount": 2}
        )
        self.assertEqual(self.decision(packet), "stop_replan")

    def test_examples_have_expected_results(self) -> None:
        valid = json.loads(VALID_EXAMPLE.read_text(encoding="utf-8"))
        stale = json.loads(STALE_EXAMPLE.read_text(encoding="utf-8"))
        self.assertEqual(CHECKER.evaluate(valid, Path.cwd()).decision, "preparation_candidate")
        self.assertEqual(CHECKER.evaluate(stale, Path.cwd()).decision, "stale")

    def test_cli_is_deterministic_and_does_not_mutate_git(self) -> None:
        input_path = self.repo / "packet.json"
        input_path.write_text(json.dumps(self.packet), encoding="utf-8")
        before = self.git("status", "--porcelain=v1", "--untracked-files=no")
        command = [
            "python3",
            str(CHECKER_PATH),
            "--input",
            str(input_path),
            "--repo-root",
            str(self.repo),
            "--format",
            "json",
        ]
        first = subprocess.run(command, check=True, capture_output=True, text=True)
        second = subprocess.run(command, check=True, capture_output=True, text=True)
        after = self.git("status", "--porcelain=v1", "--untracked-files=no")
        self.assertEqual(first.stdout, second.stdout)
        report = json.loads(first.stdout)
        self.assertEqual(report["authorityEffect"], "none")
        self.assertFalse(report["runtimeMutationPerformed"])
        self.assertFalse(report["disjointLiveWritersEnabled"])
        self.assertEqual(before, after)


if __name__ == "__main__":
    unittest.main(verbosity=2)
