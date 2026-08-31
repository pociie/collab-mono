#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  governancePolicyTools,
  governanceToolBinaryPath,
  governanceToolPathEnv,
} from '../../toolchain/governance-policy-tool-paths.mjs';
import { ciPipeline, taskById, taskCommand } from '../../../config/cicd/pipeline/definition.mjs';

const projectRoot = resolve('.');
const toolEnv = {
  ...process.env,
  PATH: governanceToolPathEnv(process.env.PATH),
};
const staticInputPath = resolve(
  projectRoot,
  'governance/policy/opa/input/governance-sample-input.json',
);
const generatedInputPath = resolve(projectRoot, '.tmp/governance/opa/governance-policy-input.json');
const policyRoot = resolve(projectRoot, 'governance/policy/opa');
const outputPath = resolve(projectRoot, '.tmp/governance/opa/governance-policy-report.json');
const catalog = JSON.parse(
  readFileSync(resolve(projectRoot, 'governance/catalog/governance-rule-catalog.json'), 'utf8'),
);
const profile = JSON.parse(
  readFileSync(resolve(projectRoot, 'governance/profiles/project-profile.json'), 'utf8'),
);
const waiverMarkdown = readFileSync(
  resolve(projectRoot, 'governance/process/governance-waiver-register.md'),
  'utf8',
);
const input = buildPolicyInput(catalog, profile, waiverMarkdown);
mkdirSync(dirname(generatedInputPath), { recursive: true });
writeFileSync(generatedInputPath, `${JSON.stringify(input, null, 2)}\n`);
const requireCli = process.env.GOVERNANCE_REQUIRE_POLICY_CLI === '1';
const opaTool = governancePolicyTools.find(tool => tool.name === 'opa');
const version = resolveCommand('opa');
const cliAvailable = version.ok;

let opaResult = null;
let opaParseError = null;
if (cliAvailable) {
  const evalResult = spawnSync(
    version.path,
    [
      'eval',
      '--format',
      'json',
      '--data',
      policyRoot,
      '--input',
      generatedInputPath,
      'data.collab.governance',
    ],
    {
      cwd: projectRoot,
      env: toolEnv,
      encoding: 'utf8',
      maxBuffer: 1024 * 1024 * 8,
    },
  );
  let parsedStdout = null;
  try {
    parsedStdout = evalResult.stdout ? JSON.parse(evalResult.stdout) : null;
  } catch (error) {
    opaParseError = error.message;
  }
  opaResult = {
    status: evalResult.status,
    stdout: parsedStdout,
    stderr: evalResult.stderr.trim(),
    parseError: opaParseError,
  };
}

const localPolicyEvaluation = {
  allowStrictPromotion:
    input.rule.currentMode === 'report-only' &&
    Boolean(input.rule.owner) &&
    Boolean(input.rule.promotionCriteria) &&
    Boolean(input.rule.waiverPolicy) &&
    Array.isArray(input.rule.evidence) &&
    input.rule.evidence.length > 0,
  expiredWaivers: (input.waivers ?? [])
    .filter(waiver => waiver.expired)
    .map(waiver => waiver.ruleId),
  externalToolAdvisory:
    input.rule.category === 'security' &&
    input.rule.currentMode === 'report-only' &&
    input.rule.blocking === false,
  catalogViolations: catalogViolations(input.rules),
  openssf: evaluateOpenSsf(input.reports.openssfPolicyInput),
  dependencyCruiserConfig: evaluateDependencyCruiserConfig(input.reports.dependencyCruiserConfig),
  dependencyCruiser: evaluateDependencyCruiser(input.reports.dependencyCruiser),
  dependencyCruiserLayerParity: evaluateDependencyCruiserLayerParity(
    input.reports.dependencyCruiserLayerParity,
  ),
  cicd: evaluateCicd(input.cicd),
};

const missingRequiredCli = requireCli && !cliAvailable;
const failedCliEvaluation =
  cliAvailable && (opaResult?.status !== 0 || opaResult?.parseError || !opaResult?.stdout);

