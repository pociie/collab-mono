#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const Ajv2020 = require('ajv/dist/2020').default;

const root = process.cwd();
const workflowSchema = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../schemas/workflow-composition-v2.schema.json'),
    'utf8',
  ),
);
const validateWorkflowSchema = new Ajv2020({ allErrors: true, strict: false }).compile(
  workflowSchema,
);
const forbiddenOwnerRoot = 'artifacts/loop-architecture/package/';
const filePart = value => String(value).split('#', 1)[0];
const portable = value =>
  typeof value === 'string' &&
  value.length > 0 &&
  !value.startsWith('/') &&
  !value.startsWith('~') &&
  !value.startsWith('file:') &&
  !value.includes('\\') &&
  !filePart(value).split('/').includes('..');
const duplicates = values => values.length !== new Set(values).size;
const add = (issues, code, detail) => issues.push(`${code}:${detail}`);
const forbiddenRuntimeKeys = new Set([
  'prompt',
  'promptBody',
  'messages',
  'privateReasoning',
  'credentials',
  'runtimeHandle',
  'sessionHandle',
  'transcript',
]);
function hasForbiddenRuntimeKey(value) {
  if (Array.isArray(value)) return value.some(hasForbiddenRuntimeKey);
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(
    ([key, item]) => forbiddenRuntimeKeys.has(key) || hasForbiddenRuntimeKey(item),
  );
}

function readLoop(loopRef) {
  return YAML.parse(fs.readFileSync(path.join(root, filePart(loopRef)), 'utf8'));
}

function resolves(ref) {
  return portable(ref) && fs.existsSync(path.join(root, filePart(ref)));
}

function readJsonRef(ref) {
  if (!resolves(ref)) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(root, filePart(ref)), 'utf8'));
  } catch {
    return null;
  }
}

function reachable(start, adjacency) {
  const seen = new Set();
  const queue = [...start];
  while (queue.length) {
    const node = queue.shift();
    if (seen.has(node)) continue;
    seen.add(node);
    queue.push(...(adjacency.get(node) || []));
  }
  return seen;
}

