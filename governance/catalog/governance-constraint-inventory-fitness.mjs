#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const projectRoot = resolve('.');
const catalogPath = 'governance/catalog/governance-rule-catalog.json';
const inventoryPath = 'docs/plan/project-structure/governance-constraint-inventory.md';
const reportPath = '.tmp/governance/constraint-inventory-report.json';

const failures = [];
const warnings = [];
const catalog = JSON.parse(readFileSync(resolve(projectRoot, catalogPath), 'utf8'));
const rules = Array.isArray(catalog.rules) ? catalog.rules : [];

if (!existsSync(resolve(projectRoot, inventoryPath))) {
  failures.push(`${inventoryPath}: constraint inventory document must exist`);
} else {
  const inventory = readFileSync(resolve(projectRoot, inventoryPath), 'utf8');
  for (const heading of [
    '# Governance Constraint Inventory',
    '## Source Evidence',
    '## Inventory Summary',
    '## Constraint Inventory',
    '## Source Of Truth Decisions',
    '## Remaining Promotion Work',
  ]) {
    if (!inventory.includes(heading)) {
      failures.push(`${inventoryPath}: missing heading ${heading}`);
    }
  }

  const declaredCount = inventory.match(/Catalog rule count:\s*`?(\d+)`?/i)?.[1];
  if (!declaredCount) {
    failures.push(`${inventoryPath}: missing catalog rule count`);
  } else if (Number(declaredCount) !== rules.length) {
    failures.push(
      `${inventoryPath}: catalog rule count ${declaredCount} does not match ${rules.length}`,
    );
  }

  for (const rule of rules) {
    if (!inventory.includes(rule.id)) {
      failures.push(`${inventoryPath}: missing catalog rule id ${rule.id}`);
    }
  }

  for (const source of [
    'node',
    'dependency-cruiser',
    'openssf-scorecard',
    'opa',
    'woodpecker',
  ]) {
    if (!inventory.includes(source)) {
      warnings.push(`${inventoryPath}: source of truth ${source} is not described`);
    }
  }
}

const report = {
  ok: failures.length === 0,
  catalogPath,
  inventoryPath,
  ruleCount: rules.length,
  failures,
  warnings,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(resolve(projectRoot, reportPath)), { recursive: true });
writeFileSync(resolve(projectRoot, reportPath), `${JSON.stringify(report, null, 2)}\n`);

if (warnings.length > 0) {
  console.warn('[governance constraint inventory] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0) {
  console.error('[governance constraint inventory] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`[governance constraint inventory] ok (${rules.length} rules)`);
}
