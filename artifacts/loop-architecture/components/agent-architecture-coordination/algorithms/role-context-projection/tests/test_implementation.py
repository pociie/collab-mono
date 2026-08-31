import copy
import importlib.util
from pathlib import Path
import unittest


PATH = Path(__file__).resolve().parents[1] / "implementation.py"
SPEC = importlib.util.spec_from_file_location("role_context_projection", PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def base():
    return {
        "requestRevision": "r1",
        "mode": "loop",
        "workflowPatternId": "pipeline",
        "agentArchitectureRef": "artifacts/agents/test/architecture.json",
        "agentArchitectureDigest": "sha256:" + "a" * 64,
        "agentSwarmRef": "artifacts/agent-swarms/test/swarm.json",
        "agentSwarmDigest": "sha256:" + "b" * 64,
        "coordinationPolicyRef": "artifacts/loop-architecture/test/coordination.json",
        "coordinationPolicyDigest": "sha256:" + "c" * 64,
        "responsibilitySlots": [
            {"roleId": "coordinator", "responsibilityClass": "orchestrator", "profileRef": "artifacts/agents/test/coordinator.yaml", "profileDigest": "sha256:" + "d" * 64},
            {"roleId": "worker", "responsibilityClass": "specialist", "profileRef": "artifacts/agents/test/worker.yaml", "profileDigest": "sha256:" + "e" * 64},
            {"roleId": "validator", "responsibilityClass": "validator", "profileRef": "artifacts/agents/test/validator.yaml", "profileDigest": "sha256:" + "f" * 64},
        ],
        "agentArchitecture": {
            "kind": "agent-architecture-profile/v1", "status": "report_only", "authorityEffect": "none",
            "id": "architecture:test", "purpose": "test", "primaryPattern": "pipeline", "nestedPatterns": [],
            "roleBindings": [
                {"id": "coordinator", "responsibilityClass": "orchestrator", "profileRef": "artifacts/agents/test/coordinator.yaml", "validatorRoleId": "validator"},
                {"id": "worker", "responsibilityClass": "specialist", "profileRef": "artifacts/agents/test/worker.yaml", "validatorRoleId": "validator"},
                {"id": "validator", "responsibilityClass": "validator", "profileRef": "artifacts/agents/test/validator.yaml", "validatorRoleId": None},
                {"id": "optional", "responsibilityClass": "specialist", "profileRef": "artifacts/agents/test/optional.yaml", "validatorRoleId": "validator"},
            ],
            "edges": [
                {"from": "coordinator", "to": "worker", "handoffContract": "plan/v1"},
                {"from": "worker", "to": "validator", "handoffContract": "validation/v1"},
                {"from": "optional", "to": "worker", "handoffContract": "optional/v1"},
            ],
            "aggregation": {"ownerRoleId": "coordinator"},
            "independence": {
                "authorRoleIds": ["coordinator", "worker"],
                "validatorRoleIds": ["validator"],
                "acceptanceOwnerExternal": True,
            },
            "settlement": {"perRoleDispositionRequired": True},
            "selection": {"requiredSignals": ["bounded"]},
            "nonAuthority": ["no dispatch"],
        },
        "agentSwarm": {
            "kind": "agent-swarm/v1", "status": "report_only", "authorityEffect": "none",
            "id": "swarm:test", "purpose": "test", "agentArchitectureRef": "artifacts/agents/test/architecture.json",
            "coordinator": {"roleId": "coordinator"},
            "memberPolicy": {"eligibleRoleIds": ["worker", "validator", "optional"], "minimumActiveMembers": 2, "maximumActiveMembers": 3},
            "dispatchPolicy": {"scheduling": "dependency_ordered"},
            "topologyCompatibility": {"compatibleModes": ["loop"], "workflowPatternBindings": [{"patternId": "pipeline", "compatibleModes": ["loop"], "coordinationPolicyRef": "artifacts/loop-architecture/test/coordination.json"}]},
            "aggregationPolicy": {"ownerRoleId": "coordinator"},
            "stopConditions": ["settled"], "settlement": {"perResource": True}, "nonAuthority": ["no authority"],
        },
        "coordinationPolicy": {
            "kind": "architecture-pattern/v1", "status": "report_only", "authorityEffect": "none",
            "id": "coordination:test", "purpose": "test",
            "coordination": {"patternId": "pipeline", "communicationTopology": "ordered_handoff", "deliverySemantics": "immutable", "acknowledgement": "required", "agreementMechanism": "not_required", "closureConditions": ["settled"], "dissentPolicy": "preserve", "settlementRequirements": ["all settled"]},
        },
    }


class RoleContextProjectionTests(unittest.TestCase):
    def test_projects_only_active_role_edges(self):
        result = MODULE.resolve(base())
        self.assertEqual(result["status"], "ready")
        worker = next(item for item in result["roleContexts"] if item["roleId"] == "worker")
        self.assertEqual(worker["communication"]["inboundRoleIds"], ["coordinator"])
        self.assertEqual(worker["communication"]["omittedRoleIds"], ["optional"])
        self.assertTrue(worker["contextDigest"].startswith("sha256:"))
        self.assertEqual(
            [turn["roleId"] for turn in result["operationPlan"]["turns"]],
            ["coordinator", "worker", "validator"],
        )
        self.assertEqual(result["operationPlan"]["executionWaves"], [["coordinator"], ["worker"], ["validator"]])
        self.assertEqual(len(result["operationPlan"]["omittedEdges"]), 1)
        self.assertIn("requiredActorEmissions", result["operationPlan"]["turns"][0])

    def test_architecture_only_projection_is_supported(self):
        value = base()
        value["agentSwarmRef"] = None
        value["agentSwarmDigest"] = None
        value["agentSwarm"] = None
        result = MODULE.resolve(value)
        self.assertEqual(result["status"], "ready")
        self.assertIsNone(result["roleContexts"][0]["swarm"])

    def test_generator_validator_recognizes_explicit_output_validation_role(self):
        value = base()
        value["mode"] = "single_task"
        value["workflowPatternId"] = "generator_validator"
        value["agentArchitecture"]["primaryPattern"] = "generator_validator"
        value["coordinationPolicy"]["coordination"]["patternId"] = "generator_validator"
        value["responsibilitySlots"][2]["responsibilityClass"] = "virtualization"
        value["agentArchitecture"]["roleBindings"][2]["responsibilityClass"] = "virtualization"
        value["agentSwarmRef"] = None
        value["agentSwarmDigest"] = None
        value["agentSwarm"] = None
        result = MODULE.resolve(value)
        validator_turn = next(
            turn for turn in result["operationPlan"]["turns"]
            if turn["roleId"] == "validator"
        )
        self.assertIn(
            "validation_packet",
            {item["eventFamily"] for item in validator_turn["requiredActorEmissions"]},
        )

    def test_architecture_only_aggregating_pattern_qualifies_members_and_replays_owner(self):
        value = base()
        value["workflowPatternId"] = "fan_out_fan_in"
        value["agentArchitecture"]["primaryPattern"] = "fan_out_fan_in"
        value["coordinationPolicy"]["coordination"]["patternId"] = "fan_out_fan_in"
        value["agentSwarmRef"] = None
        value["agentSwarmDigest"] = None
        value["agentSwarm"] = None
        result = MODULE.resolve(value)
        self.assertEqual(result["operationPlan"]["aggregateReplayRoleId"], "coordinator")
        self.assertEqual(result["operationPlan"]["turns"][-2]["turnKind"], "aggregate")
        self.assertEqual(result["operationPlan"]["turns"][-1]["roleId"], "validator")
        for turn in result["operationPlan"]["turns"]:
            if turn["turnKind"] != "operate":
                continue
            self.assertIn("member_qualification", turn["runtimeObservationFamilies"])

    def test_projects_explicit_role_semantics_without_class_guessing(self):
        value = base()
        value["responsibilitySlots"][2]["responsibilityClass"] = "virtualization"
        value["agentArchitecture"]["roleBindings"][2]["responsibilityClass"] = "virtualization"
        result = MODULE.resolve(value)
        by_role = {item["roleId"]: item["roleSemantics"] for item in result["roleContexts"]}
        self.assertTrue(by_role["coordinator"]["author"])
        self.assertTrue(by_role["coordinator"]["aggregator"])
        self.assertTrue(by_role["coordinator"]["coordinator"])
        self.assertTrue(by_role["validator"]["validator"])
        self.assertFalse(by_role["validator"]["author"])

    def test_role_semantic_overlap_and_unknown_ids_fail_closed(self):
        value = base()
        value["agentArchitecture"]["independence"]["validatorRoleIds"] = ["worker"]
        with self.assertRaisesRegex(ValueError, "must be independent"):
            MODULE.resolve(value)
        value = base()
        value["agentArchitecture"]["independence"]["validatorRoleIds"] = ["missing"]
        with self.assertRaisesRegex(ValueError, "unknown roles"):
            MODULE.resolve(value)

    def test_swarm_pattern_mismatch_fails_closed(self):
        value = base()
        value["agentSwarm"]["topologyCompatibility"]["workflowPatternBindings"] = []
        with self.assertRaisesRegex(ValueError, "lacks exact Pattern"):
            MODULE.resolve(value)

    def test_feedback_to_aggregation_owner_creates_bounded_replay(self):
        value = base()
        value["agentArchitecture"]["edges"].append(
            {"from": "worker", "to": "coordinator", "handoffContract": "review/v1"}
        )
        result = MODULE.resolve(value)
        self.assertEqual(result["operationPlan"]["aggregateReplayRoleId"], "coordinator")
        self.assertEqual(result["operationPlan"]["turns"][-2]["turnKind"], "aggregate")
        self.assertEqual(result["operationPlan"]["turns"][-2]["roleId"], "coordinator")
        self.assertEqual(result["operationPlan"]["turns"][-1]["roleId"], "validator")

    def test_input_is_not_mutated_and_result_is_repeatable(self):
        value = base()
        original = copy.deepcopy(value)
        self.assertEqual(MODULE.resolve(value), MODULE.resolve(value))
        self.assertEqual(value, original)

    def test_slot_profile_and_class_must_match_architecture(self):
        value = base()
        value["responsibilitySlots"][1]["profileRef"] = "artifacts/agents/test/wrong.yaml"
        with self.assertRaisesRegex(ValueError, "profile does not match"):
            MODULE.resolve(value)
        value = base()
        value["responsibilitySlots"][1]["responsibilityClass"] = "validator"
        with self.assertRaisesRegex(ValueError, "class does not match"):
            MODULE.resolve(value)

    def test_duplicate_role_and_edge_fail_closed(self):
        value = base()
        value["agentArchitecture"]["roleBindings"].append(copy.deepcopy(value["agentArchitecture"]["roleBindings"][0]))
        with self.assertRaisesRegex(ValueError, "role ids must be unique"):
            MODULE.resolve(value)
        value = base()
        value["agentArchitecture"]["edges"].append(copy.deepcopy(value["agentArchitecture"]["edges"][0]))
        with self.assertRaisesRegex(ValueError, "delivery edges must be unique"):
            MODULE.resolve(value)

    def test_swarm_coordinator_must_be_active(self):
        value = base()
        value["agentSwarm"]["coordinator"]["roleId"] = "optional"
        with self.assertRaisesRegex(ValueError, "coordinator must be an active"):
            MODULE.resolve(value)

    def test_non_feedback_cycle_fails_closed(self):
        value = base()
        value["agentArchitecture"]["aggregation"]["ownerRoleId"] = "optional"
        with self.assertRaisesRegex(ValueError, "aggregation owner must be active"):
            MODULE.resolve(value)


if __name__ == "__main__":
    unittest.main()
