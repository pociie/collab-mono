#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv = require('ajv');

const root = process.cwd();
const familyRoot = 'artifacts/agent-swarms';
const schemaRef = `${familyRoot}/spec/schemas/agent-swarm.schema.json`;
const schema = JSON.parse(fs.readFileSync(path.join(root, schemaRef), 'utf8'));
const validateShape = new Ajv({ allErrors: true, strict: false }).compile(schema);
const readJson = ref => JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
const relative = value => path.relative(root, value).split(path.sep).join('/');
const filePart = value => value.split('#', 1)[0];
const portable = value =>
  typeof value === 'string' &&
  value.length > 0 &&
  !value.startsWith('/') &&
  !value.startsWith('~') &&
  !value.startsWith('file:') &&
  !value.includes('\\') &&
  !value.split('/').includes('..');

function walk(directory, predicate) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target, predicate) : predicate(target) ? [target] : [];
  });
}

function resolves(ref) {
  return portable(ref) && fs.existsSync(path.join(root, filePart(ref)));
}

function schemaIssues(record, ref) {
  if (validateShape(record)) return [];
  return (validateShape.errors || []).map(
    error => `${ref}:schema:${error.instancePath || '/'}:${error.message}`,
  );
}

function validateSwarm(record, ref) {
  const issues = schemaIssues(record, ref);
  const parts = ref.split('/');
  const domain = parts[2];
  const unit = parts[3];
  if (domain === 'loop-architecture' || unit === 'loop-architecture')
    issues.push(`${ref}:framework_name_is_not_a_reusable_domain`);
  if (record.domain !== domain) issues.push(`${ref}:domain_must_match_directory`);
  if (record.id !== `agent-swarm:${unit}`) issues.push(`${ref}:id_must_match_unit_directory`);

  for (const candidate of [record.agentArchitectureRef, ...(record.profileRefs || [])])
    if (!portable(candidate) || !fs.existsSync(path.join(root, filePart(candidate))))
      issues.push(`${ref}:missing_or_nonportable_ref:${candidate}`);

  if (
    !portable(record.agentArchitectureRef) ||
    !fs.existsSync(path.join(root, record.agentArchitectureRef))
  )
    return issues;
  const architecture = readJson(record.agentArchitectureRef);
  const roles = new Map((architecture.roleBindings || []).map(role => [role.id, role]));
  const architectureProfiles = [
    ...new Set([...roles.values()].map(role => role.profileRef)),
  ].sort();
  if (
    JSON.stringify([...(record.profileRefs || [])].sort()) !== JSON.stringify(architectureProfiles)
  )
    issues.push(`${ref}:profileRefs_must_exactly_cover_architecture_roles`);

  const coordinator = roles.get(record.coordinator?.roleId);
  if (!coordinator || coordinator.profileRef !== record.coordinator?.profileRef)
    issues.push(`${ref}:coordinator_must_match_architecture_role`);
  for (const roleId of record.memberPolicy?.eligibleRoleIds || [])
    if (!roles.has(roleId)) issues.push(`${ref}:unknown_eligible_role:${roleId}`);
  if (!roles.has(record.aggregationPolicy?.ownerRoleId))
    issues.push(`${ref}:unknown_aggregation_owner`);
  const minimum = record.memberPolicy?.minimumActiveMembers;
  const maximum = record.memberPolicy?.maximumActiveMembers;
  const concurrency = record.memberPolicy?.maximumConcurrency;
  const eligible = record.memberPolicy?.eligibleRoleIds?.length || 0;
  if (minimum > maximum || maximum > eligible) issues.push(`${ref}:invalid_member_bounds`);
  if (concurrency > maximum) issues.push(`${ref}:concurrency_exceeds_member_bound`);
  const capacityEnvelope = record.memberPolicy?.capacityEnvelope;
  if (capacityEnvelope) {
    const logicalLaneRoleIds = capacityEnvelope.logicalLaneRoleIds || [];
    for (const roleId of logicalLaneRoleIds)
      if (!(record.memberPolicy?.eligibleRoleIds || []).includes(roleId))
        issues.push(`${ref}:capacity_lane_role_not_eligible:${roleId}`);
    if (capacityEnvelope.configuredAgentCeiling < 1 + maximum)
      issues.push(`${ref}:configured_agent_ceiling_below_topology_bound`);
    if (logicalLaneRoleIds.length > maximum)
      issues.push(`${ref}:logical_lane_count_exceeds_member_bound`);
    if (
      capacityEnvelope.scope === 'hierarchy_including_nested_subjects' &&
      architecture.primaryPattern !== 'hierarchical_delegation'
    )
      issues.push(`${ref}:hierarchy_capacity_requires_hierarchical_architecture`);
  }
  if (!(record.settlement?.requiredStates || []).includes('settled'))
    issues.push(`${ref}:settlement_requires_settled_state`);

  if (['agent-swarm/v2', 'agent-swarm/v3'].includes(record.kind)) {
    const agency =
      record.kind === 'agent-swarm/v3'
        ? record.memberSubjectPolicy || {}
        : record.memberAgencyPolicy || {};
    const architectureSubjectPolicy =
      record.kind === 'agent-swarm/v3'
        ? architecture.subjectPolicy || {}
        : architecture.agencyPolicy || {};
    const subjectRoleIds = [...(agency.subjectRoleIds || [])].sort();
    const architectureSubjectRoleIds = [
      ...(architectureSubjectPolicy.subjectRoleIds || []),
    ].sort();
    if (JSON.stringify(subjectRoleIds) !== JSON.stringify(architectureSubjectRoleIds))
      issues.push(`${ref}:member_subjects_must_match_architecture`);
    for (const roleId of subjectRoleIds) {
      if (!(record.memberPolicy?.eligibleRoleIds || []).includes(roleId))
        issues.push(`${ref}:member_subject_not_eligible:${roleId}`);
      if (roleId === record.coordinator?.roleId)
        issues.push(`${ref}:coordinator_cannot_replace_objective_owning_subject:${roleId}`);
    }
    const architectureAgencyRefs = [
      ...(architectureSubjectPolicy.agencyContractRefs || []),
    ].sort();
    if (
      JSON.stringify([...(agency.agencyContractRefs || [])].sort()) !==
      JSON.stringify(architectureAgencyRefs)
    )
      issues.push(`${ref}:member_subject_contracts_must_match_architecture`);
    for (const agencyRef of agency.agencyContractRefs || [])
      if (!resolves(agencyRef)) issues.push(`${ref}:missing_agency_contract:${agencyRef}`);
    if (record.kind === 'agent-swarm/v2')
      for (const pluginRef of agency.pluginRefs || []) {
        if (
          !pluginRef.startsWith('artifacts/plugins/') ||
          !pluginRef.endsWith('/artifact-plugin.json') ||
          !resolves(pluginRef)
        ) {
          issues.push(`${ref}:missing_or_nonportable_plugin:${pluginRef}`);
          continue;
        }
        const plugin = readJson(pluginRef);
        if (plugin.kind !== 'artifact-plugin/v1' || plugin.authorityEffect !== 'none')
          issues.push(`${ref}:invalid_plugin:${pluginRef}`);
        if (!Array.isArray(plugin.consumerRefs) || !plugin.consumerRefs.includes(ref))
          issues.push(`${ref}:plugin_consumer_closure_missing:${pluginRef}`);
      }
  }
  const projectedRoleIds = new Set([
    record.coordinator?.roleId,
    ...(record.memberPolicy?.eligibleRoleIds || []),
  ]);
  const projectedResponsibilities = [
    ...new Set(
      [...projectedRoleIds].map(roleId => roles.get(roleId)?.responsibilityClass).filter(Boolean),
    ),
  ].sort();
  const declaredResponsibilities = [
    ...(record.topologyCompatibility?.responsibilityClasses || []),
  ].sort();
  if (JSON.stringify(projectedResponsibilities) !== JSON.stringify(declaredResponsibilities))
    issues.push(`${ref}:responsibility_classes_must_match_activatable_architecture_roles`);

  const architecturePatterns = new Set([
    architecture.primaryPattern,
    ...(architecture.nestedPatterns || []),
  ]);
  const patternBindings = record.topologyCompatibility?.workflowPatternBindings || [];
  const compatibleModes = new Set(record.topologyCompatibility?.compatibleModes || []);
  const modePolicyRef =
    'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode.policy.json';
  const modePolicy = readJson(modePolicyRef);
  const modePatterns = new Map(
    (modePolicy.modes || []).map(mode => [mode.id, new Set(mode.compatiblePatterns || [])]),
  );
  const patternIds = patternBindings.map(binding => binding.patternId);
  if (patternIds.length !== new Set(patternIds).size)
    issues.push(`${ref}:duplicate_workflow_pattern_binding`);
  for (const binding of patternBindings) {
    if (!architecturePatterns.has(binding.patternId))
      issues.push(`${ref}:workflow_pattern_not_owned_by_architecture:${binding.patternId}`);
    if (!portable(binding.coordinationPolicyRef) || !resolves(binding.coordinationPolicyRef)) {
      issues.push(`${ref}:missing_coordination_policy:${binding.patternId}`);
      continue;
    }
    const policy = readJson(filePart(binding.coordinationPolicyRef));
    if (
      policy.kind !== 'architecture-pattern/v1' ||
      policy.domain !== 'coordination' ||
      policy.coordination?.patternId !== binding.patternId
    )
      issues.push(`${ref}:coordination_policy_pattern_mismatch:${binding.patternId}`);
    const agreement = binding.agreementPolicy || {};
    const participants = new Set(agreement.participantRoleIds || []);
    for (const roleId of participants)
      if (!roles.has(roleId))
        issues.push(`${ref}:unknown_agreement_participant:${binding.patternId}:${roleId}`);
      else if (!projectedRoleIds.has(roleId))
        issues.push(`${ref}:agreement_participant_not_activatable:${binding.patternId}:${roleId}`);
    for (const roleId of agreement.requiredRoleIds || [])
      if (!participants.has(roleId))
        issues.push(
          `${ref}:required_agreement_role_not_participant:${binding.patternId}:${roleId}`,
        );
    for (const roleId of agreement.vetoRoleIds || [])
      if (!participants.has(roleId))
        issues.push(`${ref}:veto_role_not_participant:${binding.patternId}:${roleId}`);
    if (agreement.decisionOwnerRoleId !== null && !participants.has(agreement.decisionOwnerRoleId))
      issues.push(`${ref}:agreement_owner_not_participant:${binding.patternId}`);
    if (agreement.minimumApprovals > participants.size)
      issues.push(`${ref}:agreement_minimum_exceeds_participants:${binding.patternId}`);
    if (agreement.mechanism !== policy.coordination?.agreementMechanism)
      issues.push(`${ref}:agreement_mechanism_policy_mismatch:${binding.patternId}`);
    if (agreement.mechanism === 'not_required' && agreement.minimumApprovals !== 0)
      issues.push(`${ref}:not_required_agreement_must_have_zero_approvals:${binding.patternId}`);
    if (
      ['evidence_adjudication', 'owner_decides_after_advice', 'negotiated_revision'].includes(
        agreement.mechanism,
      ) &&
      agreement.decisionOwnerRoleId === null
    )
      issues.push(`${ref}:agreement_owner_required:${binding.patternId}`);
    if (agreement.mechanism === 'quorum_with_veto' && agreement.minimumApprovals < 1)
      issues.push(`${ref}:quorum_requires_approval_threshold:${binding.patternId}`);
    for (const mode of binding.compatibleModes || []) {
      if (!compatibleModes.has(mode))
        issues.push(`${ref}:binding_mode_not_declared_by_swarm:${binding.patternId}:${mode}`);
      if (!modePatterns.get(mode)?.has(binding.patternId))
        issues.push(
          `${ref}:binding_pattern_not_compatible_with_mode_policy:${binding.patternId}:${mode}`,
        );
    }
  }

  const architectureSignals = new Set(architecture.selection?.requiredSignals || []);
  for (const signal of record.topologyCompatibility?.requiredSignals || [])
    if (!architectureSignals.has(signal))
      issues.push(`${ref}:swarm_signal_not_owned_by_architecture:${signal}`);
  const architectureDisqualifiers = new Set(architecture.selection?.disqualifiers || []);
  for (const disqualifier of record.topologyCompatibility?.disqualifiers || [])
    if (!architectureDisqualifiers.has(disqualifier))
      issues.push(`${ref}:swarm_disqualifier_not_owned_by_architecture:${disqualifier}`);

  const forbiddenKeys = new Set([
    'assignmentId',
    'workerId',
    'sessionId',
    'providerHandle',
    'credential',
    'apiKey',
    'currentTask',
  ]);
  function inspect(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, nested] of Object.entries(value)) {
      if (forbiddenKeys.has(key)) issues.push(`${ref}:runtime_state_forbidden:${key}`);
      inspect(nested);
    }
  }
  inspect(record);
  return issues;
}

function checkRepository() {
  const refs = walk(path.join(root, familyRoot), value => path.basename(value) === 'swarm.json')
    .map(relative)
    .sort();
  const issues = refs.flatMap(ref => validateSwarm(readJson(ref), ref));
  if (!refs.length) issues.push(`${familyRoot}:no_swarm_descriptors`);
  return { ok: issues.length === 0, issues: [...new Set(issues)].sort(), swarms: refs.length };
}

if (require.main === module) {
  const result = checkRepository();
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.issues.length) console.error(result.issues.join('\n'));
  else console.log(`Agent Swarm check passed (${result.swarms} reusable swarm)`);
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = { checkRepository, validateSwarm };
