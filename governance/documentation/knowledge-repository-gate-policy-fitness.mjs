#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const policyPath = resolve(
  projectRoot,
  'artifacts/agent-loop/execution-preparation/context-resolution/policy/knowledge-repository-gate.policy.json',
);

export function inspectGatePolicy(policy) {
  const findings = [];
  if (policy.schemaVersion !== 'knowledge-repository-gate-policy/v1') {
    findings.push('unknown schemaVersion');
  }
  if (policy.authorityEffect !== 'none') findings.push('authorityEffect must be none');
  const ids = new Set();
  for (const [index, rule] of (policy.rules ?? []).entries()) {
    if (!rule.ruleId || ids.has(rule.ruleId))
      findings.push(`rules[${index}] missing or duplicate ruleId`);
    ids.add(rule.ruleId);
    for (const field of [
      'ruleClass',
      'scope',
      'strength',
      'owner',
      'evidence',
      'falsePositivePolicy',
      'rollback',
      'waiverPolicy',
    ]) {
      if (!rule[field]) findings.push(`${rule.ruleId ?? index}: missing ${field}`);
    }
    if (rule.ruleClass === 'semantic' && !['proposed', 'report_only'].includes(rule.strength)) {
      findings.push(`${rule.ruleId}: semantic rule cannot be promoted without separate evidence`);
    }
    if (rule.strength === 'hard_gate') {
      findings.push(`${rule.ruleId}: hard gate activation is outside this policy revision`);
    }
  }
  if (policy.hardGatePromotion?.selected !== false) {
    findings.push('hardGatePromotion.selected must remain false');
  }
  if ((policy.hardGatePromotion?.requires ?? []).length < 7) {
    findings.push('hard gate promotion criteria are incomplete');
  }
  return findings;
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const policy = JSON.parse(readFileSync(policyPath, 'utf8'));
  const findings = inspectGatePolicy(policy);
  console.log(
    JSON.stringify(
      {
        schemaVersion: 'knowledge-repository-gate-policy-report/v1',
        status: 'report_only',
        acceptedAsEvidence: findings.length === 0,
        authorityEffect: 'none',
        findings,
      },
      null,
      2,
    ),
  );
  process.exitCode = findings.length ? 1 : 0;
}
