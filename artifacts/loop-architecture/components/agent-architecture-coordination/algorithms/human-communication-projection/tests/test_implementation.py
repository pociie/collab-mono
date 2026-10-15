"""Executable requirements for human communication projection."""

import copy
import importlib.util
import json
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("human_communication_projection", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64


def observation(state, *, observed=False):
    return {
        "state": state,
        "evidenceRef": "evidence:synthetic" if observed else None,
        "evidenceDigest": DIGEST_B if observed else None,
    }


def lifecycle(**states):
    defaults = {
        "delivery": "not_observed",
        "acknowledgement": "not_observed",
        "semantic_alignment": "not_evaluated",
        "application": "not_observed",
        "verification": "not_observed",
        "acceptance": "not_observed",
        "ownership_transfer": "not_observed",
        "settlement": "not_observed",
    }
    defaults.update(states)
    return {
        name: observation(
            state,
            observed=state not in {"not_observed", "not_evaluated"},
        )
        for name, state in defaults.items()
    }


def payload(**overrides):
    value = {
        "requestRevision": "communication-r1",
        "communicationId": "communication:synthetic-handoff",
        "communicationKind": "candidate_handoff",
        "materiality": "material",
        "context": {
            "objectiveRef": "objective:synthetic",
            "operationRef": "operation:synthetic",
            "subjectRef": "subject:synthetic",
            "sourceRevision": "source-r1",
            "sourceDigest": DIGEST_A,
        },
        "participants": {
            "sourceRoleId": "author",
            "targetRoleId": "reviewer",
            "observerRoleIds": ["coordinator", "monitor"],
        },
        "narrative": {
            "situation": "The candidate is frozen and is ready for an independent review.",
            "intent": "Review the exact candidate and report each finding against the cited rubric.",
            "constraints": [
                "Do not edit the candidate or infer acceptance from delivery.",
                "Keep ownership and publication authority unchanged.",
            ],
            "evidence": [
                {
                    "statement": "The source manifest identifies the exact candidate revision.",
                    "refs": ["artifact:manifest", "artifact:candidate"],
                }
            ],
            "nextAction": "Read the frozen candidate and run the bounded validation checks.",
            "replyOrCompletionCondition": "Reply with a digest-bound report and state whether the result passes, fails, or holds.",
        },
        "sessionUiProjection": {
            "projectionId": "session-ui:synthetic-review",
            "display": {
                "sessionTitle": "Independent candidate review",
                "workerLabel": "Reviewer",
                "activitySummary": "The reviewer is checking the frozen candidate.",
                "handoffSummary": "The candidate handoff awaits delivery evidence.",
            },
            "observation": {
                "state": "not_observed",
                "evidenceClass": "none",
                "evidenceRef": None,
                "evidenceDigest": None,
            },
            "controlRequest": {
                "intents": ["focus_surface", "rename_surface"],
            },
        },
        "requiredMilestones": [
            "delivery",
            "acknowledgement",
            "semantic_alignment",
            "application",
            "verification",
        ],
        "lifecycleObservations": lifecycle(),
        "adapterEvidenceRefs": [],
    }
    value.update(overrides)
    return value


class HumanCommunicationProjectionTests(unittest.TestCase):
    def test_renders_equivalent_human_views_without_performing_delivery(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["disposition"], "ready_to_deliver")
        self.assertEqual(result["runtimeEffect"], "none")
        self.assertIn("## Situation", result["humanView"]["markdown"])
        self.assertIn("<article", result["humanView"]["html"])
        self.assertIn("Session UI projection", result["humanView"]["plainText"])
        self.assertEqual(result["normalizedRecord"]["persistencePolicy"], "runtime_private")
        self.assertEqual(result["sessionUiProjection"]["persistencePolicy"], "runtime_private")
        self.assertEqual(
            result["sessionUiProjection"]["controlRequest"]["resolutionStatus"],
            "requires_external_tool_resolution",
        )

    def test_completes_only_after_every_required_milestone(self):
        result = MODULE.resolve(payload(
            lifecycleObservations=lifecycle(
                delivery="delivered",
                acknowledgement="acknowledged",
                semantic_alignment="aligned",
                application="applied",
                verification="passed",
            )
        ))
        self.assertEqual(result["disposition"], "complete")
        self.assertEqual(result["status"], "ready")

    def test_holds_misalignment_without_inventing_receiver_understanding(self):
        result = MODULE.resolve(payload(
            lifecycleObservations=lifecycle(
                delivery="delivered",
                acknowledgement="acknowledged",
                semantic_alignment="misaligned",
            )
        ))
        self.assertEqual(result["disposition"], "hold")
        self.assertEqual(result["reasonCodes"], ["semantic_alignment_misaligned"])

    def test_rejects_fragments_placeholders_and_provider_handles(self):
        fragment = payload()
        fragment["narrative"]["intent"] = "Review candidate"
        with self.assertRaisesRegex(ValueError, "sentence punctuation"):
            MODULE.resolve(fragment)
        placeholder = payload()
        placeholder["narrative"]["nextAction"] = "Review TODO."
        with self.assertRaisesRegex(ValueError, "unresolved placeholder"):
            MODULE.resolve(placeholder)
        handle = payload()
        handle["terminalHandle"] = "runtime-private"
        with self.assertRaisesRegex(ValueError, "payload keys mismatch"):
            MODULE.resolve(handle)

    def test_observer_cannot_be_a_message_participant(self):
        value = payload()
        value["participants"]["observerRoleIds"] = ["reviewer"]
        with self.assertRaisesRegex(ValueError, "observer roles must be distinct"):
            MODULE.resolve(value)

    def test_terminal_text_cannot_be_ui_observation_evidence(self):
        value = payload()
        value["sessionUiProjection"]["observation"] = {
            "state": "visible",
            "evidenceClass": "terminal_text",
            "evidenceRef": "terminal:line",
            "evidenceDigest": DIGEST_B,
        }
        with self.assertRaisesRegex(ValueError, "UI inventory or receipt evidence"):
            MODULE.resolve(value)

    def test_html_is_escaped_and_portable_receipt_excludes_message_prose(self):
        value = payload()
        value["narrative"]["situation"] = "The candidate contains an escaped A&B marker."
        result = MODULE.resolve(value)
        self.assertIn("A&amp;B", result["humanView"]["html"])
        receipt = json.dumps(result["portableReceipt"], ensure_ascii=False)
        self.assertNotIn("escaped", receipt)
        self.assertNotIn("narrative", receipt)

    def test_order_insensitive_sets_are_canonical_and_input_is_immutable(self):
        left = payload(adapterEvidenceRefs=["receipt:b", "receipt:a"])
        right = copy.deepcopy(left)
        right["participants"]["observerRoleIds"].reverse()
        right["narrative"]["evidence"][0]["refs"].reverse()
        right["requiredMilestones"].reverse()
        right["sessionUiProjection"]["controlRequest"]["intents"].reverse()
        right["adapterEvidenceRefs"].reverse()
        before = copy.deepcopy(left)
        self.assertEqual(MODULE.resolve(left), MODULE.resolve(right))
        self.assertEqual(left, before)


if __name__ == "__main__":
    unittest.main()
