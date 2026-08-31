import importlib.util
import pathlib
import unittest


PATH = pathlib.Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("execution_structure_admission", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

DECISION_IDS = sorted(MODULE.REQUIRED_DECISION_IDS)
SHA_A = "a" * 64
SHA_B = "b" * 64
SHA_C = "c" * 64
SHA_D = "d" * 64
SHA_E = "e" * 64
SHA_F = "f" * 64


def payload(requirement="architecture_and_swarm"):
    bindings = {
        decision_id: {"sha256": SHA_A, "status": "ready"}
        for decision_id in DECISION_IDS
    }
    if requirement == "none":
        for decision_id in [
            "selected-agent-architecture",
            "selected-agent-swarm",
            "coordination-plan",
            "swarm-agreement-decision",
            "role-context-projection",
        ]:
            bindings[decision_id]["status"] = "not_required"
        subject = {"status": "not_required", "ref": None, "sha256": None}
    elif requirement == "architecture_only":
        bindings["selected-agent-swarm"]["status"] = "not_required"
        bindings["swarm-agreement-decision"]["status"] = "not_required"
        subject = {
            "status": "ready",
            "ref": "memory:subject-operation-request:1",
            "sha256": SHA_B,
        }
    else:
        subject = {
            "status": "ready",
            "ref": "memory:subject-operation-request:1",
            "sha256": SHA_B,
        }
    return {
        "workflowRef": "workflow:test",
        "workflowRevision": "1",
        "nodeId": "execute",
        "bindingScope": "subject_execution",
        "topologyRequirement": requirement,
        "decisionBindings": bindings,
        "subjectOperationRequest": subject,
        "controllerIntervention": {
            "status": "none",
            "amendmentRef": None,
            "amendmentSha256": None,
            "baselineFingerprint": None,
            "candidateFingerprint": None,
            "independentValidationSha256": None,
            "roleAcknowledgementSha256s": [],
        },
    }


class ExecutionStructureAdmissionTests(unittest.TestCase):
    def test_architecture_and_swarm_is_ready(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["admittedDecisionIds"], DECISION_IDS)

    def test_explicit_no_topology_is_ready(self):
        self.assertEqual(MODULE.resolve(payload("none"))["status"], "ready")

    def test_validated_architecture_only_amendment_is_ready(self):
        value = payload("architecture_only")
        value["controllerIntervention"] = {
            "status": "admitted",
            "amendmentRef": "memory:controller-amendment:1",
            "amendmentSha256": SHA_C,
            "baselineFingerprint": SHA_D,
            "candidateFingerprint": SHA_E,
            "independentValidationSha256": SHA_F,
            "roleAcknowledgementSha256s": [SHA_A, SHA_B],
        }
        self.assertEqual(MODULE.resolve(value)["status"], "ready")

    def test_missing_role_context_holds(self):
        value = payload()
        del value["decisionBindings"]["role-context-projection"]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn(
            "decision_missing:role-context-projection", result["holdReasonCodes"]
        )

    def test_unchanged_controller_fingerprint_holds(self):
        value = payload("architecture_only")
        value["controllerIntervention"] = {
            "status": "admitted",
            "amendmentRef": "memory:controller-amendment:1",
            "amendmentSha256": SHA_C,
            "baselineFingerprint": SHA_D,
            "candidateFingerprint": SHA_D,
            "independentValidationSha256": SHA_F,
            "roleAcknowledgementSha256s": [SHA_A],
        }
        self.assertIn(
            "unchanged_intervention_fingerprint",
            MODULE.resolve(value)["holdReasonCodes"],
        )

    def test_unexpected_decision_is_rejected(self):
        value = payload()
        value["decisionBindings"]["provider-success"] = {
            "sha256": SHA_A,
            "status": "ready",
        }
        with self.assertRaisesRegex(ValueError, "unsupported ids"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
