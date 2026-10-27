#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const ROOT = path.resolve(__dirname, '../../../../..');
const COMPOSITION_ROOT = path.resolve(__dirname, '..');
const SCHEMA_REF = path.resolve(
  COMPOSITION_ROOT,
  'schemas/request-execution-expression.v1.schema.json',
);
const REQUEST_SCHEMA_REF = path.resolve(
  COMPOSITION_ROOT,
  'schemas/prompt-work-request.v2.schema.json',
);
const COMPOSITION_SCHEMA_REF = path.resolve(
  COMPOSITION_ROOT,
  '../spec/schemas/loop-architecture-composition.schema.json',
);

const NATIVE_BOUNDARIES = [
  'ownership',
  'plan_phase',
  'capability',
  'instruction_admission',
  'target',
  'effect',
  'privacy',
  'validation',
  'acceptance',
  'recovery',
  'settlement',
];

const FORBIDDEN_TRACKED_KEYS = new Set([
  'promptBody',
  'rawPrompt',
  'transcript',
  'privateReasoning',
  'credential',
  'credentials',
  'runtimeHandle',
  'providerHandle',
  'personalData',
  'phoneNumber',
]);

const ROLE_CONSUMERS = {
  objective: [
    'concern:intent-and-reasoning-control',
    'concern:capability-and-work-pattern-resolution',
  ],
  problem: [
    'concern:intent-and-reasoning-control',
    'concern:capability-and-work-pattern-resolution',
  ],
  expected_outcome: ['concern:capability-and-work-pattern-resolution', 'boundary:acceptance'],
  beneficiary: ['concern:intent-and-reasoning-control', 'boundary:acceptance'],
  quality_scenario: ['concern:capability-and-work-pattern-resolution', 'boundary:validation'],
  project_boundary: ['concern:intent-and-reasoning-control', 'boundary:target'],
  module_boundary: ['concern:intent-and-reasoning-control', 'boundary:target'],
  tradeoff: ['concern:intent-and-reasoning-control', 'boundary:validation'],
  non_goal: ['concern:intent-and-reasoning-control', 'boundary:target'],
  risk: ['boundary:effect', 'boundary:recovery', 'boundary:validation'],
  compatibility: ['boundary:target', 'boundary:validation', 'boundary:recovery'],
  environment_snapshot: ['boundary:capability', 'boundary:target', 'boundary:privacy'],
  runtime_posture: ['boundary:capability', 'boundary:effect'],
  capability: ['boundary:capability'],
  permission: ['boundary:instruction_admission', 'boundary:effect'],
  sandbox: ['boundary:effect', 'boundary:privacy'],
  data_constraint: ['boundary:privacy'],
  acceptance_criterion: ['boundary:acceptance'],
  validation_obligation: ['boundary:validation'],
  required_evidence: ['boundary:validation', 'boundary:acceptance'],
  acceptance_owner: ['boundary:ownership', 'boundary:acceptance'],
  decision_authority: ['boundary:ownership', 'boundary:effect', 'boundary:acceptance'],
  rollback: ['boundary:recovery'],
  accepted_outcome: ['boundary:acceptance'],
  functional_concern: ['concern:capability-and-work-pattern-resolution'],
  accepted_artifact_kind: [
    'stage:artifact-reuse',
    'concern:capability-and-work-pattern-resolution',
  ],
  functional_capability: ['stage:artifact-reuse', 'boundary:capability'],
  artifact_reuse_policy: ['stage:artifact-reuse', 'concern:capability-and-work-pattern-resolution'],
  agent_responsibility: ['concern:execution-structure-and-coordination', 'boundary:ownership'],
  agent_signal: ['concern:execution-structure-and-coordination'],
  agent_constraint: ['concern:execution-structure-and-coordination', 'boundary:capability'],
  routing_facts: ['stage:routing'],
  output_disposition: ['boundary:target', 'boundary:effect', 'boundary:privacy'],
  privacy_policy: ['boundary:privacy'],
};

