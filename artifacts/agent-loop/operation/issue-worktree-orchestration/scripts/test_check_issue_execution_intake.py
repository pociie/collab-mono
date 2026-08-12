import importlib.util
import unittest
from pathlib import Path


MODULE_PATH = Path(__file__).with_name("check_issue_execution_intake.py")
SPEC = importlib.util.spec_from_file_location("check_issue_execution_intake", MODULE_PATH)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def valid_record():
    digest = "a" * 64
    return {
        "schemaVersion": "issue-execution-intake/v1",
        "issueRef": "github:owner/repo#52",
        "objective": "Deliver one validated checkpoint recovery slice.",
        "observedAt": "2026-08-12T04:00:00Z",
        "knowledge": {
            "catalogDigest": digest,
            "packetRef": ".collab/memory/knowledge/issue-52.json",
            "packetDigest": digest,
            "selectedIds": ["knowledge:operation:event-driven-orchestration"],
            "excludedIds": [],
            "unknowns": [],
        },
        "reuseInventory": {
            "selectedLoopRef": "artifacts/agent-loop/operation/issue-worktree-orchestration/loop.yaml",
            "coordinatorProfileRef": "artifacts/agents/agent-operation/agents/work-orchestration-coordinator.yaml",
            "candidateLoopRefs": ["artifacts/agent-loop/operation/execution-supervision/loop.yaml"],
            "candidateAgentRefs": ["artifacts/agents/agent-operation/agents/context-curator.yaml"],
            "selectionReason": "Reuse existing operation contracts.",
        },
        "plan": {
            "phaseRef": "docs/plan/agent-operation/issue-execution-pre-route-lane-plan.md",
            "planDigest": digest,
            "readinessRef": ".collab/memory/readiness/issue-52.json",
            "readinessDecision": "execute_now",
        },
        "preflight": {
            "worktreeSettlementRef": ".collab/memory/preflight/settlement.json",
            "sharedWorktreePreflightRef": ".collab/memory/preflight/shared.json",
            "toolCapabilityRef": ".collab/memory/preflight/orca-status.json",
            "decision": "allow_isolated_child",
        },
        "execution": {
            "surface": "orca_orchestration",
            "lanes": ["writer", "independent-validator"],
            "lanePlan": {
                "inputRef": ".collab/memory/lane-plan/issue-52-input.json",
                "inputDigest": digest,
                "decisionRef": ".collab/memory/lane-plan/issue-52-decision.json",
                "decisionDigest": digest,
                "decision": "execute_serial",
                "componentCount": 1,
                "coveredComponentCount": 1,
                "completionCapabilityRef": ".collab/memory/preflight/orca-completion-smoke.json",
                "fallback": "coordinator_only",
            },
            "validationLadder": ["focused tests", "integration acceptance"],
            "supervision": {
                "completionSignal": "orchestration_events",
                "eventTypes": ["worker_done", "escalation", "question"],
                "acknowledgeDeliveries": True,
                "timeoutDisposition": "checkpoint",
                "terminalStateRole": "liveness_only",
                "noProgressCheckpointLimit": 2,
                "inspectorPolicy": {
                    "mode": "conditional_report_only",
                    "profileRef": "artifacts/agents/agent-operation/agents/execution-bottleneck-inspector.yaml",
                    "activationSignals": ["repeated_no_progress_fingerprint", "lifecycle_divergence"],
                    "timeoutAloneActivates": False,
                    "maxActivePerRun": 1,
                    "minimumRepeatedCheckpoints": 2,
                    "interventionOwner": "work-orchestration-coordinator",
                },
                "instructionRevision": {
                    "envelopeRef": "artifacts/loop-architecture/package/work-objective-change-contract/README.md",
                    "target": "exact_dispatch",
                    "requireDeliveryReceipt": True,
                    "requireAcknowledgementReceipt": True,
                    "holdScope": "dependent_fan_in_only",
                },
            },
            "postCompletion": {
                "mode": "always_after_completion_or_delivery_event",
                "loopRef": "artifacts/agent-loop/operation/post-completion-reconciliation/loop.yaml",
                "snapshotSchemaRef": "artifacts/agent-loop/operation/post-completion-reconciliation/schemas/post-completion-snapshot.schema.json",
                "decisionSchemaRef": "artifacts/agent-loop/operation/post-completion-reconciliation/schemas/post-completion-decision.schema.json",
                "triggers": [
                    "worker_done",
                    "phase_accepted",
                    "pr_opened",
                    "pr_updated",
                    "pr_merged",
                    "post_merge_observed",
                    "close_requested",
                ],
                "parallelFollowUpLanes": [
                    "knowledge_publication",
                    "work_item_reconciliation",
                    "resource_settlement",
                ],
                "finalFanIn": "session_close",
                "requireProviderRereadBeforeMutation": True,
                "completionAxes": [
                    "dispatch",
                    "candidate",
                    "delivery",
                    "post_merge",
                    "knowledge",
                    "work_item",
                    "resources",
                    "lifecycle",
                ],
            },
        },
        "decision": "execute_now",
        "hitl": None,
    }