const report = {
  tool: 'Open Policy Agent',
  subject: {
    gitSha: process.env.CI_COMMIT_SHA ?? gitValue(['rev-parse', 'HEAD']) ?? 'unresolved',
    repository: process.env.CI_REPO ?? repositoryFromGit(),
    branch:
      process.env.CI_COMMIT_SOURCE_BRANCH ??
      process.env.CI_COMMIT_BRANCH ??
      gitValue(['branch', '--show-current']),
  },
  reportOnly: true,
  ok: !missingRequiredCli && !failedCliEvaluation,
  cliAvailable,
  cliPath: version.path,
  cliVersion: opaVersion(version.stdout),
  cliRequired: requireCli,
  status: cliAvailable
    ? failedCliEvaluation
      ? 'opa-evaluation-failed'
      : 'opa-evaluated'
    : 'opa-cli-unavailable-local-policy-evaluated',
  reason: cliAvailable
    ? failedCliEvaluation
      ? 'opa CLI was available but policy evaluation failed'
      : null
    : requireCli
      ? 'opa CLI is required for governance policy tooling but is not available'
      : 'opa CLI is not installed locally; Rego policy is present and equivalent local policy evaluation was recorded',
  inputPath: 'governance/policy/opa/input/governance-sample-input.json',
  generatedInputPath: '.tmp/governance/opa/governance-policy-input.json',
  policyPath: 'governance/policy/opa',
  opaResult,
  policyDecision: policyDecisionFromOpaResult(opaResult),
  localPolicyEvaluation,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(`[opa governance] ${report.status}`);

if (!report.ok) {
  process.exitCode = 1;
}

function gitValue(args) {
  const result = spawnSync('git', args, { cwd: projectRoot, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() || null : null;
}

function repositoryFromGit() {
  const remote = gitValue(['remote', 'get-url', 'origin']);
  const match = remote?.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+?)(?:\.git)?$/);
  return match?.groups ? `${match.groups.owner}/${match.groups.repo}` : null;
}

function buildPolicyInput(catalog, profile, waiverMarkdown) {
  const rule =
    catalog.rules.find(candidate => candidate.id === 'GOV-POLICY-001') ??
    JSON.parse(readFileSync(staticInputPath, 'utf8')).rule;
  const openssfScorecard = readJsonIfPresent('.tmp/governance/openssf-scorecard/scorecard.json');
  return {
    rule,
    rules: catalog.rules ?? [],
    profile: {
      id: profile.id,
      baselineSize: profile.baselineSize,
      dimensions: profile.dimensions,
    },
    waivers: parseWaivers(waiverMarkdown),
    reports: {
      openssfScorecard,
      openssfPolicyInput: normalizeOpenSsfPolicyInput(openssfScorecard),
      dependencyCruiserConfig: readJsonIfPresent(
        '.tmp/governance/dependency-cruiser/config-fitness-report.json',
      ),
      dependencyCruiser: readJsonIfPresent('.tmp/governance/dependency-cruiser/report.json'),
      dependencyCruiserLayerParity: readJsonIfPresent(
        '.tmp/governance/dependency-cruiser/layer-parity-report.json',
      ),
      toolInstallation: readJsonIfPresent('.tmp/governance/tool-installation-report.json'),
    },
    cicd: buildCicdInput(),
  };
}

function policyDecisionFromOpaResult(result) {
  const value = result?.stdout?.result?.[0]?.expressions?.[0]?.value;
  if (!value || typeof value !== 'object') return null;
  return {
    allowGovernanceConstraints: value.allow_governance_constraints ?? null,
    allowStrictPromotion: value.allow_strict_promotion ?? null,
    openssfAllow: value.openssf_allow ?? null,
    cicdAllow: value.cicd_allow ?? null,
    dependencyCruiserAllow: value.dependency_cruiser_allow ?? null,
    dependencyCruiserConfigAllow: value.dependency_cruiser_config_allow ?? null,
    dependencyCruiserLayerParityAllow: value.dependency_cruiser_layer_parity_allow ?? null,
    catalogViolationCount: objectValueCount(value.catalog_violation),
    expiredWaiverCount: objectValueCount(value.expired_waiver),
    cicdMissingCount: objectValueCount(value.cicd_missing),
    openssfThresholdViolationCount: objectValueCount(value.openssf_threshold_violation),
    dependencyCruiserStrictViolationCount: objectValueCount(
      value.dependency_cruiser_strict_violation,
    ),
  };
}

function objectValueCount(value) {
  if (!value || typeof value !== 'object') return 0;
  return Object.keys(value).length;
}

function normalizeOpenSsfPolicyInput(report) {
  if (report?.normalizedPolicyInput) return report.normalizedPolicyInput;
  return {
    score: report?.aggregateScore ?? null,
    checks: Object.fromEntries((report?.checks ?? []).map(check => [check.name, check.score])),
    repo: report?.repo ?? null,
    runContext: openSsfRunContext(),
    status: report?.status ?? null,
    failureCategory: report?.failureCategory ?? null,
  };
}

function openSsfRunContext() {
  return (
    process.env.GOVERNANCE_OPENSSF_RUN_CONTEXT ??
    (process.env.CI === 'woodpecker' || process.env.WOODPECKER === 'true' ? 'woodpecker' : 'local')
  );
}

function readJsonIfPresent(path) {
  const absolutePath = resolve(projectRoot, path);
  if (!existsSync(absolutePath)) return null;
  return JSON.parse(readFileSync(absolutePath, 'utf8'));
}

function buildCicdInput() {
  const governanceWorkflowPath = '.woodpecker/ci-governance-policy.yml';
  const workflowText = readTextIfPresent(governanceWorkflowPath);
  const governancePolicyRunnerCommand = 'node config/cicd/scripts/pipeline/run-task.mjs governance';
  const usesGovernancePolicyRunner = workflowText?.includes(governancePolicyRunnerCommand) ?? false;
  const governanceTask = taskById('governance');
  const promotionRequiresLiveOpenSsf =
    governanceTask !== null &&
    taskCommand(governanceTask, ciPipeline.profiles.promotion).includes('--require-live-openssf');
  const governanceEvidenceSequence = commandSequenceEvidence(workflowText, [
    governancePolicyRunnerCommand,
  ]);
  const vercelManifestPath = 'config/vercel/env.manifest.json';
  const vercelManifest = readJsonIfPresent(vercelManifestPath);
  return {
    runMode: {
      requireLiveOpenSsf: process.env.GOVERNANCE_RUN_OPENSSF === '1',
      requirePolicyCli: process.env.GOVERNANCE_REQUIRE_POLICY_CLI === '1',
      openSsfRunContext: openSsfRunContext(),
      ci: process.env.CI ?? null,
      woodpecker: process.env.WOODPECKER ?? null,
    },
    governanceWorkflow: {
      path: governanceWorkflowPath,
      present: Boolean(workflowText),
      usesWoodpecker: true,
      promotionRequiresLiveOpenSsf,
      hasPolicyCliEnv: workflowText?.includes("GOVERNANCE_REQUIRE_POLICY_CLI: '1'") ?? false,
      hasGithubTokenSecret: workflowText?.includes('from_secret: github_token') ?? false,
      hasGovernanceToolchainPath:
        usesGovernancePolicyRunner ||
        (workflowText?.includes('governance/toolchain/openssf-scorecard/bin') &&
          workflowText?.includes('governance/toolchain/opa/bin')),
      usesGovernancePolicyRunner,
      governancePolicyRunnerCommand,
      runsGovernanceInventory: usesGovernancePolicyRunner,
      runsDependencyCruiserConfig: usesGovernancePolicyRunner,
      runsDependencyCruiser: usesGovernancePolicyRunner,
      runsOpenSsf: usesGovernancePolicyRunner,
      runsOpa: usesGovernancePolicyRunner,
      runsGovernanceCompletion: usesGovernancePolicyRunner,
      validatesPolicyTooling: usesGovernancePolicyRunner,
      governanceEvidenceSequence,
      governanceEvidenceSequenceOrdered: governanceEvidenceSequence.every(item => item.ordered),
    },
    githubScorecardTokenPreflight: buildGithubScorecardTokenPreflightInput(
      '.tmp/ci-woodpecker/github-scorecard-token-preflight.json',
    ),
    vercelEnvManifest: buildVercelManifestInput(vercelManifestPath, vercelManifest),
  };
}

function commandSequenceEvidence(text, commands) {
  let cursor = 0;
  return commands.map((command, index) => {
    const position = text ? text.indexOf(command, cursor) : -1;
    const ordered = position >= 0;
    if (ordered) cursor = position + command.length;
    return {
      index,
      command,
      present: Boolean(text?.includes(command)),
      ordered,
      position: position >= 0 ? position : null,
    };
  });
}

function buildGithubScorecardTokenPreflightInput(path) {
  const report = readJsonIfPresent(path);
  const findingStatus = id => report?.findings?.find(finding => finding.id === id)?.status ?? null;
  return {
    path,
    present: Boolean(report),
    ok: report?.ok ?? false,
    blockers: report?.blockers ?? null,
    warnings: report?.warnings ?? null,
    passes: report?.passes ?? null,
    sourceMode: report?.sourceMode ?? null,
    repoFullName: report?.repoFullName ?? null,
    hasTokenValue: findingStatus('github-scorecard-token:value') === 'pass',
    restRepo: findingStatus('github-scorecard-token:rest-repo'),
    restCommits: findingStatus('github-scorecard-token:rest-commits'),
    graphqlCommitHistory: findingStatus('github-scorecard-token:graphql-commit-history'),
  };
}

function buildVercelManifestInput(path, manifest) {
  const variables = Array.isArray(manifest?.variables) ? manifest.variables : [];
  const byKey = new Map(variables.map(variable => [variable.key, variable]));
  const hasVariables = expected =>
    expected.every(({ key, owner, purpose }) => {
      const variable = byKey.get(key);
      return variable?.owner === owner && variable?.purpose === purpose;
    });
  const gatewayRuntimeComplete = hasVariables([
    { key: 'EDGE_CONFIG', owner: 'vercel', purpose: 'gateway-runtime' },
    { key: 'WOODPECKER_GATEWAY_PUBLIC_HOST', owner: 'vercel', purpose: 'gateway-runtime' },
    { key: 'WOODPECKER_EDGE_CONFIG_ORIGIN_KEY', owner: 'vercel', purpose: 'gateway-runtime' },
  ]);
  const woodpeckerSecretSourceComplete = hasVariables([
    { key: 'GITHUB_TOKEN', owner: 'vercel', purpose: 'woodpecker-secret-source' },
    { key: 'TURBO_TOKEN', owner: 'vercel', purpose: 'woodpecker-secret-source' },
    { key: 'TURBO_TEAM', owner: 'vercel', purpose: 'woodpecker-secret-source' },
    { key: 'COLLAB_LOCAL_DEPLOY_ROOT', owner: 'vercel', purpose: 'woodpecker-secret-source' },
  ]);
  const woodpeckerSecretOperatorComplete = hasVariables([
    { key: 'WOODPECKER_TOKEN', owner: 'vercel', purpose: 'woodpecker-secret-operator' },
    { key: 'WOODPECKER_SECRET_SYNC_TOKEN', owner: 'vercel', purpose: 'woodpecker-secret-operator' },
    { key: 'CRON_SECRET', owner: 'vercel', purpose: 'woodpecker-secret-operator' },
  ]);
  const noVercelCiExecutionOwnership = variables.every(
    variable => !String(variable.purpose).includes('ci-execution'),
  );
  const noVercelOpenSsfExecutionConsumer = variables.every(variable =>
    (variable.consumers ?? []).every(
      consumer => !consumer.includes('openssf-scorecard-report.mjs'),
    ),
  );
  return {
    path,
    present: Boolean(manifest),
    project: manifest?.project ?? null,
    variableCount: variables.length,
    gatewayRuntimeComplete,
    woodpeckerSecretSourceComplete,
    woodpeckerSecretOperatorComplete,
    remoteCacheSecretSourceComplete:
      byKey.get('TURBO_TOKEN')?.purpose === 'woodpecker-secret-source' &&
      byKey.get('TURBO_TEAM')?.purpose === 'woodpecker-secret-source',
    noVercelCiExecutionOwnership,
    noVercelOpenSsfExecutionConsumer,
  };
}

function readTextIfPresent(path) {
  const absolutePath = resolve(projectRoot, path);
  return existsSync(absolutePath) ? readFileSync(absolutePath, 'utf8') : null;
}

function catalogViolations(rules) {
  return (rules ?? []).flatMap(rule => {
    const metadataMissing = [];
    for (const field of [
      'sourceOfTruth',
      'failureHandling',
      'constraintType',
      'decisionLayer',
      'controlStrength',
    ]) {
      if (!rule[field]) metadataMissing.push(field);
    }
    if (!Array.isArray(rule.replacementCandidateFor)) {
      metadataMissing.push('replacementCandidateFor');
    }
    const metadataViolations = metadataMissing.map(field => ({ ruleId: rule.id, field }));
    if (rule.currentMode !== 'strict') return metadataViolations;

    const missing = [];
    for (const field of ['owner', 'evidence', 'promotionCriteria', 'waiverPolicy']) {
      if (!rule[field] || (Array.isArray(rule[field]) && rule[field].length === 0)) {
        missing.push(field);
      }
    }
    return [...metadataViolations, ...missing.map(field => ({ ruleId: rule.id, field }))];
  });
}

function evaluateOpenSsf(policyInput) {
  const checks = policyInput?.checks ?? {};
  const thresholdFailures = [
    ['Branch-Protection', 7],
    ['Code-Review', 8],
    ['Token-Permissions', 8],
  ]
    .map(([name, minimum]) => ({ name, minimum, actual: checks[name] ?? null }))
    .filter(check => check.actual === null || check.actual < check.minimum);
  return {
    liveEvidence: policyInput?.status === 'executed',
    runContext: policyInput?.runContext ?? null,
    allow:
      policyInput?.status === 'executed' &&
      policyInput?.runContext === 'woodpecker' &&
      typeof policyInput?.score === 'number' &&
      policyInput.score >= 7 &&
      thresholdFailures.length === 0,
    thresholdFailures,
  };
}

function evaluateDependencyCruiser(report) {
  const strictViolations = dependencyCruiserStrictViolations(input.rules, report);
  return {
    baselineStable: report?.newViolationCount === 0,
    knownViolationCount: report?.knownViolationCount ?? null,
    newViolationCount: report?.newViolationCount ?? null,
    retiredBaselineViolationCount: report?.retiredBaselineViolationCount ?? null,
    promotionStatus: report?.constraintInterpretation?.promotionStatus ?? null,
    strictViolations,
  };
}

function evaluateDependencyCruiserConfig(report) {
  return {
    reportPresent: Boolean(report),
    allow:
      report?.ok === true &&
      report?.configPath === 'governance/tools/dependency-cruiser/dependency-cruiser.config.cjs' &&
      report?.ruleFamilyPath ===
        'governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs' &&
      Array.isArray(report?.configRuleNames) &&
      report.configRuleNames.length > 0 &&
      Array.isArray(report?.mappedRuleNames) &&
      report.mappedRuleNames.length === report.configRuleNames.length &&
      Array.isArray(report?.governanceRuleIds) &&
      report.governanceRuleIds.length > 0,
    configRuleCount: report?.configRuleNames?.length ?? null,
    mappedRuleCount: report?.mappedRuleNames?.length ?? null,
    governanceRuleCount: report?.governanceRuleIds?.length ?? null,
  };
}

function evaluateDependencyCruiserLayerParity(report) {
  return {
    reportPresent: Boolean(report),
    allow:
      report?.ok === true &&
      report?.status === 'parity-clean' &&
      report?.strictPromotionCandidate === true &&
      report?.dependencyCruiser?.layerViolationCount === 0 &&
      report?.dependencyCruiser?.layerNewViolationCount === 0,
    status: report?.status ?? null,
    replacementDecision: report?.replacementDecision ?? null,
    strictPromotionCandidate: report?.strictPromotionCandidate ?? null,
    layerViolationCount: report?.dependencyCruiser?.layerViolationCount ?? null,
    layerNewViolationCount: report?.dependencyCruiser?.layerNewViolationCount ?? null,
  };
}

function dependencyCruiserStrictViolations(rules, report) {
  const families = report?.ruleFamilies ?? [];
  return (rules ?? [])
    .filter(rule => rule.sourceOfTruth === 'dependency-cruiser')
    .filter(rule => rule.currentMode === 'strict' && rule.blocking === true)
    .flatMap(rule => {
      const related = families.filter(
        family =>
          rule.toolRuleFamily === 'all' ||
          family.rule === rule.toolRuleFamily ||
          family.constraintFamily === rule.toolRuleFamily ||
          family.governanceRuleId === rule.id,
      );
      return related
        .filter(family => family.violationCount > 0 || family.newViolationCount > 0)
        .map(family => ({
          ruleId: rule.id,
          toolRuleFamily: rule.toolRuleFamily,
          dependencyCruiserRule: family.rule,
          violationCount: family.violationCount,
          newViolationCount: family.newViolationCount,
        }));
    });
}

function evaluateCicd(cicd) {
  const workflow = cicd.governanceWorkflow;
  const vercel = cicd.vercelEnvManifest;
  const runMode = cicd.runMode ?? {};
  const preflight = cicd.githubScorecardTokenPreflight ?? {};
  const missing = [];
  for (const [field, message] of [
    ['present', 'governance workflow must exist'],
    [
      'promotionRequiresLiveOpenSsf',
      'governance promotion profile must request live OpenSSF evidence',
    ],
    ['hasPolicyCliEnv', 'governance workflow must require policy CLI mode'],
    ['hasGithubTokenSecret', 'governance workflow must inject github_token secret'],
    ['hasGovernanceToolchainPath', 'governance workflow must use governance toolchain bins'],
    ['runsGovernanceInventory', 'governance workflow must run governance inventory fitness'],
    [
      'runsDependencyCruiserConfig',
      'governance workflow must run dependency-cruiser config fitness',
    ],
    ['runsDependencyCruiser', 'governance workflow must run dependency-cruiser'],
    ['runsOpenSsf', 'governance workflow must run OpenSSF Scorecard'],
    ['runsOpa', 'governance workflow must run OPA'],
    ['runsGovernanceCompletion', 'governance workflow must run governance completion report'],
    ['validatesPolicyTooling', 'governance workflow must validate policy tooling'],
  ]) {
    if (!workflow[field]) missing.push(message);
  }
  for (const [field, message] of [
    ['present', 'Vercel env manifest must exist'],
    ['gatewayRuntimeComplete', 'Vercel manifest must own gateway runtime values'],
    [
      'woodpeckerSecretSourceComplete',
      'Vercel manifest must own Woodpecker repository secret source values',
    ],
    [
      'woodpeckerSecretOperatorComplete',
      'Vercel manifest must own Woodpecker secret operator values',
    ],
    [
      'remoteCacheSecretSourceComplete',
      'Vercel manifest must own Remote Cache secret source values',
    ],
    ['noVercelCiExecutionOwnership', 'Vercel manifest must not own CI execution'],
    [
      'noVercelOpenSsfExecutionConsumer',
      'Vercel manifest must not route OpenSSF execution through gateway runtime',
    ],
  ]) {
    if (!vercel?.[field]) missing.push(message);
  }
  for (const [field, message] of [
    ['present', 'GitHub Scorecard token preflight report must exist'],
    ['repoFullName', 'GitHub Scorecard token preflight must resolve repository full name'],
  ]) {
    if (!preflight?.[field]) missing.push(message);
  }
  if (runMode.requireLiveOpenSsf) {
    for (const [field, message] of [
      [
        'hasTokenValue',
        'GitHub Scorecard token preflight must have token value in live OpenSSF mode',
      ],
      [
        'restRepo',
        'GitHub Scorecard token preflight must pass REST repository lookup in live OpenSSF mode',
      ],
      [
        'restCommits',
        'GitHub Scorecard token preflight must pass REST commit list lookup in live OpenSSF mode',
      ],
      [
        'graphqlCommitHistory',
        'GitHub Scorecard token preflight must pass GraphQL commit history lookup in live OpenSSF mode',
      ],
    ]) {
      if (field === 'hasTokenValue') {
        if (!preflight?.[field]) missing.push(message);
      } else if (preflight?.[field] !== 'pass') {
        missing.push(message);
      }
    }
  }
  return {
    allow: missing.length === 0,
    missing,
  };
}

function resolveCommand(command) {
  const fixedPath = command === 'opa' && opaTool ? governanceToolBinaryPath(opaTool) : null;
  if (fixedPath && existsSync(fixedPath)) {
    const fixedResult = spawnSync(fixedPath, ['version'], {
      cwd: projectRoot,
      env: toolEnv,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (fixedResult.status === 0) {
      return {
        ok: true,
        path: fixedPath,
        stdout: fixedResult.stdout.trim(),
        stderr: fixedResult.stderr.trim(),
      };
    }
  }

  const pathResult = spawnSync('sh', ['-lc', `command -v ${command}`], {
    cwd: projectRoot,
    env: toolEnv,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const commandPath = pathResult.status === 0 ? pathResult.stdout.trim() : null;
  if (!commandPath) {
    return { ok: false, path: null, stdout: '', stderr: pathResult.stderr.trim() };
  }
  const result = spawnSync(commandPath, ['version'], {
    cwd: projectRoot,
    env: toolEnv,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return {
    ok: result.status === 0,
    path: commandPath,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  };
}

function opaVersion(stdout) {
  return stdout?.match(/^Version:\s*(.+)$/m)?.[1] ?? stdout?.split(/\r?\n/).find(Boolean) ?? null;
}

function parseWaivers(markdown) {
  return markdown
    .split(/\r?\n/)
    .filter(line => line.startsWith('|') && !line.includes('---') && !line.includes('Rule ID'))
    .map(line =>
      line
        .split('|')
        .slice(1, -1)
        .map(cell => cell.trim()),
    )
    .filter(cells => cells.some(Boolean))
    .map(([ruleId, owner, reason, risk, expiry, nextAction, evidence, approval]) => ({
      ruleId,
      owner,
      reason,
      risk,
      expiry,
      nextAction,
      evidence,
      approval,
      expired: expiry ? new Date(`${expiry}T23:59:59Z`) < new Date() : true,
    }));
}
