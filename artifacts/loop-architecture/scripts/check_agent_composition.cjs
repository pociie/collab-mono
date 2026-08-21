#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');

const root = process.cwd();
const rel = value => path.relative(root, value).split(path.sep).join('/');
const readJson = value => JSON.parse(fs.readFileSync(path.join(root, value), 'utf8'));
const readYaml = value => YAML.parse(fs.readFileSync(path.join(root, value), 'utf8'));

function walk(directory, predicate) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target, predicate) : predicate(target) ? [target] : [];
  });
}

const add = (issues, file, message) => issues.push(`${file}: ${message}`);

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function nonEmptyArray(value) {
  return Array.isArray(value) && value.length > 0;
}

function validateProjectProfile(profile, file, mapped, catalog) {
  const issues = [];
  const metadata = profile?.profile;
  const role = profile?.role;
  if (!metadata || typeof metadata !== 'object')
    add(issues, file, 'missing profile lifecycle metadata');
  else {
    if (!Number.isInteger(metadata.version) || metadata.version < 1)
      add(issues, file, 'profile.version must be a positive integer');
    if (
      !['report_only_candidate', 'pilot', 'active', 'deprecated', 'retired'].includes(
        metadata.lifecycle_status,
      )
    )
      add(issues, file, `invalid profile.lifecycle_status ${metadata.lifecycle_status}`);
    if (!nonEmptyString(metadata.owner_ref))
      add(issues, file, 'profile.owner_ref must be non-empty');
    if (
      !nonEmptyArray(metadata.review_triggers) ||
      metadata.review_triggers.some(item => !nonEmptyString(item))
    )
      add(issues, file, 'profile.review_triggers must be a non-empty string array');
    if (!metadata.retirement || typeof metadata.retirement !== 'object')
      add(issues, file, 'profile.retirement must be an object');
    else {
      if (!('replacement_ref' in metadata.retirement))
        add(issues, file, 'profile.retirement.replacement_ref must be declared');
      if (!nonEmptyString(metadata.retirement.removal_gate))
        add(issues, file, 'profile.retirement.removal_gate must be non-empty');
    }
  }

  if (!role || typeof role !== 'object') {
    add(issues, file, 'missing role definition');
    return issues;
  }
  for (const field of ['name', 'purpose', 'output_contract'])
    if (!nonEmptyString(role[field])) add(issues, file, `role.${field} must be non-empty`);
  for (const field of ['required_evidence', 'skills', 'stop_conditions', 'reporting']) {
    if (!nonEmptyArray(role[field]) || role[field].some(item => !nonEmptyString(item)))
      add(issues, file, `role.${field} must be a non-empty string array`);
  }
  const bounds = role.model_cost_bounds;
  if (!bounds || typeof bounds !== 'object') add(issues, file, 'missing role.model_cost_bounds');
  else {
    for (const field of [
      'allowed_quality_classes',
      'allowed_reasoning_efforts',
      'allowed_service_classes',
    ])
      if (!nonEmptyArray(bounds[field]))
        add(issues, file, `role.model_cost_bounds.${field} must be non-empty`);
    for (const field of ['max_attempts', 'max_automatic_escalations'])
      if (!Number.isInteger(bounds[field]) || bounds[field] < 0)
        add(issues, file, `role.model_cost_bounds.${field} must be a non-negative integer`);
    if (!nonEmptyString(bounds.cost_envelope_policy_ref))
      add(issues, file, 'role.model_cost_bounds.cost_envelope_policy_ref must be non-empty');
  }

  const advancedFields = ['persona', 'instruction_contract', 'knowledge_use', 'decision_policy'];
  if (role.instruction_bundle_schema !== undefined) {
    if (role.instruction_bundle_schema !== 'reusable-agent-instruction-bundle/v1')
      add(
        issues,
        file,
        'role.instruction_bundle_schema must be reusable-agent-instruction-bundle/v1',
      );
    for (const field of advancedFields)
      if (!role[field] || typeof role[field] !== 'object')
        add(issues, file, `role.${field} is required as part of the reusable instruction bundle`);
    const instruction = role.instruction_contract || {};
    for (const field of [
      'stable_instruction_refs',
      'assembly_order',
      'required_task_fields',
      'prohibited_shortcuts',
    ])
      if (!nonEmptyArray(instruction[field]))
        add(issues, file, `role.instruction_contract.${field} must be non-empty`);
    const expectedAssembly = [
      'framework_boundary',
      'reusable_profile',
      'loop_specialization',
      'knowledge_projection',
      'task_objective',
      'runtime_narrowing',
    ];
    if (JSON.stringify(instruction.assembly_order) !== JSON.stringify(expectedAssembly))
      add(
        issues,
        file,
        'role.instruction_contract.assembly_order must preserve the canonical prompt assembly order',
      );
    const knowledge = role.knowledge_use || {};
    if (typeof knowledge.projection_required !== 'boolean')
      add(issues, file, 'role.knowledge_use.projection_required must be boolean');
    for (const field of [
      'allowed_phase_views',
      'required_claim_roles',
      'allowed_claim_roles',
      'protected_claim_roles',
    ])
      if (!nonEmptyArray(knowledge[field]))
        add(issues, file, `role.knowledge_use.${field} must be non-empty`);
    if (knowledge.authority_effect !== 'none')
      add(issues, file, 'role.knowledge_use.authority_effect must be none');
    const decision = role.decision_policy || {};
    for (const field of ['ordered_criteria', 'non_compensatory_gates'])
      if (!nonEmptyArray(decision[field]))
        add(issues, file, `role.decision_policy.${field} must be non-empty`);
    if (
      (decision.non_compensatory_gates || []).some(
        gate => !(decision.ordered_criteria || []).includes(gate),
      )
    )
      add(issues, file, 'role.decision_policy hard gates must appear in ordered_criteria');
    if (!nonEmptyString(decision.tie_breaker))
      add(issues, file, 'role.decision_policy.tie_breaker must be non-empty');
    const persona = role.persona || {};
    for (const field of ['stance', 'communication_style', 'epistemic_posture'])
      if (!nonEmptyString(persona[field]))
        add(issues, file, `role.persona.${field} must be non-empty`);
    if (!nonEmptyArray(persona.must_not_imply))
      add(issues, file, 'role.persona.must_not_imply must be non-empty');
    if (persona.authority_effect !== 'none')
      add(issues, file, 'role.persona.authority_effect must be none');
  }

  if (role.name !== mapped.agentId) add(issues, file, `role.name must be ${mapped.agentId}`);
  if (role.output_contract !== mapped.defaultOutputContract)
    add(issues, file, 'role.output_contract conflicts with agent-authority-map.json');
  const responsibility = (catalog.responsibilities || []).find(
    item => item.id === mapped.responsibilityClass,
  );
  if (!responsibility)
    add(
      issues,
      file,
      `mapped responsibility ${mapped.responsibilityClass} is absent from the framework catalog`,
    );
  if (!(catalog.authorityModes || []).includes(mapped.authorityMode))
    add(
      issues,
      file,
      `mapped authority mode ${mapped.authorityMode} is absent from the framework catalog`,
    );
  return issues;
}

