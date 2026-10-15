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


def bind_context(payload):
    payload["workPatternContextDecision"] = {
        "kind": "work-pattern-context-decision/v1",
        "requestRevision": payload["routeRevision"],
        "selectedMode": payload["selectedMode"],
        "status": "selected",
        "workRequirements": {"workflowSignals": sorted(payload["signals"])},
        "blockers": [],
        "authorityEffect": "none",
    }
    return payload


class PatternQualificationTests(unittest.TestCase):
    def test_all_six_patterns_can_be_selected_from_exact_evidence(self):
        pattern_ids = [
            "pipeline",
            "fan_out_fan_in",
            "expert_pool",
            "generator_validator",
            "supervisor",
            "hierarchical_delegation",
        ]
        for pattern_id in pattern_ids:
            with self.subTest(pattern_id=pattern_id):
                signal = f"evidence:{pattern_id}"
                result = MODULE.resolve(
                    bind_context({
                        "routeRevision": "route-six-patterns",
                        "selectedMode": "orchestration",
                        "signals": [signal],
                        "constraints": [],
                        "candidates": [candidate(pattern_id, 1, [signal])],
                    })
                )
                self.assertEqual(result["status"], "selected")
                self.assertEqual(result["selectedPatternId"], pattern_id)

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
        self.assertEqual(MODULE.resolve(bind_context(payload))["selectedPatternId"], "pipeline")

    def test_disqualifier_is_non_compensatory(self):
        payload = {
            "routeRevision": "route-2",
            "selectedMode": "loop",
            "signals": ["bounded_revision"],
            "constraints": ["self_validation"],
            "candidates": [candidate("generator_validator", 1, ["bounded_revision"], ["self_validation"])],
        }
        self.assertEqual(MODULE.resolve(bind_context(payload))["status"], "hold")

    def test_candidate_order_does_not_change_output(self):
        candidates = [candidate("pipeline", 1, ["ordered"]), candidate("expert_pool", 2, ["expert"])]
        payload = {"routeRevision": "route-3", "selectedMode": "loop", "signals": ["ordered", "expert"], "constraints": [], "candidates": candidates}
        bind_context(payload)
        before = copy.deepcopy(payload)
        first = MODULE.resolve(payload)
        payload_reordered = {**payload, "candidates": list(reversed(candidates))}
        self.assertEqual(first, MODULE.resolve(payload_reordered))
        self.assertEqual(payload, before)

    def test_equal_minimum_cost_requires_context_instead_of_lexical_selection(self):
        payload = {
            "routeRevision": "route-ambiguous",
            "selectedMode": "orchestration",
            "signals": ["independent", "specialist"],
            "constraints": [],
            "candidates": [
                candidate("fan_out_fan_in", 2, ["independent"]),
                candidate("expert_pool", 2, ["specialist"]),
            ],
        }
        result = MODULE.resolve(bind_context(payload))
        self.assertEqual(result["status"], "hold")
        self.assertIsNone(result["selectedPatternId"])
        self.assertEqual(
            result["decisionReasonCodes"], ["ambiguous_minimum_structural_cost"]
        )
        self.assertEqual(
            result["eligiblePatternIds"], ["expert_pool", "fan_out_fan_in"]
        )

    def test_duplicate_candidate_is_rejected(self):
        item = candidate("pipeline", 1, ["ordered"])
        payload = {"routeRevision": "route-4", "selectedMode": "loop", "signals": ["ordered"], "constraints": [], "candidates": [item, item]}
        with self.assertRaisesRegex(ValueError, "candidate patternId values must be unique"):
            MODULE.resolve(bind_context(payload))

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
        result = MODULE.resolve(bind_context(payload))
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
        self.assertEqual(MODULE.resolve(bind_context(payload))["status"], "hold")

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
            MODULE.resolve(bind_context(payload))

    def test_reflattened_signals_must_match_bound_work_pattern_context(self):
        payload = bind_context(
            {
                "routeRevision": "route-context-mismatch",
                "selectedMode": "loop",
                "signals": ["ordered"],
                "constraints": [],
                "candidates": [candidate("pipeline", 1, ["ordered"])],
            }
        )
        payload["signals"] = ["different"]
        with self.assertRaisesRegex(ValueError, "exactly match"):
            MODULE.resolve(payload)


if __name__ == "__main__":
    unittest.main()
