import copy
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
            "selectedLoopRef": "artifacts/agent-loop/work/issue-worktree-orchestration/loop.yaml",
            "coordinatorProfileRef": "artifacts/agents/agent-operation/agents/work-orchestration-coordinator.yaml",
            "candidateLoopRefs": ["artifacts/agent-loop/observation/execution-supervision/loop.yaml"],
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
                    "envelopeRef": "artifacts/agent-loop/work/active-work-change-impact/contract.md",
                    "target": "exact_dispatch",
                    "requireDeliveryReceipt": True,
                    "requireAcknowledgementReceipt": True,
                    "holdScope": "dependent_fan_in_only",
                },
            },
            "postCompletion": {
                "mode": "always_after_completion_or_delivery_event",
                "loopRef": "artifacts/agent-loop/observation/post-completion-reconciliation/loop.yaml",
                "snapshotSchemaRef": "artifacts/agent-loop/observation/post-completion-reconciliation/schemas/post-completion-snapshot.schema.json",
                "decisionSchemaRef": "artifacts/agent-loop/observation/post-completion-reconciliation/schemas/post-completion-decision.schema.json",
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


def valid_v2_record():
    record = copy.deepcopy(valid_record())
    digest = "a" * 64
    projection_digest = f"sha256:{'b' * 64}"
    record["schemaVersion"] = "issue-execution-intake/v2"
    record["contextAdmission"] = {
        "knowledgeProjection": {
            "ref": ".collab/memory/context/knowledge-projection.json",
            "digest": projection_digest,
            "revision": 1,
            "riskClass": "high",
            "assuranceDecision": "accepted_with_limitations",
            "authorityEffect": "none",
        },
        "executionContext": {
            "ref": ".collab/memory/context/execution-context.json",
            "digest": f"sha256:{'c' * 64}",
            "projectionDigest": projection_digest,
            "assuranceDecision": "accepted_with_limitations",
            "sufficiencyDecision": "sufficient",
            "selectedClaimCount": 8,
            "omittedClaimCount": 2,
            "conflictCount": 0,
            "unknownCount": 0,
            "tokenBudget": 12000,
            "usedTokens": 6400,
            "byteBudget": 64000,
            "usedBytes": 31000,
            "rawTranscriptRefs": [],
            "authorityEffect": "none",
        },
        "localExecutionEnvelope": {
            "ref": ".collab/memory/context/local-execution-envelope.json",
            "digest": digest,
            "portable": False,
            "containsRuntimeLocators": True,
            "authorityEffect": "none",
        },
        "disclosure": {
            "rounds": 2,
            "levels": ["safety_header", "descriptor", "body", "just_in_time_gate"],
            "tokenBudget": 14000,
            "usedTokens": 7200,
            "byteBudget": 72000,
            "usedBytes": 36000,
            "conflictReserveTokens": 2000,
            "usedConflictReserveTokens": 400,
            "sufficiencyDecision": "sufficient",
            "rawTranscriptRefs": [],
        },
        "conflictResolution": {
            "decision": "admit",
            "conflicts": [],
            "unknowns": [],
        },
        "placement": {
            "state": "verified",
            "worktreeMode": "dedicated_task_root",
            "requestedWorktreeRef": "worktree:v1:collab:11111111111111111111111111111111",
            "observedWorktreeRef": "worktree:v1:collab:11111111111111111111111111111111",
            "expectedHead": "1" * 40,
            "actualHead": "1" * 40,
            "instructionBinding": "verified",
            "baseVerifiedBeforeAgentStart": True,
            "receiptRef": ".collab/memory/preflight/placement-receipt.json",
            "receiptDigest": digest,
        },
        "completionDelivery": {
            "state": "verified",
            "capabilityReceiptRef": record["execution"]["lanePlan"][
                "completionCapabilityRef"
            ],
            "capabilityReceiptDigest": digest,
            "failureFingerprint": None,
            "repeatedFailureCount": 0,
            "fallback": "coordinator_only",
            "intentProduction": "once",
            "deliverySemantics": "at_least_once_until_acknowledged",
            "applicationSemantics": "exactly_once_idempotent",
            "idempotencyKeyRef": "completion-intent:v1:task:22222222222222222222222222222222",
            "acknowledgementRequired": True,
            "authorityEffect": "none",
        },
    }
    return record


class IssueExecutionIntakeTest(unittest.TestCase):
    def test_accepts_event_driven_execute_now_record(self):
        self.assertEqual(MODULE.validate(valid_record()), [])

    def test_accepts_v2_progressive_context_and_lifecycle_admission(self):
        self.assertEqual(MODULE.validate(valid_v2_record()), [])

    def test_v2_requires_context_admission(self):
        record = valid_v2_record()
        del record["contextAdmission"]
        errors = MODULE.validate(record)
        self.assertTrue(any("contextAdmission" in error for error in errors))

    def test_v2_rejects_raw_transcript_delivery(self):
        record = valid_v2_record()
        record["contextAdmission"]["executionContext"]["rawTranscriptRefs"] = [
            ".codex/sessions/raw.jsonl"
        ]
        record["contextAdmission"]["disclosure"]["rawTranscriptRefs"] = [
            ".codex/sessions/raw.jsonl"
        ]
        errors = MODULE.validate(record)
        self.assertTrue(any("rawTranscriptRefs" in error for error in errors))

    def test_v2_rejects_projection_and_budget_drift(self):
        record = valid_v2_record()
        context = record["contextAdmission"]["executionContext"]
        context["projectionDigest"] = f"sha256:{'d' * 64}"
        context["usedTokens"] = context["tokenBudget"] + 1
        errors = MODULE.validate(record)
        self.assertTrue(any("Projection digest" in error for error in errors))
        self.assertTrue(any("usedTokens" in error for error in errors))

    def test_v2_rejects_late_or_mismatched_placement(self):
        record = valid_v2_record()
        placement = record["contextAdmission"]["placement"]
        placement["observedWorktreeRef"] = (
            "worktree:v1:collab:33333333333333333333333333333333"
        )
        placement["actualHead"] = "2" * 40
        placement["instructionBinding"] = "unverified"
        placement["baseVerifiedBeforeAgentStart"] = False
        errors = MODULE.validate(record)
        self.assertTrue(any("worktree refs" in error for error in errors))
        self.assertTrue(any("worktree HEAD" in error for error in errors))
        self.assertTrue(any("instruction binding" in error for error in errors))
        self.assertTrue(any("before the agent starts" in error for error in errors))

    def test_v2_rejects_unusable_completion_delivery(self):
        record = valid_v2_record()
        completion = record["contextAdmission"]["completionDelivery"]
        completion["state"] = "failed"
        completion["failureFingerprint"] = "dispatch_capability_invalid"
        completion["repeatedFailureCount"] = 1
        errors = MODULE.validate(record)
        self.assertTrue(any("completion capability" in error for error in errors))
        self.assertTrue(any("failure fingerprint" in error for error in errors))
        self.assertTrue(any("repeated completion" in error for error in errors))

        invalid_delivery = valid_v2_record()
        invalid_delivery["contextAdmission"]["completionDelivery"][
            "deliverySemantics"
        ] = "exactly_once_attempt"
        errors = MODULE.validate(invalid_delivery)
        self.assertTrue(any("deliverySemantics" in error for error in errors))

    def test_v2_rejects_unresolved_material_conflict(self):
        record = valid_v2_record()
        record["contextAdmission"]["executionContext"]["conflictCount"] = 1
        record["contextAdmission"]["conflictResolution"]["decision"] = "recompose"
        record["contextAdmission"]["conflictResolution"]["conflicts"] = [
            {
                "id": "conflict:task-root-topology",
                "kind": "normative_conflict",
                "material": True,
                "disposition": "recompose",
                "ownerRef": "owner:worktree-governance",
                "evidenceRefs": ["evidence:task-root-policy-drift"],
            }
        ]
        errors = MODULE.validate(record)
        self.assertTrue(any("decision=admit" in error for error in errors))
        self.assertTrue(any("unresolved material conflict" in error for error in errors))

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

    def test_execute_now_accepts_disjoint_writer_preflight(self):
        record = valid_record()
        record["preflight"]["decision"] = "allow_disjoint_writer"
        self.assertEqual([], MODULE.validate(record))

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
