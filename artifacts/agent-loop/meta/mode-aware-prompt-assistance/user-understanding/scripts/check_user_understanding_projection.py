#!/usr/bin/env python3
"""Check deterministic invariants for user-understanding projection records."""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
LOOP_ROOT = ROOT.parent
PERSONA_POLICY = ROOT / "vocabularies/persona-evidence-policy.json"
SUPPORT_PROFILE_CATALOG = ROOT / "vocabularies/mode-user-support-profile-policy.json"
RUBRIC_CATALOG = ROOT / "vocabularies/user-understanding-rubric-policy.json"
METRIC_CATALOG = ROOT / "vocabularies/user-understanding-metric-policy.json"
DELIVERY_RUBRIC_CATALOG = (
    ROOT / "vocabularies/user-understanding-delivery-rubric-policy.json"
)
MODE_REASONING_CATALOG = (
    LOOP_ROOT
    / "vocabularies/mode-reasoning-profile-policy.json"
)

CORE_FACETS = {
    "situation",
    "background",
    "target",
    "constraints",
    "considerations",
    "execution_expectation",
    "evidence",
    "avoidance",
}
MODES = {"communication", "investigation", "single_task", "loop", "orchestration", "session_control"}
MANDATORY_BLOCKING = {"partial", "unavailable", "conflicting", "fails_mandatory"}
PROHIBITED_SUPPORT_EFFECTS = {
    "identity",
    "permission",
    "authority",
    "factual_truth",
    "effect_permission",
    "acceptance",
    "settlement",
}
FORBIDDEN_KEYS = {
    "rawprompt",
    "promptbody",
    "prompttext",
    "messages",
    "transcript",
    "chainofthought",
    "privatereasoning",
    "reasoningtrace",
    "identityvalue",
    "credential",
    "credentials",
    "secret",
    "accesstoken",
    "approvaltoken",
    "runtimehandle",
    "identitywideprofile",
    "medicaldiagnosis",
}
PERSONA_TOP_LEVEL = {
    "kind",
    "schemaVersion",
    "recordId",
    "revision",
    "status",
    "authorityEffect",
    "subject",
    "boundary",
    "evidenceItems",
    "attributes",
    "unknownDimensionIds",
    "correction",
    "nonEffects",
    "rubric",
    "integrity",
}
SUPPORT_TOP_LEVEL = {
    "kind",
    "schemaVersion",
    "recordId",
    "revision",
    "status",
    "authorityEffect",
    "input",
    "modeBinding",
    "personaBindings",
    "facets",
    "modeLenses",
    "supportItems",
    "recipientProjections",
    "privacy",
    "rubric",
    "observations",
    "invalidation",
    "terminal",
    "integrity",
}
DELIVERY_TOP_LEVEL = {
    "kind",
    "schemaVersion",
    "bindingId",
    "revision",
    "status",
    "authorityEffect",
    "taskBinding",
    "supportProjection",
    "audienceContexts",
    "consumerBindings",
    "privacy",
    "rubricBinding",
    "invalidation",
    "integrity",
}
DELIVERY_CHECKPOINTS = {
    "projection_admission",
    "pre_consumer_delivery",
    "semantic_acknowledgement",
    "response_and_correction",
    "post_outcome_join",
}
DELIVERY_INVALIDATION_TRIGGERS = {
    "user_correction",
    "user_withdrawal",
    "objective_revision_change",
    "mode_state_revision_change",
    "support_projection_digest_change",
    "audience_context_digest_change",
    "consumer_change",
    "bounded_context_change",
    "team_membership_snapshot_change",
    "expiry",
}


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def file_digest(path: Path) -> str:
    return "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest()


def normalized_key(key: str) -> str:
    return re.sub(r"[^a-z]", "", key.lower())


def forbidden_fields(value: Any, pointer: str = "$") -> list[str]:
    found: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            if normalized_key(key) in FORBIDDEN_KEYS:
                found.append(f"{pointer}.{key}")
            found.extend(forbidden_fields(child, f"{pointer}.{key}"))
    elif isinstance(value, list):
        for index, child in enumerate(value):
            found.extend(forbidden_fields(child, f"{pointer}[{index}]"))
    elif isinstance(value, str):
        if re.search(r"(?:^|\s)/(?:Users|home)/[^\s]+", value):
            found.append(pointer)
        if re.search(r"\b(?:gh[pousr]_|sk-[A-Za-z0-9_-]{12,})", value):
            found.append(pointer)
    return found


