#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const required = {
  'docs/operations/github-issue-operations.md': [
    '# GitHub Issue Planning And Handoff',
    '## Classification Axes',
    '## Required Handoff Block',
    '## Planning And Reclassification Loop',
    '## Harness Hook Binding',
    '## Execution Environment Selection',
    '## Standardization Transition',
    '| `Feature`',
    '| `Task`',
    '| `Docs`',
    '| `Bug`',
    '### Fields',
    '`Contribution State`',
    '`Promotion Boundary`',
    'github-work-item-hook-set.json',
    'harness-hook-receipt/v1',
    '### Shadow pilot operation',
    'github-shadow-pilot-record/v1',
  ],
  'docs/reference/README.md': [
    '# Project Reference Wiki',
    '## Cross-Session And Cross-Worktree Operation',
    'context-resolution/knowledge-context',
  ],
  'docs/reference/index.md': [
    '# Project Knowledge Index',
    '## Retrieval Rules',
    'knowledge:operation:github-work-item-standardization',
    'knowledge:operation:harness-pre-post-hook-management',
  ],
  'docs/reference/operations/github-work-item-standardization.md': [
    '# GitHub Work-Item Standardization',
    '## Target Metadata Model',
    '### Issue migration inventory',
    '## Observed Cross-System Drift And Failure Patterns',
    '## Execution And Reconciliation Flow',
    '## Non-Authority Boundary',
    'Project #1',
    'shadow pilot #77',
    'harness-pre-post-hook-management.md',
  ],
  'docs/reference/operations/harness-pre-post-hook-management.md': [
    '# Harness PreHook/PostHook Management',
    'knowledge:operation:harness-pre-post-hook-management',
    '## Projection Binding',
    '## Execution-context Boundary',
    'provider runtime adapter',
    'harness-hook-receipt/v1',
  ],
  'docs/report/github-work-item-standardization-harness-hooks.md': [
    '# GitHub Work-Item Standardization Harness-Hook Report',
    '## Source Research',
    '## Architecture Decision',
    '## GitHub Planning Binding Set',
    '## Risks And Remaining Work',
  ],
  'docs/report/github-work-item-shadow-pilot-pre-entry.md': [
    '# GitHub Work-Item Shadow Pilot Pre-Entry Report',
    '## Observed Entry State',
    '## Delivered Pilot Machinery',
    'pilotExecutable: false',
    'pilotComplete: false',
    '## Remaining Execution',
  ],
  'docs/plan/github-work-item-standardization/github-work-item-standardization-roadmap.md': [
    '# GitHub Work-Item Standardization Roadmap',
    '## Phase Ordering',
    '## Selection Boundary',
  ],
  'docs/plan/github-work-item-standardization/phases/10-baseline-and-contract.md': [
    'Phase ID: `github-standardization-baseline-contract`',
    'Plan status: `completed`',
  ],
  'docs/plan/github-work-item-standardization/phases/20-provider-metadata-foundation.md': [
    'Phase ID: `github-standardization-provider-foundation`',
    'Plan status: `completed`',
    '`read:project`',
  ],
  'docs/plan/github-work-item-standardization/phases/30-repository-enforcement-and-migration.md': [
    'Phase ID: `github-standardization-repository-migration`',
    'Plan status: `selected`',
    'Phase revision: `3`',
  ],
  'docs/plan/github-work-item-standardization/phases/40-shadow-pilot-and-promotion.md': [
    'Phase ID: `github-standardization-shadow-pilot`',
    'Plan status: `planned`',
    'Phase revision: `3`',
    '`github-shadow-pilot-record/v1`',
  ],
  'docs/reference/templates/knowledge-page.md': [
    '## Knowledge Identity',
    '## Knowledge Claims',
    '## Invalidation And Refresh',
  ],
  'docs/reference/work-items/issue-63-engineering-operating-model.md': [
    '# Issue 63 Engineering Operating Model Reference',
    '## Knowledge Claims',
    '## Non-Authority Boundary',
  ],
  'docs/reference/work-items/open-issue-triage-2026-08-11.md': [
    '# Open Issue Triage Snapshot',
    '| #63',
    '| #51',
    'in-review',
    'ready',
    '## Knowledge Claims',
  ],
  '.github/ISSUE_TEMPLATE/config.yml': ['blank_issues_enabled: false'],
  '.github/ISSUE_TEMPLATE/feature.yml': [
    'type: Feature',
    "labels: ['Feature']",
    '<!-- collab-handoff:start -->',
    '<!-- collab-handoff:end -->',
    'id: outcome',
    'id: next-action',
    'id: execution-brief',
    'id: environment',
    'id: validation',
    'id: completion',
  ],
  '.github/ISSUE_TEMPLATE/task.yml': [
    'type: Task',
    "labels: ['Task']",
    '<!-- collab-handoff:start -->',
    '<!-- collab-handoff:end -->',
    'id: outcome',
    'id: next-action',
    'id: execution-brief',
    'id: environment',
    'id: validation',
    'id: completion',
  ],
  '.github/ISSUE_TEMPLATE/docs.yml': [
    'type: Docs',
    "labels: ['Docs']",
    '<!-- collab-handoff:start -->',
    '<!-- collab-handoff:end -->',
    'id: outcome',
    'id: next-action',
    'id: execution-brief',
    'id: environment',
    'id: validation',
    'id: completion',
  ],
  '.github/ISSUE_TEMPLATE/bug.yml': [
    'type: Bug',
    "labels: ['Bug']",
    '<!-- collab-handoff:start -->',
    '<!-- collab-handoff:end -->',
    'id: outcome',
    'id: observation',
    'id: next-action',
    'id: execution-brief',
    'id: environment',
    'id: validation',
    'id: completion',
  ],
  '.github/pull_request_template.md': [
    '## Work-Item Contract',
    'Category label: `Feature | Task | Docs | Bug`',
    '## Git And Contribution',
    '## Effect Boundary',
    '## Settlement And Post-Merge',
  ],
  'artifacts/agent-loop/work/github-issue-planning/loop.yaml': [
    'id: github-issue-planning',
    'version: 5',
    'status: report_only',
    'skill: artifacts/agent-loop/work/github-issue-planning/skill/github-issue-planning-loop-operation/SKILL.md',
    'id: snapshot-and-reconcile',
    'id: discover-and-compose-knowledge',
    'id: publish-and-reconcile',
    'category-type-and-field-projection',
    'labels_express_exactly_one_work_category',
    'structured_planning_axes_use_typed_fields',
    'harnessHookContract:',
    'providerHookAdapter: not_selected',
    'shadowPilotProtocol:',
    'shadowPilotSchema:',
    'valid_pre_entry_evidence_does_not_make_the_pilot_executable',
  ],
  'artifacts/agent-loop/work/github-issue-planning/github-issue-planning-governance-structure.md':
    [
      '# GitHub Issue Planning Governance Structure',
      '## Knowledge And Issue Boundary',
      '## Reclassification Rules',
      '## PreHook And PostHook Operation',
      '## Shadow Pilot Boundary',
    ],
  'artifacts/agent-loop/work/github-issue-planning/skill/github-issue-planning-loop-operation/SKILL.md':
    [
      'name: github-issue-planning-loop-operation',
      'category label, Type, Project Field',
      '## Procedure',
      '## Guardrails',
      'github-work-item-hook-set.json',
      'github-shadow-pilot-record/v1',
    ],
  'artifacts/agent-loop/work/github-issue-planning/skill/github-issue-planning-loop-operation/references/issue-planning-protocol.md':
    [
      '# Issue Planning Protocol',
      '## Compose The Handoff',
      'Apply exactly one category label',
      '## Publish And Verify',
      '## Resolve Lifecycle Hooks',
      '## Shadow Pilot Route',
    ],
  'artifacts/agent-loop/work/github-issue-planning/references/github-shadow-pilot-protocol.md':
    [
      '# GitHub Work-Item Shadow Pilot Protocol',
      '## Step 0: Pre-Entry Reconciliation',
      '## Step 6: Failure Scenarios',
      '## Step 8: Phase Acceptance And Disposition',
      'pilotExecutable: false',
    ],
  'artifacts/agent-loop/work/github-issue-planning/schemas/github-shadow-pilot-record.schema.json':
    [
      '"const": "github-shadow-pilot-record/v1"',
      '"providerAdapterState"',
      '"expectedHookSequence"',
      '"failureScenarios"',
      '"stateAxes"',
    ],
  'artifacts/agent-loop/work/github-issue-planning/examples/github-shadow-pilot-pre-entry.example.json':
    [
      '"schemaVersion": "github-shadow-pilot-record/v1"',
      '"status": "pre_entry"',
      '"providerAdapterState": "inactive"',
      '"selection": "not_selected"',
      '"disposition": "pending"',
    ],
  'artifacts/agent-loop/work/github-issue-planning/scripts/check_shadow_pilot_record.py': [
    'SCHEMA_VERSION = "github-shadow-pilot-record/v1"',
    'EXPECTED_HOOK_SEQUENCE',
    'pilotExecutable',
    'pilotComplete',
    'post_effect_authority_claim',
  ],
  'artifacts/agent-loop/work/github-issue-planning/scripts/test_check_shadow_pilot_record.py':
    [
      'class ShadowPilotRecordTest',
      'test_accepts_truthful_pre_entry_record',
      'test_accepts_complete_terminal_record',
      'test_rejects_provider_adapter_activation',
    ],
  'artifacts/agent-loop/work/github-issue-planning/hooks/github-work-item-hook-set.json': [
    '"schemaVersion": "harness-hook-set/v1"',
    '"status": "report_only"',
    '"id": "pre-provider-reconciliation"',
    '"id": "post-provider-reconciliation"',
    '"receiptType": "harness-hook-receipt/v1"',
  ],
  'artifacts/loop-architecture/components/harness-engineering/references/harness-pre-post-hook-contract.md':
    [
      '# Harness PreHook And PostHook Contract',
      '## Ubiquitous Language',
      '## Decision And Failure Semantics',
      '## Authority And Promotion',
    ],
  'artifacts/agent-loop/work/github-issue-planning/templates/bounded-work-item.md': [
    '<!-- collab-handoff:start -->',
    'category label: `Feature` | `Task` | `Docs` | `Bug`',
    '## Fields',
    '## Sanitized execution brief',
    '## Work environment',
    '<!-- collab-handoff:end -->',
  ],
  'docs/operations/agent-workflow.md': [
    'github-issue-planning/github-issue-planning-governance-structure.md',
    'knowledge-context/contract.md',
    '## Lifecycle Hook Gate',
    'github-work-item-hook-set.json',
  ],
  'artifacts/knowledge/governance/knowledge-governance.md': [
    '# Knowledge Governance',
    '## Find And Compose Protocol',
    '## Add, Update, Supersede, And Archive Protocol',
    '## Cross-Session And Cross-Worktree Rules',
  ],
  'artifacts/agent-loop/work/github-issue-planning/github-work-item-governance.md': [
    '# GitHub Work Item Governance',
    'category and Type binding',
    'typed Project Fields own structured planning metadata',
  ],
  'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md': [
    '# Knowledge Context Contract',
    'knowledge-context/v1',
    'knowledge-change-set/v1',
  ],
  'artifacts/agent-loop/execution-preparation/context-resolution/governance.md': [
    '# Context Resolution Governance',
  ],
  'artifacts/agent-loop/document/documentation-surface/shared-document-publication-governance.md': [
    '# Shared Document Publication Governance',
  ],
  'AGENTS.md': ['artifacts/agent-loop/work/github-issue-planning/'],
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

