#!/usr/bin/env python3
"""Atomically acquire and release cross-worktree writer claims through Git CAS."""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

from shared_worktree_preflight import (
    SERIALIZED_TOOL_EFFECT_CLASSES,
    collect_baseline,
    evaluate as evaluate_preflight,
)
from worktree_settlement import collect_snapshot, evaluate as evaluate_settlement


REGISTRY_REF = "refs/collab/worktree-claims/v1"
MAX_CAS_ATTEMPTS = 8
DEFAULT_POLICY = Path(
    "artifacts/agent-loop/work/shared-worktree-coordination/worktree-claim-policy.json"
)
BUILTIN_FAN_IN_PATHS = (
    "artifacts/knowledge/index.md",
    "artifacts/loop-architecture/registry/reusable-artifact-inventory.json",
    "artifacts/loop-architecture/registry/by-reusable-artifact-kind.md",
    "docs/reference/index.md",
)


class InputError(ValueError):
    """The runtime claim input is invalid."""


def run_git(
    repo: Path,
    *args: str,
    input_text: str | None = None,
    check: bool = True,
) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(
        ["git", "-C", str(repo), *args],
        input=input_text,
        text=True,
        capture_output=True,
        check=False,
    )
    if check and result.returncode != 0:
        message = result.stderr.strip() or result.stdout.strip() or "git command failed"
        raise RuntimeError(message)
    return result


def canonical_json(value: Any) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def digest_json(value: Any) -> str:
    return hashlib.sha256(canonical_json(value).encode("utf-8")).hexdigest()