function readJson(ref) {
  return JSON.parse(fs.readFileSync(ref, 'utf8'));
}

function sha256Bytes(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function sortedValue(value) {
  if (Array.isArray(value)) return value.map(sortedValue);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, sortedValue(value[key])]),
  );
}

function projectionDigest(value) {
  const candidate = JSON.parse(JSON.stringify(value));
  if (candidate.integrity) delete candidate.integrity.digest;
  return sha256Bytes(`${JSON.stringify(sortedValue(candidate))}\n`);
}

function repositoryRef(file) {
  const relative = path.relative(ROOT, path.resolve(file)).split(path.sep).join('/');
  if (relative.startsWith('../') || path.isAbsolute(relative)) {
    throw new Error(`repository reference escapes the repository: ${file}`);
  }
  return relative;
}

function addUnit(units, sourcePath, semanticRole, sourceRef) {
  const unit = { sourcePath, semanticRole };
  if (sourceRef !== undefined && sourceRef !== null) unit.sourceRef = sourceRef;
  units.push(unit);
}

function addRefArray(units, basePath, semanticRole, values) {
  for (const [index, value] of (values || []).entries()) {
    addUnit(units, `${basePath}/${index}`, semanticRole, value);
  }
}

function requestSemanticUnits(request) {
  const units = [];
  const context = request.engineeringContext || {};
  const objective = context.engineeringObjective || {};
  addUnit(
    units,
    '/engineeringContext/engineeringObjective/objectiveRef',
    'objective',
    objective.objectiveRef,
  );
  addUnit(
    units,
    '/engineeringContext/engineeringObjective/problemRef',
    'problem',
    objective.problemRef,
  );
  addRefArray(
    units,
    '/engineeringContext/engineeringObjective/expectedOutcomeRefs',
    'expected_outcome',
    objective.expectedOutcomeRefs,
  );

  for (const [index, beneficiary] of (context.beneficiaries || []).entries()) {
    addUnit(
      units,
      `/engineeringContext/beneficiaries/${index}`,
      'beneficiary',
      beneficiary.beneficiaryRef,
    );
  }
  for (const [index, scenario] of (context.qualityScenarios || []).entries()) {
    addUnit(
      units,
      `/engineeringContext/qualityScenarios/${index}`,
      'quality_scenario',
      scenario.scenarioRef,
    );
  }

  const constraints = context.constraints || {};
  const constraintFields = [
    ['projectBoundaryRefs', 'project_boundary'],
    ['moduleBoundaryRefs', 'module_boundary'],
    ['tradeoffRefs', 'tradeoff'],
    ['nonGoalRefs', 'non_goal'],
    ['riskRefs', 'risk'],
    ['compatibilityRefs', 'compatibility'],
  ];
  for (const [field, role] of constraintFields) {
    addRefArray(units, `/engineeringContext/constraints/${field}`, role, constraints[field]);
  }

  const environment = context.environmentSnapshot || {};
  addUnit(
    units,
    '/engineeringContext/environmentSnapshot',
    'environment_snapshot',
    environment.snapshotRef,
  );
  addUnit(
    units,
    '/engineeringContext/environmentSnapshot/runtimePostureRef',
    'runtime_posture',
    environment.runtimePostureRef,
  );
  addRefArray(
    units,
    '/engineeringContext/environmentSnapshot/capabilityRefs',
    'capability',
    environment.capabilityRefs,
  );
  addRefArray(
    units,
    '/engineeringContext/environmentSnapshot/permissionRefs',
    'permission',
    environment.permissionRefs,
  );
  addUnit(
    units,
    '/engineeringContext/environmentSnapshot/sandboxRef',
    'sandbox',
    environment.sandboxRef,
  );
  addRefArray(
    units,
    '/engineeringContext/environmentSnapshot/dataConstraintRefs',
    'data_constraint',
    environment.dataConstraintRefs,
  );

  const acceptance = context.acceptanceEvidence || {};
  const acceptanceFields = [
    ['acceptanceCriteriaRefs', 'acceptance_criterion'],
    ['validationObligationRefs', 'validation_obligation'],
    ['requiredEvidenceRefs', 'required_evidence'],
    ['rollbackRefs', 'rollback'],
  ];
  for (const [field, role] of acceptanceFields) {
    addRefArray(units, `/engineeringContext/acceptanceEvidence/${field}`, role, acceptance[field]);
  }
  addUnit(
    units,
    '/engineeringContext/acceptanceEvidence/acceptanceOwnerRef',
    'acceptance_owner',
    acceptance.acceptanceOwnerRef,
  );
  addUnit(
    units,
    '/engineeringContext/acceptanceEvidence/decisionAuthorityRef',
    'decision_authority',
    acceptance.decisionAuthorityRef,
  );
  if (acceptance.acceptedOutcomeRef !== undefined) {
    addUnit(
      units,
      '/engineeringContext/acceptanceEvidence/acceptedOutcomeRef',
      'accepted_outcome',
      acceptance.acceptedOutcomeRef,
    );
  }

  for (const [index, concern] of (request.functionalConcerns || []).entries()) {
    addUnit(units, `/functionalConcerns/${index}`, 'functional_concern', concern.id);
    addRefArray(
      units,
      `/functionalConcerns/${index}/acceptedArtifactKinds`,
      'accepted_artifact_kind',
      concern.acceptedArtifactKinds,
    );
    addRefArray(
      units,
      `/functionalConcerns/${index}/requiredCapabilityIds`,
      'functional_capability',
      concern.requiredCapabilityIds,
    );
  }

  addUnit(units, '/artifactReuse', 'artifact_reuse_policy');
  const agent = request.agentRequirements || {};
  addRefArray(
    units,
    '/agentRequirements/responsibilityClasses',
    'agent_responsibility',
    agent.responsibilityClasses,
  );
  addRefArray(units, '/agentRequirements/observedSignals', 'agent_signal', agent.observedSignals);
  addRefArray(units, '/agentRequirements/constraints', 'agent_constraint', agent.constraints);
  addUnit(units, '/routingFactsRef', 'routing_facts', request.routingFactsRef);
  if (request.outputDisposition !== undefined) {
    addUnit(units, '/outputDisposition', 'output_disposition');
  }
  addUnit(units, '/privacy', 'privacy_policy');
  return units;
}

