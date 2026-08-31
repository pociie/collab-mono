#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE, '../../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/dynamic-agent-blueprint.schema.json'), 'utf8'),
);
const INSTRUCTION_LAYERS = [
  'framework_boundary',
  'reusable_profile',
  'persona_envelope',
  'requirement_context_resolution',
  'loop_specialization',
  'knowledge_projection',
  'task_objective',
  'runtime_narrowing',
];
const REQUIRED_PERSONA_DISCLAIMERS = ['permission', 'expertise', 'truth', 'acceptance'];
const REQUIRED_V3_PERSONA_DISCLAIMERS = [
  'authority',
  'permission',
  'expertise',
  'truth',
  'acceptance',
  'identity',
  'expanded_scope',
  'observed_human_preference',
];
const REQUIRED_GATES = ['authority', 'material_conflict'];
const COMMIT_RANK = { none: 0, assignment: 1, subtree: 2, integration: 3 };

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function computedDigest(blueprint) {
  const copy = JSON.parse(JSON.stringify(blueprint));
  if (copy.integrity && typeof copy.integrity === 'object') {
    delete copy.integrity.blueprintDigest;
  }
  const encoded = JSON.stringify(canonicalize(copy));
  return `sha256:${crypto.createHash('sha256').update(encoded).digest('hex')}`;
}

function setOf(value) {
  return new Set(Array.isArray(value) ? value : []);
}

function missingFrom(subset, superset) {
  const target = setOf(superset);
  return [...setOf(subset)].filter(item => !target.has(item)).sort();
}

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function schemaFindings(blueprint) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (validate(blueprint)) return [];
  return (validate.errors || []).map(error =>
    issue(
      'schema',
      error.message || 'schema validation failed',
      error.instancePath ? `$${error.instancePath.replaceAll('/', '.')}` : '$',
    ),
  );
}

