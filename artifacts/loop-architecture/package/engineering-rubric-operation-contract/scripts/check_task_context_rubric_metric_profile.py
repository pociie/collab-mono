#!/usr/bin/env python3
"""Deterministic report-only checker for task-context-rubric-metric-profile/v1."""

import argparse
import copy
import datetime as dt
import hashlib
import json
import re
import sys
from pathlib import Path


PACKAGE = Path(__file__).resolve().parent.parent
REPOSITORY_ROOT = PACKAGE.parents[3]
DEFAULT_POLICY = PACKAGE / "vocabularies" / "task-context-rubric-metric-policy.json"
DEFAULT_EOM = REPOSITORY_ROOT / "docs" / "architecture" / "engineering-operating-model.md"
EXPECTED_POLICY_REF = (
    "artifacts/loop-architecture/package/engineering-rubric-operation-contract/"
    "vocabularies/task-context-rubric-metric-policy.json"
)
EXPECTED_EOM_REF = "docs/architecture/engineering-operating-model.md"
TOP_LEVEL_KEYS = {
    "kind", "schemaVersion", "profileId", "revision", "status", "authorityEffect",
    "bindings", "scope", "contextSignals", "goalCategoryComparisons",
    "metricDefinitions", "observations", "preference", "decision", "lifecycle",
    "privacy", "integrity",
}
SECTION_KEYS = {
    "bindings": {"policyRef", "policyDigest", "eomRef", "eomDigest", "rubricOperationRef"},
    "scope": {
        "taskRef", "objectiveRef", "subjectRef", "consumerRef", "triggerStage", "risk",
        "decisionUncertainty", "informationAcquisitionAvailable", "repeatedInteraction",
        "consentedAdaptiveLearning", "loggedPropensityEvidence", "createdAt", "expiresAt",
        "retention",
    },
    "preference": {
        "mode", "sourceSignalIds", "pairwise", "purposeBound", "correctable",
        "withdrawable", "correctionRef", "expiresAt",
    },
    "decision": {
        "algorithmRef", "candidateRefs", "protectedEligibility", "mechanism",
        "comparisonStatus", "relations", "disposition", "reasonRefs",
    },
    "lifecycle": {"state", "createdAt", "expiresAt", "invalidationRefs", "discardEvidenceRef"},
    "privacy": {
        "rawInteractionStored", "directIdentityStored", "privateReasoningStored",
        "credentialsStored", "runtimeHandlesStored", "highCardinalityMetricLabelsStored",
        "contentMinimized",
    },
    "integrity": {"algorithm", "digest"},
}
ARRAY_KEYS = {
    "contextSignals": {
        "signalId", "dimension", "sourceClass", "sourceRef", "sourceDigest", "freshness",
        "confidence", "contentStored",
    },
    "goalCategoryComparisons": {
        "category", "goalIds", "applicability", "eligibility", "metricIds",
        "strengthenedGoalIds", "atRiskGoalIds", "limitationRefs",
    },
    "metricDefinitions": {
        "metricId", "metricRole", "goalIds", "questionRef", "sourceSignalIds",
        "measurementScale", "direction", "populationRef", "windowRef", "thresholdRef",
        "missingDisposition", "allowedUses", "privacyClass", "expiresAt", "invalidationRefs",
    },
    "observations": {"metricId", "status", "value", "observedAt", "evidenceRefs", "limitationRefs"},
    "pairwise": {"leftRef", "rightRef", "relation", "sourceSignalIds"},
    "relations": {"leftRef", "rightRef", "relation", "evidenceRefs"},
}
SENSITIVE_KEYS = {
    "rawprompt", "promptbody", "messages", "transcript", "privatereasoning",
    "chainofthought", "secret", "credential", "accesstoken", "runtimehandle",
    "terminalhandle", "directidentity",
}
SCALAR_KEYS = {"score", "totalscore", "weightedscore", "weight", "weights", "average", "rating"}
ABSOLUTE_PATTERNS = (
    re.compile(r"^/Users/"), re.compile(r"^/home/"), re.compile(r"^[A-Za-z]:\\\\"),
    re.compile(r"^file://"),
)
ACTIVITY_METRIC_PATTERN = re.compile(
    r"(productivity|commit_count|task_count|token_count|terminal_count|worktree_count|agent_count)",
    re.IGNORECASE,
)


