#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { ciPipeline, taskById, taskCommand } from '../../config/cicd/pipeline/definition.mjs';

const projectRoot = resolve('.');
const outputPath = '.tmp/governance/governance-completion-report.json';
const markdownPath = '.tmp/governance/governance-completion-report.md';

const catalog = readJson('governance/catalog/governance-rule-catalog.json');
const inventory = readJsonIfPresent('.tmp/governance/constraint-inventory-report.json');
const toolInstallation = readJsonIfPresent('.tmp/governance/tool-installation-report.json');
const dependencyCruiser = readJsonIfPresent('.tmp/governance/dependency-cruiser/report.json');
const dependencyCruiserConfig = readJsonIfPresent(
  '.tmp/governance/dependency-cruiser/config-fitness-report.json',
);
const dependencyCruiserLayerParity = readJsonIfPresent(
  '.tmp/governance/dependency-cruiser/layer-parity-report.json',
);
const opa = readJsonIfPresent('.tmp/governance/opa/governance-policy-report.json');
const openSsf = readJsonIfPresent('.tmp/governance/openssf-scorecard/scorecard.json');
const githubPreflight = readJsonIfPresent(
  '.tmp/ci-woodpecker/github-scorecard-token-preflight.json',
);
const workflowText = readTextIfPresent('.woodpecker/ci-governance-policy.yml') ?? '';
const governancePolicyRunnerCommand = 'node config/cicd/scripts/pipeline/run-task.mjs governance';
const usesGovernancePolicyRunner = workflowText.includes(governancePolicyRunnerCommand);
const governanceTask = taskById('governance');
const promotionRequiresLiveOpenSsf =
  governanceTask !== null &&
  taskCommand(governanceTask, ciPipeline.profiles.promotion).includes('--require-live-openssf');
const governancePlanText =
  readTextIfPresent('docs/plan/project-structure/governance-constraint-tooling-plan.md') ?? '';
const lightStrictExecutionNoteText =
  readTextIfPresent('docs/plan/project-structure/governance-light-strict-execution-note.md') ?? '';