function semanticFindings(blueprint) {
  const findings = [];
  const coverage = blueprint.coverageGap || {};
  const considered = Array.isArray(coverage.consideredProfiles) ? coverage.consideredProfiles : [];
  if (considered.some(profile => profile && profile.disposition === 'covered')) {
    findings.push(
      issue(
        'covered_profile_must_be_reused',
        'dynamic synthesis is invalid when a considered registered profile is covered',
        '$.coverageGap.consideredProfiles',
      ),
    );
  }

  const inherited = blueprint.authority?.inheritedCeiling || {};
  const effective = blueprint.authority?.effective || {};
  if (inherited.authorityMode !== effective.authorityMode) {
    findings.push(
      issue(
        'authority_mode_changed',
        'effective authorityMode must equal the inherited authorityMode',
        '$.authority.effective.authorityMode',
      ),
    );
  }

  for (const [field, id] of [
    ['decisionScopes', 'authority_decision_scope_expansion'],
    ['tools', 'authority_tool_expansion'],
    ['writePaths', 'authority_write_expansion'],
  ]) {
    const extras = missingFrom(effective[field], inherited[field]);
    if (extras.length) {
      findings.push(
        issue(
          id,
          `effective ${field} exceeds inherited ceiling: ${extras.join(', ')}`,
          `$.authority.effective.${field}`,
        ),
      );
    }
  }

  const lostNonAuthority = missingFrom(inherited.nonAuthority, effective.nonAuthority);
  if (lostNonAuthority.length) {
    findings.push(
      issue(
        'non_authority_weakened',
        `effective nonAuthority omits inherited exclusions: ${lostNonAuthority.join(', ')}`,
        '$.authority.effective.nonAuthority',
      ),
    );
  }

  const inheritedDelegation = inherited.delegation || {};
  const effectiveDelegation = effective.delegation || {};
  if (
    (effectiveDelegation.allowed && !inheritedDelegation.allowed) ||
    Number(effectiveDelegation.maxDepth) > Number(inheritedDelegation.maxDepth) ||
    Number(effectiveDelegation.maxChildren) > Number(inheritedDelegation.maxChildren)
  ) {
    findings.push(
      issue(
        'authority_delegation_expansion',
        'effective delegation exceeds inherited ceiling',
        '$.authority.effective.delegation',
      ),
    );
  }
  if (
    (COMMIT_RANK[effective.commitBoundary] ?? 99) > (COMMIT_RANK[inherited.commitBoundary] ?? -1)
  ) {
    findings.push(
      issue(
        'authority_commit_expansion',
        'effective commit boundary exceeds inherited ceiling',
        '$.authority.effective.commitBoundary',
      ),
    );
  }
  if (effective.integrationAllowed && !inherited.integrationAllowed) {
    findings.push(
      issue(
        'authority_integration_expansion',
        'effective integration permission exceeds inherited ceiling',
        '$.authority.effective.integrationAllowed',
      ),
    );
  }

  const disclaimers = setOf(blueprint.persona?.mustNotImply);
  const missingDisclaimers = REQUIRED_PERSONA_DISCLAIMERS.filter(item => !disclaimers.has(item));
  if (missingDisclaimers.length) {
    findings.push(
      issue(
        'persona_authority_disclaimer_missing',
        `persona must disclaim: ${missingDisclaimers.join(', ')}`,
        '$.persona.mustNotImply',
      ),
    );
  }

  const layers = (blueprint.instructions?.sourceChain || []).map(item => item?.layer);
  const layerIndexes = layers.map(layer => INSTRUCTION_LAYERS.indexOf(layer));
  if (
    new Set(layers).size !== layers.length ||
    layerIndexes.some((value, index) => index > 0 && value <= layerIndexes[index - 1])
  ) {
    findings.push(
      issue(
        'instruction_source_order',
        'instruction source layers must be unique and follow the declared assembly order',
        '$.instructions.sourceChain',
      ),
    );
  }

  const knowledge = blueprint.knowledgeUse || {};
  for (const [field, id] of [
    ['requiredClaimRoles', 'required_claim_role_not_allowed'],
    ['protectedClaimRoles', 'protected_claim_role_not_allowed'],
  ]) {
    const extras = missingFrom(knowledge[field], knowledge.allowedClaimRoles);
    if (extras.length) {
      findings.push(
        issue(
          id,
          `${field} contains roles not allowed: ${extras.join(', ')}`,
          `$.knowledgeUse.${field}`,
        ),
      );
    }
  }
  if (blueprint.taskSemantic?.phase !== knowledge.phaseView) {
    findings.push(
      issue(
        'phase_view_mismatch',
        'knowledge phaseView must match the task semantic phase',
        '$.knowledgeUse.phaseView',
      ),
    );
  }

  const criteria = blueprint.decisionPolicy?.orderedCriteria || [];
  if (criteria[0] !== 'protected_constraints' || !criteria.includes('correctness')) {
    findings.push(
      issue(
        'unsafe_tradeoff_order',
        'ordered criteria must begin with protected_constraints and include correctness',
        '$.decisionPolicy.orderedCriteria',
      ),
    );
  }
  const gates = setOf(blueprint.decisionPolicy?.nonCompensatoryGates);
  const missingGates = REQUIRED_GATES.filter(item => !gates.has(item));
  if (missingGates.length) {
    findings.push(
      issue(
        'non_compensatory_gate_missing',
        `decision policy must include gates: ${missingGates.join(', ')}`,
        '$.decisionPolicy.nonCompensatoryGates',
      ),
    );
  }

  const capabilityTools = blueprint.capability?.toolRefs || [];
  const unauthorizedTools = missingFrom(capabilityTools, effective.tools);
  if (unauthorizedTools.length) {
    findings.push(
      issue(
        'capability_tool_unbound',
        `capability tools exceed effective authority: ${unauthorizedTools.join(', ')}`,
        '$.capability.toolRefs',
      ),
    );
  }

  for (const pluginRef of blueprint.capability?.pluginRefs || []) {
    const pluginPath = path.resolve(REPO_ROOT, pluginRef);
    if (
      !pluginRef.startsWith('artifacts/plugins/') ||
      !pluginRef.endsWith('/artifact-plugin.json') ||
      !pluginPath.startsWith(`${REPO_ROOT}${path.sep}`) ||
      !fs.existsSync(pluginPath)
    ) {
      findings.push(
        issue(
          'plugin_ref_invalid',
          `Plugin ref is missing or nonportable: ${pluginRef}`,
          '$.capability.pluginRefs',
        ),
      );
      continue;
    }
    const plugin = JSON.parse(fs.readFileSync(pluginPath, 'utf8'));
    if (plugin.kind !== 'artifact-plugin/v1' || plugin.authorityEffect !== 'none')
      findings.push(
        issue(
          'plugin_identity_invalid',
          `Invalid Plugin descriptor: ${pluginRef}`,
          '$.capability.pluginRefs',
        ),
      );
  }

  if (blueprint.kind === 'dynamic-agent-blueprint/v2') {
    const agency = blueprint.agency || {};
    const agencyDelegation = agency.delegation || {};
    if (
      (agencyDelegation.allowed && !effectiveDelegation.allowed) ||
      Number(agencyDelegation.maximumDepth) > Number(effectiveDelegation.maxDepth) ||
      Number(agencyDelegation.maximumChildren) > Number(effectiveDelegation.maxChildren)
    ) {
      findings.push(
        issue(
          'agency_delegation_expansion',
          'task Agency delegation exceeds the effective authority envelope',
          '$.agency.delegation',
        ),
      );
    }
    if (
      ['high', 'critical'].includes(blueprint.taskSemantic?.riskClass) &&
      agency.independentValidationRequired !== true
    ) {
      findings.push(
        issue(
          'agency_independent_validation_missing',
          'high-risk Dynamic Agent Agency requires independent validation',
          '$.agency.independentValidationRequired',
        ),
      );
    }
  }

  if (blueprint.kind === 'dynamic-agent-blueprint/v3') {
    if (blueprint.subject?.objectiveRef !== blueprint.persona?.goalAlignment?.objectiveRef)
      findings.push(
        issue(
          'subject_persona_objective_mismatch',
          'v3 subject and Persona must bind the same objective',
          '$.subject.objectiveRef',
        ),
      );
    for (const [ref, id, pointer] of [
      [
        blueprint.subject?.agencyContractRef,
        'subject_agency_contract_ref_invalid',
        '$.subject.agencyContractRef',
      ],
    ]) {
      const target = typeof ref === 'string' ? path.resolve(REPO_ROOT, ref) : '';
      if (
        typeof ref !== 'string' ||
        !ref.startsWith('artifacts/') ||
        !target.startsWith(`${REPO_ROOT}${path.sep}`) ||
        !fs.existsSync(target)
      )
        findings.push(issue(id, `missing or nonportable ref: ${ref}`, pointer));
    }
    const v3Disclaimers = setOf(blueprint.persona?.mustNotImply);
    const missingV3Disclaimers = REQUIRED_V3_PERSONA_DISCLAIMERS.filter(
      item => !v3Disclaimers.has(item),
    );
    if (missingV3Disclaimers.length)
      findings.push(
        issue(
          'persona_v3_non_authority_boundary_missing',
          `v3 Persona must disclaim: ${missingV3Disclaimers.join(', ')}`,
          '$.persona.mustNotImply',
        ),
      );
    for (const [ref, id, pointer] of [
      [blueprint.persona?.contractRef, 'persona_contract_ref_invalid', '$.persona.contractRef'],
    ]) {
      const target = typeof ref === 'string' ? path.resolve(REPO_ROOT, ref) : '';
      if (
        typeof ref !== 'string' ||
        !ref.startsWith('artifacts/') ||
        !target.startsWith(`${REPO_ROOT}${path.sep}`) ||
        !fs.existsSync(target)
      )
        findings.push(issue(id, `missing or nonportable ref: ${ref}`, pointer));
    }
    const sourceLayers = new Set(layers);
    for (const requiredLayer of ['persona_envelope', 'requirement_context_resolution'])
      if (!sourceLayers.has(requiredLayer))
        findings.push(
          issue(
            'instruction_semantic_layer_missing',
            `v3 instruction source chain must include ${requiredLayer}`,
            '$.instructions.sourceChain',
          ),
        );

  }

  if (blueprint.output?.contract !== blueprint.instructions?.taskLocal?.outputContract) {
    findings.push(
      issue(
        'output_contract_mismatch',
        'output contract must match the task-local instruction contract',
        '$.output.contract',
      ),
    );
  }
  if (blueprint.output?.contract !== blueprint.taskSemantic?.outputClass) {
    findings.push(
      issue(
        'output_class_mismatch',
        'output contract must match the task semantic outputClass',
        '$.output.contract',
      ),
    );
  }
  if (blueprint.output?.validatorAgentId === blueprint.provenance?.authorAgentId) {
    findings.push(
      issue(
        'self_validation',
        'blueprint author must not be the independent validator',
        '$.output.validatorAgentId',
      ),
    );
  }

  const observedDigest = blueprint.integrity?.blueprintDigest;
  const expectedDigest = computedDigest(blueprint);
  if (observedDigest !== expectedDigest) {
    findings.push(
      issue(
        'integrity_digest_mismatch',
        `blueprintDigest must equal ${expectedDigest}`,
        '$.integrity.blueprintDigest',
      ),
    );
  }
  return findings;
}

function checkBlueprint(blueprint) {
  return [...schemaFindings(blueprint), ...semanticFindings(blueprint)].sort((a, b) =>
    `${a.pointer}:${a.id}:${a.reason}`.localeCompare(`${b.pointer}:${b.id}:${b.reason}`),
  );
}

function reportFor(file, blueprint) {
  const findings = checkBlueprint(blueprint);
  return {
    schemaVersion: 'dynamic-agent-blueprint-report/v1',
    status: 'report_only',
    file,
    acceptedAsEvidence: findings.length === 0,
    findings,
  };
}

function main(argv) {
  const args = [...argv];
  const digestOnly = args.includes('--digest-only');
  const pretty = args.includes('--pretty');
  const positional = args.filter(arg => !arg.startsWith('--'));
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_dynamic_agent_blueprint.cjs [--pretty] [--digest-only] <blueprint.json>\n',
    );
    return 2;
  }
  const file = path.resolve(positional[0]);
  const blueprint = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (digestOnly) {
    process.stdout.write(`${computedDigest(blueprint)}\n`);
    return 0;
  }
  const report = reportFor(file, blueprint);
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { checkBlueprint, computedDigest, reportFor };