function keyPartitionFindings(actualRows, expectedRows, actualKey, label, expectedKey = actualKey) {
  const findings = [];
  const actualKeys = actualRows.map(row => row?.[actualKey]);
  const expectedKeys = expectedRows.map(row => row?.[expectedKey]);
  const duplicateKeys = [
    ...new Set(actualKeys.filter((value, index) => actualKeys.indexOf(value) !== index)),
  ];
  for (const duplicate of duplicateKeys) findings.push(`${label}.duplicate:${duplicate}`);
  const actualSet = new Set(actualKeys);
  const expectedSet = new Set(expectedKeys);
  for (const missing of expectedKeys.filter(value => !actualSet.has(value))) {
    findings.push(`${label}.missing:${missing}`);
  }
  for (const extra of actualKeys.filter(value => !expectedSet.has(value))) {
    findings.push(`${label}.extra:${extra}`);
  }
  return findings;
}

function forbiddenKeyFindings(value, at = '$') {
  const findings = [];
  if (Array.isArray(value)) {
    value.forEach((item, index) => findings.push(...forbiddenKeyFindings(item, `${at}[${index}]`)));
    return findings;
  }
  if (value === null || typeof value !== 'object') return findings;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_TRACKED_KEYS.has(key)) findings.push(`privacy.forbidden_key:${at}.${key}`);
    findings.push(...forbiddenKeyFindings(child, `${at}.${key}`));
  }
  return findings;
}

function schemaValidator(schemaFile) {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  return ajv.compile(readJson(schemaFile));
}

