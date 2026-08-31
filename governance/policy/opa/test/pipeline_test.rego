package collab.cicd

digest := "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
subject := {"gitSha": "abc123", "repository": "owner/repo", "branch": "feature"}
evaluated_at := "2026-08-27T01:00:00.000Z"

pr_ids := [
	"ci-definition",
	"branch-flow",
	"quality",
	"fitness",
	"typecheck",
	"build",
	"test",
	"coverage",
	"governance",
]

promotion_ids := array.concat(pr_ids, ["typecheck-references"])

valid_task(task_id, profile, kind, declared_mode, max_age) := {
	"schemaVersion": "collab-ci-task-evidence/v2",
	"subject": subject,
	"producer": {"id": "collab-ci-task-runner", "version": "2.0.0"},
	"contract": {
		"pipelineId": "ci-governance-policy",
		"pipelineSchemaVersion": "collab-ci-pipeline/v1",
		"pipelineRunId": "42",
		"profileId": profile,
		"decisionKind": kind,
		"taskId": task_id,
		"required": true,
		"revisionDigest": digest,
		"profileRequirements": {"openSsfEvidenceMaxAgeSeconds": max_age},
	},
	"input": {
		"digest": digest,
		"command": ["node", "check.mjs"],
		"declaredExecutionMode": declared_mode,
		"resolvedExecutionMode": declared_mode,
		"affectedContext": null,
	},
	"result": {"status": "passed", "exitCode": 0, "error": null, "signal": null},
	"freshness": {
		"observedAt": "2026-08-27T00:00:00.000Z",
		"validUntil": "2026-08-28T00:00:00.000Z",
	},
	"limitations": [],
	"timing": {
		"startedAt": "2026-08-27T00:00:00.000Z",
		"finishedAt": "2026-08-27T00:01:00.000Z",
		"durationMs": 60000,
	},
}

tasks_for(ids, profile, kind, mode, max_age) := {task_id: valid_task(task_id, profile, kind, mode, max_age) |
	some task_id in ids
}

external_evidence(id, payload) := {
	"schemaVersion": "collab-ci-external-evidence/v1",
	"id": id,
	"subject": subject,
	"producer": {"id": sprintf("producer/%s", [id]), "version": "1.0.0"},
	"contract": {"revisionDigest": digest},
	"input": {"digest": digest},
	"result": {"status": "passed", "payload": payload},
	"freshness": {
		"observedAt": "2026-08-27T00:00:00.000Z",
		"validUntil": "2026-08-28T00:00:00.000Z",
	},
	"limitations": [],
}

governance_evidence := external_evidence("governance", {
	"allowGovernanceConstraints": true,
	"cicdAllow": true,
	"dependencyCruiserAllow": true,
})

openssf_evidence := external_evidence("openssf-posture", {
	"status": "executed",
	"score": 8.5,
})

valid_pr_input := {
	"schemaVersion": "collab-ci-admission-input/v2",
	"subject": subject,
	"decision": {
		"kind": "merge_admission",
		"policyPath": "data.collab.cicd.merge_admission",
		"evaluatedAt": evaluated_at,
	},
	"contract": {
		"schemaVersion": "collab-ci-pipeline/v1",
		"revisionDigest": digest,
		"pipelineId": "ci-governance-policy",
		"requiredEvidenceIds": pr_ids,
		"pipelineRunId": "42",
		"profileId": "pr",
		"declaredExecutionMode": "affected",
		"openSsfEvidenceMaxAgeSeconds": null,
	},
	"evidence": {
		"tasks": tasks_for(pr_ids, "pr", "merge_admission", "affected", null),
		"governance": governance_evidence,
		"openSsf": null,
	},
}