function check(record) {
  const issues = [];
  if (!validateWorkflowSchema(record))
    for (const error of validateWorkflowSchema.errors || [])
      add(issues, 'workflow_schema', `${error.instancePath || '$'}:${error.keyword}`);
  if (record.kind !== 'workflow-composition/v2' || record.schemaVersion !== 2)
    add(issues, 'workflow_identity', record.workflowId || 'unknown');
  if (
    record.status !== 'report_only' ||
    record.authorityEffect !== 'none' ||
    record.runtimeEffect !== 'none'
  )
    add(issues, 'workflow_authority', record.workflowId || 'unknown');
  const serialized = JSON.stringify(record);
  if (serialized.includes(forbiddenOwnerRoot))
    add(issues, 'legacy_package_semantic_owner', record.workflowId);
  if (hasForbiddenRuntimeKey(record)) add(issues, 'runtime_private_field', record.workflowId);

  const requirements = record.requirementRefs || [];
  if (!requirements.length || duplicates(requirements))
    add(issues, 'requirement_refs', record.workflowId);
  const compositionRefs = record.componentCompositionRefs || [];
  const compositionMap = new Map();
  if (duplicates(compositionRefs)) add(issues, 'component_composition_refs', record.workflowId);
  for (const compositionRef of compositionRefs) {
    if (!resolves(compositionRef)) {
      add(issues, 'component_composition_ref', compositionRef);
      continue;
    }
    let composition;
    try {
      composition = JSON.parse(fs.readFileSync(path.join(root, filePart(compositionRef)), 'utf8'));
    } catch {
      add(issues, 'component_composition_ref', compositionRef);
      continue;
    }
    if (
      composition.kind !== 'loop-architecture-component-composition/v2' ||
      composition.authorityEffect !== 'none' ||
      composition.runtimeEffect !== 'none'
    )
      add(issues, 'component_composition_contract', compositionRef);
    else compositionMap.set(compositionRef, composition);
  }
  const nodes = record.loopNodes || [];
  const nodeIds = nodes.map(node => node.id);
  const nodeSet = new Set(nodeIds);
  if (nodes.length < 2 || duplicates(nodeIds)) add(issues, 'loop_nodes', record.workflowId);
  const requirementOwners = new Map();
  const nodeMap = new Map();
  const loopByNode = new Map();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
    if (!portable(node.loopRef) || !fs.existsSync(path.join(root, filePart(node.loopRef)))) {
      add(issues, 'loop_ref', `${record.workflowId}:${node.id}`);
      continue;
    }
    const loop = readLoop(node.loopRef);
    loopByNode.set(node.id, loop);
    if (loop.schema !== 'agent-loop/v2')
      add(issues, 'loop_version', `${record.workflowId}:${node.id}`);
    const loopRequirements = new Set(loop.requirementRefs || []);
    const loopInputs = new Set(
      (loop.ports?.inputs || []).map(port => `${node.loopRef}#port:${port.id}`),
    );
    const loopOutputs = new Set(
      (loop.ports?.outputs || []).map(port => `${node.loopRef}#port:${port.id}`),
    );
    for (const requirementRef of node.requirementRefs || []) {
      if (!loopRequirements.has(requirementRef))
        add(issues, 'node_requirement_drift', `${node.id}:${requirementRef}`);
      const owners = requirementOwners.get(requirementRef) || [];
      owners.push(node.id);
      requirementOwners.set(requirementRef, owners);
    }
    for (const ref of node.inputPortRefs || [])
      if (!loopInputs.has(ref)) add(issues, 'node_input_port', `${node.id}:${ref}`);
    for (const ref of node.outputPortRefs || [])
      if (!loopOutputs.has(ref)) add(issues, 'node_output_port', `${node.id}:${ref}`);
  }
  for (const requirement of requirements)
    if ((requirementOwners.get(requirement) || []).length !== 1)
      add(issues, 'requirement_owner', requirement);
  for (const requirement of requirementOwners.keys())
    if (!requirements.includes(requirement)) add(issues, 'unknown_requirement', requirement);

  const topologyBindings = record.executionTopologyBindings || [];
  if (compositionRefs.length && !topologyBindings.length)
    add(issues, 'execution_topology_bindings', record.workflowId);
  const topologyBindingIds = topologyBindings.map(binding => binding.id);
  if (duplicates(topologyBindingIds))
    add(issues, 'execution_topology_binding_ids', record.workflowId);
  const topologyNodeIds = topologyBindings.map(binding => binding.nodeId);
  if (duplicates(topologyNodeIds))
    add(issues, 'execution_topology_binding_nodes', record.workflowId);
  // A Component-backed node is admitted only from the complete execution-
  // structure decision bundle.  Requiring only the final topology refs lets a
  // provider or controller reconstruct the omitted routing, reuse, Subject,
  // agreement, or transition decisions and then claim that the reusable
  // Architecture/Swarm operated.  `mode-journey-decision` is intentionally
  // optional because a bounded request need not contain multiple mode
  // segments; every other decision below has an explicit not-required or
  // no-change disposition.
  const requiredExecutionStructureOutputs = new Set([
    'route-decision',
    'mode-reasoning-control-decision',
    'artifact-reuse-plan',
    'dynamic-artifact-composition-plan',
    'topology-requirement-decision',
    'reusable-agent-swarm-candidates',
    'selected-workflow-pattern',
    'agentic-architecture-decision',
    'topology-selection-decision',
    'subject-operation-scope-binding',
    'selected-agent-architecture',
    'selected-agent-swarm',
    'coordination-result',
    'coordination-plan',
    'swarm-agreement-decision',
    'role-context-projection',
    'workflow-orchestration-decision',
    'execution-structure-admission-decision',
    'reassessment-decision',
    'topology-transition-decision',
    'execution-shape-transition-decision',
  ]);
  for (const binding of topologyBindings) {
    const composition = compositionMap.get(binding.componentCompositionRef);
    const node = nodeMap.get(binding.nodeId);
    const loop = loopByNode.get(binding.nodeId);
    if (!composition || !node || !loop) {
      add(issues, 'execution_topology_binding', binding.id);
      continue;
    }
    const subjectExecutionScope = binding.bindingScope === 'subject_execution';
    if (subjectExecutionScope) {
      const exposesSubjectReceipt = (loop.ports?.outputs || []).some(
        port => port.payloadKind === 'subject-topology-operation-receipt/v1',
      );
      const guardrails = new Set(loop.guardrails || []);
      if (
        !exposesSubjectReceipt ||
        !guardrails.has('no_controller_event_as_subject_topology_operation_evidence') ||
        !guardrails.has('no_controller_subject_topology_identity_collapse')
      )
        add(issues, 'execution_topology_subject_boundary', binding.id);
    }
    const exposedOutputIds = new Set((composition.exposedOutputs || []).map(output => output.id));
    const declaredOutputIds = new Set(binding.requiredComponentOutputIds || []);
    if (
      [...requiredExecutionStructureOutputs].some(id => !declaredOutputIds.has(id)) ||
      [...declaredOutputIds].some(id => !exposedOutputIds.has(id))
    )
      add(issues, 'execution_topology_outputs', binding.id);

    const injectedRefs = new Map();
    for (const injection of composition.injections || []) {
      if (injection.source?.kind !== 'artifact_refs') continue;
      injectedRefs.set(
        `${injection.componentId}:${injection.artifactPortId}`,
        new Set(injection.source.artifactRefs || []),
      );
    }
    const architectureCandidates =
      injectedRefs.get('topology-selection:agent-architecture-candidates') || new Set();
    const swarmCandidates =
      injectedRefs.get('topology-selection:agent-swarm-candidates') || new Set();
    const patternCandidates =
      injectedRefs.get('agentic-architecture:workflow-pattern-candidates') || new Set();
    const topologyKeys = (binding.eligibleTopologies || []).map(topology =>
      [
        topology.workflowPatternRef,
        topology.coordinationPolicyRef,
        topology.agentArchitectureRef,
        topology.topologyRequirement,
        topology.agentSwarmRef,
      ].join('|'),
    );
    if (!topologyKeys.length || duplicates(topologyKeys))
      add(issues, 'execution_topology_exact_bindings', binding.id);
    for (const topology of binding.eligibleTopologies || []) {
      const topologyNotRequired = topology.topologyRequirement === 'none';
      const detail = `${binding.id}:${topology.workflowPatternId || 'none'}`;
      if (topologyNotRequired) {
        if (
          topology.workflowPatternRef !== null ||
          topology.workflowPatternId !== null ||
          topology.coordinationPolicyRef !== null ||
          topology.agentArchitectureRef !== null ||
          topology.agentSwarmRef !== null
        )
          add(issues, 'execution_topology_unexpected_binding', detail);
        if (
          binding.closureRequirement !==
          'topology_requirement_satisfied_and_required_coordination_closed'
        )
          add(issues, 'execution_topology_none_closure', binding.id);
        continue;
      }
      const pattern = readJsonRef(topology.workflowPatternRef);
      const policy = readJsonRef(topology.coordinationPolicyRef);
      const architecture = readJsonRef(topology.agentArchitectureRef);
      const swarmRequired = topology.topologyRequirement === 'architecture_and_swarm';
      const swarm = swarmRequired ? readJsonRef(topology.agentSwarmRef) : null;
      if (
        pattern?.kind !== 'architecture-pattern/v1' ||
        pattern.domain !== 'workflow' ||
        pattern.workflow?.patternId !== topology.workflowPatternId ||
        pattern.workflow?.coordinationPolicyRef !== topology.coordinationPolicyRef
      )
        add(issues, 'execution_topology_workflow_pattern', detail);
      if (
        policy?.kind !== 'architecture-pattern/v1' ||
        policy.domain !== 'coordination' ||
        policy.coordination?.patternId !== topology.workflowPatternId
      )
        add(issues, 'execution_topology_coordination_policy', detail);
      const architecturePatterns = new Set([
        architecture?.primaryPattern,
        ...(architecture?.nestedPatterns || []),
      ]);
      if (
        architecture?.kind !== 'agent-architecture-profile/v1' ||
        !architecturePatterns.has(topology.workflowPatternId) ||
        (subjectExecutionScope
          ? topology.agentArchitectureRef === loop.agentArchitectureRef
          : topology.agentArchitectureRef !== loop.agentArchitectureRef)
      )
        add(issues, 'execution_topology_architecture_pair', detail);
      if (swarmRequired) {
        if (
          swarm?.kind !== 'agent-swarm/v1' ||
          swarm.agentArchitectureRef !== topology.agentArchitectureRef
        )
          add(issues, 'execution_topology_swarm_pair', detail);
        const patternBindings = new Map(
          (swarm?.topologyCompatibility?.workflowPatternBindings || []).map(item => [
            item.patternId,
            item.coordinationPolicyRef,
          ]),
        );
        if (patternBindings.get(topology.workflowPatternId) !== topology.coordinationPolicyRef)
          add(issues, 'execution_topology_pattern_policy_pair', detail);
      } else if (topology.agentSwarmRef !== null) {
        add(issues, 'execution_topology_unexpected_swarm', detail);
      }
      if (!patternCandidates.has(topology.workflowPatternRef))
        add(issues, 'execution_topology_pattern_injection', detail);
      if (!architectureCandidates.has(topology.agentArchitectureRef))
        add(issues, 'execution_topology_architecture_injection', detail);
      if (swarmRequired && !swarmCandidates.has(topology.agentSwarmRef))
        add(issues, 'execution_topology_swarm_injection', detail);
    }
  }

  const inputIds = (record.workflowInputs || []).map(input => input.id);
  const inputSet = new Set(inputIds);
  if (!inputIds.length || duplicates(inputIds)) add(issues, 'workflow_inputs', record.workflowId);
  const inputBindingIds = (record.inputBindings || []).map(binding => binding.id);
  const inputBindingSet = new Set(inputBindingIds);
  if (!inputBindingIds.length || duplicates(inputBindingIds))
    add(issues, 'input_bindings', record.workflowId);
  for (const binding of record.inputBindings || []) {
    const node = nodeMap.get(binding.toNodeId);
    if (
      !inputSet.has(binding.workflowInputId) ||
      !node ||
      !(node.inputPortRefs || []).includes(binding.toPortRef)
    )
      add(issues, 'input_binding', binding.id);
  }
  const subjectReceiptInputs = (record.workflowInputs || []).filter(
    input => input.payloadKind === 'subject-topology-operation-receipt/v2',
  );
  if (subjectReceiptInputs.length) {
    const guardrails = new Set(record.guardrails || []);
    for (const item of [
      'no_controller_intervention_as_subject_operation_evidence',
      'no_architecture_or_swarm_operation_without_native_subject_receipt',
    ])
      if (!guardrails.has(item)) add(issues, 'subject_operation_guardrail', item);
    for (const input of subjectReceiptInputs) {
      const bindingCount = (record.inputBindings || []).filter(
        binding => binding.workflowInputId === input.id,
      ).length;
      if (bindingCount !== 1)
        add(issues, 'subject_operation_receipt_binding', `${input.id}:${bindingCount}`);
    }
  }

  const edges = record.edges || [];
  const edgeIds = edges.map(edge => edge.id);
  const edgeSet = new Set(edgeIds);
  if (!edgeIds.length || duplicates(edgeIds)) add(issues, 'edges', record.workflowId);
  const outgoing = new Map(nodeIds.map(id => [id, []]));
  const incoming = new Map(nodeIds.map(id => [id, []]));
  const indegree = new Map(nodeIds.map(id => [id, 0]));
  for (const edge of edges) {
    const source = nodeMap.get(edge.fromNodeId);
    const target = nodeMap.get(edge.toNodeId);
    if (
      !source ||
      !target ||
      !(source.outputPortRefs || []).includes(edge.fromPortRef) ||
      !(target.inputPortRefs || []).includes(edge.toPortRef)
    )
      add(issues, 'edge_port_binding', edge.id);
    else {
      outgoing.get(edge.fromNodeId).push(edge.toNodeId);
      incoming.get(edge.toNodeId).push(edge.fromNodeId);
      indegree.set(edge.toNodeId, indegree.get(edge.toNodeId) + 1);
    }
    for (const gateRef of edge.gateRefs || [])
      if (
        !portable(gateRef) ||
        !gateRef.startsWith('artifacts/gates/') ||
        !fs.existsSync(path.join(root, filePart(gateRef)))
      )
        add(issues, 'edge_gate_ref', `${edge.id}:${gateRef}`);
    for (const selection of edge.gateHookSelections || []) {
      if (!(edge.gateRefs || []).includes(selection.gateRef) || !resolves(selection.gateRef)) {
        add(issues, 'edge_gate_hook_ref', `${edge.id}:${selection.gateRef}`);
        continue;
      }
      let gate;
      try {
        gate = JSON.parse(fs.readFileSync(path.join(root, filePart(selection.gateRef)), 'utf8'));
      } catch {
        add(issues, 'edge_gate_hook_ref', `${edge.id}:${selection.gateRef}`);
        continue;
      }
      const attachmentIds = new Set((gate.hookAttachments || []).map(attachment => attachment.id));
      for (const attachmentId of selection.hookAttachmentIds || [])
        if (!attachmentIds.has(attachmentId))
          add(issues, 'edge_gate_hook_attachment', `${edge.id}:${attachmentId}`);
    }
  }
  const queue = nodeIds.filter(id => indegree.get(id) === 0);
  let visited = 0;
  while (queue.length) {
    const id = queue.shift();
    visited += 1;
    for (const next of outgoing.get(id) || []) {
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  if (visited !== nodeIds.length) add(issues, 'workflow_cycle', record.workflowId);
  const entries = record.entryNodeIds || [];
  const terminals = record.terminalNodeIds || [];
  if (!entries.length || entries.some(id => !nodeSet.has(id)))
    add(issues, 'entry_nodes', record.workflowId);
  if (!terminals.length || terminals.some(id => !nodeSet.has(id)))
    add(issues, 'terminal_nodes', record.workflowId);
  if (reachable(entries, outgoing).size !== nodeSet.size)
    add(issues, 'entry_reachability', record.workflowId);
  if (reachable(terminals, incoming).size !== nodeSet.size)
    add(issues, 'terminal_reachability', record.workflowId);

  for (const join of record.joins || []) {
    if (
      !nodeSet.has(join.nodeId) ||
      (join.requiredEdgeIds || []).some(id => !edgeSet.has(id)) ||
      (join.requiredInputBindingIds || []).some(id => !inputBindingSet.has(id))
    )
      add(issues, 'join_binding', join.id);
  }
  const outputIds = (record.outputs || []).map(output => output.id);
  if (!outputIds.length || duplicates(outputIds)) add(issues, 'outputs', record.workflowId);
  for (const output of record.outputs || []) {
    const node = nodeMap.get(output.producerNodeId);
    if (!node || !(node.outputPortRefs || []).includes(output.portRef))
      add(issues, 'output_binding', output.id);
  }
  for (const id of record.convergence?.requiredNodeIds || [])
    if (!nodeSet.has(id)) add(issues, 'convergence_node', id);
  for (const id of record.convergence?.requiredOutputIds || [])
    if (!outputIds.includes(id)) add(issues, 'convergence_output', id);
  const requiredGuardrails = [
    'no_runtime_state',
    'no_implicit_authority',
    'one_primary_loop_owner_per_requirement',
    'no_package_semantic_owner',
  ];
  for (const item of requiredGuardrails)
    if (!(record.guardrails || []).includes(item)) add(issues, 'required_guardrail', item);
  return [...new Set(issues)].sort();
}

function main() {
  const input = process.argv[2];
  if (!input) throw new Error('usage: check_workflow_composition_v2.cjs <workflow.json> [--json]');
  const record = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8'));
  const issues = check(record);
  const result = { valid: issues.length === 0, issues, authorityEffect: 'none' };
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (issues.length) console.error(issues.join('\n'));
  else console.log('Workflow Composition v2 check passed');
  process.exitCode = issues.length ? 1 : 0;
}

if (require.main === module) main();
module.exports = { check };
