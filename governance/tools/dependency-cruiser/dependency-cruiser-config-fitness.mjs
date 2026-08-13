#!/usr/bin/env node

import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { dependencyCruiserRuleFamilies } from './dependency-cruiser-rule-families.mjs';

const projectRoot = resolve('.');
const require = createRequire(import.meta.url);
const configPath = 'governance/tools/dependency-cruiser/dependency-cruiser.config.cjs';
const catalogPath = 'governance/catalog/governance-rule-catalog.json';
const reportPath = '.tmp/governance/dependency-cruiser/config-fitness-report.json';
const config = require(resolve(projectRoot, configPath));
const catalog = JSON.parse(readFileSync(resolve(projectRoot, catalogPath), 'utf8'));
const failures = [];
const warnings = [];

const configRuleNames = new Set((config.forbidden ?? []).map(rule => rule.name).filter(Boolean));
const mappedRuleNames = new Set(dependencyCruiserRuleFamilies.map(family => family.rule));
const catalogRules = new Map((catalog.rules ?? []).map(rule => [rule.id, rule]));

const productionTestRule = (config.forbidden ?? []).find(
  rule => rule.name === 'production-code-must-not-import-tests',
);
const productionTestPattern = productionTestRule?.to?.path;
if (typeof productionTestPattern !== 'string') {
  failures.push('production-code-must-not-import-tests: to.path must be a string regex');
} else {
  const pattern = new RegExp(productionTestPattern);
  for (const testPath of [
    'apps/example/test/example.ts',
    'apps/example/tests/example.ts',
    'apps/example/fixtures/example.ts',
    'apps/example/example.test.ts',
    'apps/example/example.spec.ts',
  ]) {
    if (!pattern.test(testPath)) {
      failures.push(`production-code-must-not-import-tests: misses ${testPath}`);
    }
  }
  for (const productionPath of [
    'apps/example/adapters/hit-test/dom-hit-test.ts',
    'apps/example/application/latest/result.ts',
  ]) {
    if (pattern.test(productionPath)) {
      failures.push(`production-code-must-not-import-tests: false positive ${productionPath}`);
    }
  }
}

for (const name of configRuleNames) {
  if (!mappedRuleNames.has(name)) {
    failures.push(`${configPath}: dependency-cruiser rule ${name} is not mapped to governance`);
  }
}

for (const name of mappedRuleNames) {
  if (!configRuleNames.has(name)) {
    failures.push(`governance dependency-cruiser family ${name} is not present in ${configPath}`);
  }
}

for (const family of dependencyCruiserRuleFamilies) {
  const rule = catalogRules.get(family.governanceRuleId);
  if (!rule) {
    failures.push(`${family.rule}: catalog rule ${family.governanceRuleId} is missing`);
    continue;
  }
  if (rule.sourceOfTruth !== 'dependency-cruiser') {
    failures.push(
      `${rule.id}: dependency-cruiser family must use dependency-cruiser sourceOfTruth`,
    );
  }
  if (
    rule.toolRuleFamily !== family.rule &&
    rule.toolRuleFamily !== family.constraintFamily &&
    rule.toolRuleFamily !== 'all'
  ) {
    failures.push(
      `${rule.id}: toolRuleFamily ${rule.toolRuleFamily} does not match ${family.rule} or ${family.constraintFamily}`,
    );
  }
  if (!Array.isArray(rule.replacementCandidateFor)) {
    failures.push(`${rule.id}: replacementCandidateFor must be an array`);
  }
}

for (const rule of catalog.rules ?? []) {
  if (rule.sourceOfTruth !== 'dependency-cruiser') continue;
  if (rule.toolRuleFamily === 'all') continue;
  const covered = dependencyCruiserRuleFamilies.some(
    family =>
      family.rule === rule.toolRuleFamily || family.constraintFamily === rule.toolRuleFamily,
  );
  if (!covered) {
    warnings.push(`${rule.id}: catalog dependency-cruiser family has no direct config mapping`);
  }
}

const report = {
  ok: failures.length === 0,
  configPath,
  catalogPath,
  ruleFamilyPath: 'governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs',
  configRuleNames: [...configRuleNames].sort(),
  mappedRuleNames: [...mappedRuleNames].sort(),
  governanceRuleIds: [
    ...new Set(dependencyCruiserRuleFamilies.map(family => family.governanceRuleId)),
  ].sort(),
  failures,
  warnings,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(resolve(projectRoot, reportPath)), { recursive: true });
writeFileSync(resolve(projectRoot, reportPath), `${JSON.stringify(report, null, 2)}\n`);

if (warnings.length > 0) {
  console.warn('[dependency-cruiser config fitness] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0) {
  console.error('[dependency-cruiser config fitness] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`[dependency-cruiser config fitness] ok (${configRuleNames.size} rules)`);
}
