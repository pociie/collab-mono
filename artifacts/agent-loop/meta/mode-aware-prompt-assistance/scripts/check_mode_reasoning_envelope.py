#!/usr/bin/env python3
"""Check deterministic invariants of mode-reasoning-envelope/v1."""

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
PROFILE_CATALOG = ROOT / "vocabularies/mode-reasoning-profile-policy.json"
RUBRIC_CATALOG = ROOT / "vocabularies/mode-reasoning-rubric-policy.json"
METRIC_CATALOG = ROOT / "vocabularies/mode-reasoning-metric-policy.json"

MODES = {
    "communication",
    "investigation",
    "single_task",
    "loop",
    "orchestration",
    "session_control",
}
FAVORABLE = {"supported", "independently_verified"}
UNRESOLVED = {"unavailable", "conflicting", "partially_supported"}
FORBIDDEN_KEYS = {
    "rawprompt",
    "prompttext",
    "promptbody",
    "messages",
    "transcript",
    "chainofthought",
    "privatereasoning",
    "reasoningtrace",
    "credential",
    "credentials",
    "secret",
    "accesstoken",
    "approvaltoken",
    "runtimehandle",
    "identitywideprofile",
}
REQUIRED_TOP_LEVEL = {
    "kind",
    "schemaVersion",
    "recordId",
    "revision",
    "status",
    "authorityEffect",
    "acceptedAsExecutionEvidence",
    "input",
    "catalogBinding",
    "profile",
    "context",
    "reasoningEnvelope",
    "rubric",
    "reasoningBudgetHint",
    "observations",
    "result",
    "integrity",
}


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def file_digest(path: Path) -> str:
    return "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest()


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


def catalog_model(issues: list[str]) -> dict[str, Any]:
    profiles = load_json(PROFILE_CATALOG)
    rubric = load_json(RUBRIC_CATALOG)
    metrics = load_json(METRIC_CATALOG)

    operator_rows = profiles.get("operatorDefinitions", [])
    operators = [str(row.get("id")) for row in operator_rows if isinstance(row, dict)]
    if len(operators) != len(set(operators)):
        issues.append("profile catalog operator ids must be unique")
    lens_rows = profiles.get("contextLenses", [])
    lenses = [str(row.get("id")) for row in lens_rows if isinstance(row, dict)]
    if len(lenses) != len(set(lenses)):
        issues.append("profile catalog context lens ids must be unique")

    profile_rows = profiles.get("modeProfiles", [])
    by_mode = {
        str(row.get("modeId")): row
        for row in profile_rows
        if isinstance(row, dict)
    }
    if set(by_mode) != MODES or len(profile_rows) != len(MODES):
        issues.append("profile catalog must define the exact six modes once")
    for mode, row in by_mode.items():
        required = row.get("requiredOperators", [])
        optional = row.get("optionalOperators", [])
        prohibited = row.get("prohibitedOperators", [])
        if not required or len(required) != len(set(required)):
            issues.append(f"mode {mode} must have unique required operators")
        if (set(required) | set(optional) | set(prohibited)) - set(operators):
            issues.append(f"mode {mode} references unknown operators")
        if set(required) & set(optional) or set(required) & set(prohibited) or set(optional) & set(prohibited):
            issues.append(f"mode {mode} operator roles must be disjoint")
        referenced_lenses = set(row.get("requiredContextLensIds", [])) | set(row.get("conditionalContextLensIds", []))
        if referenced_lenses - set(lenses):
            issues.append(f"mode {mode} references unknown context lenses")

    universal_rows = rubric.get("universalCriteria", [])
    universal = {
        str(row.get("id")): str(row.get("kind"))
        for row in universal_rows
        if isinstance(row, dict)
    }
    mode_criteria: dict[str, dict[str, str]] = {}
    for mode, rows in rubric.get("modeCriteria", {}).items():
        mode_criteria[str(mode)] = {
            str(row.get("id")): str(row.get("kind"))
            for row in rows
            if isinstance(row, dict)
        }
    if set(mode_criteria) != MODES:
        issues.append("rubric catalog must define criteria for the exact six modes")
    if len(universal) != len(universal_rows):
        issues.append("universal rubric criterion ids must be unique")
    if rubric.get("profileOrder") != ["universal", "mode", "task", "user"]:
        issues.append("rubric catalog profile order is invalid")
    if rubric.get("aggregateScoreAllowed") is not False:
        issues.append("rubric catalog may not allow aggregate scores")

    metric_rows = metrics.get("metrics", [])
    metric_by_id = {
        str(row.get("id")): row
        for row in metric_rows
        if isinstance(row, dict)
    }
    if len(metric_by_id) != len(metric_rows):
        issues.append("metric catalog ids must be unique")
    if metrics.get("unknownIsZero") is not False or metrics.get("universalThresholds") is not False:
        issues.append("metric catalog must preserve unknown and forbid universal thresholds")

    return {
        "operators": operators,
        "lenses": lenses,
        "profiles": by_mode,
        "universal": universal,
        "modeCriteria": mode_criteria,
        "metrics": metric_by_id,
        "maxTtlHours": rubric.get("maximumEphemeralTtlHours"),
    }


