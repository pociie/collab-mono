#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv = require('ajv');
const Ajv2020 = require('ajv/dist/2020').default;
const YAML = require('yaml');

const root = process.cwd();
const specRoot = 'artifacts/agents/spec';
const authorityMapRef = 'artifacts/agents/agent-authority-map.json';
const profileSchema = JSON.parse(
  fs.readFileSync(path.join(root, specRoot, 'schemas/agent-profile.schema.json'), 'utf8'),
);
const architectureSchema = JSON.parse(
  fs.readFileSync(path.join(root, specRoot, 'schemas/agent-architecture.schema.json'), 'utf8'),
);
const contextSchema = JSON.parse(
  fs.readFileSync(path.join(root, specRoot, 'schemas/agent-context.schema.json'), 'utf8'),
);
const agencySchema = JSON.parse(
  fs.readFileSync(
    path.join(root, specRoot, 'agency/schemas/agent-agency-envelope.schema.json'),
    'utf8',
  ),
);
const personaSchema = JSON.parse(
  fs.readFileSync(
    path.join(root, specRoot, 'persona/schemas/agent-persona-envelope.schema.json'),
    'utf8',
  ),
);
const ajv = new Ajv({ allErrors: true, strict: false });
const ajv2020 = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
const validateProfileShape = ajv.compile(profileSchema);
const validateArchitectureShape = ajv.compile(architectureSchema);
const validateContextShape = ajv.compile(contextSchema);
const validateAgencyShape = ajv2020.compile(agencySchema);
const validatePersonaShape = ajv2020.compile(personaSchema);

const rel = value => path.relative(root, value).split(path.sep).join('/');
const readJson = value => JSON.parse(fs.readFileSync(path.join(root, value), 'utf8'));
const readYaml = value => YAML.parse(fs.readFileSync(path.join(root, value), 'utf8'));
const add = (issues, file, message) => issues.push(`${file}: ${message}`);
const nonEmptyArray = value => Array.isArray(value) && value.length > 0;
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

function schemaIssues(validator, value, file) {
  if (validator(value)) return [];
  return (validator.errors || []).map(
    error => `${file}: schema ${error.instancePath || '/'} ${error.message}`,
  );
}

function validateProjectProfile(profile, file, mapped) {
  const issues = schemaIssues(validateProfileShape, profile, file);
  if (mapped) {
    if (profile?.role?.name !== mapped.agentId)
      add(issues, file, `role.name must be ${mapped.agentId}`);
    if (profile?.role?.output_contract !== mapped.defaultOutputContract)
      add(issues, file, 'role.output_contract conflicts with agent-authority-map.json');
    for (const field of ['responsibilityClass', 'authorityMode'])
      if (typeof mapped[field] !== 'string' || mapped[field].length === 0)
        add(issues, file, `mapped ${field} must be non-empty`);
  }
  for (const ref of [
    ...(profile?.role?.skills || []),
    ...(profile?.role?.instruction_contract?.stable_instruction_refs || []),
  ]) {
    const source = filePart(ref);
    const target = source.startsWith('artifacts/')
      ? path.join(root, source)
      : path.resolve(root, path.dirname(file), source);
    if (
      typeof ref !== 'string' ||
      ref.startsWith('/') ||
      ref.startsWith('~') ||
      ref.startsWith('file:') ||
      ref.includes('\\') ||
      !(target === root || target.startsWith(`${root}${path.sep}`)) ||
      !fs.existsSync(target)
    )
      add(issues, file, `missing or nonportable instruction ref ${ref}`);
  }
  const pluginRefs = profile?.role?.plugin_refs || [];
  for (const ref of pluginRefs) {
    if (
      !portable(ref) ||
      !ref.startsWith('artifacts/plugins/') ||
      !ref.endsWith('/artifact-plugin.json') ||
      !fs.existsSync(path.join(root, filePart(ref)))
    ) {
      add(issues, file, `missing or nonportable Plugin ref ${ref}`);
      continue;
    }
    const plugin = readJson(ref);
    if (plugin.kind !== 'artifact-plugin/v1' || plugin.authorityEffect !== 'none')
      add(issues, file, `invalid Plugin ref ${ref}`);
    if (!Array.isArray(plugin.consumerRefs) || !plugin.consumerRefs.includes(file))
      add(issues, file, `Plugin consumer closure is missing ${ref}`);
  }
  if (['agent-profile/v3', 'agent-profile/v4'].includes(profile?.profile?.schema)) {
    const agencyRef = profile?.role?.agency_contract_ref;
    if (
      !portable(agencyRef) ||
      !agencyRef.startsWith('artifacts/agents/') ||
      !agencyRef.endsWith('.agency.json') ||
      !fs.existsSync(path.join(root, filePart(agencyRef || '')))
    ) {
      add(issues, file, `missing or nonportable Agency contract ref ${agencyRef}`);
    } else {
      const agency = readJson(agencyRef);
      issues.push(...schemaIssues(validateAgencyShape, agency, agencyRef));
      if (agency.profileRef !== file)
        add(issues, file, 'Agency profileRef must reference this profile');
      if (agency.accountability?.outputContract !== profile?.role?.output_contract)
        add(issues, file, 'Agency output contract must equal role.output_contract');
    }
  }
  if (profile?.profile?.schema === 'agent-profile/v4') {
    const personaRef = profile?.role?.persona_contract_ref;
    if (
      !portable(personaRef) ||
      !personaRef.startsWith('artifacts/agents/') ||
      !personaRef.endsWith('.persona.json') ||
      !fs.existsSync(path.join(root, filePart(personaRef || '')))
    ) {
      add(issues, file, `missing or nonportable Persona contract ref ${personaRef}`);
    } else {
      const persona = readJson(personaRef);
      issues.push(...schemaIssues(validatePersonaShape, persona, personaRef));
      if (persona.profileRef !== file)
        add(issues, file, 'Persona profileRef must reference this profile');
      if (persona.id !== `agent-persona:${profile?.role?.name}`)
        add(issues, file, 'Persona id must match role.name');
    }
    if (profile?.role?.instruction_bundle_schema !== undefined) {
      if (profile.role.instruction_bundle_schema !== 'reusable-agent-instruction-bundle/v2')
        add(issues, file, 'agent-profile/v4 instruction bundle must use v2 when declared');
    }
  }
  const decision = profile?.role?.decision_policy;
  if (
    profile?.role?.instruction_bundle_schema === 'reusable-agent-instruction-bundle/v1' &&
    decision &&
    (decision.non_compensatory_gates || []).some(
      gate => !(decision.ordered_criteria || []).includes(gate),
    )
  )
    add(issues, file, 'role.decision_policy hard gates must appear in ordered_criteria');
  return issues;
}

