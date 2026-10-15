"""Render provider-neutral, human-readable inter-agent communication."""

from __future__ import annotations

import hashlib
import html
import json
import re


MESSAGE_KINDS = {
    "instruction",
    "explanation",
    "question",
    "answer",
    "progress_update",
    "correction",
    "candidate_handoff",
    "validation_feedback",
    "completion_notice",
    "stop_notice",
}
MILESTONE_ORDER = [
    "delivery",
    "acknowledgement",
    "semantic_alignment",
    "application",
    "verification",
    "acceptance",
    "ownership_transfer",
    "settlement",
]
STAGE_STATES = {
    "delivery": {"not_observed", "delivered", "failed", "held"},
    "acknowledgement": {"not_observed", "acknowledged", "rejected", "held"},
    "semantic_alignment": {
        "not_evaluated", "aligned", "aligned_with_qualifications", "misaligned", "held"
    },
    "application": {"not_observed", "applied", "held"},
    "verification": {"not_observed", "passed", "failed", "held"},
    "acceptance": {"not_observed", "accepted", "rejected", "held"},
    "ownership_transfer": {"not_observed", "transferred", "retained", "held"},
    "settlement": {"not_observed", "settled", "retained", "held"},
}
INITIAL_STATES = {
    "delivery": "not_observed",
    "acknowledgement": "not_observed",
    "semantic_alignment": "not_evaluated",
    "application": "not_observed",
    "verification": "not_observed",
    "acceptance": "not_observed",
    "ownership_transfer": "not_observed",
    "settlement": "not_observed",
}
SUCCESS_STATES = {
    "delivery": {"delivered"},
    "acknowledgement": {"acknowledged"},
    "semantic_alignment": {"aligned", "aligned_with_qualifications"},
    "application": {"applied"},
    "verification": {"passed"},
    "acceptance": {"accepted"},
    "ownership_transfer": {"transferred", "retained"},
    "settlement": {"settled", "retained"},
}
FAILURE_STATES = {
    "delivery": {"failed", "held"},
    "acknowledgement": {"rejected", "held"},
    "semantic_alignment": {"misaligned", "held"},
    "application": {"held"},
    "verification": {"failed", "held"},
    "acceptance": {"rejected", "held"},
    "ownership_transfer": {"held"},
    "settlement": {"held"},
}
WAIT_DISPOSITIONS = {
    "delivery": "ready_to_deliver",
    "acknowledgement": "await_acknowledgement",
    "semantic_alignment": "await_semantic_alignment",
    "application": "await_application",
    "verification": "await_verification",
    "acceptance": "await_acceptance",
    "ownership_transfer": "await_ownership_transfer",
    "settlement": "await_settlement",
}
TITLES = {
    "instruction": "Instruction",
    "explanation": "Explanation",
    "question": "Question",
    "answer": "Answer",
    "progress_update": "Progress update",
    "correction": "Correction",
    "candidate_handoff": "Candidate handoff",
    "validation_feedback": "Validation feedback",
    "completion_notice": "Completion notice",
    "stop_notice": "Stop notice",
}
SHA256 = re.compile(r"^sha256:[0-9a-f]{64}$")
PLACEHOLDER = re.compile(r"(?:\b(?:TODO|TBD|FIXME)\b|<[^>\n]+>|\{\{[^}\n]+\}\})", re.IGNORECASE)
SENTENCE_ENDINGS = (".", "?", "!", "。", "？", "！")


def _digest(value):
    encoded = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return f"sha256:{hashlib.sha256(encoded).hexdigest()}"


def _string(value, name):
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{name} must be a non-empty string")
    return value.strip()


def _digest_string(value, name):
    if not isinstance(value, str) or SHA256.fullmatch(value) is None:
        raise ValueError(f"{name} must be a sha256 content digest")
    return value


def _exact_keys(value, expected, name):
    actual = set(value)
    expected = set(expected)
    if actual != expected:
        missing = sorted(expected - actual)
        extra = sorted(actual - expected)
        raise ValueError(f"{name} keys mismatch; missing={missing}; extra={extra}")


def _sentence(value, name):
    value = " ".join(_string(value, name).split())
    if PLACEHOLDER.search(value):
        raise ValueError(f"{name} contains an unresolved placeholder")
    if not value.endswith(SENTENCE_ENDINGS):
        raise ValueError(f"{name} must end with sentence punctuation")
    return value