def canonical_digest(value: dict[str, Any]) -> str:
    candidate = copy.deepcopy(value)
    integrity = candidate.get("integrity")
    if isinstance(integrity, dict):
        integrity.pop("digest", None)
    encoded = json.dumps(
        candidate,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def parse_time(value: Any, label: str, issues: list[str]) -> datetime | None:
    if not isinstance(value, str):
        issues.append(f"{label} must be an ISO date-time")
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            raise ValueError("timezone required")
        return parsed.astimezone(timezone.utc)
    except ValueError:
        issues.append(f"{label} must be an ISO date-time with timezone")
        return None


def duplicate_values(values: list[str]) -> set[str]:
    return {value for value in values if values.count(value) > 1}


def check_common(value: dict[str, Any], expected_top_level: set[str], issues: list[str]) -> None:
    missing = sorted(expected_top_level - set(value))
    extra = sorted(set(value) - expected_top_level)
    if missing:
        issues.append(f"missing top-level fields: {', '.join(missing)}")
    if extra:
        issues.append(f"unknown top-level fields: {', '.join(extra)}")
    if value.get("schemaVersion") != 1:
        issues.append("schemaVersion must be 1")
    if value.get("status") != "report_only" or value.get("authorityEffect") != "none":
        issues.append("records must be report_only with authorityEffect none")
    sensitive = forbidden_fields(value)
    if sensitive:
        issues.append("forbidden content-bearing fields or values: " + ", ".join(sorted(sensitive)))
    integrity = value.get("integrity") if isinstance(value.get("integrity"), dict) else {}
    if integrity.get("algorithm") != "sha256":
        issues.append("integrity.algorithm must be sha256")
    expected = "sha256:" + canonical_digest(value)
    if integrity.get("digest") != expected:
        issues.append("integrity.digest mismatch")


def catalog_state(issues: list[str]) -> dict[str, Any]:
    persona = load_json(PERSONA_POLICY)
    support = load_json(SUPPORT_PROFILE_CATALOG)
    rubric = load_json(RUBRIC_CATALOG)
    metrics = load_json(METRIC_CATALOG)
    delivery_rubric = load_json(DELIVERY_RUBRIC_CATALOG)
    modes = load_json(MODE_REASONING_CATALOG)

    if rubric.get("aggregateScoreAllowed") is not False:
        issues.append("rubric catalog must prohibit aggregate scores")
    criterion_rows = rubric.get("criteria", [])
    criterion_ids = [str(row.get("id")) for row in criterion_rows]
    if duplicate_values(criterion_ids):
        issues.append("rubric criterion ids must be unique")
    metric_rows = metrics.get("metrics", [])
    metric_ids = [str(row.get("id")) for row in metric_rows]
    if duplicate_values(metric_ids) or len(metric_ids) < 12:
        issues.append("metric ids must be unique and cover all operating families")
    if metrics.get("unknownIsZero") is not False or metrics.get("universalThresholds") is not False:
        issues.append("metric catalog must preserve unknown and forbid universal thresholds")
    checkpoint_rows = delivery_rubric.get("checkpoints", [])
    checkpoint_ids = {str(row.get("id")) for row in checkpoint_rows if isinstance(row, dict)}
    if checkpoint_ids != DELIVERY_CHECKPOINTS or len(checkpoint_rows) != len(DELIVERY_CHECKPOINTS):
        issues.append("delivery rubric must define every timely checkpoint exactly once")
    if delivery_rubric.get("aggregateScoreAllowed") is not False:
        issues.append("delivery rubric must prohibit aggregate scores")

    persona_kinds = {str(row.get("id")): row for row in persona.get("projectionKinds", [])}
    support_profiles = {str(row.get("modeId")): row for row in support.get("profiles", [])}
    reasoning_profiles = {str(row.get("modeId")): row for row in modes.get("modeProfiles", [])}
    if set(support_profiles) != MODES or set(reasoning_profiles) != MODES:
        issues.append("support and reasoning catalogs must define all six modes exactly once")

    return {
        "persona": persona,
        "personaKinds": persona_kinds,
        "supportProfiles": support_profiles,
        "reasoningProfiles": reasoning_profiles,
        "criteria": {str(row.get("id")): str(row.get("kind")) for row in criterion_rows},
        "metricShapes": {str(row.get("id")): str(row.get("shape")) for row in metric_rows},
        "deliveryRubric": delivery_rubric,
    }


def check_rubric(rubric: Any, catalogs: dict[str, Any], issues: list[str], label: str) -> str | None:
    if not isinstance(rubric, dict):
        issues.append(f"{label} must be an object")
        return None
    if rubric.get("aggregateScoreAllowed") is not False:
        issues.append(f"{label} may not use an aggregate score")
    rows = rubric.get("results") if isinstance(rubric.get("results"), list) else []
    by_id: dict[str, dict[str, Any]] = {}
    for row in rows:
        if not isinstance(row, dict):
            issues.append(f"{label} result entries must be objects")
            continue
        criterion_id = str(row.get("criterionId"))
        if criterion_id in by_id:
            issues.append(f"{label} has duplicate criterion {criterion_id}")
        by_id[criterion_id] = row
        if criterion_id not in catalogs["criteria"]:
            issues.append(f"{label} uses unknown criterion {criterion_id}")
    if set(by_id) != set(catalogs["criteria"]):
        issues.append(f"{label} must evaluate every catalog criterion exactly once")

    mandatory = {
        criterion_id: row
        for criterion_id, row in by_id.items()
        if catalogs["criteria"].get(criterion_id) == "mandatory"
    }
    blocked = any(row.get("anchor") == "fails_mandatory" for row in mandatory.values())
    open_context = any(row.get("anchor") in MANDATORY_BLOCKING for row in mandatory.values())
    disposition = rubric.get("disposition")
    if blocked and disposition != "incompatible":
        issues.append(f"{label} mandatory failure requires incompatible")
    if open_context and not blocked and disposition != "require_context":
        issues.append(f"{label} unresolved mandatory evidence requires require_context")
    if not open_context and disposition != "ready":
        issues.append(f"{label} all-supported mandatory evidence requires ready")
    return str(disposition) if disposition is not None else None


def check_persona(value: dict[str, Any], catalogs: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    check_common(value, PERSONA_TOP_LEVEL, issues)
    if value.get("kind") != "engineering-user-persona-projection/v1":
        issues.append("kind must be engineering-user-persona-projection/v1")

    subject = value.get("subject") if isinstance(value.get("subject"), dict) else {}
    projection_kind = str(subject.get("projectionKind"))
    policy = catalogs["personaKinds"].get(projection_kind)
    if policy is None:
        issues.append(f"unknown persona projection kind: {projection_kind}")
        policy = {}
    if subject.get("identityStored") is not False:
        issues.append("persona projection must not store identity")

    boundary = value.get("boundary") if isinstance(value.get("boundary"), dict) else {}
    claim_ceiling = boundary.get("claimCeiling")
    if claim_ceiling not in set(policy.get("allowedClaimCeilings", [])):
        issues.append("persona claim ceiling is incompatible with projection kind")
    start = parse_time(boundary.get("validFrom"), "boundary.validFrom", issues)
    expiry = parse_time(boundary.get("expiresAt"), "boundary.expiresAt", issues)
    if start and expiry and (expiry <= start or (expiry - start).total_seconds() > 168 * 3600):
        issues.append("persona projection must expire after validFrom and within 168 hours")

    evidence_rows = value.get("evidenceItems") if isinstance(value.get("evidenceItems"), list) else []
    evidence_by_ref: dict[str, dict[str, Any]] = {}
    allowed_classes = set(policy.get("allowedEvidenceClasses", []))
    for row in evidence_rows:
        if not isinstance(row, dict):
            issues.append("persona evidence entries must be objects")
            continue
        ref = str(row.get("evidenceRef"))
        if ref in evidence_by_ref:
            issues.append(f"duplicate persona evidence ref: {ref}")
        evidence_by_ref[ref] = row
        evidence_class = row.get("evidenceClass")
        if evidence_class not in allowed_classes:
            issues.append(f"evidence class {evidence_class} is incompatible with {projection_kind}")
        expected_source = {
            "declared_preference": "explicit_user",
            "observed_human_response": "managed_observation",
            "synthetic_simulation": "synthetic_fixture",
        }.get(evidence_class)
        if row.get("sourceClass") != expected_source:
            issues.append(f"evidence {ref} has incompatible source class")
        observed = parse_time(row.get("observedAt"), f"evidence {ref}.observedAt", issues)
        valid_until = parse_time(row.get("validUntil"), f"evidence {ref}.validUntil", issues)
        if observed and valid_until and valid_until <= observed:
            issues.append(f"evidence {ref} must expire after observation")

    dimensions = set(catalogs["persona"].get("dimensions", []))
    known_dimensions: set[str] = set()
    attributes = value.get("attributes") if isinstance(value.get("attributes"), list) else []
    attribute_ids: list[str] = []
    prohibited_uses = set(catalogs["persona"].get("prohibitedUses", []))
    allowed_uses = set(catalogs["persona"].get("allowedUses", []))
    for row in attributes:
        if not isinstance(row, dict):
            issues.append("persona attributes must be objects")
            continue
        attribute_id = str(row.get("attributeId"))
        attribute_ids.append(attribute_id)
        dimension_id = str(row.get("dimensionId"))
        known_dimensions.add(dimension_id)
        if dimension_id not in dimensions:
            issues.append(f"attribute {attribute_id} uses unknown dimension")
        refs = row.get("evidenceRefs") if isinstance(row.get("evidenceRefs"), list) else []
        if not refs or not set(refs).issubset(evidence_by_ref):
            issues.append(f"attribute {attribute_id} must use known persona evidence refs")
        if row.get("coverage") == "supported" and any(
            evidence_by_ref.get(str(ref), {}).get("coverage") != "supported" for ref in refs
        ):
            issues.append(f"supported attribute {attribute_id} requires supported evidence")
        uses = set(row.get("permittedUses", []))
        if not uses or not uses.issubset(allowed_uses):
            issues.append(f"attribute {attribute_id} uses unsupported permitted use")
        if not prohibited_uses.issubset(set(row.get("prohibitedUses", []))):
            issues.append(f"attribute {attribute_id} must retain every universal prohibited use")
        attribute_expiry = parse_time(row.get("expiresAt"), f"attribute {attribute_id}.expiresAt", issues)
        if expiry and attribute_expiry and attribute_expiry > expiry:
            issues.append(f"attribute {attribute_id} cannot outlive persona boundary")
    if duplicate_values(attribute_ids):
        issues.append("persona attribute ids must be unique")

    unknowns = value.get("unknownDimensionIds") if isinstance(value.get("unknownDimensionIds"), list) else []
    if duplicate_values([str(item) for item in unknowns]):
        issues.append("unknown persona dimensions must be unique")
    if not set(unknowns).issubset(dimensions) or known_dimensions.intersection(unknowns):
        issues.append("known and unknown persona dimensions must be disjoint catalog dimensions")

    correction = value.get("correction") if isinstance(value.get("correction"), dict) else {}
    if correction.get("userCorrectionPrecedence") is not True or correction.get("appendOnlyCorrectionLineage") is not True:
        issues.append("persona correction must be user-precedent and append-only")
    for field in ("correctionRouteRef", "withdrawalRouteRef", "deletionRouteRef"):
        if not correction.get(field):
            issues.append(f"persona correction requires {field}")

    non_effects = value.get("nonEffects") if isinstance(value.get("nonEffects"), dict) else {}
    if not non_effects or any(item is not False for item in non_effects.values()):
        issues.append("all persona non-effects must be explicitly false")
    check_rubric(value.get("rubric"), catalogs, issues, "persona rubric")
    return issues


def check_lenses(rows: Any, label: str, issues: list[str]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    if not isinstance(rows, list):
        issues.append(f"{label} must be an array")
        return result
    for row in rows:
        if not isinstance(row, dict):
            issues.append(f"{label} entries must be objects")
            continue
        lens_id = str(row.get("lensId"))
        if lens_id in result:
            issues.append(f"duplicate {label} lens: {lens_id}")
        result[lens_id] = row
        observations = row.get("sourceObservations") if isinstance(row.get("sourceObservations"), list) else []
        if row.get("coverage") == "supported" and not observations:
            issues.append(f"supported lens {lens_id} requires source observations")
        if row.get("coverage") == "supported" and observations and all(
            isinstance(item, dict) and item.get("sourceClass") == "model_hypothesis"
            for item in observations
        ):
            issues.append(f"model hypothesis cannot solely support lens {lens_id}")
        for observation in observations:
            if not isinstance(observation, dict):
                issues.append(f"lens {lens_id} observation must be an object")
                continue
            if observation.get("sourceClass") == "model_hypothesis" and row.get("coverage") == "supported":
                issues.append(f"model hypothesis cannot become supported user context for {lens_id}")
            if row.get("coverage") == "supported" and (
                observation.get("current") is not True or observation.get("applicable") is not True
            ):
                issues.append(f"supported lens {lens_id} requires current applicable evidence")
    return result


def check_support(value: dict[str, Any], catalogs: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    check_common(value, SUPPORT_TOP_LEVEL, issues)
    if value.get("kind") != "mode-user-support-projection/v1":
        issues.append("kind must be mode-user-support-projection/v1")

    input_row = value.get("input") if isinstance(value.get("input"), dict) else {}
    start = parse_time(input_row.get("validFrom"), "input.validFrom", issues)
    expiry = parse_time(input_row.get("expiresAt"), "input.expiresAt", issues)
    if start and expiry and (expiry <= start or (expiry - start).total_seconds() > 168 * 3600):
        issues.append("support projection must expire after validFrom and within 168 hours")

    mode_binding = value.get("modeBinding") if isinstance(value.get("modeBinding"), dict) else {}
    mode_id = str(mode_binding.get("modeId"))
    support_profile = catalogs["supportProfiles"].get(mode_id)
    reasoning_profile = catalogs["reasoningProfiles"].get(mode_id)
    if support_profile is None or reasoning_profile is None:
        issues.append(f"unknown or incomplete mode profile: {mode_id}")
        support_profile = {}
        reasoning_profile = {}
    if mode_binding.get("selectionOwnedByCaller") is not True or mode_binding.get("mayChangeMode") is not False:
        issues.append("support projection must consume caller mode and may not change it")
    if mode_binding.get("supportProfileRef") != support_profile.get("profileId"):
        issues.append("supportProfileRef must match selected mode")
    if mode_binding.get("reasoningProfileRef") != reasoning_profile.get("profileId"):
        issues.append("reasoningProfileRef must match selected mode")

    facets = check_lenses(value.get("facets"), "facet", issues)
    if set(facets) != CORE_FACETS or len(facets) != len(CORE_FACETS):
        issues.append("support projection must contain the exact eight core facets once")
    mode_lenses = check_lenses(value.get("modeLenses"), "mode lens", issues)
    if CORE_FACETS.intersection(mode_lenses):
        issues.append("mode-only lenses must not duplicate core facets")
    all_lenses = {**facets, **mode_lenses}
    required_lenses = set(reasoning_profile.get("requiredContextLensIds", []))
    missing_required = sorted(required_lenses - set(all_lenses))
    unresolved_required = sorted(
        lens_id for lens_id in required_lenses if all_lenses.get(lens_id, {}).get("coverage") != "supported"
    )
    if missing_required:
        issues.append("missing required mode lenses: " + ", ".join(missing_required))
    if unresolved_required:
        issues.append("unresolved required mode lenses: " + ", ".join(unresolved_required))

    persona_bindings = value.get("personaBindings") if isinstance(value.get("personaBindings"), list) else []
    selected_attributes: set[str] = set()
    for row in persona_bindings:
        if not isinstance(row, dict):
            issues.append("persona bindings must be objects")
            continue
        selected_attributes.update(str(ref) for ref in row.get("selectedAttributeRefs", []))
        if row.get("projectionKind") == "synthetic_scenario" and row.get("claimCeiling") != "synthetic_only":
            issues.append("synthetic persona binding must retain synthetic_only claim ceiling")

    support_rows = value.get("supportItems") if isinstance(value.get("supportItems"), list) else []
    support_by_id: dict[str, dict[str, Any]] = {}
    allowed_support_kinds = set(support_profile.get("allowedSupportKinds", []))
    engineering_refs = set(input_row.get("engineeringEvidenceRefs", []))
    allowed_operators = {
        str(item) for item in reasoning_profile.get("requiredOperators", []) + reasoning_profile.get("optionalOperators", [])
    }
    for row in support_rows:
        if not isinstance(row, dict):
            issues.append("support items must be objects")
            continue
        item_id = str(row.get("supportItemId"))
        if item_id in support_by_id:
            issues.append(f"duplicate support item: {item_id}")
        support_by_id[item_id] = row
        if row.get("supportKind") not in allowed_support_kinds:
            issues.append(f"support item {item_id} is not allowed for mode {mode_id}")
        facet_refs = set(str(item) for item in row.get("facetIds", []))
        if not facet_refs or not facet_refs.issubset(all_lenses):
            issues.append(f"support item {item_id} must use known facet or mode-lens refs")
        persona_refs = set(str(item) for item in row.get("personaAttributeRefs", []))
        if not persona_refs.issubset(selected_attributes):
            issues.append(f"support item {item_id} uses unselected persona attributes")
        evidence_refs = set(str(item) for item in row.get("engineeringEvidenceRefs", []))
        if evidence_refs and not evidence_refs.issubset(engineering_refs):
            issues.append(f"support item {item_id} uses unbound engineering evidence")
        if not persona_refs and not evidence_refs:
            issues.append(f"support item {item_id} requires persona or engineering evidence")
        operators = {str(item).removeprefix("operator:") for item in row.get("relevantOperatorRefs", [])}
        if not operators or not operators.issubset(allowed_operators):
            issues.append(f"support item {item_id} uses unknown mode operators")
        if not PROHIBITED_SUPPORT_EFFECTS.issubset(set(row.get("prohibitedUses", []))):
            issues.append(f"support item {item_id} must retain universal non-effects")
        item_expiry = parse_time(row.get("expiresAt"), f"support item {item_id}.expiresAt", issues)
        if expiry and item_expiry and item_expiry > expiry:
            issues.append(f"support item {item_id} cannot outlive projection")

    allowed_recipients = set(support_profile.get("recipientClasses", []))
    recipient_rows = value.get("recipientProjections") if isinstance(value.get("recipientProjections"), list) else []
    for row in recipient_rows:
        if not isinstance(row, dict):
            issues.append("recipient projections must be objects")
            continue
        recipient = str(row.get("recipientRef"))
        if row.get("recipientClass") not in allowed_recipients:
            issues.append(f"recipient {recipient} class is not allowed for mode {mode_id}")
        if row.get("wholePersonaDisclosed") is not False:
            issues.append(f"recipient {recipient} may not receive a whole persona")
        refs = set(str(item) for item in row.get("supportItemRefs", []))
        if not refs.issubset(support_by_id):
            issues.append(f"recipient {recipient} uses unknown support item refs")

    privacy = value.get("privacy") if isinstance(value.get("privacy"), dict) else {}
    required_privacy = {
        "purposeLimited": True,
        "contentMinimized": True,
        "identityStored": False,
        "rawPromptStored": False,
        "privateReasoningStored": False,
        "secondaryUseAllowed": False,
    }
    if any(privacy.get(key) != expected for key, expected in required_privacy.items()):
        issues.append("privacy boundary must be purpose-limited, minimized, and content-safe")

    rubric_disposition = check_rubric(value.get("rubric"), catalogs, issues, "support rubric")
    metric_rows = (
        value.get("observations", {}).get("metricRecords", [])
        if isinstance(value.get("observations"), dict)
        else []
    )
    for row in metric_rows:
        if not isinstance(row, dict):
            issues.append("metric records must be objects")
            continue
        metric_id = str(row.get("metricId"))
        shape = catalogs["metricShapes"].get(metric_id)
        if shape is None:
            issues.append(f"unknown user-understanding metric: {metric_id}")
        state = row.get("state")
        if state in {"unavailable", "not_applicable"} and row.get("value") is not None:
            issues.append(f"metric {metric_id} must preserve null for {state}")
        if state == "observed" and row.get("value") is None:
            issues.append(f"observed metric {metric_id} requires a value")
        if shape in {"ratio", "rate"} and state == "observed":
            denominator = row.get("denominator")
            if not isinstance(denominator, (int, float)) or denominator <= 0:
                issues.append(f"metric {metric_id} requires a positive denominator")

    invalidation = value.get("invalidation") if isinstance(value.get("invalidation"), dict) else {}
    required_triggers = {"user_correction", "objective_change", "mode_change", "expiry"}
    if not required_triggers.issubset(set(invalidation.get("triggerIds", []))):
        issues.append("invalidation must include correction, objective, mode, and expiry")
    if invalidation.get("onUserCorrection") != "invalidate_affected_support_items":
        issues.append("user correction must invalidate affected support items")
    if invalidation.get("onModeChange") != "supersede_and_reproject":
        issues.append("mode change must supersede and reproject")

    terminal = value.get("terminal") if isinstance(value.get("terminal"), dict) else {}
    terminal_disposition = terminal.get("disposition")
    if (missing_required or unresolved_required) and terminal_disposition == "ready":
        issues.append("ready terminal cannot hide unresolved required mode lenses")
    if rubric_disposition == "require_context" and terminal_disposition != "require_context":
        issues.append("terminal must preserve rubric require_context")
    if rubric_disposition == "incompatible" and terminal_disposition != "incompatible":
        issues.append("terminal must preserve rubric incompatible")
    if terminal_disposition == "ready" and rubric_disposition != "ready":
        issues.append("ready terminal requires a ready rubric")
    return issues


def check_delivery(value: dict[str, Any], catalogs: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    check_common(value, DELIVERY_TOP_LEVEL, issues)
    if value.get("kind") != "mode-user-support-delivery-binding/v1":
        issues.append("kind must be mode-user-support-delivery-binding/v1")

    task = value.get("taskBinding") if isinstance(value.get("taskBinding"), dict) else {}
    if task.get("selectedMode") not in MODES:
        issues.append("delivery binding selectedMode must be one of the six modes")
    for field in ("requestRef", "objectiveRef", "objectiveRevision", "modeStateRevision"):
        if not task.get(field):
            issues.append(f"delivery binding requires taskBinding.{field}")

    support = value.get("supportProjection") if isinstance(value.get("supportProjection"), dict) else {}
    support_start = parse_time(support.get("validFrom"), "supportProjection.validFrom", issues)
    support_expiry = parse_time(support.get("expiresAt"), "supportProjection.expiresAt", issues)
    if support_start and support_expiry and (
        support_expiry <= support_start
        or (support_expiry - support_start).total_seconds() > 168 * 3600
    ):
        issues.append("delivery binding support projection must expire within 168 hours")

    contexts = value.get("audienceContexts") if isinstance(value.get("audienceContexts"), list) else []
    context_by_id: dict[str, dict[str, Any]] = {}
    allowed_individual_evidence = {"declared_preference", "observed_human_response"}
    allowed_team_evidence = {
        "team_owned_policy",
        "accepted_team_convention",
        "shared_environment_observation",
        "explicit_team_decision",
    }
    for row in contexts:
        if not isinstance(row, dict):
            issues.append("audience contexts must be objects")
            continue
        context_id = str(row.get("contextId"))
        if context_id in context_by_id:
            issues.append(f"duplicate audience context id: {context_id}")
        context_by_id[context_id] = row
        observed = parse_time(row.get("observedAt"), f"audience context {context_id}.observedAt", issues)
        expires = parse_time(row.get("expiresAt"), f"audience context {context_id}.expiresAt", issues)
        if observed and expires and expires <= observed:
            issues.append(f"audience context {context_id} must expire after observation")
        if support_expiry and expires and expires > support_expiry:
            issues.append(f"audience context {context_id} cannot outlive support projection")
        if row.get("identityStored") is not False:
            issues.append(f"audience context {context_id} must not store identity")
        if not row.get("selectedClaimRefs"):
            issues.append(f"audience context {context_id} requires selected claims")
        scope = row.get("scope")
        if scope == "individual":
            if row.get("evidenceClass") not in allowed_individual_evidence:
                issues.append(f"individual context {context_id} uses team or unsupported evidence")
            if row.get("representsTeam") is not False:
                issues.append(f"individual context {context_id} may not represent a team")
        elif scope == "team":
            if row.get("evidenceClass") not in allowed_team_evidence:
                issues.append(f"team context {context_id} uses individual or unsupported evidence")
            required_false = ("representsIndividualPreference", "singleMemberGeneralization")
            if any(row.get(field) is not False for field in required_false):
                issues.append(f"team context {context_id} may not become individual preference or single-member generalization")
            if row.get("dissentPreserved") is not True:
                issues.append(f"team context {context_id} must preserve dissent")
            for field in ("membershipSnapshotRef", "sharedEnvironmentRef", "boundedContextRefs"):
                if not row.get(field):
                    issues.append(f"team context {context_id} requires {field}")
        else:
            issues.append(f"audience context {context_id} requires individual or team scope")

    consumers = value.get("consumerBindings") if isinstance(value.get("consumerBindings"), list) else []
    consumer_ids: set[str] = set()
    consumer_refs: set[str] = set()
    for row in consumers:
        if not isinstance(row, dict):
            issues.append("consumer bindings must be objects")
            continue
        binding_id = str(row.get("consumerBindingId"))
        consumer_ref = str(row.get("consumerRef"))
        if binding_id in consumer_ids:
            issues.append(f"duplicate consumer binding id: {binding_id}")
        if consumer_ref in consumer_refs:
            issues.append(f"consumer ref must have one minimized binding: {consumer_ref}")
        consumer_ids.add(binding_id)
        consumer_refs.add(consumer_ref)
        selected_contexts = set(str(item) for item in row.get("selectedAudienceContextIds", []))
        if not selected_contexts or not selected_contexts.issubset(context_by_id):
            issues.append(f"consumer {consumer_ref} uses unknown or empty audience context selection")
        if not row.get("selectedSupportItemRefs"):
            issues.append(f"consumer {consumer_ref} requires selected support items")
        if row.get("wholeProfileDisclosed") is not False:
            issues.append(f"consumer {consumer_ref} may not receive a whole profile")
        consumer_expiry = parse_time(row.get("expiresAt"), f"consumer {consumer_ref}.expiresAt", issues)
        if support_expiry and consumer_expiry and consumer_expiry > support_expiry:
            issues.append(f"consumer {consumer_ref} cannot outlive support projection")

    privacy = value.get("privacy") if isinstance(value.get("privacy"), dict) else {}
    expected_privacy = {
        "purposeLimited": True,
        "minimumDisclosure": True,
        "identityStored": False,
        "rawInteractionStored": False,
        "secondaryUseAllowed": False,
    }
    if any(privacy.get(field) != expected for field, expected in expected_privacy.items()):
        issues.append("delivery binding privacy must be purpose-limited and minimized")

    rubric = value.get("rubricBinding") if isinstance(value.get("rubricBinding"), dict) else {}
    expected_rubric_ref = (
        "artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/"
        "vocabularies/user-understanding-delivery-rubric-policy.json"
    )
    if rubric.get("ref") != expected_rubric_ref:
        issues.append("delivery binding must use the governed timely rubric")
    if rubric.get("digest") != file_digest(DELIVERY_RUBRIC_CATALOG):
        issues.append("delivery rubric digest does not match the governed policy")
    if set(rubric.get("checkpointIds", [])) != DELIVERY_CHECKPOINTS:
        issues.append("delivery binding must retain every timely rubric checkpoint")
    if rubric.get("aggregateScoreAllowed") is not False:
        issues.append("delivery binding rubric may not use aggregate score")

    invalidation = value.get("invalidation") if isinstance(value.get("invalidation"), dict) else {}
    if not DELIVERY_INVALIDATION_TRIGGERS.issubset(set(invalidation.get("triggerIds", []))):
        issues.append("delivery binding must retain all consumer, context, correction, and expiry invalidation triggers")
    if invalidation.get("disposition") != "supersede_and_rebind_affected_consumers":
        issues.append("delivery invalidation must supersede and rebind affected consumers")
    return issues


def check(value: dict[str, Any]) -> list[str]:
    catalog_issues: list[str] = []
    catalogs = catalog_state(catalog_issues)
    kind = value.get("kind")
    if kind == "engineering-user-persona-projection/v1":
        return catalog_issues + check_persona(value, catalogs)
    if kind == "mode-user-support-projection/v1":
        return catalog_issues + check_support(value, catalogs)
    if kind == "mode-user-support-delivery-binding/v1":
        return catalog_issues + check_delivery(value, catalogs)
    return catalog_issues + ["unsupported record kind"]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--pretty", action="store_true")
    args = parser.parse_args()
    value = load_json(args.input)
    issues = check(value)
    report = {
        "input": str(args.input),
        "kind": value.get("kind"),
        "valid": not issues,
        "authorityEffect": "none",
        "issues": issues,
    }
    if args.pretty:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(json.dumps(report, ensure_ascii=False, separators=(",", ":")))
    return 0 if not issues else 1


if __name__ == "__main__":
    raise SystemExit(main())