valid_promotion_input := {
	"schemaVersion": "collab-ci-admission-input/v2",
	"subject": subject,
	"decision": {
		"kind": "promotion_admission",
		"policyPath": "data.collab.cicd.promotion_admission",
		"evaluatedAt": evaluated_at,
	},
	"contract": {
		"schemaVersion": "collab-ci-pipeline/v1",
		"revisionDigest": digest,
		"pipelineId": "ci-governance-policy",
		"requiredEvidenceIds": promotion_ids,
		"pipelineRunId": "42",
		"profileId": "promotion",
		"declaredExecutionMode": "full",
		"openSsfEvidenceMaxAgeSeconds": 604800,
	},
	"evidence": {
		"tasks": tasks_for(
			promotion_ids,
			"promotion",
			"promotion_admission",
			"full",
			604800,
		),
		"governance": governance_evidence,
		"openSsf": openssf_evidence,
	},
}

test_merge_admission_allows_complete_subject_bound_evidence if {
	decision := merge_admission with input as valid_pr_input
	decision.allow
	count(decision.denials) == 0
}

test_null_affected_context_is_not_global_impact if {
	original := valid_pr_input.evidence.tasks.build
	original.input.affectedContext == null
	decision := merge_admission with input as valid_pr_input
	decision.allow
	not "required task build did not escalate global impact to full verification" in decision.denials
}

test_promotion_admission_allows_complete_fresh_evidence if {
	decision := promotion_admission with input as valid_promotion_input
	decision.allow
	count(decision.denials) == 0
}

test_promotion_allows_changed_package_coverage_under_full_profile if {
	original := valid_promotion_input.evidence.tasks.coverage
	affected_input := object.union(original.input, {
		"command": [
			"node",
			"config/cicd/scripts/core/run-verification.mjs",
			"coverage",
			"--affected",
			"--preserve-global-impact",
		],
		"resolvedExecutionMode": "affected",
		"affectedContext": {"impact": {"classification": "global"}},
	})
	affected := object.union(original, {"input": affected_input})
	tasks := object.union(valid_promotion_input.evidence.tasks, {"coverage": affected})
	evidence := object.union(valid_promotion_input.evidence, {"tasks": tasks})
	candidate := object.union(valid_promotion_input, {"evidence": evidence})
	decision := promotion_admission with input as candidate
	decision.allow
	count(decision.denials) == 0
}

test_promotion_allows_fresh_repository_posture_from_an_earlier_commit if {
	snapshot := object.union(openssf_evidence, {
		"subject": object.union(subject, {"gitSha": "def456"}),
	})
	evidence := object.union(valid_promotion_input.evidence, {"openSsf": snapshot})
	candidate := object.union(valid_promotion_input, {"evidence": evidence})
	decision := promotion_admission with input as candidate
	decision.allow
}

test_denies_failed_task if {
	original := valid_pr_input.evidence.tasks.coverage
	failed := object.union(original, {
		"result": object.union(original.result, {"status": "failed", "exitCode": 1}),
	})
	tasks := object.union(valid_pr_input.evidence.tasks, {"coverage": failed})
	evidence := object.union(valid_pr_input.evidence, {"tasks": tasks})
	candidate := object.union(valid_pr_input, {"evidence": evidence})
	decision := merge_admission with input as candidate
	not decision.allow
	"required task coverage did not pass" in decision.denials
}

test_denies_task_from_another_subject if {
	original := valid_pr_input.evidence.tasks.test
	stale := object.union(original, {
		"subject": object.union(subject, {"gitSha": "def456"}),
	})
	tasks := object.union(valid_pr_input.evidence.tasks, {"test": stale})
	evidence := object.union(valid_pr_input.evidence, {"tasks": tasks})
	candidate := object.union(valid_pr_input, {"evidence": evidence})
	decision := merge_admission with input as candidate
	not decision.allow
	"required task test belongs to another subject" in decision.denials
}

test_denies_stale_task_evidence if {
	original := valid_pr_input.evidence.tasks.typecheck
	stale := object.union(original, {
		"freshness": object.union(original.freshness, {
			"validUntil": "2026-08-27T00:30:00.000Z",
		}),
	})
	tasks := object.union(valid_pr_input.evidence.tasks, {"typecheck": stale})
	evidence := object.union(valid_pr_input.evidence, {"tasks": tasks})
	candidate := object.union(valid_pr_input, {"evidence": evidence})
	decision := merge_admission with input as candidate
	not decision.allow
	"required task typecheck evidence is stale or future-dated" in decision.denials
}