def load_json(path):
    with Path(path).open("r", encoding="utf-8") as handle:
        return json.load(handle)


def canonical_bytes(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def digest_value(value):
    candidate = copy.deepcopy(value)
    if isinstance(candidate, dict) and isinstance(candidate.get("integrity"), dict):
        candidate["integrity"].pop("digest", None)
    return "sha256:" + hashlib.sha256(canonical_bytes(candidate)).hexdigest()


def file_digest(path):
    return "sha256:" + hashlib.sha256(Path(path).read_bytes()).hexdigest()


def finding(code, message, field=None):
    result = {"code": code, "message": message}
    if field:
        result["field"] = field
    return result


def duplicates(values):
    seen = set()
    repeated = set()
    for value in values:
        if value in seen:
            repeated.add(value)
        seen.add(value)
    return sorted(repeated)


def parse_time(value):
    try:
        return dt.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None


def walk_tracked(value, findings, key=""):
    if isinstance(value, dict):
        for child_key, child_value in value.items():
            normalized = re.sub(r"[^A-Za-z0-9]", "", child_key).lower()
            if normalized in SENSITIVE_KEYS:
                findings.append(finding("sensitive_field", "prohibited sensitive field", child_key))
            if normalized in SCALAR_KEYS:
                findings.append(finding("scalar_aggregation", "scalar or weighted aggregation is prohibited", child_key))
            walk_tracked(child_value, findings, child_key)
    elif isinstance(value, list):
        for item in value:
            walk_tracked(item, findings, key)
    elif isinstance(value, str) and any(pattern.search(value) for pattern in ABSOLUTE_PATTERNS):
        findings.append(finding("absolute_local_locator", "absolute local locator is prohibited", key))


def closed_shape(value, expected, label, findings):
    if not isinstance(value, dict):
        findings.append(finding("shape_type", "%s must be an object" % label, label))
        return False
    missing = sorted(expected - set(value))
    extra = sorted(set(value) - expected)
    if missing or extra:
        findings.append(finding("closed_shape", "%s missing=%s extra=%s" % (label, missing, extra), label))
        return False
    return True


def validate_shape(record, findings):
    valid = closed_shape(record, TOP_LEVEL_KEYS, "profile", findings)
    for section, keys in SECTION_KEYS.items():
        valid = closed_shape(record.get(section), keys, section, findings) and valid
    for section, keys in ARRAY_KEYS.items():
        if section in {"pairwise", "relations"}:
            values = record.get("preference" if section == "pairwise" else "decision", {}).get(section, [])
        else:
            values = record.get(section)
        if not isinstance(values, list):
            findings.append(finding("shape_type", "%s must be an array" % section, section))
            valid = False
            continue
        for index, value in enumerate(values):
            valid = closed_shape(value, keys, "%s[%s]" % (section, index), findings) and valid
    return valid


def eom_goal_ids(eom_path):
    text = Path(eom_path).read_text(encoding="utf-8")
    return set(re.findall(r"\| `([A-Z]{3}-\d{2})` \|", text))


def derive_protected_eligibility(categories):
    states = {item.get("eligibility") for item in categories}
    if "fail" in states:
        return "ineligible"
    if "require_context" in states or any(item.get("applicability") == "unknown" for item in categories):
        return "require_context"
    return "eligible"


def derive_mechanism(record):
    decision = record.get("decision", {})
    scope = record.get("scope", {})
    preference = record.get("preference", {})
    if decision.get("protectedEligibility") != "eligible":
        return "none"
    if len(decision.get("candidateRefs", [])) == 1:
        return "deterministic_rule"
    if preference.get("mode") == "adaptive_shadow":
        if scope.get("repeatedInteraction") and scope.get("consentedAdaptiveLearning") and scope.get("loggedPropensityEvidence"):
            return "contextual_bandit_shadow"
        return "none"
    if scope.get("decisionUncertainty") == "high" and scope.get("informationAcquisitionAvailable"):
        return "value_of_information"
    if preference.get("mode") in {"explicit_pairwise", "robust_ordinal"}:
        return "robust_ordinal_regression"
    if preference.get("mode") == "interval_importance":
        return "smaa_shadow"
    return "pareto_frontier"


def validate_identity(record, policy, eom_path, findings):
    if record.get("kind") != "task-context-rubric-metric-profile/v1" or record.get("schemaVersion") != 1:
        findings.append(finding("profile_identity", "profile identity is invalid"))
    if record.get("status") != "report_only" or record.get("authorityEffect") != "none":
        findings.append(finding("authority_boundary", "profile must remain report-only with no authority effect"))
    if policy.get("kind") != "task-context-rubric-metric-policy/v1" or policy.get("status") != "report_only":
        findings.append(finding("policy_identity", "policy identity is invalid"))
    if policy.get("integrity", {}).get("digest") != digest_value(policy):
        findings.append(finding("policy_digest", "policy integrity digest is stale"))
    bindings = record.get("bindings", {})
    if bindings.get("policyRef") != EXPECTED_POLICY_REF or bindings.get("policyDigest") != digest_value(policy):
        findings.append(finding("policy_binding", "profile policy binding is stale or incorrect"))
    if bindings.get("eomRef") != EXPECTED_EOM_REF or bindings.get("eomDigest") != file_digest(eom_path):
        findings.append(finding("eom_binding", "profile EOM binding is stale or incorrect"))
    if record.get("integrity", {}).get("digest") != digest_value(record):
        findings.append(finding("profile_digest", "profile integrity digest is stale"))


def validate_lifetime(record, policy, findings):
    scope = record.get("scope", {})
    lifecycle = record.get("lifecycle", {})
    created = parse_time(scope.get("createdAt"))
    expires = parse_time(scope.get("expiresAt"))
    life_created = parse_time(lifecycle.get("createdAt"))
    life_expires = parse_time(lifecycle.get("expiresAt"))
    maximum = policy.get("lifetime", {}).get("maximumProfileHours", 0)
    if not created or not expires or expires <= created or (expires - created).total_seconds() > maximum * 3600:
        findings.append(finding("profile_ttl", "profile lifetime is invalid or exceeds policy"))
    if created != life_created or expires != life_expires:
        findings.append(finding("lifecycle_scope_time", "scope and lifecycle times must match"))
    required_invalidations = set(policy.get("lifetime", {}).get("requiredInvalidations", []))
    if not required_invalidations.issubset(set(lifecycle.get("invalidationRefs", []))):
        findings.append(finding("invalidation_set", "required invalidation triggers are missing"))
    if scope.get("retention") != policy.get("lifetime", {}).get("retention"):
        findings.append(finding("retention_policy", "profile retention does not match policy"))
    preference_expiry = parse_time(record.get("preference", {}).get("expiresAt"))
    max_preference = policy.get("lifetime", {}).get("maximumPreferenceHours", 0)
    if not preference_expiry or not created or preference_expiry > expires or (preference_expiry - created).total_seconds() > max_preference * 3600:
        findings.append(finding("preference_ttl", "preference lifetime is invalid or exceeds policy"))


def validate_signals(record, policy, findings):
    signals = record.get("contextSignals", [])
    ids = [item.get("signalId") for item in signals]
    if duplicates(ids):
        findings.append(finding("duplicate_signal", "context signal IDs must be unique"))
    allowed_dimensions = set(policy.get("contextSignals", {}).get("dimensions", []))
    allowed_classes = set(policy.get("contextSignals", {}).get("sourceClasses", []))
    for signal in signals:
        if signal.get("dimension") not in allowed_dimensions or signal.get("sourceClass") not in allowed_classes:
            findings.append(finding("signal_vocabulary", "context signal is outside policy vocabulary"))
        if signal.get("contentStored") is not False:
            findings.append(finding("signal_content", "raw context signal content cannot be stored"))
        if signal.get("sourceClass") in {"unavailable", "conflicting"} and signal.get("freshness") != "unknown":
            findings.append(finding("signal_unknown", "unavailable/conflicting signal must preserve unknown freshness"))


def validate_goals_and_metrics(record, policy, eom_path, findings):
    categories = record.get("goalCategoryComparisons", [])
    expected_order = policy.get("goalCategories", {}).get("order", [])
    actual_order = [item.get("category") for item in categories]
    if actual_order != expected_order:
        findings.append(finding("category_set", "goal categories must occur exactly once in policy order"))
    goals = eom_goal_ids(eom_path)
    prefixes = policy.get("goalCategories", {}).get("prefixes", {})
    protected = set(policy.get("goalCategories", {}).get("protectedGoalIds", []))
    metric_policy = policy.get("metrics", {})
    allowed_roles = set(metric_policy.get("roles", []))
    allowed_scales = set(metric_policy.get("scales", []))
    allowed_directions = set(metric_policy.get("directions", []))
    allowed_uses = set(metric_policy.get("allowedUses", []))
    allowed_missing = set(metric_policy.get("missingDispositions", []))
    allowed_privacy = set(metric_policy.get("privacyClasses", []))
    signal_ids = {item.get("signalId") for item in record.get("contextSignals", [])}
    definitions = record.get("metricDefinitions", [])
    metric_ids = [item.get("metricId") for item in definitions]
    if duplicates(metric_ids):
        findings.append(finding("duplicate_metric", "metric IDs must be unique"))
    metric_set = set(metric_ids)
    linked_metrics = set()
    selected_goal_ids = set()
    for category in categories:
        prefix = prefixes.get(category.get("category"), "")
        category_goals = set(category.get("goalIds", []))
        selected_goal_ids.update(category_goals)
        if any(goal not in goals or not goal.startswith(prefix) for goal in category_goals):
            findings.append(finding("category_goal", "category contains an unknown or mismatched EOM goal"))
        if category.get("applicability") not in {"material", "supporting", "not_applicable", "unknown"} or category.get("eligibility") not in {"pass", "fail", "require_context", "not_applicable"}:
            findings.append(finding("category_vocabulary", "category applicability or eligibility is invalid"))
        material = category.get("applicability") in {"material", "supporting"}
        category_protected = {goal for goal in protected if goal.startswith(prefix)}
        if material and not category_protected.issubset(category_goals):
            findings.append(finding("protected_goal_coverage", "material category omits a protected EOM goal"))
        if not set(category.get("metricIds", [])).issubset(metric_set):
            findings.append(finding("category_metric", "category references an unknown metric"))
        linked_metrics.update(category.get("metricIds", []))
        if not set(category.get("strengthenedGoalIds", [])).issubset(category_goals) or not set(category.get("atRiskGoalIds", [])).issubset(category_goals):
            findings.append(finding("category_projection", "strengthened/at-risk goals must belong to the category projection"))
    if linked_metrics != metric_set:
        findings.append(finding("metric_category_closure", "every metric must be linked from at least one category"))

    profile_expiry = parse_time(record.get("scope", {}).get("expiresAt"))
    metric_by_id = {item.get("metricId"): item for item in definitions}
    for metric in definitions:
        goal_ids = set(metric.get("goalIds", []))
        if not goal_ids or not goal_ids.issubset(goals) or not goal_ids.issubset(selected_goal_ids):
            findings.append(finding("metric_goal", "metric goals must resolve to selected EOM goals"))
        if not set(metric.get("sourceSignalIds", [])).issubset(signal_ids):
            findings.append(finding("metric_signal", "metric references an unknown context signal"))
        if metric.get("metricRole") not in allowed_roles or metric.get("measurementScale") not in allowed_scales or metric.get("direction") not in allowed_directions:
            findings.append(finding("metric_vocabulary", "metric role, scale, or direction is outside policy"))
        if not set(metric.get("allowedUses", [])).issubset(allowed_uses) or metric.get("missingDisposition") not in allowed_missing or metric.get("privacyClass") not in allowed_privacy:
            findings.append(finding("metric_policy", "metric use, missing disposition, or privacy class is outside policy"))
        expiry = parse_time(metric.get("expiresAt"))
        if not expiry or not profile_expiry or expiry > profile_expiry:
            findings.append(finding("metric_ttl", "metric cannot outlive the task profile"))
        protected_target = bool(goal_ids.intersection(protected))
        if protected_target and (metric.get("metricRole") != "guard" or not set(metric.get("allowedUses", [])).issubset({"eligibility", "diagnosis"})):
            findings.append(finding("protected_metric_use", "protected goals require guard-only eligibility/diagnosis metrics"))
        if metric.get("metricRole") == "personalization" and protected_target:
            findings.append(finding("personalization_protected_goal", "personalization metric cannot target protected goals"))
        if metric.get("metricRole") == "personalization" and not set(metric.get("allowedUses", [])).issubset({"presentation", "workflow_assistance", "comparison"}):
            findings.append(finding("personalization_use", "personalization metric use is outside its safe boundary"))
        if ACTIVITY_METRIC_PATTERN.search(metric.get("metricId", "")) and (metric.get("metricRole") != "diagnostic" or metric.get("direction") != "none" or set(metric.get("allowedUses", [])) != {"diagnosis"}):
            findings.append(finding("activity_as_value", "activity metrics may be diagnostic only and directionless"))

    observations = record.get("observations", [])
    observed_ids = [item.get("metricId") for item in observations]
    if duplicates(observed_ids) or set(observed_ids) != metric_set:
        findings.append(finding("observation_closure", "observations must cover each metric exactly once"))
    for observation in observations:
        if observation.get("metricId") not in metric_by_id:
            findings.append(finding("observation_metric", "observation references an unknown metric"))
        if observation.get("status") == "observed" and (observation.get("value") is None or not observation.get("evidenceRefs")):
            findings.append(finding("observed_evidence", "observed metric requires a value and evidence"))
        if observation.get("status") != "observed" and observation.get("value") is not None:
            findings.append(finding("unknown_metric_value", "unavailable/conflicting metric cannot carry a value"))
        if isinstance(observation.get("value"), str) and len(observation.get("value")) > 128:
            findings.append(finding("observation_value", "bounded string observation exceeds 128 characters"))
        observed_at = parse_time(observation.get("observedAt"))
        created_at = parse_time(record.get("scope", {}).get("createdAt"))
        if not observed_at or not created_at or not profile_expiry or observed_at < created_at or observed_at > profile_expiry:
            findings.append(finding("observation_time", "observation time must remain inside the task profile window"))


def validate_preference_and_decision(record, policy, findings):
    signals = {item.get("signalId"): item for item in record.get("contextSignals", [])}
    preference = record.get("preference", {})
    decision = record.get("decision", {})
    candidate_refs = set(decision.get("candidateRefs", []))
    allowed_modes = set(policy.get("preference", {}).get("modes", []))
    if preference.get("mode") not in allowed_modes:
        findings.append(finding("preference_mode", "preference mode is outside policy"))
    for control in ("purposeBound", "correctable", "withdrawable"):
        if preference.get(control) is not True:
            findings.append(finding("preference_control", "preference control is missing: %s" % control))
    if duplicates(decision.get("candidateRefs", [])):
        findings.append(finding("duplicate_candidate", "candidate refs must be unique"))
    if preference.get("mode") == "none" and (preference.get("sourceSignalIds") or preference.get("pairwise")):
        findings.append(finding("preference_none", "none preference cannot contain sources or comparisons"))
    allowed_preference_sources = set(policy.get("contextSignals", {}).get("preferenceSourceClasses", []))
    for signal_id in preference.get("sourceSignalIds", []):
        signal = signals.get(signal_id)
        if not signal or signal.get("sourceClass") not in allowed_preference_sources:
            findings.append(finding("preference_source", "preference must use an explicit allowed task source"))
    for pair in preference.get("pairwise", []):
        if pair.get("leftRef") not in candidate_refs or pair.get("rightRef") not in candidate_refs:
            findings.append(finding("pairwise_candidate", "pairwise preference references an unknown candidate"))
        if not set(pair.get("sourceSignalIds", [])).issubset(set(preference.get("sourceSignalIds", []))):
            findings.append(finding("pairwise_source", "pairwise sources must belong to the preference source set"))
    if preference.get("mode") in {"explicit_pairwise", "robust_ordinal"} and not preference.get("pairwise"):
        findings.append(finding("pairwise_required", "ordinal preference mode requires pairwise evidence"))

    derived_eligibility = derive_protected_eligibility(record.get("goalCategoryComparisons", []))
    if decision.get("protectedEligibility") != derived_eligibility:
        findings.append(finding("eligibility_mismatch", "protected eligibility does not match category results"))
    derived_mechanism = derive_mechanism(record)
    if decision.get("mechanism") != derived_mechanism:
        findings.append(finding("mechanism_mismatch", "comparison mechanism does not match deterministic precedence"))
    if preference.get("mode") == "adaptive_shadow" and derived_mechanism == "none":
        findings.append(finding("adaptive_evidence", "adaptive shadow requires consent, repetition, and propensity logs"))
    comparison_expected = derived_mechanism not in {"none", "deterministic_rule"}
    expected_status = "performed_report_only" if comparison_expected else "not_performed"
    if decision.get("comparisonStatus") != expected_status:
        findings.append(finding("comparison_status", "comparison status does not match selected mechanism"))
    if derived_eligibility == "ineligible" and decision.get("disposition") != "blocked":
        findings.append(finding("decision_precedence", "ineligible protected set must block"))
    if derived_eligibility == "require_context" and decision.get("disposition") != "require_context":
        findings.append(finding("decision_precedence", "unknown protected set must require context"))
    if derived_eligibility != "eligible" and decision.get("relations"):
        findings.append(finding("relation_before_eligibility", "relations are prohibited before protected eligibility"))
    for relation in decision.get("relations", []):
        if relation.get("leftRef") not in candidate_refs or relation.get("rightRef") not in candidate_refs:
            findings.append(finding("relation_candidate", "decision relation references an unknown candidate"))
        if relation.get("relation") not in set(policy.get("preference", {}).get("allowedOutputs", [])):
            findings.append(finding("relation_vocabulary", "decision relation is outside policy"))


def validate_privacy(record, findings):
    privacy = record.get("privacy", {})
    false_fields = {
        "rawInteractionStored", "directIdentityStored", "privateReasoningStored",
        "credentialsStored", "runtimeHandlesStored", "highCardinalityMetricLabelsStored",
    }
    if any(privacy.get(field) is not False for field in false_fields) or privacy.get("contentMinimized") is not True:
        findings.append(finding("privacy_boundary", "tracked profile privacy controls are invalid"))


def validate_record(record, policy, eom_path=DEFAULT_EOM):
    findings = []
    walk_tracked(record, findings)
    if not validate_shape(record, findings):
        return findings
    validate_identity(record, policy, eom_path, findings)
    validate_lifetime(record, policy, findings)
    validate_signals(record, policy, findings)
    validate_goals_and_metrics(record, policy, eom_path, findings)
    validate_preference_and_decision(record, policy, findings)
    validate_privacy(record, findings)
    return findings


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--policy", default=str(DEFAULT_POLICY))
    parser.add_argument("--eom", default=str(DEFAULT_EOM))
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    record = load_json(args.input)
    policy = load_json(args.policy)
    findings = validate_record(record, policy, Path(args.eom))
    output = {"valid": not findings, "findings": findings}
    print(json.dumps(output, indent=2 if args.pretty else None, ensure_ascii=False))
    return 0 if not findings else 1


if __name__ == "__main__":
    sys.exit(main())
