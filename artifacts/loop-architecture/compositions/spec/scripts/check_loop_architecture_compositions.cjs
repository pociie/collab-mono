#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const COMPOSITIONS_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(COMPOSITIONS_ROOT, '../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../schemas/loop-architecture-composition.schema.json')),
);
const FORBIDDEN_KEYS = new Set([
  'decisionSteps',
  'routingDimensions',
  'communicationTopology',
  'memberPolicy',
  'roleBindings',
  'command',
  'workerId',
  'taskId',
  'sessionId',
  'runtimeHandle',
  'privateReasoning',
  'prompt',
  'promptBody',
  'transcript',
]);
const MODES = new Set([
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
]);
const ARTIFACT_FAMILIES = new Set([
  'loop',
  'workflow',
  'gate',
  'agent',
  'agent_swarm',
  'knowledge',
  'external',
  'plugin',
]);
const FALLBACK_KINDS = new Set(['skill', 'tool', 'mcp']);
const TOPOLOGY_REQUIREMENTS = new Set(['none', 'architecture_only', 'architecture_and_swarm']);

function rel(file) {
  return path.relative(REPO_ROOT, file).split(path.sep).join('/');
}

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(file));
    else files.push(file);
  }
  return files;
}

function loadUnits() {
  return walk(COMPOSITIONS_ROOT)
    .filter(file => path.basename(file) === 'composition.json')
    .sort()
    .map(file => ({ file, ref: rel(file), record: JSON.parse(fs.readFileSync(file, 'utf8')) }));
}

function resolveRef(ref) {
  if (typeof ref !== 'string' || !ref.startsWith('artifacts/')) return null;
  const resolved = path.resolve(REPO_ROOT, ref);
  return resolved.startsWith(REPO_ROOT + path.sep) ? resolved : null;
}

function readJson(ref) {
  const file = resolveRef(ref);
  return file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

function readKind(ref) {
  const file = resolveRef(ref);
  if (!file || !fs.existsSync(file)) return null;
  if (path.extname(file) !== '.json') return path.extname(file) === '.md' ? 'document' : 'source';
  return JSON.parse(fs.readFileSync(file, 'utf8')).kind || 'json';
}

function collectForbidden(value, pointer = '$', findings = []) {
  if (Array.isArray(value))
    value.forEach((item, index) => collectForbidden(item, `${pointer}[${index}]`, findings));
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key))
        findings.push(`${pointer}.${key}: forbidden inline or runtime field`);
      collectForbidden(item, `${pointer}.${key}`, findings);
    }
  }
  return findings;
}

