import copy
import importlib.util
import unittest
from pathlib import Path


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("phase_domain_expertise", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def admission(mode="orchestration", status="ready"):
    return {
        "kind": "execution-plan-admission-decision/v1",
        "requestRevision": "request-1",
        "selectedMode": mode,
        "status": status,
        "planRef": "docs/plan/example/00-roadmap.md" if status == "ready" else None,
        "planDigest": "sha256:" + "1" * 64 if status == "ready" else None,
        "phaseRef": "docs/plan/example/phases/10-phase.md" if status == "ready" else None,
        "phaseDigest": "sha256:" + "2" * 64 if status == "ready" else None,
        "authorityEffect": "none",
    }


def request(mode="orchestration"):
    concerns = [
        {
            "concernId": "domain:retrieval",
            "consumerDecisionRef": "decision:source-coverage",
            "questionIds": ["question:source", "question:conflict"],
            "evidenceRefs": ["evidence:source-map"],
            "freshnessStatus": "current",
            "sourceConflict": "resolved",
            "abstractionLevels": ["implementation", "policy"],
        }
    ]
    contributions = [
        {
            "contributionId": "contribution:source-analysis",
            "concernIds": ["domain:retrieval"],
            "questionIds": ["question:source"],
            "dependencyIds": [],
            "ownerRoleId": "role:source-expert",
            "validatorRoleId": "role:validator" if mode == "orchestration" else None,
            "expectedArtifactKinds": ["source-evidence-packet/v1"],
            "independentValidationRequired": mode == "orchestration",
        }
    ]
    roles = [
        {
            "roleId": "role:source-expert",
            "responsibilityClass": "domain_specialist",
            "concernIds": ["domain:retrieval"],
            "questionIds": ["question:source"],
            "contributionIds": ["contribution:source-analysis"],
            "capabilityEvidenceRefs": ["capability:source-analysis"],
            "outputContractRefs": ["contract:source-evidence-packet"],
            "nonResponsibilityRefs": ["non-goal:final-acceptance"],
        }
    ]
    if mode == "orchestration":
        contributions.append(
            {
                "contributionId": "contribution:conflict-analysis",
                "concernIds": ["domain:retrieval"],
                "questionIds": ["question:conflict"],
                "dependencyIds": [],
                "ownerRoleId": "role:conflict-expert",
                "validatorRoleId": "role:validator",
                "expectedArtifactKinds": ["conflict-evidence-packet/v1"],
                "independentValidationRequired": True,
            }
        )
        roles.extend(
            [
                {
                    "roleId": "role:conflict-expert",
                    "responsibilityClass": "domain_specialist",
                    "concernIds": ["domain:retrieval"],
                    "questionIds": ["question:conflict"],
                    "contributionIds": ["contribution:conflict-analysis"],
                    "capabilityEvidenceRefs": ["capability:conflict-analysis"],
                    "outputContractRefs": ["contract:conflict-evidence-packet"],
                    "nonResponsibilityRefs": ["non-goal:final-acceptance"],
                },
                {
                    "roleId": "role:validator",
                    "responsibilityClass": "validator",
                    "concernIds": ["domain:retrieval"],
                    "questionIds": ["question:source", "question:conflict"],
                    "contributionIds": [],
                    "capabilityEvidenceRefs": ["capability:independent-validation"],
                    "outputContractRefs": ["contract:validation-report"],
                    "nonResponsibilityRefs": ["non-goal:source-authorship"],
                },
            ]
        )
    else:
        contributions[0]["questionIds"].append("question:conflict")
        roles[0]["questionIds"].append("question:conflict")
    return {
        "requestRevision": "request-1",
        "selectedMode": mode,
        "planAdmissionDecision": admission(mode),
        "domainConcerns": concerns,
        "contributions": contributions,
        "expertRoles": roles,
        "aggregation": {
            "required": mode == "orchestration",
            "aggregatorRoleId": "role:conflict-expert" if mode == "orchestration" else None,
            "outputContractRef": "contract:phase-synthesis",
            "evidenceRefs": ["evidence:aggregation-policy"],
        },
    }


class Tests(unittest.TestCase):
    def test_loop_single_owner_coverage_is_ready(self):
        result = MODULE.resolve(request("loop"))
        self.assertEqual(result["status"], "ready")
        self.assertEqual(len(result["contributionBindings"]), 1)

    def test_orchestration_multi_contribution_coverage_is_ready(self):
        result = MODULE.resolve(request())
        self.assertEqual(result["status"], "ready")
        self.assertEqual(len(result["contributionBindings"]), 2)
        self.assertEqual(result["aggregatorRoleId"], "role:conflict-expert")

    def test_expert_title_without_evidence_holds(self):
        value = request()
        role = value["expertRoles"][0]
        role["questionIds"] = []
        role["capabilityEvidenceRefs"] = []
        role["outputContractRefs"] = []
        role["nonResponsibilityRefs"] = []
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("expert_role_capability_evidence_missing:role:source-expert", result["blockers"])
        self.assertIn("expert_role_question_contract_missing:role:source-expert", result["blockers"])

    def test_uncovered_question_holds(self):
        value = request()
        value["domainConcerns"][0]["questionIds"].append("question:uncovered")
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("question_without_material_contribution:question:uncovered", result["blockers"])

    def test_orchestration_single_contribution_holds(self):
        value = request("loop")
        value["selectedMode"] = "orchestration"
        value["planAdmissionDecision"]["selectedMode"] = "orchestration"
        value["aggregation"]["required"] = True
        value["aggregation"]["aggregatorRoleId"] = "role:source-expert"
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "hold")
        self.assertIn("orchestration_requires_multiple_material_contributions", result["blockers"])

    def test_plan_admission_hold_propagates(self):
        value = request("loop")
        value["planAdmissionDecision"] = admission("loop", "hold")
        result = MODULE.resolve(value)
        self.assertIn("plan_admission_not_ready", result["blockers"])

    def test_input_is_not_mutated(self):
        value = request()
        before = copy.deepcopy(value)
        MODULE.resolve(value)
        self.assertEqual(value, before)

    def test_collection_order_does_not_change_decision(self):
        value = request()
        reordered = copy.deepcopy(value)
        reordered["domainConcerns"].reverse()
        reordered["contributions"].reverse()
        reordered["expertRoles"].reverse()
        for contribution in reordered["contributions"]:
            contribution["questionIds"].reverse()
            contribution["expectedArtifactKinds"].reverse()
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(reordered))


if __name__ == "__main__":
    unittest.main()
