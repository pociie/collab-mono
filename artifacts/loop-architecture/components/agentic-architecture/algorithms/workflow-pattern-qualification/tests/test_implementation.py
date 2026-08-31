"""Executable requirements for the Agentic Architecture decision engine."""

import copy
import importlib.util
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("workflow_pattern_qualification", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def candidate(pattern_id, cost, evidence, disqualifiers=()):
    return {
        "patternId": pattern_id,
        "structuralCost": cost,
        "compatibleModes": ["loop", "orchestration"],
        "activationEvidence": list(evidence),
        "disqualifiers": list(disqualifiers),
        "coordinationPolicyRef": f"patterns/{pattern_id}",
    }


class PatternQualificationTests(unittest.TestCase):
    def test_selects_least_cost_eligible_pattern(self):
        payload = {
            "routeRevision": "route-1",
            "selectedMode": "loop",
            "signals": ["ordered_dependency", "bounded_revision"],
            "constraints": [],
            "candidates": [
                candidate("generator_validator", 2, ["bounded_revision"]),
                candidate("pipeline", 1, ["ordered_dependency"]),
            ],
        }
        self.assertEqual(MODULE.resolve(payload)["selectedPatternId"], "pipeline")

    def test_disqualifier_is_non_compensatory(self):
        payload = {
            "routeRevision": "route-2",
            "selectedMode": "loop",
            "signals": ["bounded_revision"],
            "constraints": ["self_validation"],
            "candidates": [candidate("generator_validator", 1, ["bounded_revision"], ["self_validation"])],
        }
        self.assertEqual(MODULE.resolve(payload)["status"], "hold")

    def test_candidate_order_does_not_change_output(self):
        candidates = [candidate("pipeline", 1, ["ordered"]), candidate("expert_pool", 2, ["expert"])]
        payload = {"routeRevision": "route-3", "selectedMode": "loop", "signals": ["ordered", "expert"], "constraints": [], "candidates": candidates}
        before = copy.deepcopy(payload)
        first = MODULE.resolve(payload)
        payload_reordered = {**payload, "candidates": list(reversed(candidates))}
        self.assertEqual(first, MODULE.resolve(payload_reordered))
        self.assertEqual(payload, before)

    def test_duplicate_candidate_is_rejected(self):
        item = candidate("pipeline", 1, ["ordered"])
        payload = {"routeRevision": "route-4", "selectedMode": "loop", "signals": ["ordered"], "constraints": [], "candidates": [item, item]}
        with self.assertRaisesRegex(ValueError, "candidate patternId values must be unique"):
            MODULE.resolve(payload)

    def test_digest_bound_candidate_binding_breaks_pre_operation_cycle(self):
        payload = {
            "routeRevision": "route-5",
            "selectedMode": "loop",
            "signals": [],
            "constraints": [],
            "qualifiedCandidateBindings": [
                {
                    "patternId": "pipeline",
                    "bindingDigest": "sha256:" + "a" * 64,
                    "evidenceRefs": ["run-private:qualification/evidence"],
                }
            ],
            "candidates": [candidate("pipeline", 1, ["ordered_dependency"])],
        }
        result = MODULE.resolve(payload)
        self.assertEqual(result["status"], "selected")
        self.assertEqual(result["selectedEvidenceBasis"], "qualified_candidate_binding")
        self.assertEqual(result["selectedQualificationBindingDigest"], "sha256:" + "a" * 64)

    def test_candidate_binding_does_not_compensate_for_disqualifier(self):
        payload = {
            "routeRevision": "route-6",
            "selectedMode": "loop",
            "signals": [],
            "constraints": ["self_validation"],
            "qualifiedCandidateBindings": [
                {
                    "patternId": "generator_validator",
                    "bindingDigest": "sha256:" + "b" * 64,
                    "evidenceRefs": ["run-private:qualification/evidence"],
                }
            ],
            "candidates": [
                candidate(
                    "generator_validator",
                    1,
                    ["separate_generator_validator"],
                    ["self_validation"],
                )
            ],
        }
        self.assertEqual(MODULE.resolve(payload)["status"], "hold")

    def test_binding_for_unknown_pattern_is_rejected(self):
        payload = {
            "routeRevision": "route-7",
            "selectedMode": "loop",
            "signals": [],
            "constraints": [],
            "qualifiedCandidateBindings": [
                {
                    "patternId": "supervisor",
                    "bindingDigest": "sha256:" + "c" * 64,
                    "evidenceRefs": ["run-private:qualification/evidence"],
                }
            ],
            "candidates": [candidate("pipeline", 1, ["ordered_dependency"])],
        }
        with self.assertRaisesRegex(ValueError, "patternId must reference a candidate"):
            MODULE.resolve(payload)


if __name__ == "__main__":
    unittest.main()
