import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[5]
SCRIPT = Path(__file__).resolve().parent / "materialize_current_combination_workset.py"
SPEC = importlib.util.spec_from_file_location("materialize_current_combination_workset", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class Tests(unittest.TestCase):
    def test_current_native_descriptors_form_complete_matrix(self):
        request, plan = MODULE.materialize(ROOT, "test-current-descriptors")
        self.assertEqual(3, len(request["subjectSwarms"]))
        self.assertEqual(108, plan["unitCount"])
        self.assertEqual(54, plan["classificationCounts"]["no_topology"])
        self.assertTrue(plan["controllerTopologySeparate"])
        self.assertTrue(
            all(
                unit["controllerTopologyRef"] == MODULE.CONTROLLER_REF
                for unit in plan["units"]
            )
        )
        self.assertTrue(
            all(
                "/agentic-architecture/patterns/" in unit["workflowPatternRef"]
                and unit["workflowPatternRef"].endswith("/workflow-pattern.json")
                for unit in plan["units"]
            )
        )
        self.assertTrue(
            all(
                unit["bindingEffect"] == "candidate_binding"
                if unit["classification"] == "eligible"
                else unit["bindingEffect"] == "coverage_stimulus_only"
                for unit in plan["units"]
            )
        )


if __name__ == "__main__":
    unittest.main()
