#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/dynamic-loop-blueprint.schema.json'), 'utf8'),
);
const ALIAS_SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/pattern-alias-resolution.schema.json'), 'utf8'),
);
const ALIASES = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'vocabularies/pattern-alias-resolution.json'), 'utf8'),
);
const KERNELS = JSON.parse(
  fs.readFileSync(
    path.resolve(
      PACKAGE,
      '../../work/workflow-pattern-execution/pattern-kernel-compatibility/policy/workflow-pattern-kernels.json',
    ),
    'utf8',
  ),
);
const TRUSTED_KERNEL_REGISTRY_REF =
  'artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/policy/workflow-pattern-kernels.json';
const INSTRUCTION_LAYERS = [
  'framework_boundary',
  'reusable_loop',
  'agent_composition',
  'knowledge_projection',
  'task_objective',
  'runtime_narrowing',
];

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
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.blueprintDigest;
  const encoded = JSON.stringify(canonicalize(copy));
  return `sha256:${crypto.createHash('sha256').update(encoded).digest('hex')}`;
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

function resolvePatternStack(patternStack, aliases = ALIASES, kernels = KERNELS) {
  const canonical = new Set((kernels.kernels || []).map(item => item.kernelId));
  const aliasMap = new Map((aliases.aliases || []).map(item => [item.legacyAlias, item]));
  return (patternStack || []).map(sourceId => {
    if (canonical.has(sourceId)) {
      return { sourceId, kernelId: sourceId, compositionModifiers: [], resolution: 'canonical' };
    }
    const alias = aliasMap.get(sourceId);
    return alias
      ? {
          sourceId,
          kernelId: alias.kernelId,
          compositionModifiers: alias.compositionModifiers,
          resolution: 'legacy_alias',
        }
      : { sourceId, kernelId: null, compositionModifiers: [], resolution: 'unresolved' };
  });
}

function patternResolutionFindings(
  blueprint,
  aliases = ALIASES,
  kernels = KERNELS,
  schema = SCHEMA,
) {
  const findings = [];
  const validateAliases = new Ajv2020({ allErrors: true, strict: false }).compile(ALIAS_SCHEMA);
  if (!validateAliases(aliases)) {
    findings.push(
      issue(
        'pattern_alias_registry_schema',
        'pattern alias registry must validate',
        '$.patternStack',
      ),
    );
  }
  if (aliases.kernelRegistryRef !== TRUSTED_KERNEL_REGISTRY_REF)
    findings.push(
      issue(
        'untrusted_pattern_alias_kernel_registry_ref',
        'compatibility aliases must resolve only through the pinned canonical kernel registry',
        '$.kernelRegistryRef',
      ),
    );
  const kernelIds = new Set((kernels.kernels || []).map(item => item.kernelId));
  const schemaPatternIds = new Set(schema.properties.patternStack.items.enum || []);
  const registryAliases = new Set((aliases.aliases || []).map(item => item.legacyAlias));
  const allowedPatternIds = new Set([...kernelIds, ...registryAliases]);
  const duplicateAliases = aliases.aliases
    .map(item => item.legacyAlias)
    .filter((id, index, all) => all.indexOf(id) !== index);
  if (duplicateAliases.length) {
    findings.push(issue('duplicate_pattern_alias', duplicateAliases.join(', '), '$.patternStack'));
  }
  const schemaOnlyIds = [...schemaPatternIds].filter(id => !allowedPatternIds.has(id));
  const registryOnlyIds = [...allowedPatternIds].filter(id => !schemaPatternIds.has(id));
  if (schemaOnlyIds.length || registryOnlyIds.length) {
    findings.push(
      issue(
        'pattern_alias_set_mismatch',
        `schemaOnly=[${schemaOnlyIds.join(', ')}] registryOnly=[${registryOnlyIds.join(', ')}]`,
        '$.patternStack',
      ),
    );
  }
  for (const alias of aliases.aliases) {
    if (!kernelIds.has(alias.kernelId)) {
      findings.push(
        issue(
          'pattern_alias_unknown_kernel',
          `${alias.legacyAlias}->${alias.kernelId}`,
          '$.patternStack',
        ),
      );
    }
  }
  const unresolved = resolvePatternStack(blueprint.patternStack, aliases, kernels).filter(
    item => item.resolution === 'unresolved',
  );
  if (unresolved.length) {
    findings.push(
      issue(
        'untranslatable_pattern_stack',
        unresolved.map(item => item.sourceId).join(', '),
        '$.patternStack',
      ),
    );
  }
  return findings;
}

function phaseGraphFindings(phases) {
  const findings = [];
  const ids = phases.map(phase => phase?.id).filter(Boolean);
  const known = new Set(ids);
  if (new Set(ids).size !== ids.length) {
    findings.push(issue('duplicate_phase_id', 'phase ids must be unique', '$.phases'));
    return findings;
  }
  const dependencies = new Map();
  for (const phase of phases) {
    const deps = Array.isArray(phase?.dependsOn) ? phase.dependsOn : [];
    dependencies.set(phase?.id, deps);
    const missing = deps.filter(dep => !known.has(dep));
    if (missing.length) {
      findings.push(
        issue(
          'unknown_phase_dependency',
          `phase ${phase?.id} references unknown dependencies: ${missing.join(', ')}`,
          '$.phases',
        ),
      );
    }
    if (deps.includes(phase?.id)) {
      findings.push(
        issue('phase_self_dependency', `phase ${phase?.id} depends on itself`, '$.phases'),
      );
    }
  }
  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const dep of dependencies.get(id) || []) {
      if (known.has(dep) && visit(dep)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  }
  if (ids.some(visit)) {
    findings.push(
      issue('phase_dependency_cycle', 'phase dependencies must be acyclic', '$.phases'),
    );
  }
  return findings;
}

