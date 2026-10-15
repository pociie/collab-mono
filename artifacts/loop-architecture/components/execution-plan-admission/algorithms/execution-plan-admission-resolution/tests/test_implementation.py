import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("execution_plan_admission", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


DIGESTS = {
    "plan": "sha256:" + "1" * 64,
    "phase": "sha256:" + "2" * 64,
    "entry": "sha256:" + "3" * 64,
    "readiness": "sha256:" + "4" * 64,
}


def route(mode="loop", revision="request-1"):
    return {
        "kind": "six-mode-route-decision/v1",
        "requestRevision": revision,
        "status": "selected",
        "selectedMode": mode,
        "continuityDecision": {
            "effectivePrimaryMode": mode,
            "segmentMode": None,
            "disposition": "standalone",
        },
        "architectureSelection": {
            "targetScope": "effective_primary",
            "effectivePrimaryMode": mode,
            "segmentMode": None,
        },
        "blockers": [],
        "missingFacts": [],
        "conflictingFacts": [],
        "authorityEffect": "none",
    }


def binding(mode="loop", revision="request-1"):
    return {
        "selectedPlan": {
            "planRef": "docs/plan/example/00-roadmap.md",
            "planDigest": DIGESTS["plan"],
            "activePhaseRef": "docs/plan/example/phases/10-phase.md",
            "activePhaseDigest": DIGESTS["phase"],
        },
        "phaseEntry": {
            "ref": "evidence:phase-entry",
            "digest": DIGESTS["entry"],
            "requestRevision": revision,
            "selectedMode": mode,
            "planRef": "docs/plan/example/00-roadmap.md",
            "planDigest": DIGESTS["plan"],
            "phaseRef": "docs/plan/example/phases/10-phase.md",
            "phaseDigest": DIGESTS["phase"],
            "phaseGeneration": 1,
            "decision": "execute_now",
        },
        "readinessReview": {
            "ref": "evidence:readiness",
            "digest": DIGESTS["readiness"],
            "requestRevision": revision,
            "selectedMode": mode,
            "planRef": "docs/plan/example/00-roadmap.md",
            "planDigest": DIGESTS["plan"],
            "activePhaseRef": "docs/plan/example/phases/10-phase.md",
            "activePhaseDigest": DIGESTS["phase"],
            "status": "ready",
            "blockers": [],
            "unresolvedFields": [],
        },
    }


def request(mode="loop", plan_binding=None):
    return {
        "requestRevision": "request-1",
        "selectedMode": mode,
        "targetScope": "effective_primary",
        "routeDecision": route(mode),
        "planBinding": binding(mode) if plan_binding is None else plan_binding,
    }


class Tests(unittest.TestCase):
    def test_loop_requires_ready_plan(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["status"], "ready")
        self.assertEqual(
            result["requiredDownstreamEvidence"],
            ["phase_completion_contract", "plan_execution_receipt"],
        )

    def test_orchestration_declares_actual_swarm_evidence(self):
        result = MODULE.resolve(request("orchestration"))
        self.assertEqual(result["status"], "ready")
        self.assertIn("agent_architecture_selection", result["requiredDownstreamEvidence"])
        self.assertIn("agent_swarm_selection", result["requiredDownstreamEvidence"])
        self.assertIn("agent_swarm_operation_receipt", result["requiredDownstreamEvidence"])
        self.assertIn("contribution_artifact_ledger", result["requiredDownstreamEvidence"])

    def test_missing_plan_holds(self):
        value = request()
        value["planBinding"] = None
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("plan_binding_missing", result["blockers"])

    def test_stale_phase_digest_holds(self):
        value = request()
        value["planBinding"]["phaseEntry"]["phaseDigest"] = "sha256:" + "9" * 64
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("phase_entry_phase_digest_stale", result["blockers"])

    def test_blocked_readiness_holds(self):
        value = request("orchestration")
        value["planBinding"]["readinessReview"]["status"] = "blocked"
        value["planBinding"]["readinessReview"]["blockers"] = ["capability unavailable"]
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("plan_readiness_not_ready", result["blockers"])
        self.assertIn("plan_readiness_has_blockers", result["blockers"])

    def test_non_plan_mode_is_explicit_not_required(self):
        value = request("communication")
        value["planBinding"] = None
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "not_required")
        self.assertFalse(result["planRequired"])

    def test_non_plan_mode_rejects_fabricated_binding(self):
        with self.assertRaisesRegex(ValueError, "must be null"):
            MODULE.resolve(request("communication"))

    def test_input_is_not_mutated(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