function validateArchitecture(record, file, mappedProfiles) {
  const issues = schemaIssues(validateArchitectureShape, record, file);
  const roles = Array.isArray(record.roleBindings) ? record.roleBindings : [];
  const roleMap = new Map();
  for (const role of roles) {
    if (roleMap.has(role.id)) add(issues, file, `duplicate architecture role ${role.id}`);
    roleMap.set(role.id, role);
    if (!portable(role.profileRef) || !fs.existsSync(path.join(root, filePart(role.profileRef)))) {
      add(issues, file, `missing profileRef ${role.profileRef}`);
      continue;
    }
    const mapped = mappedProfiles.get(role.profileRef);
    const profile = readYaml(role.profileRef);
    if (mapped && mapped.responsibilityClass !== role.responsibilityClass)
      add(issues, file, `responsibility drift for role ${role.id}`);
    if (profile?.role?.output_contract !== role.outputContract)
      add(issues, file, `output contract drift for role ${role.id}`);
  }
  for (const role of roles) {
    for (const field of ['parentRoleId', 'validatorRoleId'])
      if (role[field] && !roleMap.has(role[field]))
        add(issues, file, `role ${role.id} references unknown ${field} ${role[field]}`);
  }
  const edgePairs = new Set();
  for (const edge of record.edges || []) {
    if (!roleMap.has(edge.from) || !roleMap.has(edge.to))
      add(issues, file, `edge references unknown role ${edge.from}->${edge.to}`);
    const pair = `${edge.from}->${edge.to}`;
    if (edgePairs.has(pair)) add(issues, file, `duplicate edge ${pair}`);
    edgePairs.add(pair);
  }
  const authors = new Set(record.independence?.authorRoleIds || []);
  const validators = new Set(record.independence?.validatorRoleIds || []);
  for (const id of [...authors, ...validators])
    if (!roleMap.has(id)) add(issues, file, `independence references unknown role ${id}`);
  for (const id of authors)
    if (validators.has(id)) add(issues, file, `author-validator overlap ${id}`);
  if (!roleMap.has(record.aggregation?.ownerRoleId))
    add(issues, file, 'aggregation owner must reference one role');
  if (!(record.settlement?.requiredStates || []).includes('settled'))
    add(issues, file, 'settlement.requiredStates must include settled');
  if (['agent-architecture-profile/v2', 'agent-architecture-profile/v3'].includes(record.kind)) {
    const policy =
      record.kind === 'agent-architecture-profile/v3'
        ? record.subjectPolicy || {}
        : record.agencyPolicy || {};
    const listedAgencyRefs = new Set(policy.agencyContractRefs || []);
    for (const roleId of policy.subjectRoleIds || []) {
      const role = roleMap.get(roleId);
      if (!role) {
        add(issues, file, `subjectPolicy references unknown role ${roleId}`);
        continue;
      }
      if (role.responsibilityClass === 'validator')
        add(issues, file, `validator role cannot be an objective-owning subject ${roleId}`);
      if (!portable(role.profileRef) || !fs.existsSync(path.join(root, filePart(role.profileRef))))
        continue;
      const profile = readYaml(role.profileRef);
      const agencyRef = profile?.role?.agency_contract_ref;
      if (
        !['agent-profile/v3', 'agent-profile/v4'].includes(profile?.profile?.schema) ||
        !agencyRef
      )
        add(issues, file, `objective subject ${roleId} must use agent-profile/v3 or v4`);
      else if (!listedAgencyRefs.has(agencyRef))
        add(issues, file, `Agency contract for objective subject ${roleId} is not declared`);
    }
    for (const ref of listedAgencyRefs)
      if (!portable(ref) || !fs.existsSync(path.join(root, filePart(ref))))
        add(issues, file, `missing or nonportable Architecture subject Agency ref ${ref}`);
  }
  return issues;
}

