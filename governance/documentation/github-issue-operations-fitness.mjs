#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const required = {
  'docs/operations/github-issue-operations.md': [
    '# GitHub Issue Planning And Handoff',
    '## Classification Axes',
    '## Required Handoff Block',
    '## Planning And Reclassification Loop',
    '## Execution Environment Selection',
    'status:needs-reconciliation',
    'work-item:delivery',
    'lane:work-history',
  ],
  'docs/reference/README.md': [
    '# Reference Material',
    'They do not own executable scope',
    '## Minimum Header',
  ],
  'docs/reference/work-items/issue-63-engineering-operating-model.md': [
    '# Issue 63 Engineering Operating Model Reference',
    '## Non-Authority And Refresh Boundary',
  ],
  'docs/reference/work-items/open-issue-triage-2026-08-11.md': [
    '# Open Issue Triage Snapshot',
    '| #63',
    '| #51',
    'in-review',
    'ready',
    '## Evidence Limitation',
  ],
  '.github/ISSUE_TEMPLATE/config.yml': ['blank_issues_enabled: false'],
  '.github/ISSUE_TEMPLATE/planned-work.yml': [
    'type: Task',
    "labels: ['status:needs-refinement']",
    '<!-- collab-handoff:start -->',
    '<!-- collab-handoff:end -->',
    'id: outcome',
    'id: next-action',
    'id: execution-brief',
    'id: environment',
    'id: validation',
    'id: completion',
  ],
  'artifacts/agent-loop/operation/github-issue-planning/loop.yaml': [
    'id: github-issue-planning',
    'status: report_only',
    'skill: artifacts/agent-loop/operation/github-issue-planning/skill/github-issue-planning-loop-operation/SKILL.md',
    'id: snapshot-and-reconcile',
    'id: publish-and-reconcile',
  ],
  'artifacts/agent-loop/operation/github-issue-planning/github-issue-planning-governance-structure.md':
    [
      '# GitHub Issue Planning Governance Structure',
      '## Reference And Issue Boundary',
      '## Reclassification Rules',
    ],
  'artifacts/agent-loop/operation/github-issue-planning/skill/github-issue-planning-loop-operation/SKILL.md':
    ['name: github-issue-planning-loop-operation', '## Procedure', '## Guardrails'],
  'artifacts/agent-loop/operation/github-issue-planning/skill/github-issue-planning-loop-operation/references/issue-planning-protocol.md':
    ['# Issue Planning Protocol', '## Compose The Handoff', '## Publish And Verify'],
  'artifacts/loop-architecture/package/github-work-item-contract/templates/bounded-work-item.md': [
    '<!-- collab-handoff:start -->',
    '## Sanitized execution brief',
    '## Work environment',
    '<!-- collab-handoff:end -->',
  ],
  'docs/operations/agent-workflow.md': [
    'github-issue-planning/github-issue-planning-governance-structure.md',
  ],
  'AGENTS.md': ['artifacts/agent-loop/operation/github-issue-planning/'],
};

const failures = [];
for (const [relativePath, snippets] of Object.entries(required)) {
  let content;
  try {
    content = readFileSync(resolve(projectRoot, relativePath), 'utf8');
  } catch {
    failures.push(`${relativePath}: missing`);
    continue;
  }
  for (const snippet of snippets) {
    if (!content.includes(snippet)) failures.push(`${relativePath}: missing ${snippet}`);
  }
}

const form = readFileSync(resolve(projectRoot, '.github/ISSUE_TEMPLATE/planned-work.yml'), 'utf8');
if (form.indexOf('<!-- collab-handoff:start -->') >= form.indexOf('<!-- collab-handoff:end -->')) {
  failures.push('planned-work.yml: handoff markers are reversed');
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`[github issue operations] ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[github issue operations] ok');
}
