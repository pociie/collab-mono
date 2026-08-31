import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("credential_preflight", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64


def request(**overrides):
    value = {
        "kind": "harbor-codex-credential-preflight-request/v1",
        "schemaVersion": 1,
        "requestRevision": "preflight-r1",
        "harborVersion": "0.22.0",
        "agentKind": "codex",
        "selectedMechanism": "codex_auth_json",
        "openaiApiKeyState": "missing",
        "authJson": {
            "selectionSource": "forced_default",
            "fileState": "readable",
            "recognizedCredentialState": "nonempty",
        },
        "initializationProbe": {"status": "passed", "evidenceDigest": DIGEST_A},
        "environmentAuthRevisionDigest": DIGEST_B,
    }
    for key, item in overrides.items():
        if isinstance(item, dict):
            value[key].update(item)
        else:
            value[key] = item
    return value


class Tests(unittest.TestCase):
    def test_forced_auth_json_with_probe_is_qualified(self):
        result = MODULE.resolve(request())
        self.assertEqual("qualified", result["status"])
        self.assertTrue(result["modelTokenAdmissionEligible"])
        self.assertFalse(result["credentialValueRetained"])

    def test_empty_selected_api_key_holds(self):
        result = MODULE.resolve(request(
            selectedMechanism="openai_api_key",
            openaiApiKeyState="empty",
            authJson={"selectionSource": "not_selected", "fileState": "not_checked", "recognizedCredentialState": "not_checked"},
        ))
        self.assertEqual("hold", result["status"])
        self.assertIn("selected_openai_api_key_empty", result["blockerCodes"])

    def test_missing_probe_requires_context(self):
        result = MODULE.resolve(request(initializationProbe={"status": "not_run", "evidenceDigest": None}))
        self.assertEqual("require_context", result["status"])

    def test_failed_probe_holds(self):
        result = MODULE.resolve(request(initializationProbe={"status": "failed"}))
        self.assertEqual("hold", result["status"])

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(before, value)


if __name__ == "__main__":
    unittest.main()