def _label(value, name):
    value = _string(value, name)
    if len(value) > 80:
        raise ValueError(f"{name} must not exceed 80 characters")
    if PLACEHOLDER.search(value):
        raise ValueError(f"{name} contains an unresolved placeholder")
    return value


def _unique_strings(value, name, *, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item.strip() for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    normalized = [item.strip() for item in value]
    if non_empty and not normalized:
        raise ValueError(f"{name} must not be empty")
    if len(normalized) != len(set(normalized)):
        raise ValueError(f"{name} must not contain duplicates")
    return normalized


def _render_list_markdown(items):
    return "\n".join(f"{index}. {item}" for index, item in enumerate(items, start=1))


def _render_evidence_markdown(items):
    return "\n".join(
        f"{index}. {item['statement']} Refs: {', '.join(item['refs'])}."
        for index, item in enumerate(items, start=1)
    )


def _html_id(communication_id, suffix):
    base = re.sub(r"[^a-zA-Z0-9_-]+", "-", communication_id).strip("-") or "communication"
    return f"{base}-{suffix}"


def _render_human_view(record, disposition, reason_codes):
    title = TITLES[record["communicationKind"]]
    narrative = record["narrative"]
    evidence = narrative["evidence"]
    observers = record["participants"]["observerRoleIds"]
    observer_text = ", ".join(observers) if observers else "None declared"
    required_text = ", ".join(record["requiredMilestones"])
    lifecycle_text = "; ".join(
        f"{name}={record['lifecycleObservations'][name]['state']}"
        for name in MILESTONE_ORDER
    )
    reason_text = ", ".join(reason_codes) if reason_codes else "none"
    ui = record["sessionUiProjection"]
    ui_intents = ", ".join(ui["controlRequest"]["intents"]) or "none"
    ui_text = (
        f"Session title: {ui['display']['sessionTitle']}. "
        f"Worker label: {ui['display']['workerLabel']}. "
        f"Activity: {ui['display']['activitySummary']} "
        f"Handoff: {ui['display']['handoffSummary']} "
        f"UI observation: {ui['observation']['state']}. "
        f"Requested control intents: {ui_intents}. "
        "The observation is not control evidence, and terminal text is not a control plane."
    )

    plain_text = "\n".join([
        title,
        f"From: {record['participants']['sourceRoleId']}",
        f"To: {record['participants']['targetRoleId']}",
        f"Materiality: {record['materiality']}",
        "",
        "Situation",
        narrative["situation"],
        "",
        "Intent",
        narrative["intent"],
        "",
        "Constraints",
        _render_list_markdown(narrative["constraints"]),
        "",
        "Evidence",
        _render_evidence_markdown(evidence),
        "",
        "Next action",
        narrative["nextAction"],
        "",
        "Reply or completion condition",
        narrative["replyOrCompletionCondition"],
        "",
        "Session UI projection",
        ui_text,
        "",
        "Observation boundary",
        f"Observers: {observer_text}. Observers may report evidence-bound mismatches but cannot speak for either participant or an external decision owner.",
        "",
        "Lifecycle",
        f"Disposition: {disposition}.",
        f"Required milestones: {required_text}.",
        f"Observed states: {lifecycle_text}.",
        f"Reason codes: {reason_text}.",
    ])

    markdown = "\n".join([
        f"# {title}",
        "",
        f"- From: `{record['participants']['sourceRoleId']}`",
        f"- To: `{record['participants']['targetRoleId']}`",
        f"- Materiality: `{record['materiality']}`",
        "",
        "## Situation",
        "",
        narrative["situation"],
        "",
        "## Intent",
        "",
        narrative["intent"],
        "",
        "## Constraints",
        "",
        _render_list_markdown(narrative["constraints"]),
        "",
        "## Evidence",
        "",
        _render_evidence_markdown(evidence),
        "",
        "## Next action",
        "",
        narrative["nextAction"],
        "",
        "## Reply or completion condition",
        "",
        narrative["replyOrCompletionCondition"],
        "",
        "## Session UI projection",
        "",
        ui_text,
        "",
        "## Observation boundary",
        "",
        f"Observers: {observer_text}. Observers may report evidence-bound mismatches but cannot speak for either participant or an external decision owner.",
        "",
        "## Lifecycle",
        "",
        f"Disposition: `{disposition}`. Required milestones: {required_text}. Observed states: {lifecycle_text}. Reason codes: {reason_text}.",
    ])

    section_ids = {
        name: _html_id(record["communicationId"], name)
        for name in ["situation", "intent", "constraints", "next-action", "reply", "session-ui", "boundary"]
    }
    esc = html.escape
    constraints_html = "".join(f"<li>{esc(item)}</li>" for item in narrative["constraints"])
    evidence_html = "".join(
        "<li>"
        f"<p>{esc(item['statement'])}</p>"
        f"<p><strong>Refs:</strong> {esc(', '.join(item['refs']))}.</p>"
        "</li>"
        for item in evidence
    )
    html_view = "".join([
        f'<article data-communication-kind="{esc(record["communicationKind"])}">',
        "<header>",
        f"<h1>{esc(title)}</h1>",
        "<dl>",
        f"<dt>From</dt><dd>{esc(record['participants']['sourceRoleId'])}</dd>",
        f"<dt>To</dt><dd>{esc(record['participants']['targetRoleId'])}</dd>",
        f"<dt>Materiality</dt><dd>{esc(record['materiality'])}</dd>",
        "</dl>",
        "</header>",
        f'<section aria-labelledby="{section_ids["situation"]}"><h2 id="{section_ids["situation"]}">Situation</h2><p>{esc(narrative["situation"])}</p></section>',
        f'<section aria-labelledby="{section_ids["intent"]}"><h2 id="{section_ids["intent"]}">Intent</h2><p>{esc(narrative["intent"])}</p></section>',
        f'<section aria-labelledby="{section_ids["constraints"]}"><h2 id="{section_ids["constraints"]}">Constraints</h2><ol>{constraints_html}</ol></section>',
        f"<figure><figcaption>Evidence</figcaption><ol>{evidence_html}</ol></figure>",
        f'<section aria-labelledby="{section_ids["next-action"]}"><h2 id="{section_ids["next-action"]}">Next action</h2><p>{esc(narrative["nextAction"])}</p></section>',
        f'<section aria-labelledby="{section_ids["reply"]}"><h2 id="{section_ids["reply"]}">Reply or completion condition</h2><p>{esc(narrative["replyOrCompletionCondition"])}</p></section>',
        f'<section aria-labelledby="{section_ids["session-ui"]}"><h2 id="{section_ids["session-ui"]}">Session UI projection</h2><p>{esc(ui_text)}</p></section>',
        f'<aside aria-labelledby="{section_ids["boundary"]}"><h2 id="{section_ids["boundary"]}">Observation boundary</h2><p>Observers: {esc(observer_text)}. Observers may report evidence-bound mismatches but cannot speak for either participant or an external decision owner.</p></aside>',
        f"<footer><p>Disposition: {esc(disposition)}.</p><p>Required milestones: {esc(required_text)}.</p><p>Observed states: {esc(lifecycle_text)}.</p><p>Reason codes: {esc(reason_text)}.</p></footer>",
        "</article>",
    ])
    return {"plainText": plain_text, "markdown": markdown, "html": html_view}


def _lifecycle_disposition(required_milestones, observations):
    reasons = []
    for milestone in MILESTONE_ORDER:
        if milestone not in required_milestones:
            continue
        state = observations[milestone]["state"]
        if state in FAILURE_STATES[milestone]:
            return "hold", [f"{milestone}_{state}"]
        if state not in SUCCESS_STATES[milestone]:
            return WAIT_DISPOSITIONS[milestone], [f"{milestone}_not_observed"]
        if milestone == "semantic_alignment" and state == "aligned_with_qualifications":
            reasons.append("semantic_alignment_qualified")
    return "complete", reasons


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    _exact_keys(payload, {
        "requestRevision", "communicationId", "communicationKind", "materiality",
        "context", "participants", "narrative", "sessionUiProjection",
        "requiredMilestones", "lifecycleObservations", "adapterEvidenceRefs",
    }, "payload")
    revision = _string(payload.get("requestRevision"), "requestRevision")
    communication_id = _string(payload.get("communicationId"), "communicationId")
    kind = payload.get("communicationKind")
    if kind not in MESSAGE_KINDS:
        raise ValueError("communicationKind is unsupported")
    materiality = payload.get("materiality")
    if materiality not in {"informational", "material"}:
        raise ValueError("materiality is unsupported")

    context = payload.get("context")
    if not isinstance(context, dict):
        raise ValueError("context must be an object")
    _exact_keys(context, {
        "objectiveRef", "operationRef", "subjectRef", "sourceRevision", "sourceDigest"
    }, "context")
    normalized_context = {
        "objectiveRef": _string(context.get("objectiveRef"), "context.objectiveRef"),
        "operationRef": _string(context.get("operationRef"), "context.operationRef"),
        "subjectRef": _string(context.get("subjectRef"), "context.subjectRef"),
        "sourceRevision": _string(context.get("sourceRevision"), "context.sourceRevision"),
        "sourceDigest": _digest_string(context.get("sourceDigest"), "context.sourceDigest"),
    }

    participants = payload.get("participants")
    if not isinstance(participants, dict):
        raise ValueError("participants must be an object")
    _exact_keys(
        participants, {"sourceRoleId", "targetRoleId", "observerRoleIds"}, "participants"
    )
    source_role = _string(participants.get("sourceRoleId"), "participants.sourceRoleId")
    target_role = _string(participants.get("targetRoleId"), "participants.targetRoleId")
    if source_role == target_role:
        raise ValueError("source and target roles must be distinct")
    observers = sorted(_unique_strings(
        participants.get("observerRoleIds"), "participants.observerRoleIds"
    ))
    overlap = sorted({source_role, target_role} & set(observers))
    if overlap:
        raise ValueError(f"observer roles must be distinct from participants: {overlap}")

    narrative = payload.get("narrative")
    if not isinstance(narrative, dict):
        raise ValueError("narrative must be an object")
    _exact_keys(narrative, {
        "situation", "intent", "constraints", "evidence", "nextAction",
        "replyOrCompletionCondition",
    }, "narrative")
    constraints = [
        _sentence(item, f"narrative.constraints[{index}]")
        for index, item in enumerate(narrative.get("constraints", []))
    ]
    if not constraints:
        raise ValueError("narrative.constraints must not be empty")
    evidence_value = narrative.get("evidence")
    if not isinstance(evidence_value, list) or not evidence_value:
        raise ValueError("narrative.evidence must be a non-empty array")
    evidence = []
    for index, item in enumerate(evidence_value):
        if not isinstance(item, dict):
            raise ValueError(f"narrative.evidence[{index}] must be an object")
        _exact_keys(item, {"statement", "refs"}, f"narrative.evidence[{index}]")
        refs = sorted(_unique_strings(
            item.get("refs"), f"narrative.evidence[{index}].refs", non_empty=True
        ))
        evidence.append({
            "statement": _sentence(
                item.get("statement"), f"narrative.evidence[{index}].statement"
            ),
            "refs": refs,
        })
    evidence.sort(key=lambda item: (item["statement"], item["refs"]))
    normalized_narrative = {
        "situation": _sentence(narrative.get("situation"), "narrative.situation"),
        "intent": _sentence(narrative.get("intent"), "narrative.intent"),
        "constraints": constraints,
        "evidence": evidence,
        "nextAction": _sentence(narrative.get("nextAction"), "narrative.nextAction"),
        "replyOrCompletionCondition": _sentence(
            narrative.get("replyOrCompletionCondition"),
            "narrative.replyOrCompletionCondition",
        ),
    }

    raw_ui = payload.get("sessionUiProjection")
    if not isinstance(raw_ui, dict):
        raise ValueError("sessionUiProjection must be an object")
    _exact_keys(
        raw_ui, {"projectionId", "display", "observation", "controlRequest"},
        "sessionUiProjection",
    )
    display = raw_ui.get("display")
    if not isinstance(display, dict):
        raise ValueError("sessionUiProjection.display must be an object")
    _exact_keys(display, {
        "sessionTitle", "workerLabel", "activitySummary", "handoffSummary"
    }, "sessionUiProjection.display")
    normalized_display = {
        "sessionTitle": _label(
            display.get("sessionTitle"), "sessionUiProjection.display.sessionTitle"
        ),
        "workerLabel": _label(
            display.get("workerLabel"), "sessionUiProjection.display.workerLabel"
        ),
        "activitySummary": _sentence(
            display.get("activitySummary"),
            "sessionUiProjection.display.activitySummary",
        ),
        "handoffSummary": _sentence(
            display.get("handoffSummary"),
            "sessionUiProjection.display.handoffSummary",
        ),
    }
    raw_ui_observation = raw_ui.get("observation")
    if not isinstance(raw_ui_observation, dict):
        raise ValueError("sessionUiProjection.observation must be an object")
    _exact_keys(raw_ui_observation, {
        "state", "evidenceClass", "evidenceRef", "evidenceDigest"
    }, "sessionUiProjection.observation")
    ui_state = raw_ui_observation.get("state")
    if ui_state not in {"not_observed", "visible", "hidden", "stale", "unknown"}:
        raise ValueError("sessionUiProjection.observation.state is unsupported")
    ui_evidence_class = raw_ui_observation.get("evidenceClass")
    ui_evidence_ref = raw_ui_observation.get("evidenceRef")
    ui_evidence_digest = raw_ui_observation.get("evidenceDigest")
    if ui_state in {"not_observed", "unknown"}:
        if ui_evidence_class != "none":
            raise ValueError("unobserved UI state must use evidenceClass none")
        if ui_evidence_ref is not None or ui_evidence_digest is not None:
            raise ValueError("unobserved UI state cannot claim evidence")
    else:
        if ui_evidence_class not in {"ui_inventory", "ui_receipt"}:
            raise ValueError("observed UI state requires UI inventory or receipt evidence")
        ui_evidence_ref = _string(
            ui_evidence_ref, "sessionUiProjection.observation.evidenceRef"
        )
        ui_evidence_digest = _digest_string(
            ui_evidence_digest, "sessionUiProjection.observation.evidenceDigest"
        )
    raw_control = raw_ui.get("controlRequest")
    if not isinstance(raw_control, dict):
        raise ValueError("sessionUiProjection.controlRequest must be an object")
    _exact_keys(raw_control, {"intents"}, "sessionUiProjection.controlRequest")
    ui_intents = sorted(_unique_strings(
        raw_control.get("intents"), "sessionUiProjection.controlRequest.intents"
    ))
    allowed_ui_intents = {
        "rename_surface",
        "open_adjacent_surface",
        "focus_surface",
        "set_layout_ratio",
    }
    unknown_ui_intents = sorted(set(ui_intents) - allowed_ui_intents)
    if unknown_ui_intents:
        raise ValueError(
            f"sessionUiProjection.controlRequest.intents contains unsupported values: {unknown_ui_intents}"
        )
    normalized_ui = {
        "projectionId": _string(
            raw_ui.get("projectionId"), "sessionUiProjection.projectionId"
        ),
        "display": normalized_display,
        "observation": {
            "state": ui_state,
            "evidenceClass": ui_evidence_class,
            "evidenceRef": ui_evidence_ref,
            "evidenceDigest": ui_evidence_digest,
        },
        "controlRequest": {
            "intents": ui_intents,
            "resolutionStatus": (
                "requires_external_tool_resolution" if ui_intents else "not_requested"
            ),
        },
        "boundary": "observation_is_not_control_and_terminal_text_is_not_control_evidence",
        "persistencePolicy": "runtime_private",
    }
    normalized_ui["projectionDigest"] = _digest(normalized_ui)

    required_milestones = _unique_strings(
        payload.get("requiredMilestones"), "requiredMilestones", non_empty=True
    )
    unknown_milestones = sorted(set(required_milestones) - set(MILESTONE_ORDER))
    if unknown_milestones:
        raise ValueError(f"requiredMilestones contains unsupported values: {unknown_milestones}")
    required_milestones = [
        milestone for milestone in MILESTONE_ORDER if milestone in required_milestones
    ]
    mandatory = {"delivery"}
    if materiality == "material":
        mandatory.update({"acknowledgement", "semantic_alignment"})
    missing_mandatory = sorted(mandatory - set(required_milestones))
    if missing_mandatory:
        raise ValueError(
            f"requiredMilestones omits mandatory values: {missing_mandatory}"
        )

    raw_observations = payload.get("lifecycleObservations")
    if not isinstance(raw_observations, dict):
        raise ValueError("lifecycleObservations must be an object")
    if set(raw_observations) != set(MILESTONE_ORDER):
        raise ValueError("lifecycleObservations must contain every lifecycle milestone exactly once")
    observations = {}
    for milestone in MILESTONE_ORDER:
        observation = raw_observations[milestone]
        if not isinstance(observation, dict):
            raise ValueError(f"lifecycleObservations.{milestone} must be an object")
        _exact_keys(
            observation, {"state", "evidenceRef", "evidenceDigest"},
            f"lifecycleObservations.{milestone}",
        )
        state = observation.get("state")
        if state not in STAGE_STATES[milestone]:
            raise ValueError(f"lifecycleObservations.{milestone}.state is unsupported")
        evidence_ref = observation.get("evidenceRef")
        evidence_digest = observation.get("evidenceDigest")
        initial = state == INITIAL_STATES[milestone]
        if initial and (evidence_ref is not None or evidence_digest is not None):
            raise ValueError(
                f"lifecycleObservations.{milestone} initial state cannot claim evidence"
            )
        if not initial:
            evidence_ref = _string(
                evidence_ref, f"lifecycleObservations.{milestone}.evidenceRef"
            )
            evidence_digest = _digest_string(
                evidence_digest, f"lifecycleObservations.{milestone}.evidenceDigest"
            )
        observations[milestone] = {
            "state": state,
            "evidenceRef": evidence_ref,
            "evidenceDigest": evidence_digest,
        }

    adapter_evidence_refs = sorted(_unique_strings(
        payload.get("adapterEvidenceRefs"), "adapterEvidenceRefs"
    ))
    normalized = {
        "communicationId": communication_id,
        "requestRevision": revision,
        "communicationKind": kind,
        "materiality": materiality,
        "context": normalized_context,
        "participants": {
            "sourceRoleId": source_role,
            "targetRoleId": target_role,
            "observerRoleIds": observers,
        },
        "narrative": normalized_narrative,
        "sessionUiProjection": normalized_ui,
        "requiredMilestones": required_milestones,
        "lifecycleObservations": observations,
        "adapterEvidenceRefs": adapter_evidence_refs,
    }
    message_digest = _digest({
        key: normalized[key]
        for key in [
            "communicationId", "requestRevision", "communicationKind", "materiality",
            "context", "participants", "narrative", "sessionUiProjection",
            "requiredMilestones",
        ]
    })
    disposition, reason_codes = _lifecycle_disposition(required_milestones, observations)
    human_view = _render_human_view(normalized, disposition, reason_codes)
    portable_receipt = {
        "communicationId": communication_id,
        "requestRevision": revision,
        "messageDigest": message_digest,
        "communicationKind": kind,
        "materiality": materiality,
        "context": normalized_context,
        "participants": normalized["participants"],
        "requiredMilestones": required_milestones,
        "lifecycleStates": {
            milestone: observations[milestone]["state"] for milestone in MILESTONE_ORDER
        },
        "lifecycleEvidence": {
            milestone: {
                "evidenceRef": observations[milestone]["evidenceRef"],
                "evidenceDigest": observations[milestone]["evidenceDigest"],
            }
            for milestone in MILESTONE_ORDER
        },
        "adapterEvidenceRefs": adapter_evidence_refs,
        "sessionUiProjection": {
            "projectionId": normalized_ui["projectionId"],
            "projectionDigest": normalized_ui["projectionDigest"],
            "observationState": normalized_ui["observation"]["state"],
            "controlResolutionStatus": normalized_ui["controlRequest"]["resolutionStatus"],
            "requestedIntentCount": len(normalized_ui["controlRequest"]["intents"]),
            "boundary": normalized_ui["boundary"],
        },
        "disposition": disposition,
        "reasonCodes": reason_codes,
        "contentPolicy": "refs_digests_states_only",
        "authorityEffect": "none",
    }
    return {
        "kind": "human-communication-projection-decision/v1",
        "communicationId": communication_id,
        "requestRevision": revision,
        "status": "hold" if disposition == "hold" else "ready",
        "disposition": disposition,
        "reasonCodes": reason_codes,
        "messageDigest": message_digest,
        "normalizedRecord": {
            "record": normalized,
            "persistencePolicy": "runtime_private",
        },
        "sessionUiProjection": normalized_ui,
        "humanView": {
            **human_view,
            "persistencePolicy": "runtime_private",
        },
        "portableReceipt": portable_receipt,
        "authorityEffect": "none",
        "runtimeEffect": "none",
    }
