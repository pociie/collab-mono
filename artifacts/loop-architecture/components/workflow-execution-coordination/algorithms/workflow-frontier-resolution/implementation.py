"""Resolve the next safe Workflow frontier from one immutable graph snapshot."""

STATES = {
    "not_started",
    "working",
    "completed",
    "failed",
    "held",
    "canceled",
    "input_required",
    "authorization_required",
}
BLOCKING_STATES = {"failed", "held", "canceled", "input_required", "authorization_required"}
SHA256_LENGTH = 64


def _unique_strings(value, name, non_empty=False):
    if not isinstance(value, list) or any(not isinstance(item, str) or not item for item in value):
        raise ValueError(f"{name} must be an array of non-empty strings")
    if non_empty and not value:
        raise ValueError(f"{name} must not be empty")
    if len(value) != len(set(value)):
        raise ValueError(f"{name} must not contain duplicates")
    return value


def _sha256(value, name, nullable=False):
    if nullable and value is None:
        return None
    if (
        not isinstance(value, str)
        or len(value) != SHA256_LENGTH
        or any(character not in "0123456789abcdef" for character in value)
    ):
        raise ValueError(f"{name} must be a lowercase sha256 digest")
    return value


def resolve(payload):
    if not isinstance(payload, dict):
        raise ValueError("payload must be an object")
    workflow_ref = payload.get("workflowRef")
    revision = payload.get("workflowRevision")
    if not isinstance(workflow_ref, str) or not workflow_ref:
        raise ValueError("workflowRef must be a non-empty string")
    if not isinstance(revision, str) or not revision:
        raise ValueError("workflowRevision must be a non-empty string")

    nodes = payload.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        raise ValueError("nodes must be a non-empty array")
    predecessors = {}
    required = {}
    for index, node in enumerate(nodes):
        if not isinstance(node, dict):
            raise ValueError(f"nodes[{index}] must be an object")
        node_id = node.get("id")
        if not isinstance(node_id, str) or not node_id or node_id in predecessors:
            raise ValueError("node ids must be unique non-empty strings")
        predecessors[node_id] = set(
            _unique_strings(node.get("predecessorIds"), f"nodes[{index}].predecessorIds")
        )
        required[node_id] = node.get("required") is True
    node_ids = set(predecessors)
    for node_id, deps in predecessors.items():
        unknown = deps - node_ids
        if unknown:
            raise ValueError(f"node {node_id} has unknown predecessors")

    visiting = set()
    visited = set()

    def visit(node_id):
        if node_id in visiting:
            raise ValueError("Workflow graph must be acyclic")
        if node_id in visited:
            return
        visiting.add(node_id)
        for predecessor in predecessors[node_id]:
            visit(predecessor)
        visiting.remove(node_id)
        visited.add(node_id)

    for node_id in sorted(node_ids):
        visit(node_id)

    entries = set(_unique_strings(payload.get("entryNodeIds"), "entryNodeIds", True))
    terminals = set(_unique_strings(payload.get("terminalNodeIds"), "terminalNodeIds", True))
    if not entries.issubset(node_ids) or not terminals.issubset(node_ids):
        raise ValueError("entry and terminal nodes must exist")

    observations = payload.get("observations")
    if not isinstance(observations, list):
        raise ValueError("observations must be an array")
    observed = {}
    for index, item in enumerate(observations):
        if not isinstance(item, dict) or item.get("nodeId") not in node_ids:
            raise ValueError(f"observations[{index}] must reference one node")
        node_id = item["nodeId"]
        if node_id in observed:
            raise ValueError("observations must contain one record per node")
        if item.get("state") not in STATES:
            raise ValueError(f"observations[{index}].state is unsupported")
        observed[node_id] = {
            "state": item["state"],
            "outputReady": item.get("outputReady") is True,
            "settled": item.get("settled") is True,
        }
    if set(observed) != node_ids:
        raise ValueError("observations must exactly cover Workflow nodes")

    topology_records = payload.get("topologyBindings")
    if not isinstance(topology_records, list):
        raise ValueError("topologyBindings must be an array")
    topology = {}
    for index, item in enumerate(topology_records):
        if not isinstance(item, dict) or item.get("nodeId") not in node_ids:
            raise ValueError(f"topologyBindings[{index}] must reference one node")
        node_id = item["nodeId"]
        status = item.get("status")
        if status not in {"ready", "hold", "pending", "not_required"}:
            raise ValueError(f"topologyBindings[{index}].status is unsupported")
        if node_id in topology:
            raise ValueError("topologyBindings must contain one record per node")
        requirement = item.get("topologyRequirement")
        if requirement not in {"none", "architecture_only", "architecture_and_swarm"}:
            raise ValueError(f"topologyBindings[{index}].topologyRequirement is unsupported")
        target_scope = item.get("targetScope")
        if target_scope not in {"effective_primary", "segment"}:
            raise ValueError(f"topologyBindings[{index}].targetScope is unsupported")
        _sha256(item.get("routeDecisionSha256"), f"topologyBindings[{index}].routeDecisionSha256")
        _sha256(
            item.get("topologyRequirementDecisionSha256"),
            f"topologyBindings[{index}].topologyRequirementDecisionSha256",
        )
        selection_digest = _sha256(
            item.get("topologySelectionDecisionSha256"),
            f"topologyBindings[{index}].topologySelectionDecisionSha256",
            nullable=True,
        )
        plan_digest = _sha256(
            item.get("coordinationPlanDecisionSha256"),
            f"topologyBindings[{index}].coordinationPlanDecisionSha256",
            nullable=True,
        )
        operation_state = item.get("operationState")
        if operation_state not in {"not_required", "pending", "qualified", "held"}:
            raise ValueError(f"topologyBindings[{index}].operationState is unsupported")
        evidence_refs = _unique_strings(
            item.get("operationQualificationEvidenceRefs"),
            f"topologyBindings[{index}].operationQualificationEvidenceRefs",
        )
        if status == "not_required":
            if (
                requirement != "none"
                or selection_digest is not None
                or plan_digest is not None
                or operation_state != "not_required"
                or evidence_refs
            ):
                raise ValueError("not_required topology must preserve a none requirement without operation receipts")
        elif status == "ready":
            if (
                requirement == "none"
                or selection_digest is None
                or plan_digest is None
                or operation_state != "qualified"
                or not evidence_refs
            ):
                raise ValueError("ready topology must preserve selected and qualified operation receipts")
        elif status == "pending" and operation_state not in {"pending", "qualified"}:
            raise ValueError("pending topology must have pending or qualified operation state")
        elif status == "hold" and operation_state != "held":
            raise ValueError("held topology must have held operation state")
        topology[node_id] = status
    if set(topology) != node_ids:
        raise ValueError("topologyBindings must exactly cover Workflow nodes")

    joins = {}
    for index, item in enumerate(payload.get("joins", [])):
        if not isinstance(item, dict) or item.get("nodeId") not in node_ids:
            raise ValueError(f"joins[{index}] must reference one node")
        node_id = item["nodeId"]
        if node_id in joins:
            raise ValueError("joins must contain at most one policy per node")
        policy = item.get("policy")
        if policy not in {"all_required", "any_required"}:
            raise ValueError(f"joins[{index}].policy is unsupported")
        required_predecessors = set(
            _unique_strings(item.get("requiredPredecessorIds"), f"joins[{index}].requiredPredecessorIds", True)
        )
        if not required_predecessors.issubset(predecessors[node_id]):
            raise ValueError("join predecessors must be declared node predecessors")
        joins[node_id] = (policy, required_predecessors)

    def completed(node_id):
        item = observed[node_id]
        return item["state"] == "completed" and item["outputReady"] and item["settled"]

    ready = []
    active = []
    waiting = []
    held = []
    for node_id in sorted(node_ids):
        observation = observed[node_id]
        if observation["state"] == "working":
            active.append(node_id)
            continue
        if observation["state"] in BLOCKING_STATES:
            held.append({"nodeId": node_id, "reasonCodes": [f"node_{observation['state']}"]})
            continue
        if observation["state"] == "completed":
            if not completed(node_id):
                held.append({"nodeId": node_id, "reasonCodes": ["completion_not_settled"]})
            continue
        topology_status = topology[node_id]
        if topology_status == "hold":
            held.append({"nodeId": node_id, "reasonCodes": ["topology_binding_held"]})
            continue
        if topology_status == "pending":
            waiting.append({"nodeId": node_id, "reasonCodes": ["topology_binding_pending"]})
            continue
        deps = predecessors[node_id]
        if node_id in entries and not deps:
            ready.append(node_id)
            continue
        policy, required_deps = joins.get(node_id, ("all_required", deps))
        completed_deps = {candidate for candidate in required_deps if completed(candidate)}
        blocking_deps = {
            candidate for candidate in required_deps if observed[candidate]["state"] in BLOCKING_STATES
        }
        if blocking_deps:
            held.append(
                {
                    "nodeId": node_id,
                    "reasonCodes": [f"blocking_predecessor:{candidate}" for candidate in sorted(blocking_deps)],
                }
            )
        elif (policy == "all_required" and completed_deps == required_deps) or (
            policy == "any_required" and completed_deps
        ):
            ready.append(node_id)
        else:
            waiting.append({"nodeId": node_id, "reasonCodes": ["predecessor_not_settled"]})

    converged = all(completed(node_id) for node_id in terminals) and all(
        not required[node_id] or completed(node_id) for node_id in node_ids
    )
    if converged:
        status = "converged"
    elif held:
        status = "hold"
    else:
        status = "running"
    return {
        "kind": "workflow-orchestration-decision/v1",
        "workflowRef": workflow_ref,
        "workflowRevision": revision,
        "status": status,
        "readyNodeIds": ready,
        "activeNodeIds": active,
        "waitingNodes": waiting,
        "heldNodes": held,
        "authorityEffect": "none",
    }
