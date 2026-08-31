import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location("reusable_plan_operation", ROOT / "resolve_reusable_plan_operation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST = "sha256:" + ("a" * 64)


def request():
    owner_refs = {
        "execution-routing": "artifacts/loop-architecture/components/execution-routing/component.json",
        "artifact-reuse-resolution": "artifacts/loop-architecture/components/artifact-reuse-resolution/component.json",
        "workflow-pattern-selection": "artifacts/loop-architecture/components/agentic-architecture/component.json",
        "agent-execution-topology-selection": "artifacts/loop-architecture/components/agent-execution-topology-selection/component.json",
        "working-memory": "artifacts/agent-loop/execution-preparation/working-memory/loop.yaml",
        "engineering-workset-simulation": "artifacts/agent-loop/assessment/engineering-workset-simulation/loop.yaml",
        "engineering-evaluation": "artifacts/agent-loop/assessment/engineering-evaluation/loop.yaml",
    }
    return {
        "kind": "reusable-plan-operation-extraction-request/v1",
        "schemaVersion": 1,
        "requestRevision": "round-current-1",
        "planBinding": {
            "planId": "prompt-driven-engineering-workset-evaluation",
            "roadmapRef": "docs/plan/loop-architecture/prompt-driven-engineering-workset-evaluation/00-roadmap.md",
            "roadmapRevision": "22",
            "roadmapDigest": DIGEST,
            "objectiveIds": ["routing", "environment", "artifact-quality"],
            "reusableBindingRefs": [
                {"ref": "docs/plan/loop-architecture/prompt-driven-engineering-workset-evaluation/03-reusable-plan-operation-extraction.md", "digest": DIGEST}
            ],
        },
        "currentSourceBinding": {
            "sourceRevision": "worktree-structure-r11",
            "structureDigest": DIGEST,
            "discoveryComplete": True,
            "structureEvidenceRefs": [
                {"ref": "artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json", "digest": DIGEST}
            ],
            "ownerBindings": [
                {"responsibilityId": responsibility, "ref": ref, "digest": DIGEST}
                for responsibility, ref in owner_refs.items()
            ],
        },
        "operationScope": {
            "operationId": "current-structure-regression",
            "selectedObjectiveIds": ["routing", "artifact-quality"],
            "requiredResponsibilityIds": list(owner_refs),
            "evidenceClasses": ["deterministic", "shadow"],
            "providerClass": "harbor",
        },
        "priorEvidence": [
            {
                "evidenceRef": ".collab/artifacts/prompt-driven-engineering-workset-evaluation/round-10-queue-drain/queue-drain-receipt.json",
                "evidenceDigest": DIGEST,
                "sourceRevision": "round-10-r7",
                "phaseRef": "docs/plan/loop-architecture/prompt-driven-engineering-workset-evaluation/phases/69b-persistent-harbor-hub-queue-and-revision-propagation.md",
                "claimedOwnerRefs": [owner_refs["execution-routing"]],
            }
        ],
        "authorityEffect": "none",
    }


class Tests(unittest.TestCase):
    def test_ready_result_has_no_phase_dependency(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["status"], "ready_for_routing")
        self.assertFalse(result["phaseBindingRequired"])
        self.assertTrue(result["historicalEvidenceCannotSelectCurrentStructure"])
        self.assertEqual(result["providerProjection"]["architectureSelectionEffect"], "none")

    def test_older_phase_evidence_is_historical_only(self):
        result = MODULE.resolve(request())
        evidence = result["priorEvidenceDispositions"][0]
        self.assertEqual(evidence["disposition"], "historical_only")
        self.assertEqual(evidence["use"], "supporting_only")

    def test_exact_current_evidence_is_only_candidate_supporting(self):
        value = request()
        value["priorEvidence"][0]["sourceRevision"] = value["currentSourceBinding"]["sourceRevision"]
        result = MODULE.resolve(value)
        self.assertEqual(result["priorEvidenceDispositions"][0]["disposition"], "candidate_supporting")
        self.assertIn("independent_validation_still_required", result["priorEvidenceDispositions"][0]["reasonCodes"])

    def test_changed_owner_identity_keeps_same_revision_evidence_historical(self):
        value = request()
        value["priorEvidence"][0]["sourceRevision"] = value["currentSourceBinding"]["sourceRevision"]
        value["priorEvidence"][0]["claimedOwnerRefs"] = ["artifacts/loop-architecture/core/pre-route-workflow-resolution.md"]
        result = MODULE.resolve(value)
        self.assertEqual(result["priorEvidenceDispositions"][0]["disposition"], "historical_only")
        self.assertEqual(result["priorEvidenceDispositions"][0]["reasonCodes"], ["native_owner_identity_changed"])

    def test_incomplete_discovery_holds_before_routing(self):
        value = request()
        value["currentSourceBinding"]["discoveryComplete"] = False
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_current_source")
        self.assertIn("current_source_discovery_incomplete", result["blockers"])

    def test_missing_required_owner_is_explicit(self):
        value = request()
        value["currentSourceBinding"]["ownerBindings"] = value["currentSourceBinding"]["ownerBindings"][1:]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "require_current_source")
        self.assertIn("missing_current_owner:execution-routing", result["blockers"])

    def test_order_is_stable_and_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        first = MODULE.resolve(value)
        value["planBinding"]["objectiveIds"].reverse()
        value["currentSourceBinding"]["ownerBindings"].reverse()
        value["operationScope"]["selectedObjectiveIds"].reverse()
        value["operationScope"]["requiredResponsibilityIds"].reverse()
        value["operationScope"]["evidenceClasses"].reverse()
        second = MODULE.resolve(value)
        self.assertEqual(first, second)
        self.assertEqual(before, request())

    def test_scope_cannot_select_an_unknown_plan_objective(self):
        value = request()
        value["operationScope"]["selectedObjectiveIds"] = ["not-in-plan"]
        with self.assertRaises(MODULE.ContractError):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
