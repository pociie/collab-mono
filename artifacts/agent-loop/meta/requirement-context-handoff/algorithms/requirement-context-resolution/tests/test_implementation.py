import copy
import importlib.util
import pathlib
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "requirement_context_resolution", ROOT / "implementation.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST = "sha256:" + "a" * 64


def identity(context="work-operation", term="objective", meaning=None):
    return {
        "boundedContextId": f"bounded-context:{context}",
        "vocabularyRef": f"knowledge:vocabulary:{context}",
        "vocabularyRevision": "v1",
        "termId": term,
        "meaningRef": meaning or f"meaning:{context}:{term}",
    }


def language(
    concern="concern:delivery",
    source_context="work-operation",
    target_context=None,
    term="objective",
    mapping="not_required",
    relationship=None,
    evidence=None,
    loss="none",
    required_exclusions=None,
    preserved_exclusions=None,
):
    target_context = target_context or source_context
    source = identity(source_context, term)
    target = identity(target_context, term)
    if target_context == source_context:
        target = copy.deepcopy(source)
    return {
        "concernRef": concern,
        "source": source,
        "target": target,
        "relationshipRef": relationship,
        "mappingKind": mapping,
        "lossClass": loss,
        "requiredExcludedMeaningRefs": required_exclusions or [],
        "preservedExcludedMeaningRefs": preserved_exclusions or [],
        "meaningEvidenceRefs": evidence or [],
    }


def statement(identifier, category, ordinal, *, term=None, **changes):
    value = {
        "id": identifier,
        "category": category,
        "modality": "required",
        "scope": "current_request",
        "sourceOrdinal": ordinal,
        "overrideability": "allowed",
        "blocking": False,
        "supersedes": [],
        "conflictsWith": [],
        "language": language(term=term or category),
    }
    value.update(changes)
    return value


def request(*statements, boundary_kind="request_ingress", source_kind="user", **boundary):
    target_kind = boundary.pop("targetKind", "software_agent")
    acknowledgement = boundary.pop("receiverAcknowledgement", "not_required")
    return {
        "kind": "requirement-context-resolution-request/v1",
        "schemaVersion": 1,
        "requestRevision": "request-r1",
        "source": {
            "kind": source_kind,
            "messageRef": "runtime-message:1",
            "messageDigest": DIGEST,
        },
        "boundary": {
            "id": "semantic-boundary:1",
            "kind": boundary_kind,
            "sourceSubjectRef": None if source_kind == "user" else f"subject:{source_kind}:1",
            "targetSubjectRef": f"subject:{target_kind}:2",
            "targetKind": target_kind,
            "predecessorResolutionRef": None,
            "predecessorResolutionDigest": None,
            "receiverAcknowledgement": acknowledgement,
            **boundary,
        },
        "statements": list(statements),
        "priorStatements": [],
    }


def basic_request(**options):
    return request(
        statement("requirement:objective", "objective", 0),
        statement("requirement:outcome", "outcome", 1),
        **options,
    )