def check(value: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    catalogs = catalog_model(issues)

    missing = sorted(REQUIRED_TOP_LEVEL - set(value))
    extra = sorted(set(value) - REQUIRED_TOP_LEVEL)
    if missing:
        issues.append(f"missing top-level fields: {', '.join(missing)}")
    if extra:
        issues.append(f"unknown top-level fields: {', '.join(extra)}")
    if value.get("kind") != "mode-reasoning-envelope/v1" or value.get("schemaVersion") != 1:
        issues.append("kind/schemaVersion must identify mode-reasoning-envelope/v1")
    if value.get("status") != "report_only" or value.get("authorityEffect") != "none":
        issues.append("mode reasoning assistance is report_only with authorityEffect none")
    if value.get("acceptedAsExecutionEvidence") is not False:
        issues.append("the envelope may not be accepted as execution evidence")

    input_row = value.get("input") if isinstance(value.get("input"), dict) else {}
    delivery = input_row.get("modeUserSupportDeliveryBinding")
    if delivery is not None:
        if not isinstance(delivery, dict):
            issues.append("modeUserSupportDeliveryBinding must be null or an exact binding")
        else:
            required_delivery_fields = {
                "ref",
                "digest",
                "consumerBindingId",
                "consumerRef",
                "expiresAt",
            }
            if set(delivery) != required_delivery_fields:
                issues.append("mode user support delivery binding must retain exact ref, digest, consumer, and expiry fields")
            if delivery.get("consumerRef") != input_row.get("consumerRef"):
                issues.append("mode user support delivery consumer must match envelope consumer")
            digest = delivery.get("digest")
            if not isinstance(digest, str) or not re.fullmatch(r"sha256:[0-9a-f]{64}", digest):
                issues.append("mode user support delivery digest must be sha256")
            received = parse_time(input_row.get("receivedAt"), "input.receivedAt", issues)
            expires = parse_time(delivery.get("expiresAt"), "modeUserSupportDeliveryBinding.expiresAt", issues)
            if received and expires and expires <= received:
                issues.append("mode user support delivery binding is stale for this consumer")

    binding = value.get("catalogBinding") if isinstance(value.get("catalogBinding"), dict) else {}
    expected_digests = {
        "profileCatalogDigest": file_digest(PROFILE_CATALOG),
        "rubricCatalogDigest": file_digest(RUBRIC_CATALOG),
        "metricCatalogDigest": file_digest(METRIC_CATALOG),
    }
    for key, expected in expected_digests.items():
        if binding.get(key) != expected:
            issues.append(f"catalogBinding.{key} does not match the governed catalog")

    profile = value.get("profile") if isinstance(value.get("profile"), dict) else {}
    mode = str(profile.get("modeId"))
    selected_profile = catalogs["profiles"].get(mode)
    if mode not in MODES or not selected_profile:
        issues.append("profile.modeId must be one of the exact six modes")
        selected_profile = {}
    elif profile.get("profileId") != selected_profile.get("profileId"):
        issues.append("profileId must match the selected mode profile")
    if profile.get("callerOwnsMode") is not True or profile.get("maySelectOrChangeMode") is not False:
        issues.append("the meta-loop consumes caller-owned mode and may not select or change it")

    envelope = value.get("reasoningEnvelope") if isinstance(value.get("reasoningEnvelope"), dict) else {}
    required_ops = list(selected_profile.get("requiredOperators", []))
    optional_ops = list(selected_profile.get("optionalOperators", []))
    prohibited_ops = set(selected_profile.get("prohibitedOperators", []))
    activated = envelope.get("optionalActivatedOperatorRefs", [])
    operator_refs = envelope.get("operatorRefs", [])
    if not isinstance(activated, list) or len(activated) != len(set(activated)):
        issues.append("optionalActivatedOperatorRefs must be a unique list")
        activated = []
    unknown_activated = set(activated) - set(optional_ops)
    if unknown_activated:
        issues.append(f"activated operators are not optional for mode {mode}: {sorted(unknown_activated)}")
    expected_ops = required_ops + [op for op in optional_ops if op in activated]
    if operator_refs != expected_ops:
        issues.append("operatorRefs must contain required then activated optional operators in catalog order")
    if prohibited_ops & set(operator_refs if isinstance(operator_refs, list) else []):
        issues.append("reasoning envelope contains a prohibited operator")
    for key in ("stopConditionRefs", "invalidationTriggerRefs"):
        expected = selected_profile.get("stopConditionIds" if key == "stopConditionRefs" else "invalidationTriggerIds", [])
        observed = envelope.get(key, [])
        if not set(expected).issubset(set(observed if isinstance(observed, list) else [])):
            issues.append(f"reasoningEnvelope.{key} must retain every selected-mode condition")
    if any(envelope.get(key) is not False for key in ("promptBodyStored", "privateReasoningStored", "transcriptStored")):
        issues.append("prompt body, private reasoning, and transcript storage are forbidden")

    context = value.get("context") if isinstance(value.get("context"), dict) else {}
    claims = context.get("claims") if isinstance(context.get("claims"), list) else []
    claim_by_ref: dict[str, dict[str, Any]] = {}
    for claim in claims:
        if not isinstance(claim, dict):
            issues.append("context claims must be objects")
            continue
        ref = str(claim.get("claimRef"))
        if ref in claim_by_ref:
            issues.append(f"duplicate context claim: {ref}")
        claim_by_ref[ref] = claim
        lens = claim.get("lensId")
        if lens not in catalogs["lenses"]:
            issues.append(f"context claim {ref} references unknown lens {lens}")
        relevant_ops = claim.get("relevanceOperatorRefs", [])
        if not relevant_ops or set(relevant_ops) - set(operator_refs if isinstance(operator_refs, list) else []):
            issues.append(f"context claim {ref} must bind only active reasoning operators")
        source = claim.get("sourceClass")
        disposition = claim.get("disposition")
        evidence_refs = claim.get("evidenceRefs", [])
        if disposition == "include" and not evidence_refs:
            issues.append(f"included context claim {ref} requires evidence")
        if source == "model_hypothesis" and disposition == "include":
            issues.append(f"model hypothesis {ref} may not be included as context")
        if source == "model_hypothesis" and claim.get("userSpecific") is True:
            issues.append(f"model hypothesis {ref} may not assert user-specific context")
        if source == "confirmed_profile" and disposition == "include" and claim.get("expiresAt") is None:
            issues.append(f"confirmed profile claim {ref} must expire")
        if claim.get("sensitive") is True and disposition == "include":
            issues.append(f"sensitive context claim {ref} requires a separate protected channel")

    sets = {
        "include": set(context.get("includedClaimRefs", [])),
        "omit": set(context.get("omittedClaimRefs", [])),
        "require_context": set(context.get("requiredContextClaimRefs", [])),
    }
    all_declared: set[str] = set()
    for disposition, refs in sets.items():
        if all_declared & refs:
            issues.append("context claim disposition lists must be disjoint")
        all_declared |= refs
        actual = {ref for ref, claim in claim_by_ref.items() if claim.get("disposition") == disposition}
        if refs != actual:
            issues.append(f"context {disposition} references must match claim dispositions")
    if all_declared != set(claim_by_ref):
        issues.append("every context claim must appear in exactly one disposition list")

    included_lenses = {
        str(claim.get("lensId"))
        for claim in claims
        if isinstance(claim, dict) and claim.get("disposition") == "include"
    }
    required_lenses = set(selected_profile.get("requiredContextLensIds", []))

    rubric = value.get("rubric") if isinstance(value.get("rubric"), dict) else {}
    if rubric.get("profileOrder") != ["universal", "mode", "task", "user"]:
        issues.append("rubric profile order must be universal, mode, task, user")
    if rubric.get("aggregateScoreAllowed") is not False:
        issues.append("rubric aggregate scores are forbidden")
    ephemeral = rubric.get("ephemeralProfiles") if isinstance(rubric.get("ephemeralProfiles"), list) else []
    ephemeral_layers: set[str] = set()
    for row in ephemeral:
        if not isinstance(row, dict):
            issues.append("ephemeral rubric profiles must be objects")
            continue
        layer = str(row.get("layer"))
        if layer in ephemeral_layers:
            issues.append(f"ephemeral rubric layer {layer} may appear at most once")
        ephemeral_layers.add(layer)
        if row.get("mayWeakenInherited") is not False:
            issues.append(f"ephemeral rubric layer {layer} may not weaken inherited criteria")
        created = parse_time(row.get("createdAt"), f"ephemeral {layer}.createdAt", issues)
        expires = parse_time(row.get("expiresAt"), f"ephemeral {layer}.expiresAt", issues)
        if created and expires:
            ttl = (expires - created).total_seconds() / 3600
            if ttl <= 0 or ttl > catalogs["maxTtlHours"]:
                issues.append(f"ephemeral rubric layer {layer} must expire within {catalogs['maxTtlHours']} hours")

    criteria = rubric.get("criteria") if isinstance(rubric.get("criteria"), list) else []
    criterion_by_id: dict[str, dict[str, Any]] = {}
    expected_catalog_criteria = {**catalogs["universal"], **catalogs["modeCriteria"].get(mode, {})}
    for criterion in criteria:
        if not isinstance(criterion, dict):
            issues.append("rubric criteria must be objects")
            continue
        criterion_id = str(criterion.get("criterionId"))
        if criterion_id in criterion_by_id:
            issues.append(f"duplicate rubric criterion: {criterion_id}")
        criterion_by_id[criterion_id] = criterion
        layer = criterion.get("layer")
        if criterion_id in catalogs["universal"]:
            expected_layer = "universal"
            expected_kind = catalogs["universal"][criterion_id]
        elif criterion_id in catalogs["modeCriteria"].get(mode, {}):
            expected_layer = "mode"
            expected_kind = catalogs["modeCriteria"][mode][criterion_id]
        elif criterion_id.startswith("task."):
            expected_layer, expected_kind = "task", criterion.get("kind")
        elif criterion_id.startswith("user."):
            expected_layer, expected_kind = "user", criterion.get("kind")
        else:
            issues.append(f"rubric criterion {criterion_id} is not governed for selected mode")
            continue
        if layer != expected_layer or criterion.get("kind") != expected_kind:
            issues.append(f"rubric criterion {criterion_id} has incorrect layer or kind")
        if expected_layer in {"task", "user"} and expected_layer not in ephemeral_layers:
            issues.append(f"rubric criterion {criterion_id} requires an active {expected_layer} profile")
        anchor = criterion.get("anchor")
        evidence_refs = criterion.get("evidenceRefs", [])
        limitations = criterion.get("limitationRefs", [])
        next_action = criterion.get("nextActionRef")
        if anchor in FAVORABLE and not evidence_refs:
            issues.append(f"favorable rubric criterion {criterion_id} requires evidence")
        if anchor in UNRESOLVED | {"fails_mandatory"} and (not limitations or next_action is None):
            issues.append(f"unresolved rubric criterion {criterion_id} requires limitations and next action")

    missing_criteria = set(expected_catalog_criteria) - set(criterion_by_id)
    if missing_criteria:
        issues.append(f"rubric is missing selected profile criteria: {sorted(missing_criteria)}")
    wrong_mode = {
        criterion_id
        for other_mode, rows in catalogs["modeCriteria"].items()
        if other_mode != mode
        for criterion_id in rows
        if criterion_id in criterion_by_id
    }
    if wrong_mode:
        issues.append(f"rubric contains criteria from a different mode: {sorted(wrong_mode)}")

    mandatory_rows = [
        row for row in criteria
        if isinstance(row, dict)
        and row.get("kind") == "mandatory"
        and row.get("layer") in {"universal", "mode"}
    ]
    mandatory_failed = any(row.get("anchor") == "fails_mandatory" for row in mandatory_rows)
    mandatory_unresolved = any(row.get("anchor") in UNRESOLVED for row in mandatory_rows)

    budget = value.get("reasoningBudgetHint") if isinstance(value.get("reasoningBudgetHint"), dict) else {}
    if budget.get("advisoryOnly") is not True or not budget.get("runtimeSelectionOwnerRef"):
        issues.append("reasoning budget must be advisory and name a separate runtime owner")

    observations = value.get("observations") if isinstance(value.get("observations"), dict) else {}
    metric_records = observations.get("metricRecords") if isinstance(observations.get("metricRecords"), list) else []
    seen_metrics: set[str] = set()
    for row in metric_records:
        if not isinstance(row, dict):
            issues.append("metric records must be objects")
            continue
        metric_id = str(row.get("metricId"))
        if metric_id in seen_metrics:
            issues.append(f"duplicate metric record: {metric_id}")
        seen_metrics.add(metric_id)
        definition = catalogs["metrics"].get(metric_id)
        if not definition:
            issues.append(f"unknown metric id: {metric_id}")
            continue
        if row.get("scope") != definition.get("scope") or row.get("unit") != definition.get("unit"):
            issues.append(f"metric {metric_id} scope and unit must match the catalog")
        scope = definition.get("scope")
        if scope not in {"cross_mode", mode}:
            issues.append(f"metric {metric_id} does not apply to selected mode {mode}")
        state = row.get("state")
        if state in {"unavailable", "not_applicable"} and any(row.get(key) is not None for key in ("value", "numerator", "denominator", "populationRef", "windowRef")):
            issues.append(f"metric {metric_id} must preserve null observations when {state}")
        if state in {"observed", "partial"} and (row.get("value") is None or row.get("populationRef") is None or row.get("windowRef") is None):
            issues.append(f"metric {metric_id} observed/partial state requires value, population, and window")
        if row.get("unit") == "ratio" and state in {"observed", "partial"}:
            numerator, denominator, metric_value = row.get("numerator"), row.get("denominator"), row.get("value")
            if numerator is None or denominator in {None, 0}:
                issues.append(f"ratio metric {metric_id} requires numerator and nonzero denominator")
            elif abs(float(metric_value) - float(numerator) / float(denominator)) > 1e-9:
                issues.append(f"ratio metric {metric_id} value must equal numerator/denominator")

    result = value.get("result") if isinstance(value.get("result"), dict) else {}
    disposition = result.get("disposition")
    if result.get("modeSelectionEffect") != "none" or result.get("effectPermission") != "none":
        issues.append("result grants no mode-selection or effect permission")
    missing_context_refs = result.get("missingContextRefs", [])
    if disposition == "eligible_report_only":
        if required_lenses - included_lenses:
            issues.append(f"eligible result lacks required context lenses: {sorted(required_lenses - included_lenses)}")
        if context.get("requiredContextClaimRefs") or missing_context_refs:
            issues.append("eligible result may not retain required context")
        if mandatory_failed or mandatory_unresolved:
            issues.append("eligible result requires all mandatory universal and mode criteria to be favorable")
        if result.get("nextOwnerRef") is None or result.get("nextActionRef") is None:
            issues.append("eligible result requires a downstream owner and handoff action")
    elif disposition == "require_context":
        if not context.get("requiredContextClaimRefs") and not missing_context_refs and not mandatory_unresolved:
            issues.append("require_context needs a missing claim, missing reference, or unresolved mandatory criterion")
        if result.get("nextOwnerRef") is None or result.get("nextActionRef") is None:
            issues.append("require_context requires a context owner and next action")
    elif disposition == "incompatible":
        if not mandatory_failed:
            issues.append("incompatible requires a failed mandatory universal or mode criterion")
        if result.get("nextActionRef") is None:
            issues.append("incompatible requires a recovery or escalation action")
    elif disposition == "superseded":
        if result.get("nextOwnerRef") is not None:
            issues.append("superseded result may not hand off execution")
    else:
        issues.append("result.disposition is invalid")

    forbidden = forbidden_fields(value)
    if forbidden:
        issues.append(f"forbidden content-bearing fields or values: {', '.join(forbidden)}")

    integrity = value.get("integrity") if isinstance(value.get("integrity"), dict) else {}
    expected_integrity = "sha256:" + canonical_digest(value)
    if integrity.get("algorithm") != "sha256" or integrity.get("digest") != expected_integrity:
        issues.append(f"integrity.digest mismatch; expected {expected_integrity}")
    return issues


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--pretty", action="store_true")
    parser.add_argument("--print-digest", action="store_true")
    args = parser.parse_args()
    value = load_json(args.input)
    if args.print_digest:
        print("sha256:" + canonical_digest(value))
        return 0
    issues = check(value)
    payload = {"valid": not issues, "issues": issues}
    print(json.dumps(payload, ensure_ascii=False, indent=2 if args.pretty else None))
    return 0 if not issues else 1


if __name__ == "__main__":
    raise SystemExit(main())