def require_string(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise InputError(f"{name} must be a non-empty string")
    return value.strip()


def require_strings(value: Any, name: str, *, non_empty: bool = False) -> list[str]:
    if not isinstance(value, list) or not all(isinstance(item, str) and item.strip() for item in value):
        raise InputError(f"{name} must be an array of non-empty strings")
    normalized = sorted(set(item.strip() for item in value))
    if non_empty and not normalized:
        raise InputError(f"{name} must not be empty")
    return normalized


def require_exact_keys(value: dict[str, Any], expected: set[str], name: str) -> None:
    unexpected = sorted(set(value) - expected)
    missing = sorted(expected - set(value))
    if unexpected or missing:
        details = []
        if missing:
            details.append("missing " + ", ".join(missing))
        if unexpected:
            details.append("unexpected " + ", ".join(unexpected))
        raise InputError(f"{name} has invalid fields: {'; '.join(details)}")


def normalize_path(value: str) -> str:
    raw = value.replace("\\", "/").strip()
    if raw.startswith("/") or (len(raw) >= 3 and raw[1] == ":" and raw[2] == "/"):
        raise InputError(f"path must be repository-relative: {value!r}")
    path = raw.rstrip("/")
    if not path or path == "." or any(part in {"", ".", ".."} for part in path.split("/")):
        raise InputError(f"invalid repository-relative path: {value!r}")
    return path


def paths_overlap(left: str, right: str) -> bool:
    left_path = normalize_path(left)
    right_path = normalize_path(right)
    return (
        left_path == right_path
        or left_path.startswith(f"{right_path}/")
        or right_path.startswith(f"{left_path}/")
    )


def load_json(path: Path) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise InputError(f"cannot read JSON input {path}: {error}") from error
    if not isinstance(value, dict):
        raise InputError(f"{path} must contain a JSON object")
    return value


def resolve_repo_path(repo: Path, value: Any, name: str) -> Path:
    relative = normalize_path(require_string(value, name))
    selected = (repo / relative).resolve()
    try:
        selected.relative_to(repo.resolve())
    except ValueError as error:
        raise InputError(f"{name} must resolve inside the current worktree") from error
    return selected


def file_digest(path: Path) -> str:
    try:
        return hashlib.sha256(path.read_bytes()).hexdigest()
    except OSError as error:
        raise InputError(f"cannot read evidence file {path}: {error}") from error


def git_common_identity(repo: Path) -> tuple[str, str]:
    raw = run_git(repo, "rev-parse", "--git-common-dir").stdout.strip()
    common = Path(raw)
    if not common.is_absolute():
        common = (repo / common).resolve()
    else:
        common = common.resolve()
    return str(common), hashlib.sha256(str(common).encode("utf-8")).hexdigest()


def load_policy(repo: Path, target_oid: str) -> tuple[list[str], str, str]:
    selected_ref = f"{target_oid}:{DEFAULT_POLICY.as_posix()}"
    shown = run_git(repo, "show", selected_ref, check=False)
    if shown.returncode == 0:
        try:
            value = json.loads(shown.stdout)
        except json.JSONDecodeError as error:
            raise InputError(f"accepted target policy is invalid JSON: {error}") from error
        policy_source = selected_ref
    else:
        value = {
            "schemaVersion": 1,
            "fanInOnlyPaths": [
                {"path": path, "reason": "built-in v1 bootstrap minimum"}
                for path in BUILTIN_FAN_IN_PATHS
            ],
        }
        policy_source = "builtin:v1"
    if value.get("schemaVersion") != 1:
        raise InputError("worktree claim policy schemaVersion must equal 1")
    entries = value.get("fanInOnlyPaths")
    if not isinstance(entries, list):
        raise InputError("worktree claim policy fanInOnlyPaths must be an array")
    paths: list[str] = []
    for index, entry in enumerate(entries):
        if not isinstance(entry, dict):
            raise InputError(f"fanInOnlyPaths[{index}] must be an object")
        paths.append(normalize_path(require_string(entry.get("path"), f"fanInOnlyPaths[{index}].path")))
        require_string(entry.get("reason"), f"fanInOnlyPaths[{index}].reason")
    combined = sorted(set(paths) | set(BUILTIN_FAN_IN_PATHS))
    return combined, policy_source, digest_json({"fanInOnlyPaths": combined})


def verify_preflight(
    repo: Path,
    value: dict[str, Any],
    role: str,
) -> tuple[dict[str, Any], dict[str, Any], str]:
    preflight_path = resolve_repo_path(repo, value.get("preflightRef"), "preflightRef")
    expected_digest = require_string(value.get("preflightDigest"), "preflightDigest")
    if len(expected_digest) != 64 or any(character not in "0123456789abcdef" for character in expected_digest):
        raise InputError("preflightDigest must be a SHA-256 digest")
    observed_digest = file_digest(preflight_path)
    if observed_digest != expected_digest:
        raise InputError("preflightDigest does not match preflightRef")
    preflight = load_json(preflight_path)
    proposed = preflight.get("proposedAssignment")
    repository = preflight.get("repository")
    if not isinstance(proposed, dict) or not isinstance(repository, dict):
        raise InputError("preflight lacks proposedAssignment or repository")
    baseline = collect_baseline(repo)
    current_head = run_git(repo, "rev-parse", "HEAD^{commit}").stdout.strip()
    if baseline.head != current_head or preflight.get("expectedHead") != current_head:
        raise InputError("preflight baseline is not the current worktree HEAD")
    target_ref = require_string(repository.get("integrationTargetRef"), "preflight.repository.integrationTargetRef")
    target = run_git(repo, "rev-parse", "--verify", f"{target_ref}^{{commit}}", check=False)
    if target.returncode != 0:
        raise InputError(f"integration target does not resolve to a commit: {target_ref}")
    target_oid = target.stdout.strip()
    if repository.get("observedIntegrationTargetHead") != target_oid:
        raise InputError("preflight observed integration target is stale")
    if proposed.get("expectedIntegrationTargetHead") != target_oid:
        raise InputError("preflight expected integration target is stale")
    report = evaluate_preflight(preflight, baseline)
    allowed = {
        "worker": {"allow_single_writer", "allow_disjoint_writer", "allow_isolated_writer"},
        "integration_owner": {"allow_scoped_integration"},
    }
    if report.decision not in allowed[role]:
        raise InputError(f"preflight decision {report.decision!r} does not admit role {role}")
    if role == "integration_owner" and report.operation != "integrate":
        raise InputError("integration_owner requires an integrate preflight operation")
    return preflight, proposed, target_oid


def verify_integration_checkout(
    repo: Path,
    preflight: dict[str, Any],
    proposed: dict[str, Any],
    target_oid: str,
) -> str:
    repository = preflight.get("repository")
    topology = preflight.get("topology")
    if not isinstance(repository, dict) or not isinstance(topology, dict):
        raise InputError("integration preflight lacks repository or topology")
    target_ref = require_string(repository.get("integrationTargetRef"), "integration target ref")
    symbolic = run_git(repo, "symbolic-ref", "-q", "HEAD", check=False)
    current_ref = symbolic.stdout.strip() if symbolic.returncode == 0 else ""
    if current_ref != target_ref:
        raise InputError(f"integration checkout ref {current_ref or 'detached'} does not match target {target_ref}")
    current_head = run_git(repo, "rev-parse", "HEAD^{commit}").stdout.strip()
    if current_head != target_oid:
        raise InputError("integration checkout HEAD does not match target ref before mutation")
    worktree_id = require_string(proposed.get("worktreeId"), "integration worktreeId")
    if (
        topology.get("taskRootWorktreeId") != worktree_id
        or topology.get("requestedWorktreeId") != worktree_id
        or topology.get("integrationTargetWorktreeId") != worktree_id
    ):
        raise InputError("integration worktreeId is not the task-root target receipt")
    selector = topology.get("selector")
    if not isinstance(selector, dict):
        raise InputError("integration topology lacks selector receipt")
    actual_path = Path(run_git(repo, "rev-parse", "--show-toplevel").stdout.strip()).resolve()
    if (
        selector.get("value") != f"path:{actual_path}"
        or selector.get("resolvedWorktreeId") != worktree_id
        or selector.get("workerStartReceiptWorktreeId") != worktree_id
    ):
        raise InputError("integration selector receipt does not bind the current target worktree")
    return current_ref


def validate_claim_input(repo: Path, value: dict[str, Any]) -> tuple[dict[str, Any], str]:
    require_exact_keys(
        value,
        {"schemaVersion", "preflightRef", "preflightDigest", "role", "ownerToken"},
        "claim input",
    )
    if value.get("schemaVersion") != 2:
        raise InputError("claim schemaVersion must equal 2")
    owner_token = require_string(value.get("ownerToken"), "ownerToken")
    if len(owner_token) < 16:
        raise InputError("ownerToken must contain at least 16 characters")
    role = require_string(value.get("role"), "role")
    if role not in {"worker", "integration_owner"}:
        raise InputError("role must be worker or integration_owner")
    preflight, proposed, target_oid = verify_preflight(repo, value, role)
    write_paths = [
        normalize_path(path)
        for path in require_strings(proposed.get("writePaths"), "preflight.proposedAssignment.writePaths", non_empty=True)
    ]
    fan_in_paths, policy_source, policy_digest = load_policy(repo, target_oid)
    conflicts = [
        path
        for path in write_paths
        if role != "integration_owner" and any(paths_overlap(path, reserved) for reserved in fan_in_paths)
    ]
    if conflicts:
        raise InputError(
            "fan-in-only paths require role=integration_owner: " + ", ".join(sorted(conflicts))
        )
    baseline_head = run_git(repo, "rev-parse", "HEAD^{commit}").stdout.strip()
    _, repository_identity = git_common_identity(repo)
    worktree_path = Path(run_git(repo, "rev-parse", "--show-toplevel").stdout.strip()).resolve()
    worktree_identity = hashlib.sha256(str(worktree_path).encode("utf-8")).hexdigest()
    topology = preflight.get("topology")
    repository = preflight.get("repository")
    if not isinstance(topology, dict) or not isinstance(repository, dict):
        raise InputError("preflight lacks topology or repository")
    checked_out_ref = verify_integration_checkout(repo, preflight, proposed, target_oid) if role == "integration_owner" else None
    claim = {
        "assignmentId": require_string(proposed.get("id"), "preflight.proposedAssignment.id"),
        "repositoryId": require_string(repository.get("id"), "preflight.repository.id"),
        "repositoryIdentity": repository_identity,
        "integrationFamilyId": require_string(topology.get("taskRootWorktreeId"), "preflight.topology.taskRootWorktreeId"),
        "integrationTargetRef": require_string(repository.get("integrationTargetRef"), "preflight.repository.integrationTargetRef"),
        "integrationTargetHead": target_oid,
        "worktreeId": require_string(proposed.get("worktreeId"), "preflight.proposedAssignment.worktreeId"),
        "worktreeIdentity": worktree_identity,
        "baselineHead": baseline_head,
        "readPaths": sorted(
            set(
                normalize_path(path)
                for path in require_strings(
                    proposed.get("readPaths", []),
                    "preflight.proposedAssignment.readPaths",
                )
            )
        ),
        "writePaths": sorted(set(write_paths)),
        "conflictDomains": require_strings(
            proposed.get("conflictDomains"),
            "preflight.proposedAssignment.conflictDomains",
            non_empty=True,
        ),
        "mutableResources": require_strings(
            proposed.get("mutableResources", []),
            "preflight.proposedAssignment.mutableResources",
        ),
        "generatedOutputGroups": require_strings(
            proposed.get("generatedOutputGroups", []),
            "preflight.proposedAssignment.generatedOutputGroups",
        ),
        "toolEffectClass": require_string(
            proposed.get("toolEffectClass", "path_scoped_write"),
            "preflight.proposedAssignment.toolEffectClass",
        ),
        "collaborationMode": require_string(
            proposed.get("collaborationMode"),
            "preflight.proposedAssignment.collaborationMode",
        ),
        "role": role,
        "checkedOutRef": checked_out_ref,
        "preflightRef": normalize_path(require_string(value.get("preflightRef"), "preflightRef")),
        "preflightDigest": require_string(value.get("preflightDigest"), "preflightDigest"),
        "policySource": policy_source,
        "policyDigest": policy_digest,
        "ownerTokenDigest": hashlib.sha256(owner_token.encode("utf-8")).hexdigest(),
    }
    claim["claimDigest"] = digest_json(claim)
    return claim, owner_token


def empty_registry() -> dict[str, Any]:
    return {"schemaVersion": 1, "revision": 0, "claims": []}


def read_registry(repo: Path) -> tuple[str | None, dict[str, Any]]:
    resolved = run_git(repo, "rev-parse", "--verify", "--quiet", REGISTRY_REF, check=False)
    if resolved.returncode != 0:
        return None, empty_registry()
    oid = resolved.stdout.strip()
    blob = run_git(repo, "cat-file", "blob", oid).stdout
    try:
        registry = json.loads(blob)
    except json.JSONDecodeError as error:
        raise RuntimeError(f"claim registry {REGISTRY_REF} is not valid JSON: {error}") from error
    if not isinstance(registry, dict) or registry.get("schemaVersion") != 1:
        raise RuntimeError(f"claim registry {REGISTRY_REF} has an unsupported schema")
    if not isinstance(registry.get("revision"), int) or not isinstance(registry.get("claims"), list):
        raise RuntimeError(f"claim registry {REGISTRY_REF} has an invalid shape")
    return oid, registry


def write_registry(repo: Path, expected_oid: str | None, registry: dict[str, Any], reason: str) -> bool:
    payload = canonical_json(registry) + "\n"
    new_oid = run_git(repo, "hash-object", "-w", "--stdin", input_text=payload).stdout.strip()
    update = run_git(
        repo,
        "update-ref",
        "-m",
        reason,
        REGISTRY_REF,
        new_oid,
        expected_oid or ("0" * len(new_oid)),
        check=False,
    )
    return update.returncode == 0


def claim_conflicts(candidate: dict[str, Any], existing: dict[str, Any]) -> dict[str, list[str]]:
    # One registry exists per Git common directory. v1 deliberately serializes
    # overlapping paths/domains across every declared family because family
    # membership is planning metadata, not an admission authority.
    path_conflicts = sorted(
        {
            left
            for left in candidate["writePaths"]
            for right in existing.get("writePaths", [])
            if paths_overlap(left, right)
        }
    )
    domain_conflicts = sorted(set(candidate["conflictDomains"]) & set(existing.get("conflictDomains", [])))
    read_write_conflicts = sorted(
        {
            left
            for left in candidate.get("writePaths", [])
            for right in existing.get("readPaths", [])
            if paths_overlap(left, right)
        }
        | {
            right
            for left in candidate.get("readPaths", [])
            for right in existing.get("writePaths", [])
            if paths_overlap(left, right)
        }
    )
    resource_conflicts = sorted(
        set(candidate.get("mutableResources", []))
        & set(existing.get("mutableResources", []))
    )
    generated_conflicts = sorted(
        set(candidate.get("generatedOutputGroups", []))
        & set(existing.get("generatedOutputGroups", []))
    )
    return {
        "pathConflicts": path_conflicts,
        "domainConflicts": domain_conflicts,
        "readWriteConflicts": read_write_conflicts,
        "resourceConflicts": resource_conflicts,
        "generatedOutputConflicts": generated_conflicts,
    }


def public_claim(claim: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in claim.items() if key != "ownerTokenDigest"}


def acquire(repo: Path, input_path: Path) -> tuple[int, dict[str, Any]]:
    claim, owner_token = validate_claim_input(repo, load_json(input_path))
    owner_token_digest = hashlib.sha256(owner_token.encode("utf-8")).hexdigest()
    for attempt in range(1, MAX_CAS_ATTEMPTS + 1):
        registry_oid, registry = read_registry(repo)
        retry_rebind = False
        for index, existing in enumerate(registry["claims"]):
            if existing.get("assignmentId") == claim["assignmentId"]:
                if existing.get("claimDigest") == claim["claimDigest"]:
                    return 0, {
                        "decision": "already_owned",
                        "registryRef": REGISTRY_REF,
                        "registryOid": registry_oid,
                        "claim": public_claim(existing),
                    }
                same_owned_scope = (
                    existing.get("ownerTokenDigest") == owner_token_digest
                    and existing.get("worktreeId") == claim["worktreeId"]
                    and existing.get("readPaths", []) == claim["readPaths"]
                    and existing.get("writePaths") == claim["writePaths"]
                    and existing.get("conflictDomains") == claim["conflictDomains"]
                    and existing.get("mutableResources", []) == claim["mutableResources"]
                    and existing.get("generatedOutputGroups", []) == claim["generatedOutputGroups"]
                    and existing.get("toolEffectClass", "path_scoped_write") == claim["toolEffectClass"]
                    and existing.get("collaborationMode", "shared_single_writer") == claim["collaborationMode"]
                    and existing.get("role") == claim["role"]
                )
                if same_owned_scope:
                    claims = [*registry["claims"]]
                    claims[index] = claim
                    updated = {
                        "schemaVersion": 1,
                        "revision": registry["revision"] + 1,
                        "claims": sorted(claims, key=lambda item: item["assignmentId"]),
                    }
                    if write_registry(repo, registry_oid, updated, f"collab claim rebind: {claim['assignmentId']}"):
                        new_oid, _ = read_registry(repo)
                        return 0, {
                            "decision": "rebound",
                            "registryRef": REGISTRY_REF,
                            "registryOid": new_oid,
                            "attempt": attempt,
                            "claim": public_claim(claim),
                        }
                    retry_rebind = True
                    break
                return 2, {
                    "decision": "deny_claim_drift",
                    "registryRef": REGISTRY_REF,
                    "owner": public_claim(existing),
                }
            if claim["role"] == "integration_owner" or existing.get("role") == "integration_owner":
                return 2, {
                    "decision": "require_serialized_integration",
                    "registryRef": REGISTRY_REF,
                    "owner": public_claim(existing),
                }
            if (
                claim.get("toolEffectClass") in SERIALIZED_TOOL_EFFECT_CLASSES
                or existing.get("toolEffectClass") in SERIALIZED_TOOL_EFFECT_CLASSES
            ):
                return 2, {
                    "decision": "require_shared_resource_serialization",
                    "registryRef": REGISTRY_REF,
                    "owner": public_claim(existing),
                }
            conflicts = claim_conflicts(claim, existing)
            if any(conflicts.values()):
                return 2, {
                    "decision": "deny_overlap",
                    "registryRef": REGISTRY_REF,
                    "owner": public_claim(existing),
                    **conflicts,
                }
            if claim["role"] == "worker" and claim["collaborationMode"] != "shared_disjoint_writers":
                return 2, {
                    "decision": "deny_collaboration_mode",
                    "registryRef": REGISTRY_REF,
                    "owner": public_claim(existing),
                    "requiredMode": "shared_disjoint_writers",
                }
        if retry_rebind:
            continue
        updated = {
            "schemaVersion": 1,
            "revision": registry["revision"] + 1,
            "claims": sorted([*registry["claims"], claim], key=lambda item: item["assignmentId"]),
        }
        if write_registry(repo, registry_oid, updated, f"collab claim acquire: {claim['assignmentId']}"):
            new_oid, _ = read_registry(repo)
            return 0, {
                "decision": "acquired",
                "registryRef": REGISTRY_REF,
                "registryOid": new_oid,
                "attempt": attempt,
                "claim": public_claim(claim),
            }
    return 3, {
        "decision": "retry_exhausted",
        "registryRef": REGISTRY_REF,
        "attempts": MAX_CAS_ATTEMPTS,
    }


def verify_settlement(
    repo: Path,
    value: dict[str, Any],
    claim: dict[str, Any],
) -> tuple[str, str, str]:
    settlement_path = resolve_repo_path(repo, value.get("settlementInputRef"), "settlementInputRef")
    settlement_digest = require_string(value.get("settlementInputDigest"), "settlementInputDigest")
    if len(settlement_digest) != 64 or any(character not in "0123456789abcdef" for character in settlement_digest):
        raise InputError("settlementInputDigest must be a SHA-256 digest")
    if file_digest(settlement_path) != settlement_digest:
        raise InputError("settlementInputDigest does not match settlementInputRef")
    settlement = load_json(settlement_path)
    try:
        report = evaluate_settlement(settlement, collect_snapshot(repo))
    except (ValueError, RuntimeError) as error:
        raise InputError(f"settlement evaluation failed: {error}") from error
    if report.decision != "allow_current_writer" or report.operation != "integrate":
        raise InputError(f"settlement decision {report.decision!r} does not permit claim release")
    if report.assignment_id != claim.get("assignmentId") or report.worktree_id != claim.get("worktreeId"):
        raise InputError("settlement assignment or worktree does not match the claim")
    actual_worktree = Path(run_git(repo, "rev-parse", "--show-toplevel").stdout.strip()).resolve()
    actual_identity = hashlib.sha256(str(actual_worktree).encode("utf-8")).hexdigest()
    if claim.get("worktreeIdentity") != actual_identity:
        raise InputError("claim is not bound to the current worktree identity")
    proposed = settlement.get("proposedAssignment")
    contribution = settlement.get("contribution")
    if not isinstance(proposed, dict) or not isinstance(contribution, dict):
        raise InputError("settlement lacks proposedAssignment or contribution")
    paths = sorted(normalize_path(path) for path in require_strings(proposed.get("writePaths"), "settlement writePaths"))
    domains = require_strings(proposed.get("conflictDomains"), "settlement conflictDomains")
    if paths != claim.get("writePaths") or domains != claim.get("conflictDomains"):
        raise InputError("settlement write scope does not match the claim")
    current_head = run_git(repo, "rev-parse", "HEAD^{commit}").stdout.strip()
    if contribution.get("commit") != current_head or not contribution.get("reviewAccepted"):
        raise InputError("settlement must bind the reviewed current commit")
    if claim.get("role") == "worker":
        if contribution.get("state") not in {"review_accepted", "integration_ready"} or not contribution.get("reachable"):
            raise InputError("worker release requires a reachable accepted contribution")
    else:
        if (
            contribution.get("state") != "integrated"
            or not contribution.get("integrated")
            or not contribution.get("reachable")
        ):
            raise InputError("integration-owner release requires an integrated reachable contribution")
        symbolic = run_git(repo, "symbolic-ref", "-q", "HEAD", check=False)
        current_ref = symbolic.stdout.strip() if symbolic.returncode == 0 else ""
        if current_ref != claim.get("integrationTargetRef") or current_ref != claim.get("checkedOutRef"):
            raise InputError("integration release is not running in the claimed target checkout")
        target = run_git(repo, "rev-parse", "--verify", f"{current_ref}^{{commit}}", check=False)
        if target.returncode != 0 or target.stdout.strip() != current_head:
            raise InputError("integration target ref did not advance to the settled current HEAD")
    return normalize_path(require_string(value.get("settlementInputRef"), "settlementInputRef")), settlement_digest, report.decision


def release(repo: Path, input_path: Path) -> tuple[int, dict[str, Any]]:
    value = load_json(input_path)
    require_exact_keys(
        value,
        {"schemaVersion", "assignmentId", "ownerToken", "settlementInputRef", "settlementInputDigest"},
        "release input",
    )
    if value.get("schemaVersion") != 2:
        raise InputError("release schemaVersion must equal 2")
    assignment_id = require_string(value.get("assignmentId"), "assignmentId")
    owner_token = require_string(value.get("ownerToken"), "ownerToken")
    if len(owner_token) < 16:
        raise InputError("ownerToken must contain at least 16 characters")
    token_digest = hashlib.sha256(owner_token.encode("utf-8")).hexdigest()
    for attempt in range(1, MAX_CAS_ATTEMPTS + 1):
        registry_oid, registry = read_registry(repo)
        existing = next(
            (claim for claim in registry["claims"] if claim.get("assignmentId") == assignment_id),
            None,
        )
        if existing is None:
            return 0, {
                "decision": "already_released",
                "registryRef": REGISTRY_REF,
                "registryOid": registry_oid,
            }
        if existing.get("ownerTokenDigest") != token_digest:
            return 2, {
                "decision": "deny_release_owner_mismatch",
                "registryRef": REGISTRY_REF,
                "claim": public_claim(existing),
            }
        settlement_ref, settlement_digest, settlement_decision = verify_settlement(repo, value, existing)
        updated = {
            "schemaVersion": 1,
            "revision": registry["revision"] + 1,
            "claims": [claim for claim in registry["claims"] if claim.get("assignmentId") != assignment_id],
            "lastRelease": {
                "assignmentId": assignment_id,
                "settlementRef": settlement_ref,
                "settlementDigest": settlement_digest,
                "settlementDecision": settlement_decision,
            },
        }
        if write_registry(repo, registry_oid, updated, f"collab claim release: {assignment_id}"):
            new_oid, _ = read_registry(repo)
            return 0, {
                "decision": "released",
                "registryRef": REGISTRY_REF,
                "registryOid": new_oid,
                "attempt": attempt,
                "settlementRef": settlement_ref,
                "settlementDigest": settlement_digest,
                "settlementDecision": settlement_decision,
            }
    return 3, {
        "decision": "retry_exhausted",
        "registryRef": REGISTRY_REF,
        "attempts": MAX_CAS_ATTEMPTS,
    }


def list_claims(repo: Path) -> tuple[int, dict[str, Any]]:
    registry_oid, registry = read_registry(repo)
    return 0, {
        "decision": "listed",
        "registryRef": REGISTRY_REF,
        "registryOid": registry_oid,
        "revision": registry["revision"],
        "claims": [public_claim(claim) for claim in registry["claims"]],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--format", choices=("json", "markdown"), default="json")
    subparsers = parser.add_subparsers(dest="command", required=True)
    acquire_parser = subparsers.add_parser("acquire")
    acquire_parser.add_argument("--input", required=True)
    release_parser = subparsers.add_parser("release")
    release_parser.add_argument("--input", required=True)
    subparsers.add_parser("list")
    args = parser.parse_args()
    repo = Path(args.repo_root).resolve()
    try:
        run_git(repo, "rev-parse", "--git-common-dir")
        if args.command == "acquire":
            code, report = acquire(repo, Path(args.input).resolve())
        elif args.command == "release":
            code, report = release(repo, Path(args.input).resolve())
        else:
            code, report = list_claims(repo)
    except (InputError, RuntimeError, ValueError) as error:
        print(f"worktree claim registry error: {error}", file=sys.stderr)
        return 1
    if args.format == "json":
        print(json.dumps(report, indent=2, sort_keys=True))
    else:
        print(f"# Worktree Claim Registry\n\n- decision: `{report['decision']}`")
        print(f"- registry ref: `{report['registryRef']}`")
        if "registryOid" in report:
            print(f"- registry oid: `{report['registryOid']}`")
        if "pathConflicts" in report:
            print(f"- path conflicts: `{', '.join(report['pathConflicts']) or 'none'}`")
        if "domainConflicts" in report:
            print(f"- domain conflicts: `{', '.join(report['domainConflicts']) or 'none'}`")
    return code


if __name__ == "__main__":
    raise SystemExit(main())
