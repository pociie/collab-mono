#!/usr/bin/env node

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const projectRoot = resolve('.');
const waiverPath = resolve(projectRoot, 'governance/process/governance-waiver-register.md');
const reportPath = resolve(projectRoot, '.tmp/governance/governance-waiver-report.json');
const markdown = readFileSync(waiverPath, 'utf8');
const failures = [];
const warnings = [];

for (const field of [
  'Rule ID',
  'Owner',
  'Reason',
  'Risk',
  'Expiry',
  'Next Action',
  'Evidence',
  'Approval',
]) {
  if (!markdown.includes(field)) failures.push(`waiver register missing field header: ${field}`);
}

const rows = markdown
  .split(/\r?\n/)
  .filter(line => line.startsWith('|') && !line.includes('---') && !line.includes('Rule ID'))
  .map(line =>
    line
      .split('|')
      .slice(1, -1)
      .map(cell => cell.trim()),
  )
  .filter(cells => cells.some(Boolean));

const now = new Date();
for (const [ruleId, owner, reason, risk, expiry, nextAction, evidence, approval] of rows) {
  if (![ruleId, owner, reason, risk, expiry, nextAction, evidence, approval].every(Boolean)) {
    failures.push(`waiver row for ${ruleId || '<missing rule>'} has empty required fields`);
    continue;
  }
  if (!/^GOV-[A-Z0-9-]+$/.test(ruleId)) failures.push(`${ruleId}: waiver rule id must use GOV-*`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
    failures.push(`${ruleId}: waiver expiry must use YYYY-MM-DD`);
    continue;
  }
  if (new Date(`${expiry}T23:59:59Z`) < now)
    failures.push(`${ruleId}: waiver expired on ${expiry}`);
}

if (rows.length === 0) warnings.push('no active governance waivers');

const report = {
  ok: failures.length === 0,
  activeWaiverCount: rows.length,
  failures,
  warnings,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

if (warnings.length > 0) {
  console.warn('[governance waiver] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0) {
  console.error('[governance waiver] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`[governance waiver] ok (${rows.length} active waivers)`);
}