function validateUnits(units) {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(SCHEMA);
  const findings = [];
  for (const unit of units) {
    findings.push(...collectForbidden(unit.record).map(item => `${unit.ref}: ${item}`));
    if (JSON.stringify(unit.record).includes('artifacts/loop-architecture/package/')) {
      findings.push(`${unit.ref}: package dependencies are prohibited`);
    }
    if (!validate(unit.record)) {
      for (const error of validate.errors || [])
        findings.push(`${unit.ref}: schema${error.instancePath} ${error.message}`);
      continue;
    }
    const components = new Map();
    for (const binding of unit.record.components) {
      if (components.has(binding.id))
        findings.push(`${unit.ref}: duplicate component id ${binding.id}`);
      const component = readJson(binding.componentRef);
      if (!component || component.kind !== 'loop-architecture-component/v1') {
        findings.push(`${unit.ref}: unresolved or invalid component ${binding.componentRef}`);
      } else {
        components.set(binding.id, { ...binding, record: component });
      }
    }

    const compositionInputs = new Map();
    for (const input of unit.record.inputPorts) {
      if (compositionInputs.has(input.id))
        findings.push(`${unit.ref}: duplicate composition input ${input.id}`);
      compositionInputs.set(input.id, input);
      for (const contractRef of input.contractRefs) {
        const resolved = resolveRef(contractRef);
        if (!resolved || !fs.existsSync(resolved))
          findings.push(`${unit.ref}: unresolved composition input contract ${contractRef}`);
      }
    }
    const boundInputs = new Set();
    const usedInputIds = new Set();
    for (const binding of unit.record.inputBindings) {
      const targetKey = `${binding.componentId}:${binding.inputPortId}`;
      if (boundInputs.has(targetKey))
        findings.push(`${unit.ref}: duplicate composition input binding ${targetKey}`);
      boundInputs.add(targetKey);
      usedInputIds.add(binding.inputId);
      const input = compositionInputs.get(binding.inputId);
      const target = components
        .get(binding.componentId)
        ?.record?.inputPorts.find(port => port.id === binding.inputPortId);
      if (!input) findings.push(`${unit.ref}: unknown composition input ${binding.inputId}`);
      if (!target) findings.push(`${unit.ref}: unknown composition input target ${targetKey}`);
      if (input && target && !input.contractRefs.some(ref => target.contractRefs.includes(ref)))
        findings.push(`${unit.ref}: incompatible composition input binding ${targetKey}`);
    }
    for (const inputId of compositionInputs.keys()) {
      if (!usedInputIds.has(inputId))
        findings.push(`${unit.ref}: composition input ${inputId} is not bound`);
    }

    const modeRequest = compositionInputs.get(unit.record.modeActivation.requestInputId);
    if (!modeRequest) findings.push(`${unit.ref}: mode activation request input must resolve`);
    const routeOutput = components
      .get(unit.record.modeActivation.routeDecision.componentId)
      ?.record?.outputPorts.find(
        port => port.id === unit.record.modeActivation.routeDecision.portId,
      );
    if (!routeOutput)
      findings.push(`${unit.ref}: mode activation route decision must resolve to an output`);
    if (readKind(unit.record.modeActivation.routingPolicyRef) !== 'architecture-pattern/v1')
      findings.push(`${unit.ref}: mode activation routing policy must resolve to a pattern`);
    const declaredModes = unit.record.modeActivation.modes.map(item => item.mode);
    if (
      new Set(declaredModes).size !== MODES.size ||
      [...MODES].some(mode => !declaredModes.includes(mode))
    )
      findings.push(`${unit.ref}: mode activation must declare each six-mode route exactly once`);

    const topologyDecision = components
      .get(unit.record.topologyActivation.decision.componentId)
      ?.record?.outputPorts.find(
        port => port.id === unit.record.topologyActivation.decision.portId,
      );
    if (!topologyDecision)
      findings.push(`${unit.ref}: topology activation decision must resolve to an output`);
    const declaredTopologyRequirements = unit.record.topologyActivation.requirements.map(
      item => item.topologyRequirement,
    );
    if (
      new Set(declaredTopologyRequirements).size !== TOPOLOGY_REQUIREMENTS.size ||
      [...TOPOLOGY_REQUIREMENTS].some(
        requirement => !declaredTopologyRequirements.includes(requirement),
      )
    )
      findings.push(
        `${unit.ref}: topology activation must declare each topology requirement exactly once`,
      );

    const stages = new Map();
    const componentStages = new Map();
    for (const stage of unit.record.stages) {
      if (stages.has(stage.id)) findings.push(`${unit.ref}: duplicate stage id ${stage.id}`);
      stages.set(stage.id, stage);
      if (!components.has(stage.componentId))
        findings.push(`${unit.ref}: stage ${stage.id} references unknown component`);
      if (componentStages.has(stage.componentId))
        findings.push(`${unit.ref}: component ${stage.componentId} has more than one stage`);
      componentStages.set(stage.componentId, stage.id);
    }
    for (const componentId of components.keys()) {
      if (!componentStages.has(componentId))
        findings.push(`${unit.ref}: component ${componentId} has no stage`);
    }

    const domainConcerns = new Map();
    const stageDomainMembership = new Map();
    for (const concern of unit.record.domainConcerns.groups) {
      if (domainConcerns.has(concern.id))
        findings.push(`${unit.ref}: duplicate domain concern id ${concern.id}`);
      domainConcerns.set(concern.id, concern);
      for (const stageId of concern.stageIds) {
        if (!stages.has(stageId)) {
          findings.push(
            `${unit.ref}: domain concern ${concern.id} references unknown stage ${stageId}`,
          );
          continue;
        }
        if (stageDomainMembership.has(stageId))
          findings.push(
            `${unit.ref}: stage ${stageId} is assigned to more than one domain concern`,
          );
        else stageDomainMembership.set(stageId, concern.id);
      }
    }
    for (const stageId of stages.keys()) {
      if (!stageDomainMembership.has(stageId))
        findings.push(`${unit.ref}: stage ${stageId} is not assigned to a domain concern`);
    }

    const stageGraph = new Map([...stages.keys()].map(id => [id, []]));
    for (const stage of stages.values()) {
      for (const dependencyId of stage.dependsOn) {
        const dependency = stages.get(dependencyId);
        if (!dependency) {
          findings.push(`${unit.ref}: stage ${stage.id} has unknown dependency ${dependencyId}`);
          continue;
        }
        stageGraph.get(dependencyId).push(stage.id);
        const active = new Set(stage.activeWhenModes);
        if ([...active].some(mode => !dependency.activeWhenModes.includes(mode)))
          findings.push(
            `${unit.ref}: stage ${stage.id} can be active while dependency ${dependencyId} is inactive`,
          );
        const activeTopologies = new Set(stage.activeWhenTopologyRequirements);
        if (
          [...activeTopologies].some(
            requirement => !dependency.activeWhenTopologyRequirements.includes(requirement),
          )
        )
          findings.push(
            `${unit.ref}: stage ${stage.id} can be topology-active while dependency ${dependencyId} is inactive`,
          );
      }
    }
    const stageVisiting = new Set();
    const stageVisited = new Set();
    function visitStage(id) {
      if (stageVisiting.has(id)) return true;
      if (stageVisited.has(id)) return false;
      stageVisiting.add(id);
      for (const next of stageGraph.get(id) || []) if (visitStage(next)) return true;
      stageVisiting.delete(id);
      stageVisited.add(id);
      return false;
    }
    if ([...stageGraph.keys()].some(visitStage))
      findings.push(`${unit.ref}: stage dependencies must be acyclic`);
    for (const modeBinding of unit.record.modeActivation.modes) {
      const expected = new Set(
        [...stages.values()]
          .filter(stage => stage.activeWhenModes.includes(modeBinding.mode))
          .map(stage => stage.id),
      );
      const actual = new Set(modeBinding.activeStageIds);
      for (const stageId of actual) {
        if (!stages.has(stageId))
          findings.push(`${unit.ref}: mode ${modeBinding.mode} activates unknown stage ${stageId}`);
      }
      if (expected.size !== actual.size || [...expected].some(stageId => !actual.has(stageId)))
        findings.push(
          `${unit.ref}: mode ${modeBinding.mode} active stages do not match stage policy`,
        );
    }
    const topologyController = stages.get(unit.record.topologyActivation.controllerStageId);
    if (!topologyController)
      findings.push(`${unit.ref}: topology activation controller stage must resolve`);
    else if (topologyController.componentId !== unit.record.topologyActivation.decision.componentId)
      findings.push(`${unit.ref}: topology activation controller must own the topology decision`);
    for (const topologyBinding of unit.record.topologyActivation.requirements) {
      const expected = new Set(
        [...stages.values()]
          .filter(stage =>
            stage.activeWhenTopologyRequirements.includes(topologyBinding.topologyRequirement),
          )
          .map(stage => stage.id),
      );
      const actual = new Set(topologyBinding.activeStageIds);
      for (const stageId of actual) {
        if (!stages.has(stageId))
          findings.push(
            `${unit.ref}: topology ${topologyBinding.topologyRequirement} activates unknown stage ${stageId}`,
          );
      }
      if (expected.size !== actual.size || [...expected].some(stageId => !actual.has(stageId)))
        findings.push(
          `${unit.ref}: topology ${topologyBinding.topologyRequirement} active stages do not match stage policy`,
        );
    }

    const assemblyOutput = components
      .get(unit.record.artifactAssembly.resolver.componentId)
      ?.record?.outputPorts.find(port => port.id === unit.record.artifactAssembly.resolver.portId);
    if (!assemblyOutput || assemblyOutput.valueKind !== 'record')
      findings.push(`${unit.ref}: artifact assembly resolver must be a record output`);
    const familyIds = unit.record.artifactAssembly.families.map(family => family.id);
    if (
      new Set(familyIds).size !== ARTIFACT_FAMILIES.size ||
      [...ARTIFACT_FAMILIES].some(id => !familyIds.includes(id))
    )
      findings.push(`${unit.ref}: artifact assembly must declare every native family exactly once`);
    for (const family of unit.record.artifactAssembly.families) {
      for (const rootRef of family.rootRefs) {
        const resolved = resolveRef(rootRef);
        if (!resolved || !fs.existsSync(resolved))
          findings.push(`${unit.ref}: unresolved artifact family root ${rootRef}`);
      }
      const spec = resolveRef(family.specRef);
      if (!spec || !fs.existsSync(spec))
        findings.push(`${unit.ref}: unresolved artifact family spec ${family.specRef}`);
    }
    const fallbackKinds = unit.record.artifactAssembly.capabilityFallback.map(item => item.kind);
    if (
      new Set(fallbackKinds).size !== FALLBACK_KINDS.size ||
      [...FALLBACK_KINDS].some(kind => !fallbackKinds.includes(kind))
    )
      findings.push(`${unit.ref}: capability fallback must declare skill, tool, and mcp once`);

    const injected = new Set();
    for (const injection of unit.record.injections) {
      const key = `${injection.componentId}:${injection.artifactPortId}`;
      if (injected.has(key)) findings.push(`${unit.ref}: duplicate injection ${key}`);
      injected.add(key);
      const component = components.get(injection.componentId)?.record;
      const port = component?.artifactPorts.find(
        candidate => candidate.id === injection.artifactPortId,
      );
      if (!port) {
        findings.push(`${unit.ref}: unknown artifact port ${key}`);
        continue;
      }
      if (injection.source.kind === 'artifact_refs') {
        const refs = injection.source.artifactRefs;
        if (
          (port.cardinality === 'one' || port.cardinality === 'selected_one') &&
          refs.length !== 1
        )
          findings.push(`${unit.ref}: ${key} requires exactly one artifact`);
        for (const ref of refs) {
          if (!port.acceptedRoots.some(root => ref.startsWith(root)))
            findings.push(`${unit.ref}: ${ref} is outside accepted roots for ${key}`);
          const kind = readKind(ref);
          if (!kind) findings.push(`${unit.ref}: unresolved injection ${ref}`);
          else if (!port.expectedKinds.includes(kind))
            findings.push(`${unit.ref}: ${ref} kind ${kind} is incompatible with ${key}`);
        }
      } else {
        const source = components.get(injection.source.componentId)?.record;
        const output = source?.outputPorts.find(
          candidate => candidate.id === injection.source.outputPortId,
        );
        if (!output || output.valueKind !== 'artifact_ref')
          findings.push(`${unit.ref}: dynamic source for ${key} must be an artifact_ref output`);
        else if (!output.artifactKinds.some(kind => port.expectedKinds.includes(kind)))
          findings.push(`${unit.ref}: dynamic source kind is incompatible with ${key}`);
      }
    }
    for (const [componentId, binding] of components) {
      for (const port of binding.record.artifactPorts) {
        if (!injected.has(`${componentId}:${port.id}`))
          findings.push(`${unit.ref}: missing injection ${componentId}:${port.id}`);
      }
    }
    const graph = new Map([...components.keys()].map(id => [id, []]));
    const componentEdges = new Set();
    for (const edge of unit.record.edges) {
      const edgeKey = `${edge.from.componentId}:${edge.from.portId}->${edge.to.componentId}:${edge.to.portId}`;
      if (componentEdges.has(edgeKey)) findings.push(`${unit.ref}: duplicate edge ${edgeKey}`);
      componentEdges.add(edgeKey);
      const from = components
        .get(edge.from.componentId)
        ?.record?.outputPorts.find(port => port.id === edge.from.portId);
      const to = components
        .get(edge.to.componentId)
        ?.record?.inputPorts.find(port => port.id === edge.to.portId);
      if (!from)
        findings.push(
          `${unit.ref}: unknown edge output ${edge.from.componentId}:${edge.from.portId}`,
        );
      if (!to)
        findings.push(`${unit.ref}: unknown edge input ${edge.to.componentId}:${edge.to.portId}`);
      if (from && to && !from.contractRefs.some(ref => to.contractRefs.includes(ref)))
        findings.push(
          `${unit.ref}: incompatible edge contracts ${edge.from.componentId}:${edge.from.portId} -> ${edge.to.componentId}:${edge.to.portId}`,
        );
      if (graph.has(edge.from.componentId))
        graph.get(edge.from.componentId).push(edge.to.componentId);
    }
    const visiting = new Set();
    const visited = new Set();
    function visit(id) {
      if (visiting.has(id)) return true;
      if (visited.has(id)) return false;
      visiting.add(id);
      for (const next of graph.get(id) || []) if (visit(next)) return true;
      visiting.delete(id);
      visited.add(id);
      return false;
    }
    if ([...graph.keys()].some(visit))
      findings.push(`${unit.ref}: normal component edges must be acyclic`);

    for (const stage of stages.values()) {
      for (const dependencyId of stage.dependsOn) {
        const dependency = stages.get(dependencyId);
        if (
          dependency &&
          !unit.record.edges.some(
            edge =>
              edge.from.componentId === dependency.componentId &&
              edge.to.componentId === stage.componentId,
          )
        )
          findings.push(
            `${unit.ref}: stage dependency ${dependencyId} -> ${stage.id} requires a component edge`,
          );
      }
    }

    const trigger = components
      .get(unit.record.reassessment.trigger.componentId)
      ?.record?.outputPorts.find(port => port.id === unit.record.reassessment.trigger.portId);
    const resume = components
      .get(unit.record.reassessment.resume.componentId)
      ?.record?.inputPorts.find(port => port.id === unit.record.reassessment.resume.portId);
    if (!trigger || !resume) findings.push(`${unit.ref}: invalid reassessment endpoint`);
    const reassessmentModes = unit.record.reassessment.applicableModes;
    if (
      new Set(reassessmentModes).size !== MODES.size ||
      [...MODES].some(mode => !reassessmentModes.includes(mode))
    )
      findings.push(`${unit.ref}: reassessment must apply to all six modes`);
    for (const [inputId, endpoint, label] of [
      [
        unit.record.reassessment.executionShapeRequestInputId,
        unit.record.reassessment.executionShapeDecision,
        'execution shape',
      ],
      [
        unit.record.reassessment.topologyTransitionRequestInputId,
        unit.record.reassessment.topologyTransitionDecision,
        'topology transition',
      ],
      [
        unit.record.reassessment.workChangePropagationRequestInputId,
        unit.record.reassessment.workChangePropagationDecision,
        'work change propagation',
      ],
      [
        unit.record.reassessment.propagationContinuationRequestInputId,
        unit.record.reassessment.propagationContinuationDecision,
        'propagation continuation',
      ],
    ]) {
      if (!compositionInputs.has(inputId))
        findings.push(`${unit.ref}: reassessment ${label} request input must resolve`);
      const decision = components
        .get(endpoint.componentId)
        ?.record?.outputPorts.find(port => port.id === endpoint.portId);
      if (!decision) findings.push(`${unit.ref}: reassessment ${label} decision must resolve`);
    }
    const successorWorkflow = readJson(unit.record.reassessment.successorOperationWorkflowRef);
    if (successorWorkflow?.kind !== 'workflow-composition/v2')
      findings.push(`${unit.ref}: reassessment successor operation must resolve to a Workflow`);
    const changeAlgorithm = readJson(unit.record.reassessment.materialChangeAlgorithmRef);
    if (
      changeAlgorithm?.kind !== 'architecture-algorithm/v1' ||
      changeAlgorithm?.componentRef !==
        'artifacts/loop-architecture/components/adaptive-execution-control/component.json'
    )
      findings.push(`${unit.ref}: reassessment must bind an adaptation algorithm`);
    const propagationAlgorithm = readJson(
      unit.record.reassessment.workChangePropagationAlgorithmRef,
    );
    if (
      propagationAlgorithm?.kind !== 'architecture-algorithm/v1' ||
      propagationAlgorithm?.componentRef !==
        'artifacts/loop-architecture/components/adaptive-execution-control/component.json' ||
      propagationAlgorithm?.authorityEffect !== 'none'
    )
      findings.push(
        `${unit.ref}: reassessment must bind a report-only work-change propagation algorithm`,
      );
    const continuationAlgorithm = readJson(
      unit.record.reassessment.propagationContinuationAlgorithmRef,
    );
    if (
      continuationAlgorithm?.kind !== 'architecture-algorithm/v1' ||
      continuationAlgorithm?.componentRef !==
        'artifacts/loop-architecture/components/adaptive-execution-control/component.json' ||
      continuationAlgorithm?.authorityEffect !== 'none'
    )
      findings.push(
        `${unit.ref}: reassessment must bind a report-only propagation-continuation algorithm`,
      );

    for (const output of unit.record.exposedOutputs) {
      const port = components
        .get(output.componentId)
        ?.record?.outputPorts.find(candidate => candidate.id === output.outputPortId);
      if (!port) findings.push(`${unit.ref}: invalid exposed output ${output.id}`);
    }

    const topologyId = [...components.entries()].find(
      ([, value]) =>
        value.record.id === 'loop-architecture-component:agent-execution-topology-selection',
    )?.[0];
    if (topologyId) {
      const architectureCandidates = unit.record.injections.find(
        item =>
          item.componentId === topologyId &&
          item.artifactPortId === 'agent-architecture-candidates',
      );
      const swarmCandidates = unit.record.injections.find(
        item => item.componentId === topologyId && item.artifactPortId === 'agent-swarm-candidates',
      );
      for (const candidateInjection of [architectureCandidates, swarmCandidates]) {
        if (
          candidateInjection?.source.kind !== 'artifact_refs' ||
          candidateInjection.source.candidateSetSemantics !== 'non_exhaustive_snapshot'
        )
          findings.push(
            `${unit.ref}: Agent Architecture and Agent Swarm static candidates must be non-exhaustive snapshots`,
          );
      }
      const architectureRefs = new Set(architectureCandidates?.source.artifactRefs || []);
      for (const swarmRef of swarmCandidates?.source.artifactRefs || []) {
        const swarm = readJson(swarmRef);
        if (!swarm || !architectureRefs.has(swarm.agentArchitectureRef))
          findings.push(
            `${unit.ref}: candidate Agent Swarm must reference an injected Agent Architecture candidate`,
          );
      }
    }

    const coordinationId = [...components.entries()].find(
      ([, value]) =>
        value.record.id === 'loop-architecture-component:agent-architecture-coordination',
    )?.[0];
    if (coordinationId) {
      const architectureInjection = unit.record.injections.find(
        item => item.componentId === coordinationId && item.artifactPortId === 'agent-architecture',
      );
      const swarmInjection = unit.record.injections.find(
        item => item.componentId === coordinationId && item.artifactPortId === 'agent-swarm',
      );
      if (!topologyId)
        findings.push(`${unit.ref}: Agent coordination requires a topology-selection component`);
      if (
        architectureInjection?.source.kind !== 'component_output' ||
        architectureInjection.source.componentId !== topologyId ||
        architectureInjection.source.outputPortId !== 'selected-agent-architecture'
      )
        findings.push(
          `${unit.ref}: Agent Architecture coordination injection must come from topology selection`,
        );
      if (
        swarmInjection?.source.kind !== 'component_output' ||
        swarmInjection.source.componentId !== topologyId ||
        swarmInjection.source.outputPortId !== 'selected-agent-swarm'
      )
        findings.push(
          `${unit.ref}: Agent Swarm coordination injection must come from topology selection`,
        );
    }
  }
  return findings.sort();
}

function main() {
  const units = loadUnits();
  const findings = validateUnits(units);
  if (findings.length) {
    process.stderr.write(`${findings.join('\n')}\n`);
    return 1;
  }
  process.stdout.write(
    `Loop Architecture composition check passed (${units.length} compositions)\n`,
  );
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { loadUnits, validateUnits };
