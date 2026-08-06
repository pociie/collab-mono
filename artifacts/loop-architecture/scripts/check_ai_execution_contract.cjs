#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const ARCHITECTURE_ROOT = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(ARCHITECTURE_ROOT, '..', '..');

const CATALOG_PATHS = {
  modes: path.join(ARCHITECTURE_ROOT, 'package', 'ai-execution-mode-catalog.json'),
  capabilities: path.join(ARCHITECTURE_ROOT, 'package', 'runtime-capability-catalog.json'),
  evidence: path.join(ARCHITECTURE_ROOT, 'package', 'runtime-evidence-policy-catalog.json'),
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
  const { modes, capabilities, evidence, patterns } = catalogs;

  for (const [name, catalog] of Object.entries({ modes, capabilities, evidence })) {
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

  addDuplicateIssues(issues, modeIds, 'mode id');
  addDuplicateIssues(issues, modes.workPurposes ?? [], 'work purpose');
  addDuplicateIssues(issues, capabilityIds, 'capability id');
  addDuplicateIssues(issues, evidenceKinds, 'evidence kind');
  addDuplicateIssues(issues, tierIds, 'evidence tier');

  const knownModes = new Set(modeIds);
  const knownCapabilities = new Set(capabilityIds);
  const knownEvidenceKinds = new Set(evidenceKinds);
  const knownTiers = new Set(tierIds);
  const knownDurabilities = new Set(evidence.durabilities ?? []);

  if (modes.authorityEffect !== 'none') {
    issues.push('mode catalog authorityEffect must be none');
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
        `${result.summary.capabilities} capabilities, ${result.summary.evidenceTiers} evidence tiers).\n`,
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
