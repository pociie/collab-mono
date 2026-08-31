import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("network_policy_preflight", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
DIGEST_A = "sha256:" + "a" * 64
DIGEST_B = "sha256:" + "b" * 64


def request():
    return {
        "kind": "harbor-environment-network-policy-preflight-request/v1",
        "schemaVersion": 1,
        "requestRevision": "network-r1",
        "provider": {
            "environmentType": "docker",
            "adapterVersion": "0.22.0",
            "configurationDigest": DIGEST_A,
        },
        "capabilityObservation": {
            "status": "observed",
            "disableInternet": True,
            "networkAllowlist": True,
            "dynamicNetworkPolicy": True,
            "evidenceDigest": DIGEST_B,
        },
        "networkPolicies": [
            {"scope": "environment", "networkMode": "no-network", "allowedHosts": [], "phaseOrder": 0}
        ],
    }


class Tests(unittest.TestCase):
    def test_observed_no_network_capability_qualifies(self):
        result = MODULE.resolve(request())
        self.assertEqual("qualified", result["status"])
        self.assertTrue(result["providerAdmissionEligible"])

    def test_missing_no_network_capability_holds_before_environment_build(self):
        value = request()
        value["capabilityObservation"]["disableInternet"] = False
        result = MODULE.resolve(value)
        self.assertEqual("hold", result["status"])
        self.assertIn("no_network_enforcement_unavailable", result["blockerCodes"])
        self.assertFalse(result["providerAdmissionEligible"])

    def test_unobserved_restricted_capability_requires_context(self):
        value = request()
        value["capabilityObservation"].update({
            "status": "unavailable",
            "disableInternet": False,
            "networkAllowlist": False,
            "dynamicNetworkPolicy": False,
            "evidenceDigest": None,
        })
        result = MODULE.resolve(value)
        self.assertEqual("require_context", result["status"])

    def test_public_only_does_not_claim_restricted_capability(self):
        value = request()
        value["capabilityObservation"].update({
            "status": "unavailable",
            "disableInternet": False,
            "networkAllowlist": False,
            "dynamicNetworkPolicy": False,
            "evidenceDigest": None,
        })
        value["networkPolicies"] = [
            {"scope": "environment", "networkMode": "public", "allowedHosts": [], "phaseOrder": 0}
        ]
        result = MODULE.resolve(value)
        self.assertEqual("qualified", result["status"])

    def test_policy_change_requires_dynamic_support(self):
        value = request()
        value["capabilityObservation"]["dynamicNetworkPolicy"] = False
        value["networkPolicies"].append(
            {"scope": "agent", "networkMode": "public", "allowedHosts": [], "phaseOrder": 1}
        )
        result = MODULE.resolve(value)
        self.assertEqual("hold", result["status"])
        self.assertIn("dynamic_network_policy_unavailable", result["blockerCodes"])

    def test_input_is_immutable(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(before, value)


if __name__ == "__main__":
    unittest.main()
