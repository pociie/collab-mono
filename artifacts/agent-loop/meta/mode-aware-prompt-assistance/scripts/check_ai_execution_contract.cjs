#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const REPOSITORY_ROOT = path.resolve(__dirname, '../../../../..');
const EXECUTION_ROUTING_POLICY_ROOT = path.join(
  REPOSITORY_ROOT,
  'artifacts',
  'loop-architecture',
  'components',
  'execution-routing',
  'patterns',
  'six-mode-execution-routing',
  'policy',
);

const CATALOG_PATHS = {
  modes: path.join(EXECUTION_ROUTING_POLICY_ROOT, 'ai-execution-mode.policy.json'),
  operations: path.join(EXECUTION_ROUTING_POLICY_ROOT, 'ai-execution-mode-operation.policy.json'),
  routing: path.join(EXECUTION_ROUTING_POLICY_ROOT, 'ai-execution-routing.policy.json'),
  capabilities: path.join(
    REPOSITORY_ROOT,
    'artifacts',
    'agent-loop',
    'execution-preparation',
    'tool-capability-resolution',
    'policy',
    'runtime-capability.policy.json',
  ),
  evidence: path.join(
    REPOSITORY_ROOT,
    'artifacts',
    'agent-loop',
    'observation',
    'reasoning-evidence-retention',
    'policy',
    'runtime-evidence.policy.json',
  ),
  modelPolicy: path.join(
    REPOSITORY_ROOT,
    'artifacts',
    'agent-loop',
    'execution-preparation',
    'tool-capability-resolution',
    'policy',
    'model-execution.policy.json',
  ),
  openaiModels: path.join(
    REPOSITORY_ROOT,
    'artifacts',
    'external',
    'model-provider',
    'openai-gpt-5-6',
    'provider-catalog.json',
  ),
  patterns: path.join(
    REPOSITORY_ROOT,
    'artifacts',
    'agent-loop',
    'work',
    'issue-worktree-orchestration',
    'harness-phase',
    'vocabularies',
    'phase-pattern-selection-vocabulary.json',
  ),
};

const COORDINATOR_MODES = new Set([
  'local_owner',
  'coordination_and_integration',
  'coordination_only',
]);

const MODEL_QUALITY_CLASSES = new Set(['economy', 'balanced', 'frontier']);
const CANONICAL_REASONING_EFFORTS = new Set(['none', 'low', 'medium', 'high', 'xhigh', 'max']);
const MODEL_SERVICE_CLASSES = new Set(['standard', 'batch', 'flex', 'fast']);
const TOKEN_RATE_FIELDS = ['input', 'cachedInput', 'cacheWrite', 'output'];
const OPERATION_HOOK_FIELDS = [
  'entryHookRefs',
  'conditionalHookRefs',
  'mutationHookRefs',
  'changeHookRefs',
  'completionHookRefs',
];
const OPERATION_EFFECT_CLASSES = new Set([
  'none',
  'read_only',
  'local_mutation',
  'external_mutation',
  'mixed',
]);
const FORBIDDEN_OPERATION_COMMAND_FIELDS = new Set([
  'command',
  'commands',
  'argv',
  'shell',
  'shellCommand',
  'shellCommands',
]);
const EXPECTED_NON_COMMUNICATION_CONTEXT_KINDS = Object.freeze([
  'objective_and_scope',
  'owner_source_refs',
  'target_identity_and_revision',
  'project_reference_selection',
  'reusable_knowledge_selection',
  'context_tool_memory_binding',
  'execution_surface',
  'capability_decisions',
  'output_contract',
  'completion_or_stop_condition',
  'uncertainty_and_unknowns',
]);
const EXPECTED_OPERATION_SELECTIONS = Object.freeze({
  communication: Object.freeze({
    precedence: 6,
    contextPolicy: 'direct_response_only',
    planPolicy: 'not_required',
    completeWhen: Object.freeze([
      'direct_response_eligible',
      'execution_state_not_required',
      'effect_not_required',
      'no_higher_precedence_signal',
    ]),
  }),
  investigation: Object.freeze({
    precedence: 5,
    contextPolicy: 'written_task_context',
    planPolicy: 'required_when_material_or_selected_plan',
    completeWhen: Object.freeze([
      'information_acquisition_target_present',
      'evidence_acquisition_boundary_present',
      'mutation_intent_none',
    ]),
  }),
  single_task: Object.freeze({
    precedence: 4,
    contextPolicy: 'written_task_context_and_conditional_plan',
    planPolicy: 'required_when_mutating_multifile_or_material',
    completeWhen: Object.freeze(['primary_task_boundary_present', 'output_contract_present']),
  }),
  loop: Object.freeze({
    precedence: 3,
    contextPolicy: 'selected_plan_and_phase_contracts',
    planPolicy: 'required_with_phase_documents',
    completeWhen: Object.freeze([
      'iteration_signal_present',
      'bounded_iteration_present',
      'stop_condition_present',
    ]),
  }),
  orchestration: Object.freeze({
    precedence: 2,
    contextPolicy: 'selected_plan_and_phase_contracts',
    planPolicy: 'required_with_phase_documents',
    completeWhen: Object.freeze(['multiple_contribution_units', 'contribution_shape_present']),
  }),
  session_control: Object.freeze({
    precedence: 1,
    contextPolicy: 'selected_session_context',
    planPolicy: 'required_for_mutation_recovery_or_transfer',
    completeWhen: Object.freeze(['requested_session_action', 'explicit_session_ref']),
    conditionalRequirements: Object.freeze([
      Object.freeze({
        when: 'mutating_session_action',
        requires: Object.freeze(['expected_revision_for_mutation']),
        missingContextKinds: Object.freeze(['expected_revision']),
      }),
    ]),
  }),
});
const EXPECTED_ARCHITECTURE_MODE_COMPATIBILITY = Object.freeze({
  pipeline: Object.freeze([
    'communication',
    'investigation',
    'single_task',
    'loop',
    'orchestration',
    'session_control',
  ]),
  fan_out_fan_in: Object.freeze(['orchestration']),
  expert_pool: Object.freeze(['single_task', 'loop', 'orchestration']),
  generator_validator: Object.freeze(['single_task', 'loop', 'orchestration']),
  supervisor: Object.freeze(['orchestration']),
  hierarchical_delegation: Object.freeze(['orchestration']),
});
const ROUTING_INDICATOR_PERSPECTIVES = new Set([
  'selection_quality',
  'scope_complexity',
  'context_quality',
  'execution_efficiency',
  'evidence_quality',
  'quality_assurance',
  'operational_safety',
  'adaptation_quality',
  'feedback_quality',
]);
const EXPECTED_ROUTING_INDICATOR_IDS = Object.freeze([
  'mode_evidence_coverage',
  'mode_escalation_pressure',
  'context_sufficiency',
  'parallelization_readiness',
  'coordination_overhead',
  'evidence_independence',
  'validation_independence',
  'lifecycle_convergence_risk',
  'recovery_complexity',
  'routing_stability',
  'routing_outcome_quality',
]);
const EXPECTED_NON_COMPENSATORY_BLOCKERS = Object.freeze([
  'authority_unknown',
  'owner_unknown',
  'unresolved_material_source_conflict',
  'capability_unknown_for_effect',
  'lifecycle_unknown_for_worker_pattern',
  'loop_phase_contract_missing',
  'semantic_operation_scope_ambiguous',
  'destructive_or_irreversible_effect_unapproved',
  'privacy_or_security_boundary_unresolved',
  'retired_artifact_root_forbidden',
]);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadCatalogs() {
  return {
    ...Object.fromEntries(
      Object.entries(CATALOG_PATHS).map(([name, filePath]) => [name, readJson(filePath)]),
    ),
  };
}

