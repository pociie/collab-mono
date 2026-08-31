#!/usr/bin/env python3
"""Deterministic report-only checker for engineering-rubric-operation/v1."""

import argparse
import copy
import datetime as dt
import hashlib
import json
import re
import sys
from pathlib import Path


PACKAGE = Path(__file__).resolve().parent.parent
REPOSITORY_ROOT = PACKAGE.parents[4]
DEFAULT_POLICY = PACKAGE / "vocabularies" / "engineering-rubric-operating-policy.json"
DEFAULT_DEFINITION = (
    REPOSITORY_ROOT
    / "artifacts"
    / "agent-loop"
    / "assessment"
    / "engineering-evaluation"
    / "decision-rubric"
    / "vocabularies"
    / "engineering-rubric-definition.json"
)
EXPECTED_POLICY_REF = (
    "artifacts/agent-loop/assessment/engineering-evaluation/rubric-operation/"
    "vocabularies/engineering-rubric-operating-policy.json"
)
EXPECTED_DEFINITION_REF = (
    "artifacts/agent-loop/assessment/engineering-evaluation/decision-rubric/"
    "vocabularies/engineering-rubric-definition.json"
)

TOP_LEVEL_KEYS = {
    "kind",
    "schemaVersion",
    "operationId",
    "revision",
    "status",
    "authorityEffect",
    "decisionContext",
    "applicability",
    "rubricBindings",
    "personalization",
    "assessment",
    "observation",
    "metaRubric",
    "lifecycle",
    "privacy",
    "integrity",
}
REQUIRED_TOP_LEVEL_KEYS = TOP_LEVEL_KEYS
PROTECTED_KINDS = {"mandatory", "qualifying"}
KIND_STRENGTH = {"observational": 0, "comparative": 1, "qualifying": 2, "mandatory": 3}
TIER_STRENGTH = {"tier_3": 0, "tier_2": 1, "tier_1": 2, "tier_0": 3}
SUPPORTING_ANCHORS = {"supported", "independently_verified"}
CONTEXT_ANCHORS = {"unavailable", "conflicting", "not_applicable", "partially_supported"}
ABSOLUTE_LOCATOR_PATTERNS = (
    re.compile(r"^/Users/"),
    re.compile(r"^/home/"),
    re.compile(r"^[A-Za-z]:\\\\"),
    re.compile(r"^file://"),
)
SENSITIVE_KEYS = {
    "rawprompt",
    "promptbody",
    "messages",
    "transcript",
    "privatereasoning",
    "chainofthought",
    "secret",
    "accesstoken",
    "runtimehandle",
    "terminalhandle",
    "directidentity",
}
SCALAR_SCORE_KEYS = {"score", "totalscore", "weightedscore", "weight", "weights", "average"}
SECTION_SHAPES = {
    "decisionContext": {
        "workPurpose", "objectiveRef", "subjectRef", "subjectRevision", "subjectDigest",
        "ownerRef", "materiality", "uncertainty", "repeatedDecision", "crossContextReuse",
        "independentReviewNeeded", "semanticJudgment", "multipleQualityDimensions",
        "preferenceSensitive", "exactInvariantAvailable", "lifecycleControlRequired",
        "exactAlgorithmAvailable", "measurableObjective",
    },
    "applicability": {
        "algorithmRef", "decision", "activatedSignals", "controlMechanism",
        "selectionMechanism", "reasonCodes",
    },
    "rubricBindings": {
        "policyRef", "policyDigest", "definitionRef", "definitionDigest", "layers",
        "resolvedCriteria", "mergeDisposition", "resolvedDigest",
    },
    "personalization": {
        "mode", "entries", "prohibitedUsesExcluded", "identityWideInferenceExcluded",
    },
    "assessment": {
        "state", "assessmentRef", "assessmentDigest", "criterionResults",
        "protectedEligibility", "comparisonPerformed", "preferenceModelRef", "disposition",
    },
    "observation": {
        "acceptedOutcomeJoin", "acceptedOutcomeRef", "independentlyLabeledOutcomePopulation",
        "metrics", "driftState", "invalidationRefs",
    },
    "metaRubric": {"reviewRef", "reviewerRef", "independent", "results", "promotionEffect"},
    "lifecycle": {
        "previousState", "currentState", "triggerStage", "triggerRef", "transitionRef",
        "reviewOwnerRef", "reviewDueAt", "invalidationRefs",
    },
    "privacy": {
        "rawInteractionStored", "directIdentityStored", "credentialsStored",
        "runtimeHandlesStored", "highCardinalityMetricLabelsStored",
    },
    "integrity": {"algorithm", "digest"},
}
ARRAY_ENTRY_SHAPES = {
    "layers": ({"layer", "profileRef", "profileRevision", "profileDigest", "availability", "criterionProjections"}, set()),
    "criterionProjections": (
        {"criterionId", "kind", "tier", "definitionDigest", "action", "ownerRef"},
        {"parentCriterionId"},
    ),
    "resolvedCriteria": (
        {"criterionId", "originLayer", "kind", "tier", "definitionDigest", "ownerRef"},
        set(),
    ),
    "entries": (
        {"entryId", "use", "sourceClass", "sourceRef", "sourceDigest", "scopeRef",
         "purposeBound", "correctable", "withdrawable", "expiresAt", "contentMinimized"},
        {"targetCriterionIds"},
    ),
    "criterionResults": (
        {"criterionId", "kind", "anchor", "evidenceRefs", "limitationRefs"},
        set(),
    ),
    "metrics": (
        {"metricId", "status", "value", "unit", "populationRef", "windowRef", "evidenceRefs"},
        set(),
    ),
    "results": (
        {"criterionId", "anchor", "evidenceRefs", "limitationRefs"},
        set(),
    ),
}


