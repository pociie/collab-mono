#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const agentSpec = require('./check_agent_spec.cjs');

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

function validateLegacyResponsibilityCatalog(catalog, file = 'legacy responsibility catalog') {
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
        if (!Array.isArray(component[field]) || component[field].length === 0)
          add(issues, file, `${id}.${field} must be non-empty`);
  }
  if (catalog.profileConformance?.controlStrength !== 'report_only')
    add(issues, file, 'profile conformance must remain report_only');
  return issues;
}

function validateLoopDocument(document, file, context) {
  const issues = [];
  if (document.schema === 'agent-loop/v2') return issues;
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
  const catalogRef = 'artifacts/agents/spec/policy/agent-responsibility.policy.json';
  const authorityMapRef = 'artifacts/agents/agent-authority-map.json';
  const catalog = readJson(catalogRef);
  const authorityMap = readJson(authorityMapRef);
  const agentSpecResult = agentSpec.checkRepository();
  const issues = [
    ...agentSpecResult.issues,
    ...validateLegacyResponsibilityCatalog(catalog, catalogRef),
  ];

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
  }
  for (const profile of projectProfileFiles) {
    const nativeProfile = readYaml(profile)?.profile?.schema === 'agent-profile/v2';
    if (!nativeProfile && !mappedProfiles.has(profile))
      add(issues, authorityMapRef, `unmapped project profile ${profile}`);
  }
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
  return {
    issues,
    summary: {
      loops: loops.length,
      projectProfiles: agentSpecResult.summary.profiles,
      agentArchitectures: agentSpecResult.summary.architectures,
      agentContexts: agentSpecResult.summary.contexts,
    },
  };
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
  validateProjectProfile: agentSpec.validateProjectProfile,
  validateResponsibilityCatalog: validateLegacyResponsibilityCatalog,
};
