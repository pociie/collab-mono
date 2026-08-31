"""Materialize a complete mode, Architecture, agreement, and Swarm decision space."""

import hashlib
import json
import re


MODES = {
    "communication", "investigation", "single_task", "loop",
    "orchestration", "session_control",
}
PATTERNS = {
    "pipeline", "generator_validator", "fan_out_fan_in", "expert_pool",
    "supervisor", "hierarchical_delegation",
}
QUALIFICATIONS = {"eligible", "rejected", "not_applicable", "require_context"}
DIGEST = re.compile(r"^[0-9a-f]{64}$")


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _closed(value, fields, path):
    _require(isinstance(value, dict) and set(value) == fields, f"{path} fields must be closed")
    return value


def _ref(value, path, nullable=False):
    if nullable and value is None:
        return None
    _require(
        isinstance(value, str) and value and not value.startswith(("/", "~", "file:"))
        and "\\" not in value and ".." not in value.split("/"),
        f"{path} must be portable",
    )
    return value


def _digest(value, path):
    _require(isinstance(value, str) and DIGEST.fullmatch(value), f"{path} must be sha256")
    return value


def _strings(value, path, allowed=None):
    _require(isinstance(value, list), f"{path} must be an array")
    _require(all(isinstance(item, str) and item for item in value), f"{path} must contain strings")
    _require(len(value) == len(set(value)), f"{path} must be unique")
    result = set(value)
    if allowed is not None:
        _require(result.issubset(allowed), f"{path} contains an unsupported value")
    return result


def _qualification(record, path):
    value = record["qualification"]
    _require(value in QUALIFICATIONS, f"{path}.qualification is unsupported")
    reasons = _strings(record["reasonCodes"], f"{path}.reasonCodes")
    if value == "eligible":
        _require(not reasons, f"{path} eligible qualification cannot have reason codes")
    else:
        _require(bool(reasons), f"{path} non-eligible qualification requires reason codes")
    return value, reasons


def _identity_digest(mode_id, architecture_ref, policy_ref, swarm_ref):
    value = {
        "modeId": mode_id,
        "agentArchitectureRef": architecture_ref,
        "coordinationPolicyRef": policy_ref,
        "agentSwarmRef": swarm_ref,
    }
    canonical = json.dumps(value, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode()).hexdigest()