class IssueExecutionIntakeTest(unittest.TestCase):
    def test_accepts_event_driven_execute_now_record(self):
        self.assertEqual(MODULE.validate(valid_record()), [])

    def test_rejects_terminal_idle_as_completion(self):
        record = valid_record()
        record["execution"]["supervision"]["completionSignal"] = "terminal_idle"
        errors = MODULE.validate(record)
        self.assertTrue(any("orchestration_events" in error for error in errors))

    def test_ask_human_requires_one_resumable_packet(self):
        record = valid_record()
        record["decision"] = "ask_human"
        record["plan"]["readinessDecision"] = "ask_human"
        record["preflight"]["decision"] = "read_only"
        record["hitl"] = None
        errors = MODULE.validate(record)
        self.assertTrue(any(error.startswith("hitl") for error in errors))

    def test_execute_now_requires_writable_preflight(self):
        record = valid_record()
        record["preflight"]["decision"] = "read_only"
        errors = MODULE.validate(record)
        self.assertIn("execute_now requires a writable preflight decision", errors)

    def test_execute_now_requires_complete_component_coverage(self):
        record = valid_record()
        record["execution"]["lanePlan"]["coveredComponentCount"] = 0
        errors = MODULE.validate(record)
        self.assertTrue(any("cover every declared component" in error for error in errors))

    def test_orchestration_rejects_coordinator_only_plan(self):
        record = valid_record()
        record["execution"]["lanePlan"]["decision"] = "execute_coordinator_only"
        errors = MODULE.validate(record)
        self.assertTrue(any("executable bounded lane plan" in error for error in errors))

    def test_rejects_timeout_driven_or_duplicate_inspector_policy(self):
        record = valid_record()
        record["execution"]["supervision"]["inspectorPolicy"]["timeoutAloneActivates"] = True
        record["execution"]["supervision"]["inspectorPolicy"]["maxActivePerRun"] = 2
        errors = MODULE.validate(record)
        self.assertTrue(any("timeoutAloneActivates" in error for error in errors))
        self.assertTrue(any("maxActivePerRun" in error for error in errors))

    def test_rejects_instruction_revision_without_ack_receipt(self):
        record = valid_record()
        record["execution"]["supervision"]["instructionRevision"]["requireAcknowledgementReceipt"] = False
        errors = MODULE.validate(record)
        self.assertTrue(any("requireAcknowledgementReceipt" in error for error in errors))

    def test_rejects_completion_collapse_or_missing_follow_up_lane(self):
        record = valid_record()
        record["execution"]["postCompletion"]["completionAxes"].remove("work_item")
        record["execution"]["postCompletion"]["parallelFollowUpLanes"].remove(
            "knowledge_publication"
        )
        errors = MODULE.validate(record)
        self.assertTrue(any("completionAxes" in error for error in errors))
        self.assertTrue(any("parallelFollowUpLanes" in error for error in errors))

    def test_rejects_post_completion_without_provider_reread(self):
        record = valid_record()
        record["execution"]["postCompletion"][
            "requireProviderRereadBeforeMutation"
        ] = False
        errors = MODULE.validate(record)
        self.assertTrue(
            any("requireProviderRereadBeforeMutation" in error for error in errors)
        )

    def test_rejects_schema_bypass_before_execute_now_semantics(self):
        record = valid_record()
        record["observedAt"] = "not-a-date"
        record["knowledge"]["packetRef"] = "/absolute/private-packet.json"
        record["preflight"]["toolCapabilityRef"] = ""
        record["execution"]["surface"] = "terminal_polling"
        record["execution"]["supervision"]["eventTypes"].append("worker_done")
        record["authority"] = "self-approved"

        errors = MODULE.validate(record)

        self.assertTrue(any("observedAt" in error for error in errors))
        self.assertTrue(any("packetRef" in error for error in errors))
        self.assertTrue(any("toolCapabilityRef" in error for error in errors))
        self.assertTrue(any("execution.surface" in error for error in errors))
        self.assertTrue(any("items must be unique" in error for error in errors))
        self.assertTrue(any("record.authority is not allowed" in error for error in errors))

    def test_accepts_rfc3339_lowercase_and_leap_second(self):
        lowercase = valid_record()
        lowercase["observedAt"] = "2026-08-12t04:00:00z"
        leap_second = valid_record()
        leap_second["observedAt"] = "1990-12-31T23:59:60Z"

        self.assertEqual(MODULE.validate(lowercase), [])
        self.assertEqual(MODULE.validate(leap_second), [])

    def test_rejects_invalid_rfc3339_calendar_and_offset(self):
        invalid_date = valid_record()
        invalid_date["observedAt"] = "2026-02-30T04:00:00Z"
        invalid_offset = valid_record()
        invalid_offset["observedAt"] = "2026-08-12T04:00:00+24:00"

        self.assertTrue(MODULE.validate(invalid_date))
        self.assertTrue(MODULE.validate(invalid_offset))


if __name__ == "__main__":
    unittest.main()