const categoryForms = new Map([
  ['Feature', 'feature.yml'],
  ['Task', 'task.yml'],
  ['Docs', 'docs.yml'],
  ['Bug', 'bug.yml'],
]);
const legacyForm = resolve(projectRoot, '.github/ISSUE_TEMPLATE/planned-work.yml');
if (existsSync(legacyForm))
  failures.push('planned-work.yml: legacy mixed-category form must be removed');

for (const [category, filename] of categoryForms) {
  const form = readFileSync(resolve(projectRoot, '.github/ISSUE_TEMPLATE', filename), 'utf8');
  if (
    form.indexOf('<!-- collab-handoff:start -->') >= form.indexOf('<!-- collab-handoff:end -->')
  ) {
    failures.push(`${filename}: handoff markers are reversed`);
  }
  const labelLines = form.match(/^labels:\s*.+$/gm) ?? [];
  if (labelLines.length !== 1 || labelLines[0] !== `labels: ['${category}']`) {
    failures.push(`${filename}: must declare exactly the ${category} category label`);
  }
  if (/^(?:\s*-\s*)?(?:status|priority|work-item|lane):/m.test(form)) {
    failures.push(
      `${filename}: structured planning axes must use Fields, not labels or body values`,
    );
  }
}

const docsForm = readFileSync(resolve(projectRoot, '.github/ISSUE_TEMPLATE/docs.yml'), 'utf8');
if (!/^type:\s*Docs$/m.test(docsForm)) {
  failures.push('docs.yml: must declare the provisioned native Docs Issue Type');
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`[github issue operations] ${failure}`);
  process.exitCode = 1;
} else {
  console.log('[github issue operations] ok');
}
