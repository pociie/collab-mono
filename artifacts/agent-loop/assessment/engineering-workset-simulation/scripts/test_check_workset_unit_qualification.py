import copy
import importlib.util
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CHECK_SPEC = importlib.util.spec_from_file_location(
    "check_workset_unit_qualification", ROOT / "scripts/check_workset_unit_qualification.py"
)
CHECK = importlib.util.module_from_spec(CHECK_SPEC)
CHECK_SPEC.loader.exec_module(CHECK)
TEST_SPEC = importlib.util.spec_from_file_location(
    "unit_qualification_tests",
    ROOT / "algorithms/combination-workset-unit-qualification/tests/test_implementation.py",
)
FIXTURE = importlib.util.module_from_spec(TEST_SPEC)
TEST_SPEC.loader.exec_module(FIXTURE)


class Tests(unittest.TestCase):
    def test_exact_decision_passes(self):
        request = FIXTURE.request()
        decision = CHECK.MODULE.resolve(request)
        self.assertEqual([], CHECK.check(request, decision))

    def test_mutated_token_admission_fails(self):
        request = FIXTURE.request()
        decision = copy.deepcopy(CHECK.MODULE.resolve(request))
        decision["modelTokenEligible"] = False
        self.assertTrue(CHECK.check(request, decision))


if __name__ == "__main__":
    unittest.main()
