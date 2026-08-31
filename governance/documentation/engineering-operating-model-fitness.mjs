#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const required = {
  'docs/architecture/engineering-operating-model.md': [
    '# Engineering Operating Model',
    '## EOM-vision',
    "### Relationship to DDD's Domain Vision Statement",
    '## EOM-tier-rule',
    '## EOM-current-focus',
    '## EOM-capabilities',
    '## EOM-lifecycle-hook-model',
    '## EOM-quality-crosswalk',
    '## EOM-combinations-and-conflicts',
    '## EOM-decision-protocol',
    '## EOM-lenses-and-checks',
    '## EOM-utility-tree',
    '## EOM-evidence-route',
    '## Promotion boundary',
    '## Stop conditions',
    '## EOM-references',
    'Discover and frame',
    'Recover and learn',
    'Harness PreHook/PostHook Contract',
    'Tier 0',
    'Tier 3',
    'Beneficial combinations',
    'Tradeoffs',
    'stakeholder decision pending',
    'Domain-Driven Design Reference',
    '2026-08-11',
  ],
  'artifacts/agents/engineering/references/architecture-characteristics.md': [
    'engineering-operating-model.md#eom-tier-rule',
  ],
  'artifacts/agents/engineering/references/architecture-decision-guidelines.md': [
    'engineering-operating-model.md#eom-decision-protocol',
  ],
  'docs/operations/agent-workflow.md': ['engineering-operating-model.md#eom-decision-protocol'],
  'artifacts/loop-architecture/README.md': [
    '## Engineering Decision-Support Boundary',
    'docs/architecture/engineering-operating-model.md',
  ],
  'AGENTS.md': ['docs/architecture/engineering-operating-model.md'],
};
const links = [
  '../../artifacts/knowledge/governance/ubiquitous-language-governance.md',
  '../../artifacts/agent-loop/observation/execution-supervision/operational-observability/operational-observability-governance.md',
  '../../artifacts/agent-loop/work/github-issue-planning/github-work-item-governance.md',
  '../../artifacts/agent-loop/work/shared-worktree-coordination/worktree-lifecycle-governance.md',
  '../../artifacts/agent-loop/work/semantic-contribution-reconciliation/semantic-contribution-integration-governance.md',
  '../../artifacts/agent-loop/work/shared-worktree-coordination/source-control-governance.md',
  '../../artifacts/agent-loop/work/shared-worktree-coordination/branch-operation-governance.md',
  '../../artifacts/agent-loop/work/shared-worktree-coordination/contract.md',
];
const failures = [];

for (const [path, markers] of Object.entries(required)) {
  const absolute = resolve(root, path);
  if (!existsSync(absolute)) {
    failures.push(`${path}: missing`);
    continue;
  }
  const text = readFileSync(absolute, 'utf8');
  for (const marker of markers)
    if (!text.includes(marker)) failures.push(`${path}: missing marker ${marker}`);
}
const modelPath = resolve(root, 'docs/architecture/engineering-operating-model.md');
if (existsSync(modelPath)) {
  const model = readFileSync(modelPath, 'utf8');
  for (const link of links) {
    if (!model.includes(link))
      failures.push(`engineering model: missing required relative link ${link}`);
    else if (!existsSync(resolve(root, 'docs/architecture', link))) {
      failures.push(`engineering model: unresolved required relative link ${link}`);
    }
  }
}
if (failures.length) {
  for (const failure of failures) console.error(`[engineering operating model] ${failure}`);
  process.exitCode = 1;
} else console.log('[engineering operating model] ok');