function validateContext(record, file, profileFiles, architectureFiles) {
  const issues = schemaIssues(validateContextShape, record, file);
  const contextRoot = path.posix.dirname(file);
  if (path.posix.basename(contextRoot) !== record.contextId)
    add(issues, file, 'contextId must match the owning directory');
  for (const ref of [
    record.governanceRef,
    ...(record.profileRefs || []),
    ...(record.architectureRefs || []),
    ...(record.validationRefs || []),
    ...(record.supportingArtifactRefs || []).map(item => item.ref),
  ]) {
    if (!portable(ref) || !fs.existsSync(path.join(root, filePart(ref))))
      add(issues, file, `missing or nonportable ref ${ref}`);
  }
  const ownedProfiles = profileFiles.filter(ref => ref.startsWith(`${contextRoot}/agents/`));
  const ownedArchitectures = architectureFiles.filter(ref =>
    ref.startsWith(`${contextRoot}/architectures/`),
  );
  if (JSON.stringify([...(record.profileRefs || [])].sort()) !== JSON.stringify(ownedProfiles))
    add(issues, file, 'profileRefs must exactly cover context profiles');
  if (
    JSON.stringify([...(record.architectureRefs || [])].sort()) !==
    JSON.stringify(ownedArchitectures)
  )
    add(issues, file, 'architectureRefs must exactly cover context architectures');
  for (const architectureRef of record.architectureRefs || []) {
    if (!fs.existsSync(path.join(root, architectureRef))) continue;
    const architecture = readJson(architectureRef);
    for (const role of architecture.roleBindings || [])
      if (!(record.profileRefs || []).includes(role.profileRef))
        add(issues, file, `architecture role profile is outside context: ${role.profileRef}`);
  }
  return issues;
}

function checkRepository() {
  const issues = [];
  const authorityMap = readJson(authorityMapRef);
  if (authorityMap.agentArtifactSpecRef !== `${specRoot}/README.md`)
    add(issues, authorityMapRef, `agentArtifactSpecRef must be ${specRoot}/README.md`);

  const profileFiles = walk(path.join(root, 'artifacts/agents'), value => {
    const parts = rel(value).split('/');
    return value.endsWith('.yaml') && parts.length === 5 && parts[3] === 'agents';
  })
    .map(rel)
    .sort();
  const architectureFiles = walk(
    path.join(root, 'artifacts/agents'),
    value => value.endsWith('.json') && rel(value).includes('/architectures/'),
  )
    .map(rel)
    .sort();
  const contextFiles = walk(
    path.join(root, 'artifacts/agents'),
    value => path.basename(value) === 'composition.json',
  )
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
  }
  for (const file of profileFiles)
    issues.push(...validateProjectProfile(readYaml(file), file, mappedProfiles.get(file)));
  for (const ref of mappedProfiles.keys())
    if (!profileFiles.includes(ref))
      add(issues, authorityMapRef, `map entry is not a profile ${ref}`);
  for (const file of architectureFiles)
    issues.push(...validateArchitecture(readJson(file), file, mappedProfiles));
  for (const file of contextFiles)
    issues.push(...validateContext(readJson(file), file, profileFiles, architectureFiles));

  return {
    ok: issues.length === 0,
    issues: [...new Set(issues)].sort(),
    summary: {
      profiles: profileFiles.length,
      architectures: architectureFiles.length,
      contexts: contextFiles.length,
    },
  };
}

if (require.main === module) {
  const result = checkRepository();
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.issues.length) console.error(result.issues.join('\n'));
  else
    console.log(
      `Agent spec check passed (${result.summary.profiles} profiles, ${result.summary.architectures} architectures, ${result.summary.contexts} contexts)`,
    );
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = {
  checkRepository,
  validateArchitecture,
  validateContext,
  validateProjectProfile,
};