def resolve(payload):
    root = _closed(
        payload,
        {
            "worksetRef", "worksetRevision", "worksetSha256", "modes",
            "architectures", "agreementPolicies", "expectedSwarmRefs",
            "swarmCandidates", "selectedCombination",
        },
        "request",
    )
    workset_ref = _ref(root["worksetRef"], "worksetRef")
    workset_revision = _ref(root["worksetRevision"], "worksetRevision")
    workset_digest = _digest(root["worksetSha256"], "worksetSha256")

    modes = {}
    _require(isinstance(root["modes"], list), "modes must be an array")
    for index, raw in enumerate(root["modes"]):
        value = _closed(raw, {"modeId", "qualification", "reasonCodes"}, f"modes[{index}]")
        mode_id = value["modeId"]
        _require(mode_id in MODES and mode_id not in modes, "mode ids must be the exact unique six-mode set")
        qualification, reasons = _qualification(value, f"modes[{index}]")
        modes[mode_id] = {"qualification": qualification, "reasonCodes": reasons}
    _require(set(modes) == MODES, "modes must be the exact six-mode set")

    architectures = {}
    pattern_ids = set()
    _require(isinstance(root["architectures"], list), "architectures must be an array")
    for index, raw in enumerate(root["architectures"]):
        value = _closed(
            raw,
            {
                "architectureRef", "architectureSha256", "patternId",
                "compatibleModes", "qualification", "reasonCodes",
            },
            f"architectures[{index}]",
        )
        ref = _ref(value["architectureRef"], f"architectures[{index}].architectureRef")
        _require(ref not in architectures, "architecture refs must be unique")
        pattern = value["patternId"]
        _require(pattern in PATTERNS and pattern not in pattern_ids, "architectures must cover each Architecture pattern exactly once")
        pattern_ids.add(pattern)
        qualification, reasons = _qualification(value, f"architectures[{index}]")
        architectures[ref] = {
            "sha256": _digest(value["architectureSha256"], f"architectures[{index}].architectureSha256"),
            "patternId": pattern,
            "compatibleModes": _strings(value["compatibleModes"], f"architectures[{index}].compatibleModes", MODES),
            "qualification": qualification,
            "reasonCodes": reasons,
        }
    _require(pattern_ids == PATTERNS and len(architectures) == 6, "architectures must be the exact six-pattern set")

    policies = {}
    policy_patterns = set()
    _require(isinstance(root["agreementPolicies"], list), "agreementPolicies must be an array")
    for index, raw in enumerate(root["agreementPolicies"]):
        value = _closed(
            raw,
            {
                "policyRef", "policySha256", "patternId", "agreementMechanism",
                "compatibleModes", "qualification", "reasonCodes",
            },
            f"agreementPolicies[{index}]",
        )
        ref = _ref(value["policyRef"], f"agreementPolicies[{index}].policyRef")
        _require(ref not in policies, "agreement policy refs must be unique")
        pattern = value["patternId"]
        _require(pattern in PATTERNS and pattern not in policy_patterns, "agreement policies must cover each Architecture pattern exactly once")
        policy_patterns.add(pattern)
        mechanism = _ref(value["agreementMechanism"], f"agreementPolicies[{index}].agreementMechanism")
        qualification, reasons = _qualification(value, f"agreementPolicies[{index}]")
        policies[ref] = {
            "sha256": _digest(value["policySha256"], f"agreementPolicies[{index}].policySha256"),
            "patternId": pattern,
            "agreementMechanism": mechanism,
            "compatibleModes": _strings(value["compatibleModes"], f"agreementPolicies[{index}].compatibleModes", MODES),
            "qualification": qualification,
            "reasonCodes": reasons,
        }
    _require(policy_patterns == PATTERNS and len(policies) == 6, "agreement policies must be the exact six-pattern set")

    expected_swarm_refs = _strings(root["expectedSwarmRefs"], "expectedSwarmRefs")
    swarms = {}
    _require(isinstance(root["swarmCandidates"], list), "swarmCandidates must be an array")
    for index, raw in enumerate(root["swarmCandidates"]):
        value = _closed(
            raw,
            {
                "swarmRef", "swarmSha256", "compatibleArchitectureRefs",
                "compatiblePolicyRefs", "compatibleModes", "qualification",
                "reasonCodes",
            },
            f"swarmCandidates[{index}]",
        )
        ref = _ref(value["swarmRef"], f"swarmCandidates[{index}].swarmRef")
        _require(ref not in swarms, "swarm refs must be unique")
        architecture_refs = _strings(value["compatibleArchitectureRefs"], f"swarmCandidates[{index}].compatibleArchitectureRefs")
        policy_refs = _strings(value["compatiblePolicyRefs"], f"swarmCandidates[{index}].compatiblePolicyRefs")
        _require(architecture_refs.issubset(architectures), "swarm compatibleArchitectureRefs contain an unknown ref")
        _require(policy_refs.issubset(policies), "swarm compatiblePolicyRefs contain an unknown ref")
        qualification, reasons = _qualification(value, f"swarmCandidates[{index}]")
        swarms[ref] = {
            "sha256": _digest(value["swarmSha256"], f"swarmCandidates[{index}].swarmSha256"),
            "compatibleArchitectureRefs": architecture_refs,
            "compatiblePolicyRefs": policy_refs,
            "compatibleModes": _strings(value["compatibleModes"], f"swarmCandidates[{index}].compatibleModes", MODES),
            "qualification": qualification,
            "reasonCodes": reasons,
        }
    _require(set(swarms) == expected_swarm_refs, "swarmCandidates must exactly cover expectedSwarmRefs")

    selected = root["selectedCombination"]
    if selected is not None:
        selected = _closed(
            selected,
            {"modeId", "architectureRef", "policyRef", "swarmRef"},
            "selectedCombination",
        )
        _require(selected["modeId"] in modes, "selectedCombination mode is unknown")
        _require(selected["architectureRef"] in architectures, "selectedCombination Architecture is unknown")
        _require(selected["policyRef"] in policies, "selectedCombination agreement policy is unknown")
        selected_swarm = _ref(selected["swarmRef"], "selectedCombination.swarmRef", True)
        _require(selected_swarm is None or selected_swarm in swarms, "selectedCombination Swarm is unknown")

    arms = []
    status_counts = {value: 0 for value in ["selected", "eligible", "rejected", "not_applicable", "require_context"]}
    topology_variants = [None, *sorted(swarms)]
    for mode_id in sorted(modes):
        for architecture_ref in sorted(architectures):
            architecture = architectures[architecture_ref]
            for policy_ref in sorted(policies):
                policy = policies[policy_ref]
                for swarm_ref in topology_variants:
                    reasons = set()
                    qualifications = [modes[mode_id]["qualification"], architecture["qualification"], policy["qualification"]]
                    reasons.update(f"mode:{value}" for value in modes[mode_id]["reasonCodes"])
                    reasons.update(f"architecture:{value}" for value in architecture["reasonCodes"])
                    reasons.update(f"agreement:{value}" for value in policy["reasonCodes"])
                    structural_mismatch = False
                    if mode_id not in architecture["compatibleModes"]:
                        reasons.add("architecture_mode_incompatible")
                        structural_mismatch = True
                    if architecture["patternId"] != policy["patternId"]:
                        reasons.add("architecture_agreement_pattern_mismatch")
                        structural_mismatch = True
                    if mode_id not in policy["compatibleModes"]:
                        reasons.add("agreement_mode_incompatible")
                        structural_mismatch = True
                    if swarm_ref is not None:
                        swarm = swarms[swarm_ref]
                        qualifications.append(swarm["qualification"])
                        reasons.update(f"swarm:{value}" for value in swarm["reasonCodes"])
                        if architecture_ref not in swarm["compatibleArchitectureRefs"]:
                            reasons.add("swarm_architecture_mismatch")
                            structural_mismatch = True
                        if policy_ref not in swarm["compatiblePolicyRefs"]:
                            reasons.add("swarm_agreement_policy_mismatch")
                            structural_mismatch = True
                        if mode_id not in swarm["compatibleModes"]:
                            reasons.add("swarm_mode_incompatible")
                            structural_mismatch = True

                    if structural_mismatch or "rejected" in qualifications:
                        status = "rejected"
                    elif "require_context" in qualifications:
                        status = "require_context"
                    elif "not_applicable" in qualifications:
                        status = "not_applicable"
                    else:
                        status = "eligible"

                    is_selected = selected is not None and (
                        selected["modeId"] == mode_id
                        and selected["architectureRef"] == architecture_ref
                        and selected["policyRef"] == policy_ref
                        and selected["swarmRef"] == swarm_ref
                    )
                    if is_selected:
                        _require(status == "eligible", "selectedCombination must be eligible")
                        status = "selected"
                    identity = _identity_digest(mode_id, architecture_ref, policy_ref, swarm_ref)
                    status_counts[status] += 1
                    arms.append({
                        "combinationId": f"combination:sha256:{identity}",
                        "modeId": mode_id,
                        "agentArchitectureRef": architecture_ref,
                        "architectureSha256": architecture["sha256"],
                        "coordinationPolicyRef": policy_ref,
                        "coordinationPolicySha256": policy["sha256"],
                        "agreementMechanism": policy["agreementMechanism"],
                        "agentSwarmRef": swarm_ref,
                        "agentSwarmSha256": swarms[swarm_ref]["sha256"] if swarm_ref else None,
                        "status": status,
                        "reasonCodes": sorted(reasons),
                    })

    expected_count = 6 * 6 * 6 * (1 + len(swarms))
    _require(len(arms) == expected_count, "combination materialization is incomplete")
    if selected is not None:
        _require(status_counts["selected"] == 1, "selectedCombination must resolve exactly once")
    return {
        "kind": "execution-combination-space-decision/v1",
        "worksetRef": workset_ref,
        "worksetRevision": workset_revision,
        "worksetSha256": workset_digest,
        "modeCount": 6,
        "architectureCount": 6,
        "agreementPolicyCount": 6,
        "swarmVariantCount": len(swarms),
        "combinationCount": expected_count,
        "coverageComplete": True,
        "statusCounts": status_counts,
        "combinations": arms,
        "authorityEffect": "none",
    }
