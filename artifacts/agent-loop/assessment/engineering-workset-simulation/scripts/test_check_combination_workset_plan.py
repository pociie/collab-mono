import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CHECK_SPEC = importlib.util.spec_from_file_location(
    "check_combination_workset_plan", ROOT / "scripts/check_combination_workset_plan.py"
)
CHECK = importlib.util.module_from_spec(CHECK_SPEC)
CHECK_SPEC.loader.exec_module(CHECK)
TEST_SPEC = importlib.util.spec_from_file_location(
    "combination_tests", ROOT / "algorithms/combination-workset-planning/tests/test_implementation.py"
)
FIXTURE = importlib.util.module_from_spec(TEST_SPEC)
TEST_SPEC.loader.exec_module(FIXTURE)


class Tests(unittest.TestCase):
    def test_exact_plan_passes(self):
        request = FIXTURE.request()
        plan = CHECK.MODULE.resolve(request)
        self.assertEqual([], CHECK.check(request, plan))

    def test_mutated_plan_fails(self):
        request = FIXTURE.request()
        plan = copy.deepcopy(CHECK.MODULE.resolve(request))
        plan["units"][0]["modelTokenEligible"] = True
        self.assertTrue(CHECK.check(request, plan))


if __name__ == "__main__":
    unittest.main()
