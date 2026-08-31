import copy
import importlib.util
import pathlib
import unittest


ROOT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "receiver_understanding_alignment", ROOT / "implementation.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST = "sha256:" + "a" * 64


def statement(identifier, *, required=True, exclusions=None):
    return {
        "statementId": identifier,
        "meaningRef": f"meaning:{identifier}",
        "boundedContextRef": "bounded-context:work-change",
        "contextSliceRef": "context-slice:work-change",
        "required": required,
        "excludedMeaningRefs": exclusions or [],
    }


def interpretation(source, *, disposition="understood", **changes):
    value = {
        "statementId": source["statementId"],
        "meaningRef": source["meaningRef"],
        "boundedContextRef": source["boundedContextRef"],
        "contextSliceRef": source["contextSliceRef"],
        "disposition": disposition,
        "preservedExcludedMeaningRefs": list(source["excludedMeaningRefs"]),
        "evidenceRefs": [f"evidence:receiver:{source['statementId']}"],
    }
    value.update(changes)
    return value


def request(*statements):
    statements = list(statements) or [
        statement("requirement:objective"),
        statement("requirement:outcome"),
    ]
    return {
        "kind": "receiver-understanding-alignment-request/v1",
        "resolution": {
            "decisionRef": "decision:requirement-context:r1",
            "decisionDigest": DIGEST,
            "status": "await_acknowledgement",
            "sourceSubjectRef": "subject:sender",
            "targetSubjectRef": "subject:receiver",
            "statements": statements,
        },
        "receiverProjection": {
            "projectionRef": "projection:receiver:r1",
            "resolutionDigest": DIGEST,
            "receiverSubjectRef": "subject:receiver",
            "producerEvidenceRef": "evidence:receiver-produced:r1",
            "interpretations": [interpretation(item) for item in statements],
            "introducedMeaningRefs": [],
            "intendedActionRefs": ["operation:apply-change"],
        },
        "expectedActionRefs": ["operation:apply-change"],
        "coordination": {
            "round": 1,
            "maximumRounds": 3,
            "maximumSameFingerprintRounds": 1,
            "previousAlignmentDigest": None,
            "previousUnresolvedFingerprint": None,
            "sameFingerprintCount": 0,
            "clarificationResponseRef": None,
        },
    }


class ReceiverUnderstandingAlignmentTests(unittest.TestCase):
    def test_exact_receiver_projection_is_aligned(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["status"], "aligned")
        self.assertTrue(result["semanticConsumptionReady"])
        self.assertEqual(result["findings"]["missingStatementIds"], [])

    def test_missing_statement_requires_clarification(self):
        value = request()
        value["receiverProjection"]["interpretations"].pop()
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "clarification_required")
        self.assertEqual(result["disposition"], "request_clarification")
        self.assertFalse(result["semanticConsumptionReady"])

    def test_meaning_or_bounded_context_drift_is_a_conflict(self):
        value = request()
        value["receiverProjection"]["interpretations"][0]["meaningRef"] = "meaning:other"
        value["receiverProjection"]["interpretations"][1]["boundedContextRef"] = (
            "bounded-context:runtime"
        )
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "conflict")
        self.assertEqual(
            result["disposition"], "return_to_source_or_meaning_owner"
        )

    def test_excluded_meaning_must_be_preserved(self):
        source = statement(
            "requirement:gate-hook", exclusions=["meaning:mailbox-delivery"]
        )
        value = request(source, statement("requirement:outcome"))
        value["receiverProjection"]["interpretations"][0][
            "preservedExcludedMeaningRefs"
        ] = []
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "conflict")
        self.assertEqual(
            result["findings"]["missingExcludedMeanings"][0]["meaningRefs"],
            ["meaning:mailbox-delivery"],
        )

    def test_next_action_mismatch_does_not_pass_understanding(self):
        value = request()
        value["receiverProjection"]["intendedActionRefs"] = ["operation:write-report"]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "clarification_required")
        self.assertEqual(
            result["findings"]["missingActionRefs"], ["operation:apply-change"]
        )

    def test_receiver_rejection_is_not_retried_as_clarification(self):
        value = request()
        value["receiverProjection"]["interpretations"][0]["disposition"] = "rejected"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "rejected")
        self.assertEqual(
            result["disposition"], "return_to_source_or_meaning_owner"
        )

    def test_unchanged_unresolved_fingerprint_stops_the_handoff(self):
        first = request()
        first["receiverProjection"]["interpretations"].pop()
        first_result = MODULE.resolve(first)
        second = copy.deepcopy(first)
        second["coordination"] = {
            "round": 2,
            "maximumRounds": 3,
            "maximumSameFingerprintRounds": 1,
            "previousAlignmentDigest": first_result["decisionDigest"],
            "previousUnresolvedFingerprint": first_result["coordination"][
                "unresolvedFingerprint"
            ],
            "sameFingerprintCount": first_result["coordination"][
                "unchangedFingerprintCount"
            ],
            "clarificationResponseRef": "response:clarification:r2",
        }
        result = MODULE.resolve(second)
        self.assertEqual(result["status"], "round_limit_reached")
        self.assertEqual(result["disposition"], "stop_handoff")

    def test_projection_must_name_exact_receiver_and_digest(self):
        value = request()
        value["receiverProjection"]["receiverSubjectRef"] = "subject:other"
        with self.assertRaisesRegex(ValueError, "exact target subject"):
            MODULE.resolve(value)

    def test_input_order_is_irrelevant_and_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        reordered = copy.deepcopy(value)
        reordered["resolution"]["statements"].reverse()
        reordered["receiverProjection"]["interpretations"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(reordered))
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
