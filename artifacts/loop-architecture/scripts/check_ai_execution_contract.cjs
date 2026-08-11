#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const ARCHITECTURE_ROOT = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(ARCHITECTURE_ROOT, '..', '..');

const CATALOG_PATHS = {
  modes: path.join(ARCHITECTURE_ROOT, 'package', 'ai-execution-mode-catalog.json'),
  capabilities: path.join(ARCHITECTURE_ROOT, 'package', 'runtime-capability-catalog.json'),
  evidence: path.join(ARCHITECTURE_ROOT, 'package', 'runtime-evidence-policy-catalog.json'),
  modelPolicy: path.join(ARCHITECTURE_ROOT, 'package', 'model-execution-policy-catalog.json'),
  openaiModels: path.join(ARCHITECTURE_ROOT, 'package', 'openai-gpt-5-6-provider-catalog.json'),
  patterns: path.join(
    ARCHITECTURE_ROOT,
    'package',
    'harness-phase-contract',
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

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadCatalogs() {
  return Object.fromEntries(
    Object.entries(CATALOG_PATHS).map(([name, filePath]) => [name, readJson(filePath)]),
  );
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

function validateCatalogs(catalogs) {
  const issues = [];
  const { modes, capabilities, evidence, modelPolicy, openaiModels, patterns } = catalogs;

  for (const [name, catalog] of Object.entries({
    modes,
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
  const capabilityIds = (capabilities.capabilities ?? []).map(capability => capability.id);
  const evidenceKinds = evidence.evidenceKinds ?? [];
  const tierIds = (evidence.tiers ?? []).map(tier => tier.id);
  const patternIds = new Set((patterns.patterns ?? []).map(pattern => pattern.id));
  const qualityClassIds = (modelPolicy.qualityClasses ?? []).map(entry => entry.id);
  const modelIds = (openaiModels.models ?? []).map(model => model.id);

  addDuplicateIssues(issues, modeIds, 'mode id');
  addDuplicateIssues(issues, modes.workPurposes ?? [], 'work purpose');
  addDuplicateIssues(issues, capabilityIds, 'capability id');
  addDuplicateIssues(issues, evidenceKinds, 'evidence kind');
  addDuplicateIssues(issues, tierIds, 'evidence tier');
  addDuplicateIssues(issues, qualityClassIds, 'model quality class');
  addDuplicateIssues(issues, modelIds, 'provider model id');

  const knownModes = new Set(modeIds);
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