const criteria = [
  criterion(
    'source-of-truth-selected',
    'Every major governance constraint has a selected source of truth.',
    [allRulesHave('sourceOfTruth'), inventory?.ok === true],
    {
      catalogRuleCount: catalog.rules?.length ?? 0,
      inventoryOk: inventory?.ok ?? null,
    },
  ),
  criterion(
    'inventory-aligned',
    'The constraint inventory stays aligned with the governance catalog.',
    [inventory?.ok === true, inventory?.ruleCount === (catalog.rules?.length ?? 0)],
    {
      inventoryRuleCount: inventory?.ruleCount ?? null,
      catalogRuleCount: catalog.rules?.length ?? 0,
    },
  ),
  criterion(
    'governance-local-toolchain',
    'Governance-local OpenSSF Scorecard and OPA tool bins are used locally and by Woodpecker.',
    [
      toolInstallation?.ok === true,
      toolInstallation?.toolRoot === 'governance/toolchain',
      toolInstallationIncludes('scorecard', 'governance/toolchain/openssf-scorecard/bin/scorecard'),
      toolInstallationIncludes('opa', 'governance/toolchain/opa/bin/opa'),
      usesGovernancePolicyRunner ||
        workflowText.includes('governance/toolchain/openssf-scorecard/bin'),
      usesGovernancePolicyRunner || workflowText.includes('governance/toolchain/opa/bin'),
    ],
    {
      toolRoot: toolInstallation?.toolRoot ?? null,
      workflowUsesGovernanceToolchainPath:
        usesGovernancePolicyRunner ||
        (workflowText.includes('governance/toolchain/openssf-scorecard/bin') &&
          workflowText.includes('governance/toolchain/opa/bin')),
      usesGovernancePolicyRunner,
    },
  ),
  criterion(
    'dependency-cruiser-classified',
    'Dependency-cruiser import graph rules are classified against current Node fitness coverage.',
    [
      dependencyCruiserConfig?.ok === true,
      dependencyCruiserConfig?.configRuleNames?.length ===
        dependencyCruiserConfig?.mappedRuleNames?.length,
      dependencyCruiser?.newViolationCount === 0,
      dependencyCruiserLayerParity?.ok === true,
      dependencyCruiserLayerParity?.status === 'parity-clean',
      fileIncludes(
        'docs/plan/project-structure/dependency-cruiser-governance-review-plan.md',
        'GOV-DEPGRAPH-CYCLE-001',
      ),
    ],
    {
      configRuleCount: dependencyCruiserConfig?.configRuleNames?.length ?? null,
      mappedRuleCount: dependencyCruiserConfig?.mappedRuleNames?.length ?? null,
      newViolationCount: dependencyCruiser?.newViolationCount ?? null,
      layerParityStatus: dependencyCruiserLayerParity?.status ?? null,
    },
  ),
  criterion(
    'pre-route-workflow-evidence',
    'Light strict expansion has report-only pre-route workflow evidence.',
    [
      governancePlanText.includes(
        'docs/plan/project-structure/governance-light-strict-execution-note.md',
      ),
      lightStrictExecutionNoteText.includes('## Workflow Architecture'),
      lightStrictExecutionNoteText.includes('dependency-cruiser strict expansion'),
      lightStrictExecutionNoteText.includes('OpenSSF+OPA promotion boundary'),
      lightStrictExecutionNoteText.includes('## Fan-in Summary'),
      lightStrictExecutionNoteText.includes('## Validation Evidence'),
      lightStrictExecutionNoteText.includes('## Stop Conditions'),
    ],
    {
      planReferencesExecutionNote: governancePlanText.includes(
        'docs/plan/project-structure/governance-light-strict-execution-note.md',
      ),
      executionNotePath: 'docs/plan/project-structure/governance-light-strict-execution-note.md',
      executionNotePresent: Boolean(lightStrictExecutionNoteText),
      hasWorkflowArchitecture: lightStrictExecutionNoteText.includes('## Workflow Architecture'),
      hasFanInSummary: lightStrictExecutionNoteText.includes('## Fan-in Summary'),
      hasValidationEvidence: lightStrictExecutionNoteText.includes('## Validation Evidence'),
      hasStopConditions: lightStrictExecutionNoteText.includes('## Stop Conditions'),
    },
  ),
  criterion(
    'opa-policy-inputs',
    'OPA evaluates OpenSSF, catalog, waiver, dependency graph, and CI/CD policy inputs.',
    [
      opa?.ok === true,
      opa?.status === 'opa-evaluated',
      opa?.policyDecision?.allowGovernanceConstraints === true,
      opa?.policyDecision?.cicdAllow === true,
      opa?.policyDecision?.dependencyCruiserAllow === true,
      opa?.policyDecision?.dependencyCruiserConfigAllow === true,
      typeof opa?.policyDecision?.openssfAllow === 'boolean',
      opa?.policyDecision?.catalogViolationCount === 0,
      opa?.policyDecision?.expiredWaiverCount === 0,
    ],
    {
      status: opa?.status ?? null,
      policyDecision: opa?.policyDecision ?? null,
    },
  ),
  criterion(
    'woodpecker-governance-policy-workflow',
    'Woodpecker governance policy workflow runs OpenSSF, OPA, and policy tooling validation.',
    [
      promotionRequiresLiveOpenSsf,
      workflowText.includes("GOVERNANCE_REQUIRE_POLICY_CLI: '1'"),
      workflowText.includes("GOVERNANCE_OPENSSF_RUN_CONTEXT: 'woodpecker'"),
      workflowText.includes('from_secret: github_token'),
      usesGovernancePolicyRunner,
    ],
    {
      workflowPath: '.woodpecker/ci-governance-policy.yml',
      workflowPresent: Boolean(workflowText),
      promotionRequiresLiveOpenSsf,
      hasPolicyCliEnv: workflowText.includes("GOVERNANCE_REQUIRE_POLICY_CLI: '1'"),
      hasWoodpeckerRunContext: workflowText.includes(
        "GOVERNANCE_OPENSSF_RUN_CONTEXT: 'woodpecker'",
      ),
      hasGithubTokenSecret: workflowText.includes('from_secret: github_token'),
      usesGovernancePolicyRunner,
      governancePolicyRunnerCommand,
      runsOpenSsf: usesGovernancePolicyRunner,
      runsOpa: usesGovernancePolicyRunner,
      validatesPolicyTooling: usesGovernancePolicyRunner,
      latestOpenSsfStatus: openSsf?.status ?? null,
      latestOpenSsfRunContext: openSsf?.normalizedPolicyInput?.runContext ?? null,
      latestPreflightSourceMode: githubPreflight?.sourceMode ?? null,
      latestOpaOpenSsfAllow: opa?.policyDecision?.openssfAllow ?? null,
    },
  ),
  criterion(
    'catalog-metadata-complete',
    'Catalog metadata explains value, risk, cost, tool, failure handling, and promotion state.',
    [everyRuleHasIntentMetadata(), externalToolRulesHavePromotionReview()],
    {
      ruleCount: catalog.rules?.length ?? 0,
      missingIntentMetadata: missingIntentMetadata(),
    },
  ),
];