function validateExpression({
  request,
  composition,
  projection,
  requestRef,
  compositionRef,
  requestBytes,
  compositionBytes,
}) {
  const findings = [];
  const validateProjectionSchema = schemaValidator(SCHEMA_REF);
  const validateRequestSchema = schemaValidator(REQUEST_SCHEMA_REF);
  const validateCompositionSchema = schemaValidator(COMPOSITION_SCHEMA_REF);

  if (!validateRequestSchema(request)) {
    for (const error of validateRequestSchema.errors || []) {
      findings.push(`request.schema${error.instancePath}:${error.message}`);
    }
  }
  if (!validateCompositionSchema(composition)) {
    for (const error of validateCompositionSchema.errors || []) {
      findings.push(`composition.schema${error.instancePath}:${error.message}`);
    }
  }
  if (!validateProjectionSchema(projection)) {
    for (const error of validateProjectionSchema.errors || []) {
      findings.push(`projection.schema${error.instancePath}:${error.message}`);
    }
    return [...new Set(findings)].sort();
  }
  findings.push(...forbiddenKeyFindings(projection));

  const expectedRequestRef = request.requestRevision;
  const expectedCompositionRef = repositoryRef(compositionRef);
  const expectedRequestDigest = sha256Bytes(requestBytes);
  const expectedCompositionDigest = sha256Bytes(compositionBytes);
  const requestBinding = projection.requestBinding;
  const compositionBinding = projection.compositionBinding;
  if (requestBinding.requestRef !== expectedRequestRef) findings.push('binding.request_ref');
  if (requestBinding.requestDigest !== expectedRequestDigest)
    findings.push('binding.request_digest');
  if (requestBinding.requestKind !== request.kind) findings.push('binding.request_kind');
  if (requestBinding.requestRevision !== request.requestRevision)
    findings.push('binding.request_revision');
  if (requestBinding.objectiveRevision !== request.objectiveRevision)
    findings.push('binding.objective_revision');
  if (compositionBinding.compositionRef !== expectedCompositionRef)
    findings.push('binding.composition_ref');
  if (compositionBinding.compositionDigest !== expectedCompositionDigest)
    findings.push('binding.composition_digest');
  if (compositionBinding.compositionId !== composition.id) findings.push('binding.composition_id');
  if (compositionBinding.compositionKind !== composition.kind)
    findings.push('binding.composition_kind');
  if (projection.integrity.digest !== projectionDigest(projection))
    findings.push('integrity.digest');

  const modeBinding = composition.modeActivation?.modes?.find(
    item => item.mode === projection.selection.mode,
  );
  const topologyBinding = composition.topologyActivation?.requirements?.find(
    item => item.topologyRequirement === projection.selection.topologyRequirement,
  );
  if (!modeBinding) findings.push('selection.mode_not_declared');
  if (!topologyBinding) findings.push('selection.topology_not_declared');
  const activeStageIds = new Set(
    modeBinding && topologyBinding
      ? modeBinding.activeStageIds.filter(stageId =>
          topologyBinding.activeStageIds.includes(stageId),
        )
      : [],
  );

  const expectedRequirements = requestSemanticUnits(request);
  findings.push(
    ...keyPartitionFindings(
      projection.requirementCoverage,
      expectedRequirements,
      'sourcePath',
      'requirements',
    ),
  );
  const expectedByPath = new Map(expectedRequirements.map(unit => [unit.sourcePath, unit]));
  const stageIds = new Set((composition.stages || []).map(stage => stage.id));
  const concernIds = new Set((composition.domainConcerns?.groups || []).map(group => group.id));
  const outputIds = new Set((composition.exposedOutputs || []).map(output => output.id));
  const boundaryIds = new Set(NATIVE_BOUNDARIES);
  for (const row of projection.requirementCoverage) {
    const expected = expectedByPath.get(row.sourcePath);
    if (!expected) continue;
    if (row.semanticRole !== expected.semanticRole) {
      findings.push(`requirements.role:${row.sourcePath}`);
    }
    if ((row.sourceRef ?? null) !== (expected.sourceRef ?? null)) {
      findings.push(`requirements.source_ref:${row.sourcePath}`);
    }
    const allowedConsumers = new Set(ROLE_CONSUMERS[row.semanticRole] || []);
    for (const binding of row.consumerBindings) {
      const [kind, ...rest] = binding.split(':');
      const id = rest.join(':');
      const valid =
        (kind === 'stage' && stageIds.has(id)) ||
        (kind === 'concern' && concernIds.has(id)) ||
        (kind === 'output' && outputIds.has(id)) ||
        (kind === 'boundary' && boundaryIds.has(id));
      if (!valid) findings.push(`requirements.unknown_consumer:${row.sourcePath}:${binding}`);
      else if (!allowedConsumers.has(binding)) {
        findings.push(`requirements.incompatible_consumer:${row.sourcePath}:${binding}`);
      } else if (kind === 'stage' && !activeStageIds.has(id)) {
        findings.push(`requirements.inactive_stage_consumer:${row.sourcePath}:${binding}`);
      }
    }
    if (row.disposition === 'mapped' && row.evidenceRefs.length === 0) {
      findings.push(`requirements.mapped_without_evidence:${row.sourcePath}`);
    }
  }

  const expectedStages = composition.stages || [];
  findings.push(
    ...keyPartitionFindings(projection.stageCoverage, expectedStages, 'stageId', 'stages', 'id'),
  );
  const expectedStageById = new Map(expectedStages.map(stage => [stage.id, stage]));
  for (const row of projection.stageCoverage) {
    const expected = expectedStageById.get(row.stageId);
    if (!expected) continue;
    if (row.componentId !== expected.componentId) findings.push(`stages.component:${row.stageId}`);
    if (projection.overall.disposition !== 'superseded') {
      if (activeStageIds.has(row.stageId) && !['activated', 'hold'].includes(row.disposition)) {
        findings.push(`stages.active_disposition:${row.stageId}`);
      }
      if (!activeStageIds.has(row.stageId) && row.disposition !== 'not_required') {
        findings.push(`stages.inactive_disposition:${row.stageId}`);
      }
    }
    if (row.disposition === 'activated' && row.evidenceRefs.length === 0) {
      findings.push(`stages.activated_without_evidence:${row.stageId}`);
    }
  }

  const expectedConcerns = composition.domainConcerns?.groups || [];
  findings.push(
    ...keyPartitionFindings(
      projection.concernCoverage,
      expectedConcerns,
      'concernId',
      'concerns',
      'id',
    ),
  );
  const expectedConcernById = new Map(expectedConcerns.map(group => [group.id, group]));
  for (const row of projection.concernCoverage) {
    const expected = expectedConcernById.get(row.concernId);
    if (!expected) continue;
    if (JSON.stringify(row.stageIds) !== JSON.stringify(expected.stageIds)) {
      findings.push(`concerns.stage_membership:${row.concernId}`);
    }
    if (row.disposition === 'represented' && row.evidenceRefs.length === 0) {
      findings.push(`concerns.represented_without_evidence:${row.concernId}`);
    }
  }

  const expectedOutputs = composition.exposedOutputs || [];
  findings.push(
    ...keyPartitionFindings(
      projection.outputCoverage,
      expectedOutputs,
      'outputId',
      'outputs',
      'id',
    ),
  );
  const expectedOutputById = new Map(expectedOutputs.map(output => [output.id, output]));
  const stageByComponent = new Map(expectedStages.map(stage => [stage.componentId, stage.id]));
  for (const row of projection.outputCoverage) {
    const expected = expectedOutputById.get(row.outputId);
    if (!expected) continue;
    if (row.componentId !== expected.componentId)
      findings.push(`outputs.component:${row.outputId}`);
    const producerStageId = stageByComponent.get(expected.componentId);
    if (!producerStageId) {
      findings.push(`outputs.producer_stage:${row.outputId}`);
      continue;
    }
    if (projection.overall.disposition !== 'superseded') {
      if (activeStageIds.has(producerStageId) && !['expected', 'hold'].includes(row.disposition)) {
        findings.push(`outputs.active_disposition:${row.outputId}`);
      }
      if (!activeStageIds.has(producerStageId) && row.disposition !== 'not_required') {
        findings.push(`outputs.inactive_disposition:${row.outputId}`);
      }
    }
    if (row.disposition === 'expected' && row.evidenceRefs.length === 0) {
      findings.push(`outputs.expected_without_evidence:${row.outputId}`);
    }
  }

  const expectedFamilies = composition.artifactAssembly?.families || [];
  findings.push(
    ...keyPartitionFindings(
      projection.artifactFamilyCoverage,
      expectedFamilies,
      'familyId',
      'artifact_families',
      'id',
    ),
  );
  for (const row of projection.artifactFamilyCoverage) {
    if (row.disposition === 'considered' && row.evidenceRefs.length === 0) {
      findings.push(`artifact_families.considered_without_evidence:${row.familyId}`);
    }
  }
  const expectedFallbacks = composition.artifactAssembly?.capabilityFallback || [];
  findings.push(
    ...keyPartitionFindings(
      projection.capabilityFallbackCoverage,
      expectedFallbacks,
      'kind',
      'capability_fallbacks',
    ),
  );
  for (const row of projection.capabilityFallbackCoverage) {
    if (row.disposition === 'considered' && row.evidenceRefs.length === 0) {
      findings.push(`capability_fallbacks.considered_without_evidence:${row.kind}`);
    }
  }
  const expectedBoundaries = NATIVE_BOUNDARIES.map(boundaryId => ({ boundaryId }));
  findings.push(
    ...keyPartitionFindings(
      projection.nativeBoundaryCoverage,
      expectedBoundaries,
      'boundaryId',
      'native_boundaries',
    ),
  );
  for (const row of projection.nativeBoundaryCoverage) {
    if (row.disposition === 'required' && row.evidenceRefs.length === 0) {
      findings.push(`native_boundaries.required_without_evidence:${row.boundaryId}`);
    }
  }
  if (
    ['loop', 'orchestration'].includes(projection.selection.mode) &&
    projection.nativeBoundaryCoverage.find(row => row.boundaryId === 'plan_phase')?.disposition ===
      'not_required'
  ) {
    findings.push('native_boundaries.plan_phase_required_for_iterative_mode');
  }

  const allRows = [
    ...projection.requirementCoverage,
    ...projection.stageCoverage,
    ...projection.concernCoverage,
    ...projection.outputCoverage,
    ...projection.artifactFamilyCoverage,
    ...projection.capabilityFallbackCoverage,
    ...projection.nativeBoundaryCoverage,
  ];
  const hasHold =
    allRows.some(row => row.disposition === 'hold') ||
    projection.unresolved.missingFactRefs.length > 0 ||
    projection.unresolved.conflictRefs.length > 0;
  const hasSuperseded = allRows.some(row => row.disposition === 'superseded');
  const completeMembers =
    projection.requirementCoverage.every(row => row.disposition === 'mapped') &&
    projection.stageCoverage.every(row =>
      activeStageIds.has(row.stageId)
        ? row.disposition === 'activated'
        : row.disposition === 'not_required',
    ) &&
    projection.concernCoverage.every(row => row.disposition === 'represented') &&
    projection.outputCoverage.every(row => {
      const output = expectedOutputById.get(row.outputId);
      const producerStageId = output && stageByComponent.get(output.componentId);
      return activeStageIds.has(producerStageId)
        ? row.disposition === 'expected'
        : row.disposition === 'not_required';
    }) &&
    projection.artifactFamilyCoverage.every(row =>
      ['considered', 'not_required'].includes(row.disposition),
    ) &&
    projection.capabilityFallbackCoverage.every(row =>
      ['considered', 'not_required'].includes(row.disposition),
    ) &&
    projection.nativeBoundaryCoverage.every(row =>
      ['required', 'not_required'].includes(row.disposition),
    );

  if (hasSuperseded && projection.overall.disposition !== 'superseded') {
    findings.push('overall.superseded_required');
  } else if (!hasSuperseded && projection.overall.disposition === 'superseded') {
    findings.push('overall.superseded_without_member');
  }
  if (!hasSuperseded && hasHold && projection.overall.disposition !== 'hold') {
    findings.push('overall.hold_required');
  }
  if (
    !hasSuperseded &&
    !hasHold &&
    completeMembers &&
    projection.overall.disposition !== 'complete_expression'
  ) {
    findings.push('overall.complete_expression_required');
  }
  if (
    projection.overall.disposition === 'complete_expression' &&
    (hasHold || hasSuperseded || !completeMembers)
  ) {
    findings.push('overall.incomplete_expression_claim');
  }

  return [...new Set(findings)].sort();
}