test_denies_global_impact_that_did_not_escalate_to_full if {
	original := valid_pr_input.evidence.tasks.build
	affected_input := object.union(original.input, {
		"affectedContext": {"impact": {"classification": "global"}},
	})
	affected := object.union(original, {"input": affected_input})
	tasks := object.union(valid_pr_input.evidence.tasks, {"build": affected})
	evidence := object.union(valid_pr_input.evidence, {"tasks": tasks})
	candidate := object.union(valid_pr_input, {"evidence": evidence})
	decision := merge_admission with input as candidate
	not decision.allow
	"required task build did not escalate global impact to full verification" in decision.denials
}

test_allows_changed_package_coverage_for_global_impact if {
	original := valid_pr_input.evidence.tasks.coverage
	affected_input := object.union(original.input, {
		"command": [
			"node",
			"config/cicd/scripts/core/run-verification.mjs",
			"coverage",
			"--affected",
			"--preserve-global-impact",
		],
		"affectedContext": {"impact": {"classification": "global"}},
	})
	affected := object.union(original, {"input": affected_input})
	tasks := object.union(valid_pr_input.evidence.tasks, {"coverage": affected})
	evidence := object.union(valid_pr_input.evidence, {"tasks": tasks})
	candidate := object.union(valid_pr_input, {"evidence": evidence})
	decision := merge_admission with input as candidate
	decision.allow
	count(decision.denials) == 0
}

test_denies_missing_branch_flow_observation if {
	tasks := object.union(valid_pr_input.evidence.tasks, {"branch-flow": null})
	evidence := object.union(valid_pr_input.evidence, {"tasks": tasks})
	candidate := object.union(valid_pr_input, {"evidence": evidence})
	decision := merge_admission with input as candidate
	not decision.allow
	"required task branch-flow evidence is missing or malformed" in decision.denials
}

test_denies_governance_rejection if {
	payload := object.union(governance_evidence.result.payload, {"cicdAllow": false})
	result := object.union(governance_evidence.result, {"payload": payload})
	rejected := object.union(governance_evidence, {"result": result})
	evidence := object.union(valid_pr_input.evidence, {"governance": rejected})
	candidate := object.union(valid_pr_input, {"evidence": evidence})
	decision := merge_admission with input as candidate
	not decision.allow
	"CI/CD governance policy was not allowed" in decision.denials
}

test_denies_null_governance_payload_without_evaluation_error if {
	result := object.union(governance_evidence.result, {"payload": null})
	malformed := object.union(governance_evidence, {"result": result})
	evidence := object.union(valid_pr_input.evidence, {"governance": malformed})
	candidate := object.union(valid_pr_input, {"evidence": evidence})
	decision := merge_admission with input as candidate
	not decision.allow
	"governance constraints were not allowed" in decision.denials
	"CI/CD governance policy was not allowed" in decision.denials
	"dependency governance policy was not allowed" in decision.denials
}

test_denies_stale_openssf_promotion_evidence if {
	freshness := object.union(openssf_evidence.freshness, {
		"validUntil": "2026-08-27T00:30:00.000Z",
	})
	stale := object.union(openssf_evidence, {"freshness": freshness})
	evidence := object.union(valid_promotion_input.evidence, {"openSsf": stale})
	candidate := object.union(valid_promotion_input, {"evidence": evidence})
	decision := promotion_admission with input as candidate
	not decision.allow
	"promotion OpenSSF evidence is missing, failed, stale, or belongs to another repository subject" in decision.denials
}

test_denies_null_openssf_payload_without_evaluation_error if {
	result := object.union(openssf_evidence.result, {"payload": null})
	malformed := object.union(openssf_evidence, {"result": result})
	evidence := object.union(valid_promotion_input.evidence, {"openSsf": malformed})
	candidate := object.union(valid_promotion_input, {"evidence": evidence})
	decision := promotion_admission with input as candidate
	not decision.allow
	"promotion OpenSSF evidence was not collected by Scorecard" in decision.denials
}
