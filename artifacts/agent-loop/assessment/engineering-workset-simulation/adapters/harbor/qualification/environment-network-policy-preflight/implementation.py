#!/usr/bin/env python3
"""Qualify Harbor network-policy support before environment construction."""

from __future__ import annotations


MODES = {"public", "no-network", "allowlist"}
SCOPES = {"environment", "agent", "verifier", "step_agent", "step_verifier"}


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _digest(value, name, nullable=False):
    if nullable and value is None:
        return None
    _require(
        isinstance(value, str)
        and value.startswith("sha256:")
        and len(value) == 71
        and all(char in "0123456789abcdef" for char in value[7:]),
        f"{name} must be a SHA-256 digest",
    )
    return value


def resolve(payload):
    fields = {
        "kind", "schemaVersion", "requestRevision", "provider",
        "capabilityObservation", "networkPolicies",
    }
    _require(isinstance(payload, dict) and set(payload) == fields, "request fields must be closed")
    _require(
        payload["kind"] == "harbor-environment-network-policy-preflight-request/v1"
        and payload["schemaVersion"] == 1,
        "request kind is unsupported",
    )
    _require(isinstance(payload["requestRevision"], str) and payload["requestRevision"], "requestRevision is required")

    provider = payload["provider"]
    _require(
        isinstance(provider, dict)
        and set(provider) == {"environmentType", "adapterVersion", "configurationDigest"},
        "provider fields must be closed",
    )
    _require(all(isinstance(provider[key], str) and provider[key] for key in ["environmentType", "adapterVersion"]), "provider identity is required")
    configuration_digest = _digest(provider["configurationDigest"], "provider.configurationDigest")

    observation = payload["capabilityObservation"]
    _require(
        isinstance(observation, dict)
        and set(observation) == {
            "status", "disableInternet", "networkAllowlist",
            "dynamicNetworkPolicy", "evidenceDigest",
        },
        "capabilityObservation fields must be closed",
    )
    _require(observation["status"] in {"observed", "unavailable", "failed"}, "capability observation status is unsupported")
    for field in ["disableInternet", "networkAllowlist", "dynamicNetworkPolicy"]:
        _require(isinstance(observation[field], bool), f"capabilityObservation.{field} must be boolean")
    evidence_digest = _digest(observation["evidenceDigest"], "capabilityObservation.evidenceDigest", nullable=True)
    _require((observation["status"] == "observed") == (evidence_digest is not None), "capability evidence presence is inconsistent")

    policies = payload["networkPolicies"]
    _require(isinstance(policies, list) and policies, "networkPolicies must be non-empty")
    normalized = []
    seen_scopes = set()
    for index, policy in enumerate(policies):
        _require(
            isinstance(policy, dict)
            and set(policy) == {"scope", "networkMode", "allowedHosts", "phaseOrder"},
            f"networkPolicies[{index}] fields must be closed",
        )
        scope = policy["scope"]
        mode = policy["networkMode"]
        _require(scope in SCOPES and scope not in seen_scopes, "network policy scopes must be supported and unique")
        _require(mode in MODES, "network mode is unsupported")
        hosts = policy["allowedHosts"]
        _require(isinstance(hosts, list) and len(hosts) == len(set(hosts)) and all(isinstance(host, str) and host for host in hosts), "allowedHosts are invalid")
        _require((mode == "allowlist") == bool(hosts), "allowed hosts are required only for allowlist")
        _require(isinstance(policy["phaseOrder"], int) and policy["phaseOrder"] >= 0, "phaseOrder must be non-negative")
        seen_scopes.add(scope)
        normalized.append({"scope": scope, "networkMode": mode, "phaseOrder": policy["phaseOrder"]})

    restricted = [policy for policy in policies if policy["networkMode"] != "public"]
    ordered_modes = [policy["networkMode"] for policy in sorted(policies, key=lambda item: item["phaseOrder"])]
    changes_policy = len(set(ordered_modes)) > 1
    blockers = []

    if restricted and observation["status"] != "observed":
        status = "require_context"
        next_action = "observe_version_bound_provider_network_capabilities"
        blockers.append(f"network_capability_observation_{observation['status']}")
    else:
        if any(policy["networkMode"] == "no-network" for policy in restricted) and not observation["disableInternet"]:
            blockers.append("no_network_enforcement_unavailable")
        if any(policy["networkMode"] == "allowlist" for policy in restricted) and not observation["networkAllowlist"]:
            blockers.append("allowlist_enforcement_unavailable")
        if changes_policy and restricted and not observation["dynamicNetworkPolicy"]:
            blockers.append("dynamic_network_policy_unavailable")
        if blockers:
            status = "hold"
            next_action = "enable_and_reobserve_egress_control_or_select_capable_provider"
        else:
            status = "qualified"
            next_action = "admit_provider_environment_construction"

    return {
        "kind": "harbor-environment-network-policy-preflight-decision/v1",
        "schemaVersion": 1,
        "requestRevision": payload["requestRevision"],
        "status": status,
        "providerEnvironmentType": provider["environmentType"],
        "adapterVersion": provider["adapterVersion"],
        "providerConfigurationDigest": configuration_digest,
        "effectivePolicies": sorted(normalized, key=lambda item: (item["phaseOrder"], item["scope"])),
        "restrictedPolicyRequired": bool(restricted),
        "dynamicPolicyRequired": changes_policy and bool(restricted),
        "capabilityEvidenceDigest": evidence_digest,
        "blockerCodes": sorted(blockers),
        "nextAction": next_action,
        "providerAdmissionEligible": status == "qualified",
        "authorityEffect": "none",
    }