function validateResponsibilityCatalog(catalog, file) {
  const issues = [];
  if (catalog.status !== 'report_only')
    add(issues, file, 'new responsibility controls must remain report_only');
  const components = catalog.componentResponsibilityModel;
  for (const id of ['workflow', 'loop', 'agent_profile', 'runtime_assignment']) {
    const component = components?.[id];
    if (!component || typeof component !== 'object')
      add(issues, file, `missing component responsibility ${id}`);
    else
      for (const field of ['owns', 'mustNotOwn'])
        if (!nonEmptyArray(component[field])) add(issues, file, `${id}.${field} must be non-empty`);
  }
  const conformance = catalog.profileConformance;
  if (conformance?.controlStrength !== 'report_only')
    add(issues, file, 'profile conformance must remain report_only');
  for (const field of ['profile', 'role'])
    if (!nonEmptyArray(conformance?.coreRequired?.[field]))
      add(issues, file, `profileConformance.coreRequired.${field} must be non-empty`);
  if (!nonEmptyArray(conformance?.promotionRequires))
    add(issues, file, 'profileConformance.promotionRequires must be non-empty');
  return issues;
}

function validateLoopDocument(document, file, context) {
  const issues = [];
  const composition = document.agentComposition;
  if (!composition || typeof composition !== 'object') {
    add(issues, file, 'missing agentComposition');
    return issues;
  }
  if (composition.frameworkCatalogRef !== context.catalogRef)
    add(issues, file, `frameworkCatalogRef must be ${context.catalogRef}`);
  if (composition.projectAuthorityMapRef !== context.authorityMapRef)
    add(issues, file, `projectAuthorityMapRef must be ${context.authorityMapRef}`);
  if (JSON.stringify(composition.contractMergeOrder) !== JSON.stringify(context.mergeOrder))
    add(issues, file, 'contractMergeOrder must match the framework catalog');
  if (!context.coordinatorModes.has(composition.coordinatorMode))
    add(issues, file, `unknown coordinatorMode ${composition.coordinatorMode}`);
  if (
    ![
      'stop_dispatch_and_return_to_pre_route_resolution',
      'stop_delivery_and_return_to_pre_route_resolution',
    ].includes(composition.unresolvedPolicy)
  ) {
    add(
      issues,
      file,
      'unresolvedPolicy must stop dispatch or delivery and return to pre-route resolution',
    );
  }

  const projectSources = new Set(composition.projectSources || []);
  for (const source of projectSources)
    if (!fs.existsSync(path.join(root, source)))
      add(issues, file, `missing project source ${source}`);
  const bindings = Array.isArray(composition.bindings) ? composition.bindings : [];
  if (!bindings.length) add(issues, file, 'agentComposition.bindings must not be empty');
  const bindingIds = new Set();
  const loopDirectory = path.dirname(path.join(root, file));

  for (const binding of bindings) {
    const id = binding.agentId || '<missing>';
    if (!binding.agentId) add(issues, file, 'binding is missing agentId');
    if (bindingIds.has(id)) add(issues, file, `duplicate binding ${id}`);
    bindingIds.add(id);
    for (const field of [
      'responsibilityClass',
      'sourceLayer',
      'activation',
      'authorityMode',
      'outcomeContract',
      'outputContract',
      'decisionScopes',
      'nonAuthority',
      'delegationPolicy',
      'commitBoundary',
      'escalationTriggers',
    ]) {
      if (binding[field] === undefined || binding[field] === null)
        add(issues, file, `binding ${id} is missing ${field}`);
    }
    if (!context.responsibilities.has(binding.responsibilityClass))
      add(issues, file, `binding ${id} has unknown responsibility ${binding.responsibilityClass}`);
    if (!context.authorityModes.has(binding.authorityMode))
      add(issues, file, `binding ${id} has unknown authority mode ${binding.authorityMode}`);
    if (
      !context.sourceLayers.has(binding.sourceLayer) ||
      binding.sourceLayer === 'user_runtime_selection'
    )
      add(issues, file, `binding ${id} has invalid reusable source layer ${binding.sourceLayer}`);
    if (!new Set(['fixed', 'conditional', 'dynamic']).has(binding.activation))
      add(issues, file, `binding ${id} has invalid activation ${binding.activation}`);
    if (!new Set(['none', 'assignment', 'subtree', 'integration']).has(binding.commitBoundary))
      add(issues, file, `binding ${id} has invalid commit boundary ${binding.commitBoundary}`);
    for (const field of ['decisionScopes', 'nonAuthority', 'escalationTriggers']) {
      if (!Array.isArray(binding[field]) || !binding[field].length)
        add(issues, file, `binding ${id} requires non-empty ${field}`);
    }
    const delegation = binding.delegationPolicy || {};
    for (const field of ['maxDepth', 'maxChildren'])
      if (!Number.isInteger(delegation[field]) || delegation[field] < 0)
        add(issues, file, `binding ${id} has invalid delegationPolicy.${field}`);
    if (delegation.allowed === false && (delegation.maxDepth !== 0 || delegation.maxChildren !== 0))
      add(issues, file, `binding ${id} disables delegation but keeps a positive budget`);
    if (delegation.allowed === true && (delegation.maxDepth < 1 || delegation.maxChildren < 1))
      add(issues, file, `binding ${id} enables delegation without a positive budget`);

    if (binding.sourceLayer === 'framework_default' && binding.profileRef)
      add(issues, file, `framework binding ${id} must not hard-code profileRef`);
    if (binding.sourceLayer === 'project_profile') {
      const mapped = context.projectProfiles.get(binding.profileRef);
      if (!mapped)
        add(
          issues,
          file,
          `binding ${id} references unmapped project profile ${binding.profileRef}`,
        );
      else {
        if (mapped.agentId !== id)
          add(issues, file, `binding ${id} must use mapped agentId ${mapped.agentId}`);
        if (mapped.responsibilityClass !== binding.responsibilityClass)
          add(issues, file, `binding ${id} responsibility conflicts with project authority map`);
        if (mapped.authorityMode !== binding.authorityMode)
          add(issues, file, `binding ${id} authority conflicts with project authority map`);
        const source = binding.profileRef.slice(0, binding.profileRef.lastIndexOf('/agents/'));
        if (!projectSources.has(source))
          add(issues, file, `binding ${id} source ${source} is absent from projectSources`);
      }
    }
    if (binding.sourceLayer === 'loop_local') {
      if (!binding.profileRef || !fs.existsSync(path.join(root, binding.profileRef)))
        add(
          issues,
          file,
          `binding ${id} references missing loop-local profile ${binding.profileRef}`,
        );
      else {
        const expectedRoot = rel(path.join(loopDirectory, 'agents'));
        if (!binding.profileRef.startsWith(`${expectedRoot}/`))
          add(issues, file, `binding ${id} loop-local profile is outside ${expectedRoot}`);
        const profile = readYaml(binding.profileRef);
        if (profile.id !== id)
          add(issues, file, `binding ${id} does not match loop-local profile id ${profile.id}`);
      }
    }
  }

  for (const binding of bindings)
    for (const field of ['parentAgentId', 'validatorAgentId']) {
      if (binding[field] && !bindingIds.has(binding[field]))
        add(
          issues,
          file,
          `binding ${binding.agentId} references unknown ${field} ${binding[field]}`,
        );
    }
  const fixedAgents = document.fixedAgents || document.workflowArchitecture?.fixedAgents || [];
  const fixedBindings = bindings
    .filter(binding => binding.activation === 'fixed')
    .map(binding => binding.agentId);
  if (JSON.stringify([...fixedAgents].sort()) !== JSON.stringify([...fixedBindings].sort()))
    add(issues, file, 'fixedAgents must exactly match activation: fixed bindings');

  const localProfiles = walk(path.join(loopDirectory, 'agents'), value =>
    value.endsWith('.yaml'),
  ).map(rel);
  const boundLocalProfiles = new Set(
    bindings
      .filter(binding => binding.sourceLayer === 'loop_local')
      .map(binding => binding.profileRef),
  );
  for (const profile of localProfiles)
    if (!boundLocalProfiles.has(profile))
      add(issues, file, `loop-local profile is not bound: ${profile}`);
  for (const gate of composition.humanGates || [])
    if (!context.humanGates.has(gate)) add(issues, file, `unknown human gate ${gate}`);

  if (composition.coordinatorMode === 'coordination_only') {
    const orchestrator = bindings.find(binding => binding.responsibilityClass === 'orchestrator');
    const integrator = bindings.find(
      binding => binding.responsibilityClass === 'integration_owner',
    );
    if (
      !orchestrator ||
      orchestrator.authorityMode !== 'coordination_only' ||
      orchestrator.commitBoundary !== 'none'
    )
      add(
        issues,
        file,
        'coordination_only requires an orchestrator with coordination_only authority and no commit boundary',
      );
    if (!integrator)
      add(issues, file, 'coordination_only requires a separate integration_owner binding');
  }
  return issues;
}