function buildProjectionFixture({
  request,
  composition,
  requestRef,
  compositionRef,
  requestBytes,
  compositionBytes,
  mode = 'communication',
  topologyRequirement = 'none',
  projectionId = 'projection:request-execution-expression:example:v1',
}) {
  const modeBinding = composition.modeActivation.modes.find(item => item.mode === mode);
  const topologyBinding = composition.topologyActivation.requirements.find(
    item => item.topologyRequirement === topologyRequirement,
  );
  if (!modeBinding) throw new Error(`mode is not declared by the Composition: ${mode}`);
  if (!topologyBinding) {
    throw new Error(
      `topology requirement is not declared by the Composition: ${topologyRequirement}`,
    );
  }
  const active = new Set(
    modeBinding.activeStageIds.filter(stageId => topologyBinding.activeStageIds.includes(stageId)),
  );
  const stageByComponent = new Map(composition.stages.map(stage => [stage.componentId, stage.id]));
  const consumerFor = unit => {
    const compatible = ROLE_CONSUMERS[unit.semanticRole] || [];
    const selected = compatible.find(binding => {
      const [kind, ...rest] = binding.split(':');
      return kind !== 'stage' || active.has(rest.join(':'));
    });
    if (!selected) {
      throw new Error(
        `no active compatible consumer for ${unit.semanticRole} at ${unit.sourcePath}`,
      );
    }
    return selected;
  };
  const projection = {
    kind: 'request-execution-expression/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: false,
    projectionId,
    requestBinding: {
      requestRef: request.requestRevision,
      requestDigest: sha256Bytes(requestBytes),
      requestKind: request.kind,
      requestRevision: request.requestRevision,
      objectiveRevision: request.objectiveRevision,
    },
    compositionBinding: {
      compositionRef: repositoryRef(compositionRef),
      compositionDigest: sha256Bytes(compositionBytes),
      compositionId: composition.id,
      compositionKind: composition.kind,
    },
    selection: { mode, topologyRequirement },
    requirementCoverage: requestSemanticUnits(request).map((unit, index) => ({
      ...unit,
      disposition: 'mapped',
      consumerBindings: [consumerFor(unit)],
      evidenceRefs: [`evidence:request-unit:${index + 1}`],
      reasonCodes: ['reason:request-unit-explicitly-mapped'],
    })),
    stageCoverage: composition.stages.map(stage => ({
      stageId: stage.id,
      componentId: stage.componentId,
      disposition: active.has(stage.id) ? 'activated' : 'not_required',
      evidenceRefs: active.has(stage.id) ? [`evidence:stage-activation:${stage.id}`] : [],
      reasonCodes: [
        active.has(stage.id)
          ? 'reason:selected-mode-and-topology-activate-stage'
          : 'reason:selected-mode-or-topology-excludes-stage',
      ],
    })),
    concernCoverage: composition.domainConcerns.groups.map(group => ({
      concernId: group.id,
      stageIds: group.stageIds,
      disposition: 'represented',
      evidenceRefs: [`evidence:domain-concern:${group.id}`],
      reasonCodes: ['reason:composition-domain-concern-preserved-by-reference'],
    })),
    outputCoverage: composition.exposedOutputs.map(output => {
      const required = active.has(stageByComponent.get(output.componentId));
      return {
        outputId: output.id,
        componentId: output.componentId,
        disposition: required ? 'expected' : 'not_required',
        evidenceRefs: required ? [`evidence:expected-output:${output.id}`] : [],
        reasonCodes: [
          required
            ? 'reason:active-producer-stage-exposes-output'
            : 'reason:inactive-producer-stage-makes-output-not-required',
        ],
      };
    }),
    artifactFamilyCoverage: composition.artifactAssembly.families.map(family => ({
      familyId: family.id,
      disposition: 'considered',
      evidenceRefs: [`evidence:artifact-family-considered:${family.id}`],
      reasonCodes: ['reason:distributed-native-family-explicitly-considered'],
    })),
    capabilityFallbackCoverage: composition.artifactAssembly.capabilityFallback.map(item => ({
      kind: item.kind,
      disposition: 'not_required',
      evidenceRefs: [],
      reasonCodes: ['reason:no-residual-capability-gap-in-example'],
    })),
    nativeBoundaryCoverage: NATIVE_BOUNDARIES.map(boundaryId => ({
      boundaryId,
      ownerRef: `owner:native-boundary:${boundaryId}`,
      contractRef: `contract:native-boundary:${boundaryId}`,
      disposition: [
        'ownership',
        'capability',
        'privacy',
        'validation',
        ...(['loop', 'orchestration'].includes(mode) ? ['plan_phase'] : []),
      ].includes(boundaryId)
        ? 'required'
        : 'not_required',
      evidenceRefs: [`evidence:native-boundary:${boundaryId}`],
      reasonCodes: ['reason:native-boundary-explicitly-accounted'],
    })),
    unresolved: {
      missingFactRefs: [],
      conflictRefs: [],
      limitationRefs: ['limitation:expression-completeness-is-not-runtime-operation'],
      invalidationConditionRefs: [
        'invalidate:request-digest-change',
        'invalidate:composition-digest-change',
        'invalidate:mode-or-topology-change',
      ],
    },
    overall: {
      disposition: 'complete_expression',
      reasonCodes: ['reason:all-closed-partitions-explicit'],
    },
    integrity: {
      algorithm: 'sha256',
      canonicalization: 'sorted-json-without-integrity-digest/v1',
      digest: 'sha256:0000000000000000000000000000000000000000000000000000000000000000',
    },
  };
  projection.integrity.digest = projectionDigest(projection);
  return projection;
}