const internalFailures = criteria.filter(item => item.status === 'missing');
const evidenceRequired = criteria.filter(item => item.status === 'evidence-required');
const satisfied = criteria.filter(item => item.status === 'satisfied');
const complete = criteria.every(item => item.status === 'satisfied');
const report = {
  schemaVersion: 'collab-governance-completion-report/v1',
  ok: internalFailures.length === 0,
  complete,
  status: complete ? 'complete' : internalFailures.length > 0 ? 'incomplete' : 'evidence-required',
  criteria,
  criteriaStatusCounts: {
    satisfied: satisfied.length,
    missing: internalFailures.length,
    evidenceRequired: evidenceRequired.length,
  },
  satisfiedCount: satisfied.length,
  internalFailureCount: internalFailures.length,
  evidenceRequiredCount: evidenceRequired.length,
  missingCriteria: internalFailures.map(summarizeCriterion),
  evidenceRequiredCriteria: evidenceRequired.map(summarizeCriterion),
  remainingEvidence: evidenceRequired.map(item => ({
    id: item.id,
    reason: item.reason,
    evidence: item.evidence,
  })),
  markdownPath,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(resolve(projectRoot, outputPath)), { recursive: true });
writeFileSync(resolve(projectRoot, outputPath), `${JSON.stringify(report, null, 2)}\n`);
mkdirSync(dirname(resolve(projectRoot, markdownPath)), { recursive: true });
writeFileSync(resolve(projectRoot, markdownPath), renderMarkdown(report));
console.log(
  `[governance completion] ${report.status} ` +
    `(internalFailures=${report.internalFailureCount} evidenceRequired=${report.evidenceRequiredCount})`,
);

function criterion(id, description, checks, evidence, evidenceRequiredReason = null) {
  const satisfied = checks.every(Boolean);
  return {
    id,
    description,
    status: satisfied ? 'satisfied' : evidenceRequiredReason ? 'evidence-required' : 'missing',
    reason: satisfied ? null : evidenceRequiredReason,
    evidence,
  };
}

function summarizeCriterion(item) {
  return {
    id: item.id,
    description: item.description,
    status: item.status,
    reason: item.reason,
    evidence: item.evidence,
  };
}

function renderMarkdown(report) {
  const lines = [
    '# Governance Completion Report',
    '',
    `- Status: ${report.status}`,
    `- Complete: ${String(report.complete)}`,
    `- Satisfied criteria: ${report.satisfiedCount}`,
    `- Internal failures: ${report.internalFailureCount}`,
    `- Evidence required: ${report.evidenceRequiredCount}`,
    `- Checked at: ${report.checkedAt}`,
    '',
    '## Criteria',
    '',
    '| ID | Status | Reason |',
    '| --- | --- | --- |',
    ...report.criteria.map(
      item =>
        `| ${escapeMarkdownCell(item.id)} | ${escapeMarkdownCell(item.status)} | ${escapeMarkdownCell(item.reason ?? '')} |`,
    ),
    '',
    '## Remaining Evidence',
    '',
    ...renderRemainingEvidence(report.remainingEvidence),
    '',
    '## Reports',
    '',
    `- JSON: ${outputPath}`,
    `- Markdown: ${markdownPath}`,
  ];

  return `${lines.join('\n')}\n`;
}

function renderRemainingEvidence(items) {
  if (!Array.isArray(items) || items.length === 0) return ['No remaining evidence.'];

  const lines = [];
  for (const item of items) {
    lines.push(`### ${item.id}`, '');
    lines.push(`- Reason: ${item.reason ?? 'n/a'}`);
    lines.push('');
  }
  return lines;
}

function escapeMarkdownCell(value) {
  return String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
}

function readJson(path) {
  return JSON.parse(readFileSync(resolve(projectRoot, path), 'utf8'));
}

function readJsonIfPresent(path) {
  const absolutePath = resolve(projectRoot, path);
  return existsSync(absolutePath) ? JSON.parse(readFileSync(absolutePath, 'utf8')) : null;
}

function readTextIfPresent(path) {
  const absolutePath = resolve(projectRoot, path);
  return existsSync(absolutePath) ? readFileSync(absolutePath, 'utf8') : null;
}

function fileIncludes(path, needle) {
  return readTextIfPresent(path)?.includes(needle) ?? false;
}

function allRulesHave(field) {
  return (catalog.rules ?? []).every(rule => Boolean(rule[field]));
}

function toolInstallationIncludes(name, fixedPath) {
  return (toolInstallation?.tools ?? []).some(
    tool => tool.name === name && tool.ok === true && tool.fixedPath === fixedPath,
  );
}

function everyRuleHasIntentMetadata() {
  return missingIntentMetadata().length === 0;
}

function missingIntentMetadata() {
  const required = [
    'valueProtected',
    'riskIfFailed',
    'maintenanceCost',
    'toolRuntime',
    'failureHandling',
    'promotionCriteria',
  ];
  return (catalog.rules ?? [])
    .map(rule => ({
      ruleId: rule.id,
      missing: required.filter(field => !rule[field]),
    }))
    .filter(entry => entry.missing.length > 0);
}

function externalToolRulesHavePromotionReview() {
  return (catalog.rules ?? [])
    .filter(rule => ['dependency-cruiser', 'scorecard', 'opa'].includes(rule.toolRuntime))
    .every(rule => Boolean(rule.promotionReview));
}