def load_json(path):
    with Path(path).open("r", encoding="utf-8") as handle:
        return json.load(handle)


def canonical_bytes(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode(
        "utf-8"
    )


def digest_value(value, remove_integrity=True):
    candidate = copy.deepcopy(value)
    if remove_integrity and isinstance(candidate, dict):
        integrity = candidate.get("integrity")
        if isinstance(integrity, dict):
            integrity.pop("digest", None)
    return "sha256:" + hashlib.sha256(canonical_bytes(candidate)).hexdigest()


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


def walk_tracked(value, findings, key=""):
    if isinstance(value, dict):
        for child_key, child_value in value.items():
            normalized = re.sub(r"[^A-Za-z0-9]", "", child_key).lower()
            if normalized in SENSITIVE_KEYS:
                findings.append(
                    finding(
                        "sensitive_field",
                        "tracked rubric operation contains a prohibited sensitive field",
                        child_key,
                    )
                )
            if normalized in SCALAR_SCORE_KEYS:
                findings.append(
                    finding(
                        "scalar_score_prohibited",
                        "scalar or weighted rubric aggregation is prohibited",
                        child_key,
                    )
                )
            walk_tracked(child_value, findings, child_key)
    elif isinstance(value, list):
        for item in value:
            walk_tracked(item, findings, key)
    elif isinstance(value, str):
        if any(pattern.search(value) for pattern in ABSOLUTE_LOCATOR_PATTERNS):
            findings.append(
                finding(
                    "absolute_local_locator",
                    "tracked rubric operation contains an absolute local locator",
                    key,
                )
            )


def validate_object_shape(value, label, required, optional, findings):
    if not isinstance(value, dict):
        findings.append(finding("shape_type", "%s must be an object" % label, label))
        return False
    missing = sorted(required - set(value))
    extra = sorted(set(value) - required - optional)
    if missing or extra:
        findings.append(
            finding(
                "closed_shape",
                "%s shape is not closed; missing=%s extra=%s" % (label, missing, extra),
                label,
            )
        )
        return False
    return True


def validate_record_shape(record, findings):
    if not validate_object_shape(record, "operation", TOP_LEVEL_KEYS, set(), findings):
        return False
    valid = True
    for section, required in SECTION_SHAPES.items():
        valid = validate_object_shape(record.get(section), section, required, set(), findings) and valid
    if not valid:
        return False

    array_locations = [
        ("layers", record["rubricBindings"]["layers"]),
        ("resolvedCriteria", record["rubricBindings"]["resolvedCriteria"]),
        ("entries", record["personalization"]["entries"]),
        ("criterionResults", record["assessment"]["criterionResults"]),
        ("metrics", record["observation"]["metrics"]),
        ("results", record["metaRubric"]["results"]),
    ]
    for label, values in array_locations:
        if not isinstance(values, list):
            findings.append(finding("shape_type", "%s must be an array" % label, label))
            valid = False
            continue
        required, optional = ARRAY_ENTRY_SHAPES[label]
        for index, value in enumerate(values):
            valid = validate_object_shape(
                value, "%s[%s]" % (label, index), required, optional, findings
            ) and valid
            if label == "layers" and isinstance(value, dict):
                projections = value.get("criterionProjections")
                if not isinstance(projections, list):
                    findings.append(
                        finding("shape_type", "criterionProjections must be an array", label)
                    )
                    valid = False
                else:
                    projection_required, projection_optional = ARRAY_ENTRY_SHAPES[
                        "criterionProjections"
                    ]
                    for projection_index, projection in enumerate(projections):
                        valid = validate_object_shape(
                            projection,
                            "%s[%s].criterionProjections[%s]" % (label, index, projection_index),
                            projection_required,
                            projection_optional,
                            findings,
                        ) and valid
    return valid


def derive_applicability(context):
    activated = []
    if context.get("semanticJudgment"):
        activated.append("semantic_judgment")
    if context.get("multipleQualityDimensions"):
        activated.append("multiple_quality_dimensions")
    if context.get("preferenceSensitive"):
        activated.append("preference_sensitive")
    if context.get("materiality") in {"high", "critical"} and context.get("uncertainty") != "low":
        activated.append("material_uncertainty")
    if context.get("repeatedDecision"):
        activated.append("repeated_decision")
    if context.get("crossContextReuse"):
        activated.append("cross_context_reuse")
    if context.get("independentReviewNeeded"):
        activated.append("independent_review_needed")

    required_signals = {
        "semantic_judgment",
        "multiple_quality_dimensions",
        "preference_sensitive",
        "material_uncertainty",
    }
    supporting_signals = {
        "repeated_decision",
        "cross_context_reuse",
        "independent_review_needed",
    }
    rubric_required = bool(required_signals.intersection(activated))
    rubric_supporting = bool(supporting_signals.intersection(activated))

    if rubric_required:
        decision = "required"
    elif rubric_supporting:
        decision = "supporting"
    else:
        decision = "not_applicable"

    if context.get("exactInvariantAvailable") and not rubric_required:
        selection = "deterministic_rule"
    elif (
        context.get("exactAlgorithmAvailable")
        and context.get("measurableObjective")
        and not rubric_required
    ):
        selection = "exact_algorithm"
    elif context.get("preferenceSensitive"):
        selection = "rubric_with_robust_preference"
    elif rubric_required:
        selection = "rubric"
    elif rubric_supporting:
        selection = "rubric_supporting"
    else:
        selection = "checklist"

    control = (
        "deterministic_state_machine" if context.get("lifecycleControlRequired") else "none"
    )
    return {
        "decision": decision,
        "activatedSignals": activated,
        "controlMechanism": control,
        "selectionMechanism": selection,
    }


def validate_identity(record, policy, definition, findings):
    if (
        record.get("kind") != "engineering-rubric-operation/v1"
        or record.get("schemaVersion") != 1
        or record.get("status") != "report_only"
        or record.get("authorityEffect") != "none"
    ):
        findings.append(finding("operation_identity", "operation identity or authority boundary is invalid"))
    if (
        policy.get("kind") != "engineering-rubric-operating-policy/v1"
        or policy.get("schemaVersion") != 1
        or policy.get("status") != "report_only"
        or policy.get("authorityEffect") != "none"
    ):
        findings.append(finding("policy_identity", "operating policy identity is invalid"))
    if policy.get("integrity", {}).get("digest") != digest_value(policy):
        findings.append(finding("policy_digest", "operating policy integrity digest is stale"))

    bindings = record.get("rubricBindings", {})
    if bindings.get("policyRef") != EXPECTED_POLICY_REF:
        findings.append(finding("policy_ref", "operation does not bind the loaded operating policy"))
    if bindings.get("policyDigest") != digest_value(policy):
        findings.append(finding("policy_binding", "operation policy digest does not match loaded bytes"))
    if bindings.get("definitionRef") != EXPECTED_DEFINITION_REF:
        findings.append(finding("definition_ref", "operation does not bind the loaded rubric definition"))
    if bindings.get("definitionDigest") != digest_value(definition):
        findings.append(finding("definition_binding", "operation definition digest does not match loaded bytes"))
    if record.get("integrity", {}).get("digest") != digest_value(record):
        findings.append(finding("operation_digest", "operation integrity digest is stale"))


def validate_applicability(record, policy, findings):
    context = record.get("decisionContext", {})
    actual = record.get("applicability", {})
    derived = derive_applicability(context)
    for key in ("decision", "activatedSignals", "controlMechanism", "selectionMechanism"):
        if actual.get(key) != derived[key]:
            findings.append(
                finding(
                    "applicability_mismatch",
                    "%s does not match the deterministic applicability algorithm" % key,
                    "applicability.%s" % key,
                )
            )
    if actual.get("algorithmRef") != "algorithm:engineering-rubric-applicability/v1":
        findings.append(finding("applicability_algorithm", "unexpected applicability algorithm ref"))
    allowed = set(policy.get("applicability", {}).get("selectionMechanisms", []))
    if actual.get("selectionMechanism") not in allowed:
        findings.append(finding("selection_mechanism", "selection mechanism is not registered"))
    if not actual.get("reasonCodes"):
        findings.append(finding("applicability_reason", "applicability reason codes are required"))


def validate_composition(record, policy, definition, findings):
    bindings = record.get("rubricBindings", {})
    layers = bindings.get("layers", [])
    order = policy.get("profileComposition", {}).get("layerOrder", [])
    positions = {name: index for index, name in enumerate(order)}
    layer_names = [layer.get("layer") for layer in layers]
    if duplicates(layer_names):
        findings.append(finding("duplicate_profile_layer", "profile layers must be unique"))
    if any(name not in positions for name in layer_names) or layer_names != sorted(
        layer_names, key=lambda name: positions.get(name, 999)
    ):
        findings.append(finding("profile_layer_order", "profile layers are not in canonical order"))
    for required in policy.get("profileComposition", {}).get("requiredLayers", []):
        if required not in layer_names:
            findings.append(finding("required_profile_layer", "required profile layer is missing: %s" % required))

    definition_criteria = {item.get("id"): item for item in definition.get("criteria", [])}
    projections = []
    first_layer_by_id = {}
    semantics_by_id = {}
    available_parents = dict(definition_criteria)
    for layer in layers:
        layer_name = layer.get("layer")
        if layer.get("availability") != "current":
            findings.append(finding("profile_unavailable", "resolved composition contains a non-current layer"))
        for projection in layer.get("criterionProjections", []):
            criterion_id = projection.get("criterionId")
            semantics = (
                projection.get("kind"),
                projection.get("tier"),
                projection.get("definitionDigest"),
                projection.get("ownerRef"),
            )
            if criterion_id in semantics_by_id and semantics_by_id[criterion_id] != semantics:
                findings.append(
                    finding(
                        "criterion_semantic_conflict",
                        "criterion id has conflicting profile semantics: %s" % criterion_id,
                    )
                )
            semantics_by_id.setdefault(criterion_id, semantics)
            first_layer_by_id.setdefault(criterion_id, layer_name)
            projections.append(projection)

            if layer_name == "universal":
                if projection.get("action") != "define":
                    findings.append(finding("universal_action", "universal criteria must use define"))
                base = definition_criteria.get(criterion_id)
                if not base:
                    findings.append(finding("unknown_base_criterion", "universal criterion is absent from definition"))
                else:
                    if projection.get("kind") != base.get("kind") or projection.get("tier") != base.get("tier"):
                        findings.append(finding("base_criterion_semantics", "universal criterion kind or tier drifted"))
                    if projection.get("definitionDigest") != digest_value(base, remove_integrity=False):
                        findings.append(finding("base_criterion_digest", "universal criterion digest is stale"))
            else:
                if projection.get("action") == "define":
                    findings.append(finding("scoped_action", "lower profile layer cannot define a universal criterion"))
                parent_id = projection.get("parentCriterionId")
                parent = available_parents.get(parent_id)
                if not parent_id:
                    findings.append(finding("scoped_parent", "scoped criterion requires a parent criterion"))
                elif not parent:
                    findings.append(finding("scoped_parent", "scoped criterion parent is unknown"))
                elif projection.get("action") == "add_scoped" and (
                    projection.get("kind") != parent.get("kind")
                    or projection.get("tier") != parent.get("tier")
                ):
                    findings.append(
                        finding(
                            "scoped_parent_semantics",
                            "add_scoped must preserve its parent criterion kind and tier",
                        )
                    )
                elif projection.get("action") == "raise_floor" and (
                    KIND_STRENGTH.get(projection.get("kind"), -1)
                    < KIND_STRENGTH.get(parent.get("kind"), -1)
                    or TIER_STRENGTH.get(projection.get("tier"), -1)
                    < TIER_STRENGTH.get(parent.get("tier"), -1)
                ):
                    findings.append(
                        finding(
                            "floor_weakened",
                            "raise_floor cannot weaken parent kind or quality tier",
                        )
                    )
            if layer_name == "user" and projection.get("kind") not in set(
                policy.get("profileComposition", {}).get("userAllowedCriterionKinds", [])
            ):
                findings.append(
                    finding(
                        "user_protected_criterion",
                        "user profile cannot add mandatory or qualifying criteria",
                    )
                )
            available_parents.setdefault(
                criterion_id,
                {
                    "id": criterion_id,
                    "kind": projection.get("kind"),
                    "tier": projection.get("tier"),
                },
            )

    projected_ids = sorted(set(item.get("criterionId") for item in projections))
    resolved = bindings.get("resolvedCriteria", [])
    resolved_ids = [item.get("criterionId") for item in resolved]
    if duplicates(resolved_ids):
        findings.append(finding("duplicate_resolved_criterion", "resolved criterion ids must be unique"))
    if sorted(resolved_ids) != projected_ids:
        findings.append(finding("resolved_criterion_union", "resolved criteria are not the exact profile union"))
    for item in resolved:
        criterion_id = item.get("criterionId")
        semantics = semantics_by_id.get(criterion_id)
        if semantics and (
            item.get("kind"),
            item.get("tier"),
            item.get("definitionDigest"),
            item.get("ownerRef"),
        ) != semantics:
            findings.append(finding("resolved_criterion_semantics", "resolved criterion semantics drifted"))
        if item.get("originLayer") != first_layer_by_id.get(criterion_id):
            findings.append(finding("criterion_origin", "resolved criterion origin layer is incorrect"))

    if bindings.get("mergeDisposition") != "resolved":
        findings.append(finding("merge_disposition", "example operation must have a resolved composition"))
    if bindings.get("resolvedDigest") != digest_value(resolved, remove_integrity=False):
        findings.append(finding("resolved_digest", "resolved criterion-set digest is stale"))


def validate_personalization(record, policy, findings):
    personalization = record.get("personalization", {})
    entries = personalization.get("entries", [])
    if personalization.get("mode") == "none" and entries:
        findings.append(finding("personalization_mode", "none mode cannot contain entries"))
    if personalization.get("mode") != "none" and not entries:
        findings.append(finding("personalization_mode", "selected personalization mode requires entries"))
    allowed_uses = set(policy.get("personalization", {}).get("allowedUses", []))
    criteria = {
        item.get("criterionId"): item
        for item in record.get("rubricBindings", {}).get("resolvedCriteria", [])
    }
    for entry in entries:
        if entry.get("use") not in allowed_uses:
            findings.append(finding("personalization_use", "personalization use is not allowed"))
        for control in ("purposeBound", "correctable", "withdrawable", "contentMinimized"):
            if entry.get(control) is not True:
                findings.append(finding("personalization_control", "missing personalization control: %s" % control))
        try:
            dt.datetime.fromisoformat(entry.get("expiresAt", "").replace("Z", "+00:00"))
        except ValueError:
            findings.append(finding("personalization_expiry", "personalization expiry is invalid"))
        if entry.get("use") in {"workflow_preference", "optimization_preference"}:
            for criterion_id in entry.get("targetCriterionIds", []):
                if criteria.get(criterion_id, {}).get("kind") not in {"comparative", "observational"}:
                    findings.append(
                        finding(
                            "personalization_protected_target",
                            "preference cannot target a mandatory or qualifying criterion",
                        )
                    )
    if personalization.get("prohibitedUsesExcluded") is not True:
        findings.append(finding("personalization_protected_use", "prohibited uses must be excluded"))
    if personalization.get("identityWideInferenceExcluded") is not True:
        findings.append(finding("identity_wide_inference", "identity-wide inference must be excluded"))


def validate_assessment(record, findings):
    assessment = record.get("assessment", {})
    resolved = {
        item.get("criterionId"): item
        for item in record.get("rubricBindings", {}).get("resolvedCriteria", [])
    }
    results = assessment.get("criterionResults", [])
    result_ids = [item.get("criterionId") for item in results]
    if duplicates(result_ids):
        findings.append(finding("duplicate_criterion_result", "criterion results must be unique"))
    if assessment.get("state") == "complete" and sorted(result_ids) != sorted(resolved):
        findings.append(finding("criterion_result_coverage", "complete assessment must cover the resolved set"))

    protected_anchors = []
    for result in results:
        criterion = resolved.get(result.get("criterionId"))
        if not criterion:
            findings.append(finding("unknown_criterion_result", "assessment result is not resolved"))
            continue
        if result.get("kind") != criterion.get("kind"):
            findings.append(finding("criterion_result_kind", "assessment result kind drifted"))
        if result.get("anchor") in SUPPORTING_ANCHORS and not result.get("evidenceRefs"):
            findings.append(finding("favorable_without_evidence", "favorable anchor requires evidence"))
        if criterion.get("kind") in PROTECTED_KINDS:
            protected_anchors.append(result.get("anchor"))

    if any(anchor == "fails_mandatory" for anchor in protected_anchors):
        expected = "ineligible"
    elif any(anchor in CONTEXT_ANCHORS for anchor in protected_anchors):
        expected = "require_context"
    elif protected_anchors and all(anchor in SUPPORTING_ANCHORS for anchor in protected_anchors):
        expected = "eligible"
    else:
        expected = "require_context"
    if assessment.get("protectedEligibility") != expected:
        findings.append(finding("protected_eligibility", "protected eligibility contradicts criterion anchors"))
    if assessment.get("comparisonPerformed") and expected != "eligible":
        findings.append(finding("comparison_before_eligibility", "comparison occurred before protected eligibility"))

    selection = record.get("applicability", {}).get("selectionMechanism")
    preference_ref = assessment.get("preferenceModelRef")
    if preference_ref and (
        selection != "rubric_with_robust_preference"
        or not assessment.get("comparisonPerformed")
        or expected != "eligible"
    ):
        findings.append(finding("preference_before_eligibility", "preference model is not admissible"))
    if selection == "rubric_with_robust_preference" and assessment.get("comparisonPerformed") and not preference_ref:
        findings.append(finding("preference_model_missing", "robust preference comparison requires a model-set ref"))


def validate_observation(record, policy, findings):
    observation = record.get("observation", {})
    metrics = observation.get("metrics", [])
    metric_ids = [item.get("metricId") for item in metrics]
    required = policy.get("observations", {}).get("requiredMetricIds", [])
    if duplicates(metric_ids):
        findings.append(finding("duplicate_metric", "metric observations must be unique"))
    if sorted(metric_ids) != sorted(required):
        findings.append(finding("metric_coverage", "operation must expose every policy metric"))
    metric_map = {item.get("metricId"): item for item in metrics}
    for metric in metrics:
        if metric.get("status") == "unavailable" and metric.get("value") is not None:
            findings.append(finding("unavailable_metric_value", "unavailable metric must have null value"))
        if metric.get("status") == "observed" and (
            not isinstance(metric.get("value"), (int, float)) or not metric.get("evidenceRefs")
        ):
            findings.append(finding("observed_metric_evidence", "observed metric requires value and evidence"))

    join_state = observation.get("acceptedOutcomeJoin")
    join_metric = metric_map.get("rubric.outcome.join_coverage", {})
    if join_state == "complete":
        if not observation.get("acceptedOutcomeRef"):
            findings.append(finding("accepted_outcome_ref", "complete join requires accepted outcome ref"))
        if join_metric.get("status") != "observed" or join_metric.get("value") != 1:
            findings.append(finding("join_metric", "complete join requires observed coverage of one"))
    elif observation.get("acceptedOutcomeRef") is not None:
        findings.append(finding("partial_outcome_ref", "partial or unavailable join cannot claim exact outcome"))

    false_metrics = [
        metric_map.get("rubric.outcome.false_allow", {}),
        metric_map.get("rubric.outcome.false_block", {}),
    ]
    if any(item.get("status") == "observed" for item in false_metrics) and not observation.get(
        "independentlyLabeledOutcomePopulation"
    ):
        findings.append(
            finding(
                "false_decision_population",
                "false allow/block observations require independent outcome labels",
            )
        )


def validate_meta_and_lifecycle(record, policy, findings):
    meta = record.get("metaRubric", {})
    results = meta.get("results", [])
    ids = [item.get("criterionId") for item in results]
    required = policy.get("metaRubric", {}).get("requiredCriteria", [])
    if duplicates(ids) or sorted(ids) != sorted(required):
        findings.append(finding("meta_rubric_coverage", "meta-rubric criterion coverage is incomplete"))
    for result in results:
        if result.get("anchor") in SUPPORTING_ANCHORS and not result.get("evidenceRefs"):
            findings.append(finding("meta_favorable_without_evidence", "meta-rubric favorable anchor requires evidence"))
    if meta.get("promotionEffect") != "none":
        findings.append(finding("meta_self_promotion", "meta-rubric cannot promote itself"))

    lifecycle = record.get("lifecycle", {})
    previous_state = lifecycle.get("previousState")
    current_state = lifecycle.get("currentState")
    allowed = policy.get("lifecycle", {}).get("transitions", {}).get(previous_state, [])
    if current_state not in allowed:
        findings.append(finding("lifecycle_transition", "rubric operation state transition is invalid"))
    if lifecycle.get("triggerStage") not in policy.get("lifecycle", {}).get("triggerStages", []):
        findings.append(finding("lifecycle_trigger", "rubric lifecycle trigger is unregistered"))
    if not lifecycle.get("invalidationRefs"):
        findings.append(finding("lifecycle_invalidation", "lifecycle invalidation refs are required"))
    if current_state == "observed":
        if record.get("assessment", {}).get("state") != "complete":
            findings.append(finding("observed_without_assessment", "observed state requires complete assessment"))
        if lifecycle.get("triggerStage") != "post_outcome_observation":
            findings.append(finding("observed_trigger", "observed state requires post-outcome trigger"))
        if record.get("observation", {}).get("acceptedOutcomeJoin") == "unavailable":
            findings.append(finding("observed_without_join", "observed state requires complete or partial outcome join"))


def validate_privacy(record, findings):
    privacy = record.get("privacy", {})
    for key in (
        "rawInteractionStored",
        "directIdentityStored",
        "credentialsStored",
        "runtimeHandlesStored",
        "highCardinalityMetricLabelsStored",
    ):
        if privacy.get(key) is not False:
            findings.append(finding("privacy_boundary", "privacy boundary must remain false: %s" % key))


def evaluate(record, policy, definition):
    findings = []
    walk_tracked(record, findings)
    if not validate_record_shape(record, findings):
        return {
            "kind": "engineering-rubric-operation-report/v1",
            "status": "report_only",
            "authorityEffect": "none",
            "valid": False,
            "disposition": "require_correction",
            "findings": findings,
        }
    validate_identity(record, policy, definition, findings)
    validate_applicability(record, policy, findings)
    validate_composition(record, policy, definition, findings)
    validate_personalization(record, policy, findings)
    validate_assessment(record, findings)
    validate_observation(record, policy, findings)
    validate_meta_and_lifecycle(record, policy, findings)
    validate_privacy(record, findings)
    return {
        "kind": "engineering-rubric-operation-report/v1",
        "status": "report_only",
        "authorityEffect": "none",
        "valid": not findings,
        "disposition": "eligible_report_only" if not findings else "require_correction",
        "findings": findings,
    }


def parse_args(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--policy", default=str(DEFAULT_POLICY))
    parser.add_argument("--definition", default=str(DEFAULT_DEFINITION))
    parser.add_argument("--pretty", action="store_true")
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    try:
        record = load_json(args.input)
        policy = load_json(args.policy)
        definition = load_json(args.definition)
        report = evaluate(record, policy, definition)
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print("engineering rubric operation input error: %s" % error, file=sys.stderr)
        return 2
    print(json.dumps(report, indent=2 if args.pretty else None, sort_keys=True))
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