function addDuplicateIssues(issues, values, label) {
  const seen = new Set();
  for (const value of values) {
    if (seen.has(value)) {
      issues.push(`duplicate ${label}: ${value}`);
    }
    seen.add(value);
  }
}

function addForbiddenOperationCommandIssues(issues, value, location = 'operation catalog') {
  if (Array.isArray(value)) {
    value.forEach((entry, index) =>
      addForbiddenOperationCommandIssues(issues, entry, `${location}[${index}]`),
    );
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, entry] of Object.entries(value)) {
    if (FORBIDDEN_OPERATION_COMMAND_FIELDS.has(key)) {
      issues.push(
        `${location} embeds exact command field ${key}; use a version-aware tool knowledge profile`,
      );
    }
    addForbiddenOperationCommandIssues(issues, entry, `${location}.${key}`);
  }
}

function sameOrderedValues(left, right) {
  return JSON.stringify(left ?? []) === JSON.stringify(right ?? []);
}

function validateCatalogs(catalogs) {
  const issues = [];
  const {
    modes,
    operations,
    routing,
    capabilities,
    evidence,
    modelPolicy,
    openaiModels,
    patterns,
  } = catalogs;

  for (const [name, catalog] of Object.entries({
    modes,
    operations,
    routing,
    capabilities,
    evidence,
    modelPolicy,
    openaiModels,
  })) {
    if (catalog.status !== 'report_only') {
      issues.push(`${name} catalog must remain report_only until runtime parity is accepted`);
    }
    if (!Number.isInteger(catalog.schemaVersion) || !Number.isInteger(catalog.catalogVersion)) {
      issues.push(`${name} catalog requires integer schemaVersion and catalogVersion`);
    }
    if (
      !catalog.contractRef ||
      !fs.existsSync(path.resolve(REPOSITORY_ROOT, catalog.contractRef))
    ) {
      issues.push(
        `${name} catalog contractRef does not resolve: ${catalog.contractRef ?? '<missing>'}`,
      );
    }
  }

  const modeIds = (modes.modes ?? []).map(mode => mode.id);
  const operationProfileIds = (operations.modeProfiles ?? []).map(profile => profile.id);
  const commandFamilyIds = (operations.commandCapabilityFamilies ?? []).map(family => family.id);
  const capabilityIds = (capabilities.capabilities ?? []).map(capability => capability.id);
  const evidenceKinds = evidence.evidenceKinds ?? [];
  const tierIds = (evidence.tiers ?? []).map(tier => tier.id);
  const patternIdList = (patterns.patterns ?? []).map(pattern => pattern.id);
  const patternIds = new Set(patternIdList);
  const routingDimensionIds = (routing.routingDimensions ?? []).map(dimension => dimension.id);
  const routingPurposeIds = (routing.workPurposeProfiles ?? []).map(profile => profile.id);
  const routingModeIds = (routing.modeRoutingProfiles ?? []).map(profile => profile.id);
  const routingArchitectureIds = (routing.architectureRoutingProfiles ?? []).map(
    profile => profile.id,
  );
  const routingIndicatorIds = (routing.decisionIndicators ?? []).map(indicator => indicator.id);
  const qualityClassIds = (modelPolicy.qualityClasses ?? []).map(entry => entry.id);
  const modelIds = (openaiModels.models ?? []).map(model => model.id);

  addDuplicateIssues(issues, modeIds, 'mode id');
  addDuplicateIssues(issues, operationProfileIds, 'mode operation profile id');
  addDuplicateIssues(issues, commandFamilyIds, 'command capability family id');
  addDuplicateIssues(issues, operations.selectionFactKinds ?? [], 'operation selection fact');
  addDuplicateIssues(issues, operations.missingContextKinds ?? [], 'operation missing context');
  addDuplicateIssues(issues, operations.contextPolicies ?? [], 'operation context policy');
  addDuplicateIssues(issues, operations.planPolicies ?? [], 'operation plan policy');
  addDuplicateIssues(issues, operations.executionSurfaces ?? [], 'operation execution surface');
  addDuplicateIssues(issues, operations.fallbackOutcomes ?? [], 'operation fallback outcome');
  addDuplicateIssues(issues, modes.workPurposes ?? [], 'work purpose');
  addDuplicateIssues(issues, routingDimensionIds, 'routing dimension id');
  addDuplicateIssues(issues, routingPurposeIds, 'routing work purpose profile id');
  addDuplicateIssues(issues, routingModeIds, 'routing mode profile id');
  addDuplicateIssues(issues, routingArchitectureIds, 'routing architecture profile id');
  addDuplicateIssues(issues, routingIndicatorIds, 'routing decision indicator id');
  addDuplicateIssues(issues, capabilityIds, 'capability id');
  addDuplicateIssues(issues, evidenceKinds, 'evidence kind');
  addDuplicateIssues(issues, tierIds, 'evidence tier');
  addDuplicateIssues(issues, qualityClassIds, 'model quality class');
  addDuplicateIssues(issues, modelIds, 'provider model id');

  const knownModes = new Set(modeIds);
  const knownOperationSelectionFacts = new Set(operations.selectionFactKinds ?? []);
  const knownOperationMissingContext = new Set(operations.missingContextKinds ?? []);
  const knownOperationContextPolicies = new Set(operations.contextPolicies ?? []);
  const knownOperationPlanPolicies = new Set(operations.planPolicies ?? []);
  const knownOperationExecutionSurfaces = new Set(operations.executionSurfaces ?? []);
  const knownOperationFallbacks = new Set(operations.fallbackOutcomes ?? []);
  const knownCapabilities = new Set(capabilityIds);
  const knownEvidenceKinds = new Set(evidenceKinds);
  const knownTiers = new Set(tierIds);
  const knownDurabilities = new Set(evidence.durabilities ?? []);
  const knownQualityClasses = new Set(qualityClassIds);
  const knownReasoningEfforts = new Set(modelPolicy.canonicalReasoningEfforts ?? []);
  const knownServiceClasses = new Set(modelPolicy.serviceClasses ?? []);
  const knownProviderModels = new Set(modelIds);

  if (modes.authorityEffect !== 'none') {
    issues.push('mode catalog authorityEffect must be none');
  }
  if (operations.authorityEffect !== 'none') {
    issues.push('mode operation catalog authorityEffect must be none');
  }
  if (routing.authorityEffect !== 'none') {
    issues.push('routing policy catalog authorityEffect must be none');
  }
  if (modelPolicy.authorityEffect !== 'none') {
    issues.push('model policy catalog authorityEffect must be none');
  }
  if (openaiModels.authorityEffect !== 'none') {
    issues.push('OpenAI model catalog authorityEffect must be none');
  }

  for (const qualityClass of MODEL_QUALITY_CLASSES) {
    if (!knownQualityClasses.has(qualityClass)) {
      issues.push(`model policy catalog is missing quality class ${qualityClass}`);
    }
  }
  for (const qualityClass of knownQualityClasses) {
    if (!MODEL_QUALITY_CLASSES.has(qualityClass)) {
      issues.push(`model policy catalog has unknown quality class ${qualityClass}`);
    }
  }
  for (const effort of CANONICAL_REASONING_EFFORTS) {
    if (!knownReasoningEfforts.has(effort)) {
      issues.push(`model policy catalog is missing reasoning effort ${effort}`);
    }
  }
  for (const effort of knownReasoningEfforts) {
    if (!CANONICAL_REASONING_EFFORTS.has(effort)) {
      issues.push(`model policy catalog has unknown reasoning effort ${effort}`);
    }
  }
  for (const serviceClass of MODEL_SERVICE_CLASSES) {
    if (!knownServiceClasses.has(serviceClass)) {
      issues.push(`model policy catalog is missing service class ${serviceClass}`);
    }
  }

  if (modelPolicy.optimizationObjective !== 'expected_cost_per_successful_task') {
    issues.push('model policy optimization objective must be expected_cost_per_successful_task');
  }
  if (modelPolicy.escalationPolicy?.maxAutomaticEscalationsPerPhase !== 1) {
    issues.push('model policy must allow at most one automatic escalation per phase');
  }
  if (modelPolicy.surfaceExtensionPolicy?.portableEquivalenceAllowed !== false) {
    issues.push('surface reasoning presets must not imply portable effort equivalence');
  }

  if (openaiModels.providerId !== 'openai' || openaiModels.familyId !== 'gpt-5.6') {
    issues.push('OpenAI model catalog must identify the openai/gpt-5.6 family');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(openaiModels.observedAt ?? '')) {
    issues.push('OpenAI model catalog requires an ISO observedAt date');
  }
  if (openaiModels.currency !== 'USD' || openaiModels.tokenRateUnit !== 'per_million_tokens') {
    issues.push('OpenAI model catalog requires USD per-million-token rates');
  }
  for (const [alias, target] of Object.entries(openaiModels.aliases ?? {})) {
    if (!knownProviderModels.has(target)) {
      issues.push(`OpenAI model alias ${alias} references unknown model ${target}`);
    }
  }
  for (const effort of openaiModels.canonicalReasoningEfforts ?? []) {
    if (!knownReasoningEfforts.has(effort)) {
      issues.push(`OpenAI model catalog references unknown reasoning effort ${effort}`);
    }
  }
  if (!knownReasoningEfforts.has(openaiModels.defaultReasoningEffort)) {
    issues.push('OpenAI model catalog default reasoning effort is unknown');
  }
  for (const model of openaiModels.models ?? []) {
    if (!knownQualityClasses.has(model.qualityClass)) {
      issues.push(
        `OpenAI model ${model.id} references unknown quality class ${model.qualityClass}`,
      );
    }
    for (const field of [
      'contextWindowTokens',
      'maxInputTokens',
      'maxOutputTokens',
      'longContextThresholdInputTokens',
    ]) {
      if (!Number.isInteger(model[field]) || model[field] <= 0) {
        issues.push(`OpenAI model ${model.id} requires positive integer ${field}`);
      }
    }
    for (const serviceClass of MODEL_SERVICE_CLASSES) {
      const pricing = model.pricing?.[serviceClass];
      if (!pricing) {
        issues.push(`OpenAI model ${model.id} is missing ${serviceClass} pricing`);
        continue;
      }
      for (const contextClass of ['short', 'long']) {
        for (const field of TOKEN_RATE_FIELDS) {
          const value = pricing[contextClass]?.[field];
          if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
            issues.push(
              `OpenAI model ${model.id} has invalid ${serviceClass}/${contextClass}/${field} rate`,
            );
          }
        }
      }
    }
  }

  for (const mode of modes.modes ?? []) {
    if (mode.authorityEffect !== 'none') {
      issues.push(`mode ${mode.id} must not grant authority`);
    }
    if (!knownTiers.has(mode.defaultEvidenceTier)) {
      issues.push(`mode ${mode.id} references unknown evidence tier ${mode.defaultEvidenceTier}`);
    }
    for (const coordinatorMode of mode.allowedCoordinatorModes ?? []) {
      if (!COORDINATOR_MODES.has(coordinatorMode)) {
        issues.push(`mode ${mode.id} references unknown coordinator mode ${coordinatorMode}`);
      }
    }
    for (const pattern of mode.compatiblePatterns ?? []) {
      if (!patternIds.has(pattern)) {
        issues.push(`mode ${mode.id} references unknown architecture pattern ${pattern}`);
      }
    }
    for (const capability of mode.candidateCapabilities ?? []) {
      if (!knownCapabilities.has(capability)) {
        issues.push(`mode ${mode.id} references unknown capability ${capability}`);
      }
    }
    for (const target of mode.transitionTargets ?? []) {
      if (!knownModes.has(target)) {
        issues.push(`mode ${mode.id} references unknown transition target ${target}`);
      }
    }
  }

  const operationCatalogRef =
    'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode-operation.policy.json';
  if (modes.operationCatalogRef !== operationCatalogRef) {
    issues.push(`mode catalog operationCatalogRef must resolve to ${operationCatalogRef}`);
  }
  const transitionContractRef =
    'artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-transition/contract.md';
  if (modes.transitionContractRef !== transitionContractRef) {
    issues.push(`mode catalog transitionContractRef must resolve to ${transitionContractRef}`);
  }
  if (operations.transitionContractRef !== transitionContractRef) {
    issues.push(`mode operation transitionContractRef must resolve to ${transitionContractRef}`);
  }
  if (!fs.existsSync(path.resolve(REPOSITORY_ROOT, transitionContractRef))) {
    issues.push(`mode transition contract does not resolve: ${transitionContractRef}`);
  }

  const expectedSourceCatalogRefs = {
    modes:
      'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode.policy.json',
    capabilities:
      'artifacts/agent-loop/execution-preparation/tool-capability-resolution/policy/runtime-capability.policy.json',
    evidence:
      'artifacts/agent-loop/observation/reasoning-evidence-retention/policy/runtime-evidence.policy.json',
    patterns:
      'artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json',
  };
  for (const [name, expectedRef] of Object.entries(expectedSourceCatalogRefs)) {
    if (operations.sourceCatalogRefs?.[name] !== expectedRef) {
      issues.push(`mode operation sourceCatalogRefs.${name} must equal ${expectedRef}`);
    }
    if (!fs.existsSync(path.resolve(REPOSITORY_ROOT, expectedRef))) {
      issues.push(`mode operation source catalog does not resolve: ${expectedRef}`);
    }
  }

  const routingCatalogRef =
    'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json';
  if (operations.routingPolicyRef !== routingCatalogRef) {
    issues.push(`mode operation routingPolicyRef must resolve to ${routingCatalogRef}`);
  }
  const expectedRoutingSourceCatalogRefs = {
    modes:
      'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode.policy.json',
    operations: operationCatalogRef,
    patterns:
      'artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json',
  };
  for (const [name, expectedRef] of Object.entries(expectedRoutingSourceCatalogRefs)) {
    if (routing.sourceCatalogRefs?.[name] !== expectedRef) {
      issues.push(`routing policy sourceCatalogRefs.${name} must equal ${expectedRef}`);
    }
    if (!fs.existsSync(path.resolve(REPOSITORY_ROOT, expectedRef))) {
      issues.push(`routing policy source catalog does not resolve: ${expectedRef}`);
    }
  }

  const expectedRoutingDimensionIds = [
    'request_relation',
    'history_coverage',
    'session_boundary',
    'prior_primary_mode',
    'outer_obligation_state',
    'prior_completion_evidence',
    'work_purpose',
    'operation_family',
    'effect_intent',
    'output_shape',
    'output_content_class',
    'output_purpose',
    'output_retention_class',
    'output_target_root',
    'temporal_shape',
    'contribution_shape',
    'execution_surface',
    'uncertainty',
    'novelty',
    'risk',
    'reversibility',
    'evidence_diversity',
    'source_conflict',
    'validation_separability',
    'context_partitionability',
    'capability_readiness',
    'lifecycle_readiness',
    'urgency',
    'cost_sensitivity',
  ];
  if (!sameOrderedValues(routingDimensionIds, expectedRoutingDimensionIds)) {
    issues.push('routing policy must preserve the canonical routing dimensions in order');
  }
  for (const dimension of routing.routingDimensions ?? []) {
    if (!(dimension.values ?? []).length || typeof dimension.required !== 'boolean') {
      issues.push(`routing dimension ${dimension.id} requires values and a required flag`);
    }
    addDuplicateIssues(
      issues,
      dimension.values ?? [],
      `value in routing dimension ${dimension.id}`,
    );
  }

  if (!sameOrderedValues(routingPurposeIds, modes.workPurposes ?? [])) {
    issues.push('routing work-purpose profiles must cover canonical purposes in catalog order');
  }
  for (const profile of routing.workPurposeProfiles ?? []) {
    if (!(profile.eligibleModeIds ?? []).length || !profile.routingConcern?.trim()) {
      issues.push(`routing work-purpose profile ${profile.id} requires modes and a concern`);
    }
    addDuplicateIssues(
      issues,
      profile.eligibleModeIds ?? [],
      `eligible mode in purpose ${profile.id}`,
    );
    for (const modeId of profile.eligibleModeIds ?? []) {
      if (!knownModes.has(modeId)) {
        issues.push(`routing work-purpose profile ${profile.id} references unknown mode ${modeId}`);
      }
    }
  }

  if (!sameOrderedValues(routingModeIds, modeIds)) {
    issues.push('routing mode profiles must cover the six canonical modes in catalog order');
  }
  for (const profile of routing.modeRoutingProfiles ?? []) {
    const mode = (modes.modes ?? []).find(entry => entry.id === profile.id);
    if (!(profile.requiredDimensionPredicates ?? []).length) {
      issues.push(`routing mode profile ${profile.id} requires dimension predicates`);
    }
    if (!(profile.disqualifiers ?? []).length) {
      issues.push(`routing mode profile ${profile.id} requires disqualifiers`);
    }
    for (const field of ['requiredDimensionPredicates', 'disqualifiers', 'escalationTargets']) {
      addDuplicateIssues(issues, profile[field] ?? [], `${field} in routing mode ${profile.id}`);
    }
    for (const target of profile.escalationTargets ?? []) {
      if (!knownModes.has(target)) {
        issues.push(`routing mode profile ${profile.id} references unknown target ${target}`);
      } else if (!(mode?.transitionTargets ?? []).includes(target)) {
        issues.push(`routing mode profile ${profile.id} target ${target} is not a mode transition`);
      }
    }
  }

  if (!sameOrderedValues(routingArchitectureIds, patternIdList)) {
    issues.push('routing architecture profiles must cover registered patterns in catalog order');
  }
  for (const profile of routing.architectureRoutingProfiles ?? []) {
    if (
      !sameOrderedValues(
        profile.compatibleModeIds,
        EXPECTED_ARCHITECTURE_MODE_COMPATIBILITY[profile.id],
      )
    ) {
      issues.push(`routing architecture profile ${profile.id} has incorrect mode compatibility`);
    }
    for (const field of ['positiveSignals', 'minimumActivationEvidence', 'disqualifiers']) {
      if (!(profile[field] ?? []).length) {
        issues.push(`routing architecture profile ${profile.id} requires ${field}`);
      }
      addDuplicateIssues(issues, profile[field] ?? [], `${field} in architecture ${profile.id}`);
    }
    for (const modeId of profile.compatibleModeIds ?? []) {
      const mode = (modes.modes ?? []).find(entry => entry.id === modeId);
      if (!mode) {
        issues.push(`routing architecture profile ${profile.id} references unknown mode ${modeId}`);
      } else if (!(mode.compatiblePatterns ?? []).includes(profile.id)) {
        issues.push(`routing architecture ${profile.id} is incompatible with mode ${modeId}`);
      }
    }
  }

  if (!sameOrderedValues(routingIndicatorIds, EXPECTED_ROUTING_INDICATOR_IDS)) {
    issues.push('routing policy must preserve canonical decision indicators in order');
  }
  for (const indicator of routing.decisionIndicators ?? []) {
    if (!ROUTING_INDICATOR_PERSPECTIVES.has(indicator.perspective)) {
      issues.push(
        `routing indicator ${indicator.id} has unknown perspective ${indicator.perspective}`,
      );
    }
    if (!(indicator.observations ?? []).length || !indicator.interpretation?.trim()) {
      issues.push(`routing indicator ${indicator.id} requires observations and interpretation`);
    }
    addDuplicateIssues(
      issues,
      indicator.observations ?? [],
      `observation in indicator ${indicator.id}`,
    );
  }

  const routingPolicy = routing.decisionPolicy ?? {};
  for (const field of [
    'workPurposeAloneNeverSelectsMode',
    'modeBeforeArchitecture',
    'simplestViableArchitecture',
    'compositeScoreCannotOverrideBlocker',
  ]) {
    if (routingPolicy[field] !== true) {
      issues.push(`routing decision policy requires ${field}=true`);
    }
  }
  for (const field of ['nonCompensatoryBlockers', 'tieBreakOrder', 'reassessmentTriggers']) {
    if (!(routingPolicy[field] ?? []).length) {
      issues.push(`routing decision policy requires ${field}`);
    }
    addDuplicateIssues(issues, routingPolicy[field] ?? [], `routing decision policy ${field}`);
  }
  if (
    !sameOrderedValues(routingPolicy.nonCompensatoryBlockers, EXPECTED_NON_COMPENSATORY_BLOCKERS)
  ) {
    issues.push('routing decision policy must preserve canonical non-compensatory blockers');
  }
  addForbiddenOperationCommandIssues(issues, routing, 'routing policy catalog');

  if (!sameOrderedValues(operationProfileIds, modeIds)) {
    issues.push('mode operation profiles must cover the six canonical modes in catalog order');
  }
  const precedences = (operations.modeProfiles ?? []).map(profile => profile.precedence);
  if (
    !sameOrderedValues(
      [...precedences].sort((left, right) => left - right),
      [1, 2, 3, 4, 5, 6],
    )
  ) {
    issues.push('mode operation profile precedence must contain each integer from 1 through 6');
  }

  addDuplicateIssues(
    issues,
    operations.requiredNonCommunicationContextKinds ?? [],
    'non-communication context kind',
  );
  if (
    !sameOrderedValues(
      operations.requiredNonCommunicationContextKinds,
      EXPECTED_NON_COMMUNICATION_CONTEXT_KINDS,
    )
  ) {
    issues.push('mode operation catalog has incorrect minimum non-communication context');
  }

  const externalToolResolution = operations.externalToolResolution ?? {};
  const expectedExternalToolResolution = {
    pluginCapabilityResolutionRef:
      'artifacts/agent-loop/execution-preparation/plugin-capability-resolution/loop.yaml',
    toolCapabilityResolutionRef:
      'artifacts/agent-loop/execution-preparation/tool-capability-resolution/loop.yaml',
    providerSelection: 'deferred_to_requirement_relative_plugin_discovery',
    profileOwnerRoot: 'artifacts/plugins',
  };
  if (JSON.stringify(externalToolResolution) !== JSON.stringify(expectedExternalToolResolution)) {
    issues.push(
      'mode operation catalog must defer external provider discovery to Plugin Capability Resolution and Tool binding to Tool Capability Resolution',
    );
  }
  for (const ref of [
    externalToolResolution.pluginCapabilityResolutionRef,
    externalToolResolution.toolCapabilityResolutionRef,
    externalToolResolution.profileOwnerRoot,
  ].filter(Boolean)) {
    if (!fs.existsSync(path.resolve(REPOSITORY_ROOT, ref))) {
      issues.push(`mode operation external Tool resolution has unresolved owner ${ref}`);
    }
  }

  const commandFamilyById = new Map();
  for (const family of operations.commandCapabilityFamilies ?? []) {
    commandFamilyById.set(family.id, family);
    if (!OPERATION_EFFECT_CLASSES.has(family.effectClass)) {
      issues.push(
        `command capability family ${family.id} has unknown effect class ${family.effectClass}`,
      );
    }
    addDuplicateIssues(
      issues,
      family.capabilityIds ?? [],
      `capability in command family ${family.id}`,
    );
    if (Object.hasOwn(family, 'toolProfileRefs')) {
      issues.push(
        `command capability family ${family.id} must not embed provider toolProfileRefs; use Plugin Capability Resolution`,
      );
    }
    for (const capabilityId of family.capabilityIds ?? []) {
      if (!knownCapabilities.has(capabilityId)) {
        issues.push(
          `command capability family ${family.id} references unknown capability ${capabilityId}`,
        );
      }
    }
  }
  addForbiddenOperationCommandIssues(issues, operations);

  const modeById = new Map((modes.modes ?? []).map(mode => [mode.id, mode]));
  for (const profile of operations.modeProfiles ?? []) {
    const mode = modeById.get(profile.id);
    if (!mode) {
      issues.push(`mode operation profile references unknown mode ${profile.id}`);
      continue;
    }
    if (profile.authorityEffect !== 'none') {
      issues.push(`mode operation profile ${profile.id} must not grant authority`);
    }
    const expectedSelection = EXPECTED_OPERATION_SELECTIONS[profile.id];
    if (!expectedSelection || profile.precedence !== expectedSelection.precedence) {
      issues.push(`mode operation profile ${profile.id} has incorrect fixed precedence`);
    }
    if (!sameOrderedValues(profile.selection?.completeWhen, expectedSelection?.completeWhen)) {
      issues.push(`mode operation profile ${profile.id} has incorrect structural selection facts`);
    }
    if (
      profile.contextPolicy !== expectedSelection?.contextPolicy ||
      profile.planPolicy !== expectedSelection?.planPolicy
    ) {
      issues.push(`mode operation profile ${profile.id} has incorrect context or plan policy`);
    }
    if (
      !sameOrderedValues(
        profile.selection?.conditionalRequirements,
        expectedSelection?.conditionalRequirements,
      )
    ) {
      issues.push(`mode operation profile ${profile.id} has incorrect conditional requirements`);
    }
    for (const fact of profile.selection?.completeWhen ?? []) {
      if (!knownOperationSelectionFacts.has(fact)) {
        issues.push(
          `mode operation profile ${profile.id} references unknown selection fact ${fact}`,
        );
      }
    }
    for (const missing of profile.selection?.missingContextKinds ?? []) {
      if (!knownOperationMissingContext.has(missing)) {
        issues.push(
          `mode operation profile ${profile.id} references unknown missing context ${missing}`,
        );
      }
    }
    for (const requirement of profile.selection?.conditionalRequirements ?? []) {
      if (!knownOperationSelectionFacts.has(requirement.when)) {
        issues.push(
          `mode operation profile ${profile.id} references unknown conditional fact ${requirement.when}`,
        );
      }
      for (const fact of requirement.requires ?? []) {
        if (!knownOperationSelectionFacts.has(fact)) {
          issues.push(
            `mode operation profile ${profile.id} references unknown conditional requirement ${fact}`,
          );
        }
      }
      for (const missing of requirement.missingContextKinds ?? []) {
        if (!knownOperationMissingContext.has(missing)) {
          issues.push(
            `mode operation profile ${profile.id} references unknown conditional missing context ${missing}`,
          );
        }
      }
    }
    if (!knownOperationContextPolicies.has(profile.contextPolicy)) {
      issues.push(
        `mode operation profile ${profile.id} has unknown context policy ${profile.contextPolicy}`,
      );
    }
    if (!knownOperationPlanPolicies.has(profile.planPolicy)) {
      issues.push(
        `mode operation profile ${profile.id} has unknown plan policy ${profile.planPolicy}`,
      );
    }
    if (profile.id === 'communication') {
      if (
        profile.contextPolicy !== 'direct_response_only' ||
        profile.planPolicy !== 'not_required'
      ) {
        issues.push(
          'communication operation profile must remain direct-response and plan-optional',
        );
      }
    } else if (profile.contextPolicy === 'direct_response_only') {
      issues.push(`non-communication mode ${profile.id} requires written execution context`);
    }

    const profilePatterns = [profile.baselinePattern, ...(profile.conditionalPatterns ?? [])];
    addDuplicateIssues(issues, profilePatterns, `pattern in mode operation profile ${profile.id}`);
    for (const patternId of profilePatterns) {
      if (!patternIds.has(patternId)) {
        issues.push(`mode operation profile ${profile.id} references unknown pattern ${patternId}`);
      } else if (!(mode.compatiblePatterns ?? []).includes(patternId)) {
        issues.push(`mode operation profile ${profile.id} uses incompatible pattern ${patternId}`);
      }
    }
    addDuplicateIssues(
      issues,
      profile.executionSurfaces ?? [],
      `execution surface in mode operation profile ${profile.id}`,
    );
    for (const surface of profile.executionSurfaces ?? []) {
      if (!knownOperationExecutionSurfaces.has(surface)) {
        issues.push(
          `mode operation profile ${profile.id} references unknown execution surface ${surface}`,
        );
      }
    }

    const candidateCapabilities = new Set(mode.candidateCapabilities ?? []);
    addDuplicateIssues(
      issues,
      profile.commandCapabilityFamilyIds ?? [],
      `command family in mode operation profile ${profile.id}`,
    );
    for (const familyId of profile.commandCapabilityFamilyIds ?? []) {
      const family = commandFamilyById.get(familyId);
      if (!family) {
        issues.push(
          `mode operation profile ${profile.id} references unknown command family ${familyId}`,
        );
        continue;
      }
      for (const capabilityId of family.capabilityIds ?? []) {
        if (!candidateCapabilities.has(capabilityId)) {
          issues.push(
            `mode operation profile ${profile.id} command family ${familyId} requires undeclared capability ${capabilityId}`,
          );
        }
      }
    }

    for (const hookField of OPERATION_HOOK_FIELDS) {
      addDuplicateIssues(issues, profile[hookField] ?? [], `${hookField} in ${profile.id}`);
      for (const hookRef of profile[hookField] ?? []) {
        if (
          !hookRef.startsWith('artifacts/') ||
          !fs.existsSync(path.resolve(REPOSITORY_ROOT, hookRef))
        ) {
          issues.push(`mode operation profile ${profile.id} has unresolved hook ${hookRef}`);
        }
      }
    }
    const profileEvidenceKinds = [
      ...(profile.entryEvidenceKinds ?? []),
      ...(profile.completionEvidenceKinds ?? []),
    ];
    addDuplicateIssues(
      issues,
      profile.entryEvidenceKinds ?? [],
      `entry evidence in mode operation profile ${profile.id}`,
    );
    addDuplicateIssues(
      issues,
      profile.completionEvidenceKinds ?? [],
      `completion evidence in mode operation profile ${profile.id}`,
    );
    for (const kind of profileEvidenceKinds) {
      if (!knownEvidenceKinds.has(kind)) {
        issues.push(
          `mode operation profile ${profile.id} references unknown evidence kind ${kind}`,
        );
      }
    }
    if (!sameOrderedValues(profile.transitionTargets, mode.transitionTargets)) {
      issues.push(
        `mode operation profile ${profile.id} transition targets drift from mode catalog`,
      );
    }
    addDuplicateIssues(
      issues,
      profile.fallbackOutcomes ?? [],
      `fallback outcome in mode operation profile ${profile.id}`,
    );
    addDuplicateIssues(
      issues,
      profile.reassessmentTriggers ?? [],
      `reassessment trigger in mode operation profile ${profile.id}`,
    );
    addDuplicateIssues(
      issues,
      profile.completionCriteria ?? [],
      `completion criterion in mode operation profile ${profile.id}`,
    );
    addDuplicateIssues(
      issues,
      profile.stopConditions ?? [],
      `stop condition in mode operation profile ${profile.id}`,
    );
    for (const fallback of profile.fallbackOutcomes ?? []) {
      if (!knownOperationFallbacks.has(fallback)) {
        issues.push(`mode operation profile ${profile.id} references unknown fallback ${fallback}`);
      }
    }
    if (!(profile.completionCriteria ?? []).length || !(profile.stopConditions ?? []).length) {
      issues.push(`mode operation profile ${profile.id} requires completion and stop criteria`);
    }
  }

  const transitionPolicy = operations.transitionPolicy ?? {};
  if (
    !sameOrderedValues(transitionPolicy.primaryLadder, [
      'communication',
      'investigation',
      'single_task',
      'loop',
      'orchestration',
    ]) ||
    transitionPolicy.adjacentPromotionOnly !== true ||
    transitionPolicy.transitionTargetSemantics !== 'reassessment_candidates_not_atomic_edges' ||
    transitionPolicy.primaryPathPolicy !== 'canonical_adjacent_boundary_path' ||
    transitionPolicy.revisionFenceRequired !== true ||
    transitionPolicy.demotionRequiresResourceSettlement !== true ||
    transitionPolicy.requestedObservedReconciliationRequired !== true ||
    transitionPolicy.sessionControlSeparateBranch !== true ||
    transitionPolicy.sessionResumePolicy !== 'resume_saved_primary_then_reclassify'
  ) {
    issues.push(
      'mode operation transition policy must preserve candidate-target semantics, canonical adjacent paths, revision fencing, settlement, reconciliation, and the saved-primary session branch',
    );
  }
  for (const hookRef of [
    ...(transitionPolicy.objectiveChangeHookRefs ?? []),
    transitionPolicy.recoveryHookRef,
  ].filter(Boolean)) {
    if (!fs.existsSync(path.resolve(REPOSITORY_ROOT, hookRef))) {
      issues.push(`mode operation transition policy has unresolved hook ${hookRef}`);
    }
  }

  const orchestrationProfile = (operations.modeProfiles ?? []).find(
    profile => profile.id === 'orchestration',
  );
  if (
    !orchestrationProfile?.commandCapabilityFamilyIds?.includes('agent_coordination') ||
    !orchestrationProfile?.executionSurfaces?.includes('orca_orchestration') ||
    !orchestrationProfile?.entryHookRefs?.includes(
      'artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md',
    ) ||
    !orchestrationProfile?.entryHookRefs?.includes(
      'artifacts/gates/hooks/shared-worktree-preflight/hook.json',
    )
  ) {
    issues.push(
      'orchestration operation profile requires coordination, Orca, pre-route, and preflight bindings',
    );
  }

  for (const modeId of ['loop', 'orchestration']) {
    const profile = (operations.modeProfiles ?? []).find(entry => entry.id === modeId);
    for (const requiredHook of [
      'artifacts/agent-loop/work/active-work-change-impact/active-work-change-impact-governance-structure.md',
      'artifacts/agent-loop/work/active-work-change-impact/contract.md',
      'artifacts/agent-loop/work/session-handoff-resume/runtime-work-session-governance.md',
    ]) {
      if (!profile?.changeHookRefs?.includes(requiredHook)) {
        issues.push(`${modeId} operation profile is missing change/recovery hook ${requiredHook}`);
      }
    }
    if (profile?.planPolicy !== 'required_with_phase_documents') {
      issues.push(`${modeId} operation profile requires per-phase plan documents`);
    }
  }

  for (const capability of capabilities.capabilities ?? []) {
    for (const kind of capability.minimumEvidenceKinds ?? []) {
      if (!knownEvidenceKinds.has(kind)) {
        issues.push(`capability ${capability.id} references unknown evidence kind ${kind}`);
      }
    }
  }

  for (const tier of evidence.tiers ?? []) {
    for (const kind of tier.requiredKinds ?? []) {
      if (!knownEvidenceKinds.has(kind)) {
        issues.push(`evidence tier ${tier.id} references unknown evidence kind ${kind}`);
      }
    }
    if (!knownDurabilities.has(tier.defaultDurability)) {
      issues.push(
        `evidence tier ${tier.id} references unknown durability ${tier.defaultDurability}`,
      );
    }
  }

  return {
    issues,
    summary: {
      modes: modeIds.length,
      operationProfiles: operationProfileIds.length,
      routingDimensions: routingDimensionIds.length,
      routingPurposeProfiles: routingPurposeIds.length,
      routingModeProfiles: routingModeIds.length,
      routingArchitectureProfiles: routingArchitectureIds.length,
      routingDecisionIndicators: routingIndicatorIds.length,
      commandCapabilityFamilies: commandFamilyIds.length,
      purposes: (modes.workPurposes ?? []).length,
      capabilities: capabilityIds.length,
      evidenceKinds: evidenceKinds.length,
      evidenceTiers: tierIds.length,
      patterns: patternIds.size,
      modelQualityClasses: qualityClassIds.length,
      reasoningEfforts: knownReasoningEfforts.size,
      providerModels: modelIds.length,
      status: 'report_only',
    },
  };
}

function checkRepository() {
  return validateCatalogs(loadCatalogs());
}

function main() {
  const result = checkRepository();
  if (process.argv.includes('--json')) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else if (result.issues.length === 0) {
    process.stdout.write(
      `AI execution contract check passed (${result.summary.modes} modes, ` +
        `${result.summary.operationProfiles} operation profiles, ` +
        `${result.summary.commandCapabilityFamilies} command capability families, ` +
        `${result.summary.capabilities} capabilities, ${result.summary.evidenceTiers} evidence tiers, ` +
        `${result.summary.providerModels} provider models).\n`,
    );
  } else {
    for (const issue of result.issues) {
      process.stdout.write(`ISSUE: ${issue}\n`);
    }
  }
  process.exitCode = result.issues.length === 0 ? 0 : 1;
}

module.exports = { checkRepository, loadCatalogs, validateCatalogs };

if (require.main === module) {
  main();
}
