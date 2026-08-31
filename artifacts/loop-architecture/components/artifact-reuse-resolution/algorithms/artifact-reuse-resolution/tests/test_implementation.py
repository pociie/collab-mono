"""Executable requirements for reusable-artifact coverage resolution."""

import copy
import importlib.util
import pathlib
import unittest


UNIT = pathlib.Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("artifact_reuse_resolution", UNIT / "implementation.py")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def candidate(ref, concerns, capabilities, cost=1, availability="available"):
    return {
        "artifactRef": ref,
        "artifactKind": "loop",
        "coversConcernIds": concerns,
        "capabilityIds": capabilities,
        "compatibleModes": ["loop"],
        "availability": availability,
        "qualification": "qualified",
        "structuralCost": cost,
    }


def payload(candidates):
    return {
        "requestRevision": "test-1",
        "selectedMode": "loop",
        "concerns": [
            {"id": "a", "acceptedArtifactKinds": ["loop"], "requiredCapabilityIds": ["a"]},
            {"id": "b", "acceptedArtifactKinds": ["loop"], "requiredCapabilityIds": ["b"]},
        ],
        "candidates": candidates,
        "allowedFallbackKinds": ["skill"],
    }


class ArtifactReuseResolutionTest(unittest.TestCase):
    def test_broader_coverage_wins_before_cost(self):
        result = MODULE.resolve(
            payload([candidate("single", ["a"], ["a"]), candidate("broad", ["a", "b"], ["a", "b"], 2)])
        )
        self.assertEqual("selected", result["status"])
        self.assertEqual(["broad"], [item["artifactRef"] for item in result["selectedArtifacts"]])

    def test_candidate_order_does_not_change_result(self):
        candidates = [candidate("a", ["a"], ["a"]), candidate("b", ["b"], ["b"])]
        self.assertEqual(MODULE.resolve(payload(candidates)), MODULE.resolve(payload(list(reversed(candidates)))))

    def test_unavailable_candidate_preserves_gap(self):
        result = MODULE.resolve(payload([candidate("a", ["a", "b"], ["a", "b"], availability="unavailable")]))
        self.assertEqual("require_context", result["status"])
        self.assertEqual(["a", "b"], result["uncoveredConcernIds"])

    def test_input_is_not_mutated(self):
        value = payload([candidate("broad", ["a", "b"], ["a", "b"])])
        original = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(original, value)


if __name__ == "__main__":
    unittest.main()