function parseArgs(argv) {
  const result = { json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--json') result.json = true;
    else if (['--request', '--composition', '--projection'].includes(arg)) {
      result[arg.slice(2)] = argv[index + 1];
      index += 1;
    }
  }
  return result;
}

function main(argv) {
  const args = parseArgs(argv);
  if (!args.request || !args.composition || !args.projection) {
    process.stderr.write(
      'usage: check_request_execution_expression.cjs --request <request.json> --composition <composition.json> --projection <projection.json> [--json]\n',
    );
    return 2;
  }
  try {
    const requestRef = path.resolve(args.request);
    const compositionRef = path.resolve(args.composition);
    const projectionRef = path.resolve(args.projection);
    const requestBytes = fs.readFileSync(requestRef);
    const compositionBytes = fs.readFileSync(compositionRef);
    const findings = validateExpression({
      request: JSON.parse(requestBytes),
      composition: JSON.parse(compositionBytes),
      projection: readJson(projectionRef),
      requestRef,
      compositionRef,
      requestBytes,
      compositionBytes,
    });
    if (args.json) {
      process.stdout.write(
        `${JSON.stringify({ valid: findings.length === 0, findings }, null, 2)}\n`,
      );
    } else if (findings.length) {
      findings.forEach(finding => process.stdout.write(`${finding}\n`));
    } else {
      process.stdout.write('OK request-execution-expression\n');
    }
    return findings.length ? 1 : 0;
  } catch (error) {
    process.stderr.write(`input_error:${error.message}\n`);
    return 2;
  }
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  NATIVE_BOUNDARIES,
  ROLE_CONSUMERS,
  buildProjectionFixture,
  projectionDigest,
  requestSemanticUnits,
  sha256Bytes,
  validateExpression,
};