function checkRepository() {
  const catalogRef = 'artifacts/loop-architecture/package/agent-responsibility-catalog.json';
  const authorityMapRef = 'artifacts/agents/agent-authority-map.json';
  const catalog = readJson(catalogRef);
  const authorityMap = readJson(authorityMapRef);
  const issues = [];
  issues.push(...validateResponsibilityCatalog(catalog, catalogRef));
  if (authorityMap.frameworkCatalogRef !== catalogRef)
    add(issues, authorityMapRef, 'frameworkCatalogRef does not match the common catalog');

  const projectProfileFiles = walk(path.join(root, 'artifacts/agents'), value => {
    const parts = rel(value).split('/');
    return (
      value.endsWith('.yaml') &&
      parts.length === 5 &&
      parts[0] === 'artifacts' &&
      parts[1] === 'agents' &&
      parts[3] === 'agents'
    );
  })
    .map(rel)
    .sort();
  const mappedProfiles = new Map();
  const mappedAgentIds = new Set();
  for (const mapped of authorityMap.profiles || []) {
    if (mappedProfiles.has(mapped.profileRef))
      add(issues, authorityMapRef, `duplicate profileRef ${mapped.profileRef}`);
    if (mappedAgentIds.has(mapped.agentId))
      add(issues, authorityMapRef, `duplicate agentId ${mapped.agentId}`);
    mappedProfiles.set(mapped.profileRef, mapped);
    mappedAgentIds.add(mapped.agentId);
    if (!fs.existsSync(path.join(root, mapped.profileRef))) {
      add(issues, authorityMapRef, `missing profile ${mapped.profileRef}`);
      continue;
    }
    const profile = readYaml(mapped.profileRef);
    issues.push(...validateProjectProfile(profile, mapped.profileRef, mapped, catalog));
  }
  for (const profile of projectProfileFiles)
    if (!mappedProfiles.has(profile))
      add(issues, authorityMapRef, `unmapped project profile ${profile}`);
  for (const profile of mappedProfiles.keys())
    if (!projectProfileFiles.includes(profile))
      add(issues, authorityMapRef, `map entry is not a project agents profile ${profile}`);

  const context = {
    catalogRef,
    authorityMapRef,
    mergeOrder: catalog.contractMergeOrder,
    sourceLayers: new Set(catalog.contractMergeOrder),
    authorityModes: new Set(catalog.authorityModes),
    responsibilities: new Set(catalog.responsibilities.map(item => item.id)),
    humanGates: new Set(catalog.humanGates),
    coordinatorModes: new Set(['local_owner', 'coordination_and_integration', 'coordination_only']),
    projectProfiles: mappedProfiles,
  };
  const loops = walk(
    path.join(root, 'artifacts/agent-loop'),
    value => path.basename(value) === 'loop.yaml',
  )
    .map(rel)
    .sort();
  for (const file of loops) issues.push(...validateLoopDocument(readYaml(file), file, context));
  return { issues, summary: { loops: loops.length, projectProfiles: projectProfileFiles.length } };
}

if (require.main === module) {
  const result = checkRepository();
  if (process.argv.includes('--json'))
    console.log(JSON.stringify({ ok: !result.issues.length, ...result }, null, 2));
  else if (result.issues.length) console.error(result.issues.join('\n'));
  else
    console.log(
      `agent composition check passed (${result.summary.loops} loops, ${result.summary.projectProfiles} project profiles)`,
    );
  process.exitCode = result.issues.length ? 1 : 0;
}

module.exports = {
  checkRepository,
  validateLoopDocument,
  validateProjectProfile,
  validateResponsibilityCatalog,
};
