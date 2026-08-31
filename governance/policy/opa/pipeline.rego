package collab.cicd

required_evidence_ids := object.get(object.get(input, "contract", {}), "requiredEvidenceIds", [])
task_evidence := object.get(object.get(input, "evidence", {}), "tasks", {})
expected_evidence_ids := object.get(expected_evidence_ids_by_profile, input.contract.profileId, set())

supported_profile_id("pr")
supported_profile_id("promotion")
supported_profile_id("local")

profile_decision("pr", "merge_admission")
profile_decision("promotion", "promotion_admission")
profile_decision("local", "verification")

profile_execution_mode("pr", "affected")
profile_execution_mode("promotion", "full")
profile_execution_mode("local", "full")

expected_evidence_ids_by_profile := {
	"pr": {
		"ci-definition",
		"branch-flow",
		"quality",
		"fitness",
		"typecheck",
		"build",
		"test",
		"coverage",
		"governance",
	},
	"promotion": {
		"ci-definition",
		"branch-flow",
		"quality",
		"fitness",
		"typecheck",
		"typecheck-references",
		"build",
		"test",
		"coverage",
		"governance",
	},
	"local": {
		"ci-definition",
		"quality",
		"fitness",
		"typecheck",
		"typecheck-references",
		"build",
		"test",
		"coverage",
		"governance",
	},
}

evidence_fresh(evidence) if {
	is_string(evidence.freshness.observedAt)
	is_string(evidence.freshness.validUntil)
	evidence.freshness.observedAt <= input.decision.evaluatedAt
	input.decision.evaluatedAt <= evidence.freshness.validUntil
}

same_subject(evidence) if {
	evidence.subject.gitSha == input.subject.gitSha
	evidence.subject.repository == input.subject.repository
	evidence.subject.branch == input.subject.branch
}

external_evidence_valid(evidence, id) if {
	is_object(evidence)
	evidence.schemaVersion == "collab-ci-external-evidence/v1"
	evidence.id == id
	evidence.result.status == "passed"
	regex.match("^[a-f0-9]{64}$", evidence.contract.revisionDigest)
	regex.match("^[a-f0-9]{64}$", evidence.input.digest)
	same_subject(evidence)
	evidence_fresh(evidence)
}

repository_evidence_valid(evidence, id) if {
	is_object(evidence)
	evidence.schemaVersion == "collab-ci-external-evidence/v1"
	evidence.id == id
	evidence.result.status == "passed"
	regex.match("^[a-f0-9]{64}$", evidence.contract.revisionDigest)
	regex.match("^[a-f0-9]{64}$", evidence.input.digest)
	evidence.subject.repository == input.subject.repository
	evidence.subject.branch == input.subject.branch
	evidence_fresh(evidence)
}

external_evidence_payload(evidence) := payload if {
	is_object(evidence)
	result := object.get(evidence, "result", {})
	is_object(result)
	payload := object.get(result, "payload", {})
	is_object(payload)
} else := {}

denial contains message if {
	object.get(input, "schemaVersion", "") != "collab-ci-admission-input/v2"
	message := "admission input schema version is unsupported"
}

denial contains message if {
	not is_object(input.subject)
	message := "admission subject must be an object"
}

denial contains message if {
	not regex.match("^[a-f0-9]{6,64}$", object.get(input.subject, "gitSha", ""))
	message := "admission subject git SHA is missing or malformed"
}

denial contains message if {
	not is_object(input.contract)
	message := "pipeline contract must be an object"
}

denial contains message if {
	input.contract.schemaVersion != "collab-ci-pipeline/v1"
	message := "pipeline contract schema version is unsupported"
}

denial contains message if {
	input.contract.pipelineId != "ci-governance-policy"
	message := "pipeline id does not match the governed pipeline"
}

denial contains message if {
	not regex.match("^[a-f0-9]{64}$", object.get(input.contract, "revisionDigest", ""))
	message := "pipeline contract revision digest is missing or malformed"
}

denial contains message if {
	not supported_profile_id(input.contract.profileId)
	message := "pipeline profile is unsupported"
}

denial contains message if {
	supported_profile_id(input.contract.profileId)
	not profile_decision(input.contract.profileId, input.decision.kind)
	message := "pipeline profile and admission decision kind do not match"
}

denial contains message if {
	supported_profile_id(input.contract.profileId)
	not profile_execution_mode(input.contract.profileId, input.contract.declaredExecutionMode)
	message := "pipeline profile and declared execution mode do not match"
}

denial contains message if {
	not is_array(required_evidence_ids)
	message := "required evidence ids must be an array"
}

denial contains message if {
	not is_object(task_evidence)
	message := "task evidence must be an object"
}

denial contains message if {
	some task_id in expected_evidence_ids
	not task_id in required_evidence_ids
	message := sprintf("profile required evidence id is missing: %s", [task_id])
}

denial contains message if {
	some task_id in required_evidence_ids
	not task_id in expected_evidence_ids
	message := sprintf("profile declared an unexpected required evidence id: %s", [task_id])
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, null)
	not is_object(evidence)
	message := sprintf("required task %s evidence is missing or malformed", [task_id])
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, {})
	is_object(evidence)
	object.get(evidence, "schemaVersion", "") != "collab-ci-task-evidence/v2"
	message := sprintf("required task %s evidence schema is unsupported", [task_id])
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, {})
	is_object(evidence)
	object.get(object.get(evidence, "result", {}), "status", "missing") != "passed"
	message := sprintf("required task %s did not pass", [task_id])
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, {})
	is_object(evidence)
	not same_subject(evidence)
	message := sprintf("required task %s belongs to another subject", [task_id])
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, {})
	is_object(evidence)
	object.get(object.get(evidence, "producer", {}), "id", "") != "collab-ci-task-runner"
	message := sprintf("required task %s has an unexpected producer", [task_id])
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, {})
	is_object(evidence)
	contract := object.get(evidence, "contract", {})
	not task_contract_matches(contract, task_id)
	message := sprintf("required task %s contract does not match this admission", [task_id])
}

