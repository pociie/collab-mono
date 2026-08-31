"""Executable requirements for item-scoped structure intervention."""

import copy
import importlib.util
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("item_scoped_intervention", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def digest(character):
    return "sha256:" + character * 64


def request(gaps=None, *, scope="item", shared=None, roles=None, candidate=None):
    gaps = gaps or []
    candidate = candidate or {
        "status": "absent",
        "interventionKind": "none",
        "targetGapClasses": [],
        "ref": None,
        "digest": None,
        "changedFingerprint": None,
        "validationStatus": "not_run",
        "validationEvidenceRefs": [],
        "acknowledgedRoleIds": [],
        "residualGapClasses": [],
    }
    return {
        "kind": "item-scoped-structure-intervention-request/v1",
        "schemaVersion": 1,
        "requestRevision": "revision-1",
        "claim": {
            "identityDigest": digest("a"),
            "laneId": "lane-1",
            "queueRevision": "queue-1",
            "activeStructureFingerprint": digest("b"),
        },
        "observation": {
            "observed": bool(gaps),
            "stage": "routing",
            "failureClass": "observed_gap" if gaps else None,
            "scope": scope,
            "gapClasses": gaps,
            "evidenceRefs": ["runtime/evidence.json"] if gaps else [],
            "sharedPreconditionEvidenceRefs": shared or [],
            "affectedRoleIds": roles or [],
        },
        "candidate": candidate,
        "budget": {
            "interventionsUsed": 0,
            "maxInterventions": 1,
            "retryCount": 0,
            "maxTransientRetries": 1,
        },
    }


def proposed(kind, targets, *, validation="passed", acknowledged=None, residual=None):
    return {
        "status": "proposed",
        "interventionKind": kind,
        "targetGapClasses": targets,
        "ref": "runtime/candidate.json",
        "digest": digest("c"),
        "changedFingerprint": digest("d"),
        "validationStatus": validation,
        "validationEvidenceRefs": ["runtime/validation.json"] if validation == "passed" else [],
        "acknowledgedRoleIds": acknowledged or [],
        "residualGapClasses": residual or [],
    }


class InterventionTests(unittest.TestCase):
    def test_no_gap_continues_without_candidate(self):
        self.assertEqual(MODULE.resolve(request())["status"], "continue")

    def test_transient_failure_retries_within_budget(self):
        value = request(["provider_transient"])
        value["observation"]["stage"] = "execution"
        result = MODULE.resolve(value)
        self.assertEqual(result["nextAction"], "retry_same_structure_after_backoff")

    def test_structural_gap_proposes_run_private_candidate(self):
        result = MODULE.resolve(request(["routing_gap"]))
        self.assertEqual(result["status"], "propose")
        self.assertFalse(result["trackedSourceMutationAllowed"])

    def test_validated_candidate_requires_all_affected_roles(self):
        value = request(
            ["workflow_gap"],
            roles=["planner", "validator"],
            candidate=proposed("workflow_binding", ["workflow_gap"], acknowledged=["planner"]),
        )
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "acknowledge")

    def test_validated_acknowledged_candidate_resumes_same_claim(self):
        value = request(
            ["architecture_gap", "swarm_gap"],
            roles=["coordinator", "worker"],
            candidate=proposed(
                "topology_overlay",
                ["architecture_gap", "swarm_gap"],
                acknowledged=["coordinator", "worker"],
            ),
        )
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "resume")
        self.assertTrue(result["currentClaimFrozen"])

    def test_unproven_population_scope_is_reduced_to_item(self):
        result = MODULE.resolve(request(["coordination_gap"], scope="population"))
        self.assertEqual(result["effectiveScope"], "item")
        self.assertFalse(result["scopeEscalationAdmitted"])

    def test_shared_precondition_admits_lane_scope(self):
        result = MODULE.resolve(
            request(["provider_capability_gap"], scope="lane", shared=["runtime/shared-precondition.json"])
        )
        self.assertEqual(result["effectiveScope"], "lane")
        self.assertTrue(result["scopeEscalationAdmitted"])

    def test_candidate_must_change_fingerprint(self):
        value = request(["workflow_gap"], candidate=proposed("workflow_binding", ["workflow_gap"]))
        value["candidate"]["changedFingerprint"] = value["claim"]["activeStructureFingerprint"]
        with self.assertRaisesRegex(ValueError, "candidate fingerprint must change"):
            MODULE.resolve(value)

    def test_input_order_and_value_are_stable(self):
        value = request(
            ["architecture_gap", "swarm_gap"],
            roles=["worker", "coordinator"],
            candidate=proposed(
                "topology_overlay",
                ["swarm_gap", "architecture_gap"],
                acknowledged=["coordinator", "worker"],
            ),
        )
        before = copy.deepcopy(value)
        reordered = copy.deepcopy(value)
        reordered["observation"]["gapClasses"].reverse()
        reordered["candidate"]["targetGapClasses"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(reordered))
        self.assertEqual(value, before)


if __name__ == "__main__":
    unittest.main()