class RequirementContextResolutionTests(unittest.TestCase):
    def test_user_ingress_resolves_without_storing_message_body(self):
        result = MODULE.resolve(basic_request())
        self.assertEqual(result["status"], "resolved")
        self.assertTrue(result["readiness"]["consumerReady"])
        self.assertFalse(result["rawMessageStored"])
        self.assertRegex(result["decisionDigest"], r"^sha256:[0-9a-f]{64}$")

    def test_same_term_in_distinct_concerns_is_sliced_not_merged(self):
        value = basic_request()
        value["statements"].extend(
            [
                statement(
                    "requirement:runtime-task",
                    "constraint",
                    2,
                    term="task",
                    language=language(
                        concern="concern:runtime",
                        source_context="runtime",
                        term="task",
                    ),
                ),
                statement(
                    "requirement:work-task",
                    "constraint",
                    3,
                    term="task",
                    language=language(
                        concern="concern:work",
                        source_context="work-operation",
                        term="task",
                    ),
                ),
            ]
        )
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "resolved")
        self.assertEqual(len(result["languageMixingRisks"]), 1)
        self.assertEqual(len(result["contextSlices"]), 3)
        self.assertEqual(result["conflicts"], [])

    def test_opposite_modalities_conflict_only_in_same_semantic_coordinate(self):
        value = basic_request()
        required = statement("requirement:write", "constraint", 2, term="write")
        prohibited = statement("requirement:no-write", "constraint", 3, term="write")
        prohibited["modality"] = "prohibited"
        value["statements"].extend([required, prohibited])
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_context")
        self.assertEqual(result["conflicts"][0]["reason"], "same_semantic_coordinate_conflict")

    def test_cross_context_handoff_requires_explicit_translation(self):
        value = basic_request(
            boundary_kind="subject_handoff",
            source_kind="software_agent",
            receiverAcknowledgement="acknowledged",
        )
        value["statements"][0]["language"] = language(
            source_context="work-operation", target_context="runtime"
        )
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_context")
        self.assertIn(
            "cross_context_relationship_missing:requirement:objective",
            result["readiness"]["reasonCodes"],
        )

    def test_qualified_translation_preserves_context_boundary(self):
        value = basic_request(
            boundary_kind="subject_handoff",
            source_kind="software_agent",
            receiverAcknowledgement="acknowledged",
        )
        value["statements"][0]["language"] = language(
            source_context="work-operation",
            target_context="runtime",
            mapping="anti_corruption_translation",
            relationship="relationship:work-to-runtime",
            evidence=["evidence:meaning-map"],
        )
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "resolved")
        self.assertEqual(
            result["statementIndex"][0]["targetBoundedContextId"],
            "bounded-context:runtime",
        )

    def test_required_excluded_meaning_cannot_be_dropped(self):
        value = basic_request()
        value["statements"][0]["language"] = language(
            required_exclusions=["meaning:runtime-task"], preserved_exclusions=[]
        )
        result = MODULE.resolve(value)
        self.assertIn(
            "excluded_meaning_not_preserved:requirement:objective",
            result["readiness"]["reasonCodes"],
        )

    def test_subject_handoff_waits_for_receiver_acknowledgement(self):
        result = MODULE.resolve(
            basic_request(
                boundary_kind="subject_handoff",
                source_kind="software_agent",
                receiverAcknowledgement="pending",
            )
        )
        self.assertEqual(result["status"], "await_acknowledgement")
        self.assertFalse(result["readiness"]["consumerReady"])

    def test_human_agent_uses_the_same_handoff_contract(self):
        result = MODULE.resolve(
            basic_request(
                boundary_kind="subject_handoff",
                source_kind="software_agent",
                targetKind="human_agent",
                receiverAcknowledgement="acknowledged",
            )
        )
        self.assertEqual(result["status"], "resolved")
        self.assertEqual(result["boundary"]["targetKind"], "human_agent")
        self.assertEqual(result["authorityEffect"], "none")

    def test_correction_cannot_silently_cross_a_concern_boundary(self):
        value = basic_request()
        prior = statement("requirement:prior", "constraint", 0)
        correction = statement(
            "requirement:correction",
            "constraint",
            2,
            supersedes=["requirement:prior"],
            language=language(concern="concern:other"),
        )
        value["statements"].append(correction)
        value["priorStatements"] = [prior]
        result = MODULE.resolve(value)
        self.assertIn(
            "correction_crosses_concern_boundary:requirement:prior",
            result["readiness"]["reasonCodes"],
        )

    def test_only_unknown_or_question_blocking_flags_close_readiness(self):
        value = basic_request()
        value["statements"].append(
            statement(
                "requirement:unknown-target",
                "unknown",
                2,
                modality="unknown",
                blocking=True,
            )
        )
        result = MODULE.resolve(value)
        self.assertEqual(result["readiness"]["blockingStatementIds"], ["requirement:unknown-target"])
        self.assertEqual(result["status"], "require_context")

    def test_resolution_is_repeatable_and_input_is_immutable(self):
        value = basic_request()
        before = copy.deepcopy(value)
        first = MODULE.resolve(value)
        second = MODULE.resolve(value)
        self.assertEqual(first, second)
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