task_contract_matches(contract, task_id) if {
	contract.pipelineId == input.contract.pipelineId
	contract.pipelineRunId == input.contract.pipelineRunId
	contract.profileId == input.contract.profileId
	contract.decisionKind == input.decision.kind
	contract.taskId == task_id
	contract.required == true
	regex.match("^[a-f0-9]{64}$", contract.revisionDigest)
	contract.profileRequirements.openSsfEvidenceMaxAgeSeconds == input.contract.openSsfEvidenceMaxAgeSeconds
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, {})
	is_object(evidence)
	task_input := object.get(evidence, "input", {})
	not task_input_valid(task_id, task_input)
	message := sprintf("required task %s execution input is invalid", [task_id])
}

task_input_valid(_, task_input) if {
	regex.match("^[a-f0-9]{64}$", task_input.digest)
	task_input.declaredExecutionMode == input.contract.declaredExecutionMode
	input.contract.declaredExecutionMode == "full"
	task_input.resolvedExecutionMode == "full"
}

task_input_valid(task_id, task_input) if {
	regex.match("^[a-f0-9]{64}$", task_input.digest)
	task_input.declaredExecutionMode == input.contract.declaredExecutionMode
	input.contract.declaredExecutionMode == "full"
	task_input.resolvedExecutionMode == "affected"
	global_impact_preservation_allowed(task_id, task_input)
}

task_input_valid(_, task_input) if {
	regex.match("^[a-f0-9]{64}$", task_input.digest)
	task_input.declaredExecutionMode == input.contract.declaredExecutionMode
	input.contract.declaredExecutionMode == "affected"
	task_input.resolvedExecutionMode in {"affected", "full"}
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, {})
	is_object(evidence)
	task_input := object.get(evidence, "input", null)
	is_object(task_input)
	affected_context := object.get(task_input, "affectedContext", null)
	is_object(affected_context)
	impact := object.get(affected_context, "impact", null)
	is_object(impact)
	object.get(impact, "classification", "") == "global"
	not global_impact_preservation_allowed(task_id, task_input)
	evidence.input.resolvedExecutionMode != "full"
	message := sprintf("required task %s did not escalate global impact to full verification", [task_id])
}

global_impact_preservation_allowed(task_id, task_input) if {
	task_id == "coverage"
	command := object.get(task_input, "command", [])
	is_array(command)
	"--preserve-global-impact" in command
}

denial contains message if {
	some task_id in required_evidence_ids
	evidence := object.get(task_evidence, task_id, {})
	is_object(evidence)
	not evidence_fresh(evidence)
	message := sprintf("required task %s evidence is stale or future-dated", [task_id])
}

denial contains "governance evidence is missing, failed, stale, or belongs to another subject" if {
	governance := object.get(object.get(input, "evidence", {}), "governance", null)
	not external_evidence_valid(governance, "governance")
}

denial contains "governance constraints were not allowed" if {
	governance := object.get(object.get(input, "evidence", {}), "governance", {})
	is_object(governance)
	object.get(external_evidence_payload(governance), "allowGovernanceConstraints", false) != true
}

denial contains "CI/CD governance policy was not allowed" if {
	governance := object.get(object.get(input, "evidence", {}), "governance", {})
	is_object(governance)
	object.get(external_evidence_payload(governance), "cicdAllow", false) != true
}

denial contains "dependency governance policy was not allowed" if {
	governance := object.get(object.get(input, "evidence", {}), "governance", {})
	is_object(governance)
	object.get(external_evidence_payload(governance), "dependencyCruiserAllow", false) != true
}

denial contains "promotion OpenSSF evidence is missing, failed, stale, or belongs to another repository subject" if {
	input.decision.kind == "promotion_admission"
	openssf := object.get(object.get(input, "evidence", {}), "openSsf", null)
	not repository_evidence_valid(openssf, "openssf-posture")
}

denial contains "promotion OpenSSF evidence was not collected by Scorecard" if {
	input.decision.kind == "promotion_admission"
	openssf := object.get(object.get(input, "evidence", {}), "openSsf", {})
	is_object(openssf)
	object.get(external_evidence_payload(openssf), "status", "") != "executed"
}

denial contains "promotion OpenSSF freshness policy is missing" if {
	input.decision.kind == "promotion_admission"
	not input.contract.openSsfEvidenceMaxAgeSeconds > 0
}

default admission_allow := false

admission_allow if {
	count(required_evidence_ids) > 0
	count(denial) == 0
}

admission_decision(kind) := {
	"allow": admission_allow,
	"denials": sort([message | denial[message]]),
	"profileId": object.get(input.contract, "profileId", null),
	"decisionKind": kind,
	"subject": object.get(input, "subject", null),
	"requiredEvidenceCount": count(required_evidence_ids),
	"evaluatedEvidenceCount": count(object.keys(task_evidence)),
} if {
	input.decision.kind == kind
}

merge_admission := admission_decision("merge_admission")
promotion_admission := admission_decision("promotion_admission")
verification_decision := admission_decision("verification")