function semanticFindings(blueprint) {
  const findings = [...patternResolutionFindings(blueprint)];
  const considered = blueprint.reuseResolution?.consideredLoops || [];
  if (considered.some(loop => loop?.disposition === 'covered')) {
    findings.push(
      issue(
        'covered_loop_must_be_reused',
        'dynamic synthesis is invalid when a considered reusable loop is covered',
        '$.reuseResolution.consideredLoops',
      ),
    );
  }

  const phases = Array.isArray(blueprint.phases) ? blueprint.phases : [];
  findings.push(...phaseGraphFindings(phases));
  const maxPhases = Number(blueprint.termination?.maxPhases);
  if (Number.isFinite(maxPhases) && phases.length > maxPhases) {
    findings.push(
      issue(
        'phase_bound_exceeded',
        'phase count exceeds termination.maxPhases',
        '$.termination.maxPhases',
      ),
    );
  }
  const maxTotalAttempts = Number(blueprint.termination?.maxTotalAttempts);
  const phaseAttemptCapacity = phases.reduce(
    (sum, phase) => sum + Number(phase?.maxAttempts || 0),
    0,
  );
  if (
    Number.isFinite(maxTotalAttempts) &&
    (maxTotalAttempts < phases.length || maxTotalAttempts > phaseAttemptCapacity)
  ) {
    findings.push(
      issue(
        'attempt_bound_inconsistent',
        'maxTotalAttempts must be at least the phase count and no greater than summed phase attempt bounds',
        '$.termination.maxTotalAttempts',
      ),
    );
  }

  const composition = blueprint.composition || {};
  const agentCount =
    (composition.reusableAgentRefs || []).length +
    (composition.dynamicAgentBlueprintRefs || []).length;
  if (agentCount === 0) {
    findings.push(
      issue(
        'agent_composition_missing',
        'at least one reusable or dynamic agent must be selected',
        '$.composition',
      ),
    );
  }
  const masqueradingDynamicRefs = (composition.dynamicAgentBlueprintRefs || []).filter(ref =>
    ref.startsWith('artifacts/agents/'),
  );
  if (masqueradingDynamicRefs.length) {
    findings.push(
      issue(
        'dynamic_agent_ref_is_reusable_source',
        `dynamic agent refs cannot point at reusable profile roots: ${masqueradingDynamicRefs.join(', ')}`,
        '$.composition.dynamicAgentBlueprintRefs',
      ),
    );
  }

  const layers = (blueprint.instructions?.sourceChain || []).map(item => item?.layer);
  const indexes = layers.map(layer => INSTRUCTION_LAYERS.indexOf(layer));
  if (
    new Set(layers).size !== layers.length ||
    indexes.some((value, index) => value < 0 || (index > 0 && value <= indexes[index - 1]))
  ) {
    findings.push(
      issue(
        'instruction_source_order',
        'instruction layers must be unique and follow the declared assembly order',
        '$.instructions.sourceChain',
      ),
    );
  }
  if (
    blueprint.taskSemantic?.modelBacked &&
    (blueprint.instructions?.promptEngineeringContractRefs || []).length === 0
  ) {
    findings.push(
      issue(
        'prompt_contract_missing',
        'model-backed dynamic loops require a prompt engineering contract reference',
        '$.instructions.promptEngineeringContractRefs',
      ),
    );
  }
  if (blueprint.validation?.authorAgentId === blueprint.validation?.validatorAgentId) {
    findings.push(
      issue(
        'self_validation',
        'blueprint author must not be the validator',
        '$.validation.validatorAgentId',
      ),
    );
  }
  if (
    blueprint.authority?.integrationAllowed &&
    blueprint.authority?.commitBoundary !== 'integration'
  ) {
    findings.push(
      issue(
        'integration_boundary_inconsistent',
        'integrationAllowed requires an integration commit boundary',
        '$.authority',
      ),
    );
  }
  if (!blueprint.authority?.delegation?.allowed) {
    if (
      Number(blueprint.authority?.delegation?.maxDepth) !== 0 ||
      Number(blueprint.authority?.delegation?.maxChildren) !== 0
    ) {
      findings.push(
        issue(
          'delegation_bound_inconsistent',
          'disabled delegation requires zero depth and children',
          '$.authority.delegation',
        ),
      );
    }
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
  return [...schemaFindings(blueprint), ...semanticFindings(blueprint)].sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
}

function reportFor(file, blueprint) {
  const findings = checkBlueprint(blueprint);
  return {
    schemaVersion: 'dynamic-loop-blueprint-report/v1',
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
      'usage: check_dynamic_loop_blueprint.cjs [--pretty] [--digest-only] <blueprint.json>\n',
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

module.exports = {
  TRUSTED_KERNEL_REGISTRY_REF,
  checkBlueprint,
  computedDigest,
  patternResolutionFindings,
  reportFor,
  resolvePatternStack,
};
