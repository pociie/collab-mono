import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("platform_preflight", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64
DIGEST_C = "sha256:" + "c" * 64


def request(**overrides):
    value = {
        "kind": "harbor-environment-platform-preflight-request/v1",
        "schemaVersion": 1,
        "requestRevision": "platform-r1",
        "imageDigest": DIGEST_A,
        "manifestInspection": {"status": "complete", "platforms": ["linux/amd64"], "evidenceDigest": DIGEST_B},
        "hostPlatform": "linux/amd64",
        "targetPlatform": "linux/amd64",
        "executionPath": {"mode": "native", "emulatorState": "not_required", "qualificationEvidenceDigest": None},
    }
    for key, item in overrides.items():
        if isinstance(item, dict):
            value[key].update(item)
        else:
            value[key] = item
    return value


class Tests(unittest.TestCase):
    def test_native_platform_is_qualified(self):
        self.assertEqual("qualified", MODULE.resolve(request())["status"])

    def test_missing_target_manifest_holds(self):
        result = MODULE.resolve(request(targetPlatform="linux/arm64"))
        self.assertEqual("hold", result["status"])
        self.assertIn("target_platform_missing_from_image_manifest", result["blockerCodes"])

    def test_cross_platform_requires_qualified_emulation(self):
        result = MODULE.resolve(request(
            hostPlatform="linux/arm64",
            executionPath={"mode": "emulated", "emulatorState": "unavailable"},
        ))
        self.assertEqual("hold", result["status"])

    def test_qualified_emulation_is_explicit(self):
        result = MODULE.resolve(request(
            hostPlatform="linux/arm64",
            executionPath={"mode": "emulated", "emulatorState": "qualified", "qualificationEvidenceDigest": DIGEST_C},
        ))
        self.assertEqual("qualified", result["status"])
        self.assertEqual("emulated", result["effectiveExecutionPath"])

    def test_unavailable_manifest_requires_context(self):
        result = MODULE.resolve(request(manifestInspection={"status": "unavailable", "platforms": [], "evidenceDigest": None}))
        self.assertEqual("require_context", result["status"])

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(before, value)


if __name__ == "__main__":
    unittest.main()
