#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const projectRoot = resolve('.');
const validationReportPath = '.tmp/governance/policy-tooling-validation-report.json';
const requirePolicyCli =
  process.argv.includes('--require-policy-cli') ||
  process.argv.includes('--woodpecker') ||
  process.env.GOVERNANCE_REQUIRE_POLICY_CLI === '1';
const requireLiveOpenSsf =
  process.argv.includes('--require-live-openssf') ||
  process.env.GOVERNANCE_REQUIRE_LIVE_OPENSSF === '1';
const requireWoodpecker = process.argv.includes('--woodpecker');

const failures = [];
const warnings = [];
const allowedPromotionReviews = new Set([
  'keep-report-only',
  'warning',
  'strict-candidate',
  'retire',
]);
const allowedExternalModes = new Set(['report-only', 'warning', 'strict']);

const toolInstallation = readReport('.tmp/governance/tool-installation-report.json');
const dependencyCruiserConfig = readReport(
  '.tmp/governance/dependency-cruiser/config-fitness-report.json',
);
const dependencyCruiser = readReport('.tmp/governance/dependency-cruiser/report.json');
const dependencyCruiserLayerParity = readReport(
  '.tmp/governance/dependency-cruiser/layer-parity-report.json',
);
const githubScorecardTokenPreflight = readReport(
  '.tmp/ci-woodpecker/github-scorecard-token-preflight.json',
);
const openSsf = readReport('.tmp/governance/openssf-scorecard/scorecard.json');
const opa = readReport('.tmp/governance/opa/governance-policy-report.json');
const governanceScorecard = readReport('.tmp/governance/governance-scorecard.json');
const governanceCompletion = readReport('.tmp/governance/governance-completion-report.json');

validateToolInstallation(toolInstallation);
validateDependencyCruiserConfig(dependencyCruiserConfig);
validateDependencyCruiser(dependencyCruiser);
validateDependencyCruiserLayerParity(dependencyCruiserLayerParity);
validateGithubScorecardTokenPreflight(githubScorecardTokenPreflight);
validateOpenSsf(openSsf);
validateOpa(opa);
validateGovernanceScorecard(governanceScorecard);
validateGovernanceCompletion(governanceCompletion);

if (requireWoodpecker) {
  validateWoodpeckerEnvironment();
}

writeValidationReport();

if (failures.length > 0) {
  console.error('[governance policy tooling] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  for (const warning of warnings) console.warn(`[governance policy tooling] warning: ${warning}`);
  console.log('[governance policy tooling] ok');
}

function writeValidationReport() {
  const report = {
    schemaVersion: 'collab-governance-policy-tooling-validation/v1',
    ok: failures.length === 0,
    status: failures.length === 0 ? 'ok' : 'failed',
    mode: {
      requirePolicyCli,
      requireLiveOpenSsf,
      requireWoodpecker,
    },
    failures,
    warnings,
    evidence: {
      toolInstallation: reportEvidence(
        toolInstallation,
        '.tmp/governance/tool-installation-report.json',
      ),
      dependencyCruiserConfig: dependencyCruiserConfigEvidence(dependencyCruiserConfig),
      dependencyCruiser: reportEvidence(
        dependencyCruiser,
        '.tmp/governance/dependency-cruiser/report.json',
      ),
      dependencyCruiserLayerParity: reportEvidence(
        dependencyCruiserLayerParity,
        '.tmp/governance/dependency-cruiser/layer-parity-report.json',
      ),
      githubScorecardTokenPreflight: githubScorecardTokenPreflightEvidence(
        githubScorecardTokenPreflight,
      ),
      openSsf: openSsfEvidence(openSsf),
      opa: opaEvidence(opa),
      governanceScorecard: governanceScorecardEvidence(governanceScorecard),
      governanceCompletion: governanceCompletionEvidence(governanceCompletion),
    },
    checkedAt: new Date().toISOString(),
  };
  const absolutePath = resolve(projectRoot, validationReportPath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, `${JSON.stringify(report, null, 2)}\n`);
}

function reportEvidence(report, path) {
  return {
    path,
    present: Boolean(report),
    ok: report?.ok ?? null,
    status: report?.status ?? null,
  };
}

function dependencyCruiserConfigEvidence(report) {
  return {
    ...reportEvidence(report, '.tmp/governance/dependency-cruiser/config-fitness-report.json'),
    configRuleCount: report?.configRuleNames?.length ?? null,
    mappedRuleCount: report?.mappedRuleNames?.length ?? null,
    governanceRuleCount: report?.governanceRuleIds?.length ?? null,
  };
}

function githubScorecardTokenPreflightEvidence(report) {
  const findings = new Map((report?.findings ?? []).map(finding => [finding.id, finding]));
  return {
    path: '.tmp/ci-woodpecker/github-scorecard-token-preflight.json',
    present: Boolean(report),
    ok: report?.ok ?? null,
    blockers: report?.blockers ?? null,
    warnings: report?.warnings ?? null,
    pending: report?.pending ?? null,
    passes: report?.passes ?? null,
    sourceMode: report?.sourceMode ?? null,
    repoFullName: report?.repoFullName ?? null,
    hasTokenValue: findings.get('github-scorecard-token:value')?.status === 'pass',
    restRepo: findings.get('github-scorecard-token:rest-repo')?.status ?? null,
    restCommits: findings.get('github-scorecard-token:rest-commits')?.status ?? null,
    graphqlCommitHistory:
      findings.get('github-scorecard-token:graphql-commit-history')?.status ?? null,
  };
}

function openSsfEvidence(report) {
  return {
    ...reportEvidence(report, '.tmp/governance/openssf-scorecard/scorecard.json'),
    runRequested: report?.runRequested ?? null,
    runContext: report?.normalizedPolicyInput?.runContext ?? null,
    aggregateScore: report?.aggregateScore ?? null,
    checkCount: report?.checks?.length ?? null,
    failureCategory: report?.failureCategory ?? null,
  };
}

function opaEvidence(report) {
  return {
    ...reportEvidence(report, '.tmp/governance/opa/governance-policy-report.json'),
    cliAvailable: report?.cliAvailable ?? null,
    cliRequired: report?.cliRequired ?? null,
    policyDecision: report?.policyDecision ?? null,
    localPolicyEvaluation: report?.localPolicyEvaluation
      ? {
          openssf: report.localPolicyEvaluation.openssf,
          cicd: report.localPolicyEvaluation.cicd,
          dependencyCruiserConfig: report.localPolicyEvaluation.dependencyCruiserConfig,
          dependencyCruiser: report.localPolicyEvaluation.dependencyCruiser,
          dependencyCruiserLayerParity: report.localPolicyEvaluation.dependencyCruiserLayerParity,
          catalogViolationCount: report.localPolicyEvaluation.catalogViolations?.length ?? null,
          expiredWaiverCount: report.localPolicyEvaluation.expiredWaivers?.length ?? null,
        }
      : null,
  };
}

function governanceScorecardEvidence(report) {
  return {
    ...reportEvidence(report, '.tmp/governance/governance-scorecard.json'),
    score: report?.score ?? null,
    missingReportCount: report?.missingReports?.length ?? null,
    blockingViolationCount: report?.blockingViolations?.length ?? null,
    metadataCoverage: report?.metadataCoverage ?? null,
  };
}

function governanceCompletionEvidence(report) {
  return {
    ...reportEvidence(report, '.tmp/governance/governance-completion-report.json'),
    markdownPath: report?.markdownPath ?? null,
    markdownPresent: report?.markdownPath
      ? existsSync(resolve(projectRoot, report.markdownPath))
      : false,
    complete: report?.complete ?? null,
    criteriaStatusCounts: report?.criteriaStatusCounts ?? null,
    satisfiedCount: report?.satisfiedCount ?? null,
    internalFailureCount: report?.internalFailureCount ?? null,
    evidenceRequiredCount: report?.evidenceRequiredCount ?? null,
    missingCriteriaIds: Array.isArray(report?.missingCriteria)
      ? report.missingCriteria.map(item => item.id)
      : [],
    evidenceRequiredCriteriaIds: Array.isArray(report?.evidenceRequiredCriteria)
      ? report.evidenceRequiredCriteria.map(item => item.id)
      : [],
    remainingEvidence: report?.remainingEvidence ?? null,
  };
}

function readReport(relativePath) {
  const absolutePath = resolve(projectRoot, relativePath);
  if (!existsSync(absolutePath)) {
    failures.push(`${relativePath}: report is missing`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(absolutePath, 'utf8'));
  } catch (error) {
    failures.push(`${relativePath}: report is not valid JSON (${error.message})`);
    return null;
  }
}

function readOptionalReport(relativePath) {
  const absolutePath = resolve(projectRoot, relativePath);
  if (!existsSync(absolutePath)) return null;
  try {
    return JSON.parse(readFileSync(absolutePath, 'utf8'));
  } catch (error) {
    failures.push(`${relativePath}: optional report is not valid JSON (${error.message})`);
    return null;
  }
}

function readOptionalText(relativePath) {
  const absolutePath = resolve(projectRoot, relativePath);
  if (!existsSync(absolutePath)) return null;
  return readFileSync(absolutePath, 'utf8');
}

function validateToolInstallation(report) {
  if (!report) return;
  if (report.ok !== true) failures.push('tool installation report must be ok');
  if (report.toolRoot !== 'governance/toolchain') {
    failures.push('tool installation report must use governance/toolchain as toolRoot');
  }
  const binDirs = new Set(report.binDirs ?? []);
  for (const binDir of [
    'governance/toolchain/openssf-scorecard/bin',
    'governance/toolchain/opa/bin',
  ]) {
    if (!binDirs.has(binDir)) failures.push(`tool installation report missing binDir ${binDir}`);
  }
  const tools = new Map((report.tools ?? []).map(tool => [tool.name, tool]));
  const fixedPaths = new Map([
    ['scorecard', 'governance/toolchain/openssf-scorecard/bin/scorecard'],
    ['opa', 'governance/toolchain/opa/bin/opa'],
  ]);
  for (const name of ['scorecard', 'opa']) {
    const tool = tools.get(name);
    if (!tool) {
      failures.push(`tool installation report must include ${name}`);
      continue;
    }
    if (tool.ok !== true) failures.push(`${name}: tool installation must be ok`);
    if (!tool.version) failures.push(`${name}: tool installation must record version`);
    if (!tool.path) failures.push(`${name}: tool installation must record path`);
    if (tool.fixedPath !== fixedPaths.get(name)) {
      failures.push(`${name}: tool installation must record fixedPath ${fixedPaths.get(name)}`);
    }
    if (!String(tool.path).endsWith(tool.fixedPath ?? '')) {
      failures.push(`${name}: tool path must resolve to the fixed resources bin path`);
    }
    if (!tool.installSource) failures.push(`${name}: tool installation must record installSource`);
    if (!tool.checksumStatus)
      failures.push(`${name}: tool installation must record checksumStatus`);
    if (!tool.provenance || typeof tool.provenance !== 'object') {
      failures.push(`${name}: tool installation must record provenance details`);
    } else {
      if (!tool.provenance.sourceType) failures.push(`${name}: provenance must record sourceType`);
      if (tool.provenance.fixedPath !== fixedPaths.get(name)) {
        failures.push(`${name}: provenance must record fixedPath ${fixedPaths.get(name)}`);
      }
      if (!tool.provenance.checksumStatus) {
        failures.push(`${name}: provenance must record checksumStatus`);
      }
      if (tool.provenance.verifiedCommand !== true) {
        failures.push(`${name}: provenance must prove command verification`);
      }
      if (tool.provenance.sourceType === 'download' && !tool.provenance.sha256) {
        failures.push(`${name}: downloaded tool provenance must record sha256`);
      }
    }
    if (tool.checksumStatus === 'recorded-download-sha256') {
      const hasRecordedHash = Boolean(tool.archiveSha256 || tool.binarySha256);
      if (!hasRecordedHash) failures.push(`${name}: downloaded tool must record sha256`);
    }
  }
}

function validateDependencyCruiserConfig(report) {
  if (!report) return;
  if (report.ok !== true) failures.push('dependency-cruiser config fitness report must be ok');
  if (report.configPath !== 'governance/tools/dependency-cruiser/dependency-cruiser.config.cjs') {
    failures.push('dependency-cruiser config fitness must record configPath');
  }
  if (
    report.ruleFamilyPath !==
    'governance/tools/dependency-cruiser/dependency-cruiser-rule-families.mjs'
  ) {
    failures.push('dependency-cruiser config fitness must record ruleFamilyPath');
  }
  if (!Array.isArray(report.configRuleNames) || report.configRuleNames.length === 0) {
    failures.push('dependency-cruiser config fitness must expose configRuleNames');
  }
  if (!Array.isArray(report.mappedRuleNames) || report.mappedRuleNames.length === 0) {
    failures.push('dependency-cruiser config fitness must expose mappedRuleNames');
  }
  if (!Array.isArray(report.governanceRuleIds) || report.governanceRuleIds.length === 0) {
    failures.push('dependency-cruiser config fitness must expose governanceRuleIds');
  }
  if (report.configRuleNames?.length !== report.mappedRuleNames?.length) {
    failures.push('dependency-cruiser config fitness must map every configured rule');
  }
}

function validateDependencyCruiser(report) {
  if (!report) return;
  if (report.ok !== true) failures.push('dependency-cruiser report must be ok');
  if (report.reportOnly !== true)
    failures.push('dependency-cruiser report must remain report-only');
  if (typeof report.violationCount !== 'number') {
    failures.push('dependency-cruiser report must expose violationCount');
  }
  if (
    report.baselinePath !== 'governance/tools/dependency-cruiser/dependency-cruiser-baseline.json'
  ) {
    failures.push('dependency-cruiser report must record the governance baseline path');
  }
  for (const field of [
    'baselineKnownCount',
    'knownViolationCount',
    'newViolationCount',
    'retiredBaselineViolationCount',
  ]) {
    if (typeof report[field] !== 'number') {
      failures.push(`dependency-cruiser report must expose numeric ${field}`);
    }
  }
  if (!Array.isArray(report.classifiedViolations)) {
    failures.push('dependency-cruiser report must expose classifiedViolations');
  }
  if (!Array.isArray(report.newViolations)) {
    failures.push('dependency-cruiser report must expose newViolations');
  }
  if (!Array.isArray(report.ruleFamilies)) {
    failures.push('dependency-cruiser report must expose ruleFamilies');
  }
  const families = new Map((report.ruleFamilies ?? []).map(family => [family.rule, family]));
  for (const rule of [
    'no-circular-dependencies',
    'domain-must-not-depend-on-adapters',
    'domain-must-not-depend-on-composition',
    'application-must-not-depend-on-adapter-implementation',
    'supporting-domain-must-not-access-core-domain-internals',
    'production-code-must-not-import-tests',
  ]) {
    if (!families.has(rule)) {
      failures.push(`dependency-cruiser report must expose rule family ${rule}`);
    }
  }
  if (!report.constraintInterpretation?.sourceOfTruth) {
    failures.push('dependency-cruiser report must expose constraintInterpretation');
  }
}

function validateDependencyCruiserLayerParity(report) {
  if (!report) return;
  if (report.ok !== true) failures.push('dependency-cruiser layer parity report must be ok');
  if (report.status !== 'parity-clean') {
    failures.push(
      `dependency-cruiser layer parity status must be parity-clean, got ${report.status}`,
    );
  }
  if (report.replacementDecision !== 'dual-run') {
    failures.push('dependency-cruiser layer parity must keep replacementDecision as dual-run');
  }
  if (report.strictPromotionCandidate !== true) {
    warnings.push('dependency-cruiser layer parity is not a strict promotion candidate');
  }
  if (!Array.isArray(report.nodeChecks) || report.nodeChecks.length < 2) {
    failures.push('dependency-cruiser layer parity must include Node layer/composition checks');
  }
  if (report.nodeChecks?.some(check => check.ok !== true)) {
    failures.push('dependency-cruiser layer parity Node checks must all pass');
  }
  if (report.dependencyCruiser?.layerViolationCount !== 0) {
    failures.push(
      'dependency-cruiser layer parity must have 0 dependency-cruiser layer violations',
    );
  }
  if (report.dependencyCruiser?.layerNewViolationCount !== 0) {
    failures.push(
      'dependency-cruiser layer parity must have 0 new dependency-cruiser layer violations',
    );
  }
}

function validateGithubScorecardTokenPreflight(report) {
  if (!report) return;
  if (report.schemaVersion !== 'collab-github-scorecard-token-preflight/v1') {
    failures.push('GitHub Scorecard token preflight report has unknown schemaVersion');
  }
  if (!report.repoFullName) {
    failures.push('GitHub Scorecard token preflight must record repoFullName');
  }
  if (!Array.isArray(report.findings)) {
    failures.push('GitHub Scorecard token preflight must expose findings');
    return;
  }
  const findings = new Map(report.findings.map(finding => [finding.id, finding]));
  if (!findings.has('github-scorecard-token:repo')) {
    failures.push('GitHub Scorecard token preflight must include repo finding');
  }
  if (!findings.has('github-scorecard-token:value')) {
    failures.push('GitHub Scorecard token preflight must include token value finding');
  }
  if (requireLiveOpenSsf) {
    if (report.ok !== true || report.blockers !== 0) {
      failures.push('GitHub Scorecard token preflight must pass in Woodpecker live mode');
    }
    for (const findingId of [
      'github-scorecard-token:value',
      'github-scorecard-token:rest-repo',
      'github-scorecard-token:rest-commits',
      'github-scorecard-token:graphql-commit-history',
    ]) {
      if (findings.get(findingId)?.status !== 'pass') {
        failures.push(`GitHub Scorecard token preflight must pass ${findingId}`);
      }
    }
  }
}

function validateOpenSsf(report) {
  if (!report) return;
  if (report.reportOnly !== true) failures.push('OpenSSF Scorecard report must remain report-only');
  if (report.ok !== true) failures.push('OpenSSF Scorecard report must be ok');
  if (!report.normalizedPolicyInput || typeof report.normalizedPolicyInput !== 'object') {
    failures.push('OpenSSF Scorecard report must include normalizedPolicyInput');
  }
  if (!report.normalizedPolicyInput?.repo) {
    failures.push('OpenSSF Scorecard normalizedPolicyInput must include repo');
  }
  if (!report.normalizedPolicyInput?.runContext) {
    failures.push('OpenSSF Scorecard normalizedPolicyInput must include runContext');
  }
  if (
    !report.normalizedPolicyInput?.checks ||
    typeof report.normalizedPolicyInput.checks !== 'object' ||
    Array.isArray(report.normalizedPolicyInput.checks)
  ) {
    failures.push('OpenSSF Scorecard normalizedPolicyInput checks must be an object');
  }
  if (requirePolicyCli && report.cliAvailable !== true) {
    failures.push('OpenSSF Scorecard CLI must be available in policy CLI mode');
  }
  if (requireLiveOpenSsf) {
    if (report.status !== 'executed') {
      failures.push(`OpenSSF Scorecard live evidence must be executed, got ${report.status}`);
    }
    if (report.runRequested !== true)
      failures.push('OpenSSF Scorecard live evidence must be requested');
    if (!Array.isArray(report.checks) || report.checks.length === 0) {
      failures.push('OpenSSF Scorecard live evidence must include individual checks');
    }
    if (report.aggregateScore === null || report.aggregateScore === undefined) {
      failures.push('OpenSSF Scorecard live evidence must include aggregateScore as evidence');
    }
    if (report.normalizedPolicyInput?.status !== 'executed') {
      failures.push('OpenSSF Scorecard normalizedPolicyInput must record executed status');
    }
    if (report.normalizedPolicyInput?.runContext !== 'woodpecker') {
      failures.push('OpenSSF Scorecard live evidence must be collected in Woodpecker context');
    }
    for (const check of ['Branch-Protection', 'Code-Review', 'Token-Permissions']) {
      if (typeof report.normalizedPolicyInput?.checks?.[check] !== 'number') {
        failures.push(`OpenSSF Scorecard normalizedPolicyInput must include ${check}`);
      }
    }
  } else if (report.status !== 'executed') {
    warnings.push(
      `OpenSSF Scorecard live evidence is not required in this mode; status=${report.status}`,
    );
  }
}

function validateOpa(report) {
  if (!report) return;
  if (report.reportOnly !== true) failures.push('OPA report must remain report-only');
  if (report.ok !== true) failures.push('OPA report must be ok');
  if (!report.policyDecision || typeof report.policyDecision !== 'object') {
    failures.push('OPA report must expose policyDecision');
  }
  if (requirePolicyCli && report.cliAvailable !== true) {
    failures.push('OPA CLI must be available in policy CLI mode');
  }
  if (requirePolicyCli && report.status !== 'opa-evaluated') {
    failures.push(
      `OPA policy must be evaluated by opa CLI in policy CLI mode, got ${report.status}`,
    );
  }
  if (!report.generatedInputPath) failures.push('OPA report must record generatedInputPath');
  if (!report.policyPath) failures.push('OPA report must record policyPath');
  if (report.policyDecision) {
    if (report.policyDecision.allowGovernanceConstraints !== true) {
      failures.push('OPA policyDecision must allow governance constraints');
    }
    if (report.policyDecision.cicdAllow !== true) {
      failures.push('OPA policyDecision must allow CI/CD governance contract');
    }
    if (report.policyDecision.dependencyCruiserAllow !== true) {
      failures.push('OPA policyDecision must allow dependency-cruiser governance');
    }
    if (report.policyDecision.dependencyCruiserConfigAllow !== true) {
      failures.push('OPA policyDecision must allow dependency-cruiser config governance');
    }
    if (report.policyDecision.dependencyCruiserLayerParityAllow !== true) {
      failures.push('OPA policyDecision must allow dependency-cruiser layer parity');
    }
    for (const [field, message] of [
      ['catalogViolationCount', 'OPA policyDecision must have no catalog violations'],
      ['expiredWaiverCount', 'OPA policyDecision must have no expired waivers'],
      ['cicdMissingCount', 'OPA policyDecision must have no missing CI/CD contract items'],
      [
        'dependencyCruiserStrictViolationCount',
        'OPA policyDecision must have no strict dependency-cruiser violations',
      ],
    ]) {
      if (report.policyDecision[field] !== 0) failures.push(message);
    }
    if (requireLiveOpenSsf) {
      if (report.policyDecision.openssfAllow !== true) {
        warnings.push(
          'OPA policyDecision does not allow OpenSSF threshold promotion yet; current OpenSSF rules remain report-only or warning controls',
        );
      }
      if (report.policyDecision.openssfThresholdViolationCount !== 0) {
        warnings.push(
          `OPA policyDecision recorded ${report.policyDecision.openssfThresholdViolationCount} OpenSSF threshold violation(s) for report-only or warning controls`,
        );
      }
    }
  }
  if (requireLiveOpenSsf) {
    if (report.localPolicyEvaluation?.openssf?.runContext !== 'woodpecker') {
      failures.push('OPA localPolicyEvaluation OpenSSF runContext must be woodpecker');
    }
    if (report.localPolicyEvaluation?.openssf?.liveEvidence !== true) {
      failures.push('OPA localPolicyEvaluation must include OpenSSF live evidence');
    }
    if (report.localPolicyEvaluation?.openssf?.allow !== true) {
      warnings.push(
        'OPA localPolicyEvaluation does not allow OpenSSF threshold promotion yet; threshold findings remain advisory until promoted',
      );
    }
    if (report.localPolicyEvaluation?.cicd?.allow !== true) {
      failures.push('OPA localPolicyEvaluation must allow CI/CD governance contract');
    }
  }
}

function validateGovernanceScorecard(report) {
  if (!report) return;
  if (report.status === 'blocked') {
    failures.push('governance scorecard must not be blocked');
  } else if (report.status !== 'healthy') {
    warnings.push(`governance scorecard status is ${report.status}`);
  }
  if (report.metadataCoverage?.complete !== true) {
    failures.push('governance scorecard metadataCoverage must be complete');
  }
  if (report.metadataCoverage?.coveredRuleCount !== report.metadataCoverage?.ruleCount) {
    failures.push('governance scorecard metadataCoverage must cover every catalog rule');
  }
  const external = new Map(
    (report.externalToolResults ?? []).map(result => [result.ruleId, result]),
  );
  for (const ruleId of [
    'GOV-DEPGRAPH-001',
    'GOV-DEPGRAPH-CONFIG-001',
    'GOV-DEPGRAPH-CYCLE-001',
    'GOV-DEPGRAPH-LAYER-001',
    'GOV-DEPGRAPH-LAYER-PARITY-001',
    'GOV-DEPGRAPH-PROD-TEST-001',
    'GOV-DEPGRAPH-INTERNAL-001',
    'GOV-SECURITY-001',
    'GOV-SECURITY-BRANCH-PROTECTION-001',
    'GOV-SECURITY-CODE-REVIEW-001',
    'GOV-SECURITY-TOKEN-PERMISSIONS-001',
    'GOV-POLICY-001',
  ]) {
    const result = external.get(ruleId);
    if (!result) {
      failures.push(`governance scorecard must include external tool result ${ruleId}`);
      continue;
    }
    if (!allowedExternalModes.has(result.currentMode)) {
      failures.push(`${ruleId}: external tool result has unknown currentMode`);
    }
    if (result.currentMode === 'strict') {
      if (result.blocking !== true) failures.push(`${ruleId}: strict result must be blocking`);
      if (result.failureHandling !== 'strict') {
        failures.push(`${ruleId}: strict result must use strict failureHandling`);
      }
    } else if (result.blocking !== false) {
      failures.push(`${ruleId}: non-strict external tool result must not block`);
    }
    if (!allowedPromotionReviews.has(result.promotionReview)) {
      failures.push(`${ruleId}: external tool result has unknown promotionReview`);
    }
    for (const field of [
      'valueProtected',
      'riskIfFailed',
      'maintenanceCost',
      'reviewCadence',
      'ciSurface',
      'toolRuntime',
      'constraintType',
      'decisionLayer',
      'sourceOfTruth',
      'failureHandling',
      'controlStrength',
    ]) {
      if (!result[field]) failures.push(`${ruleId}: external tool result missing ${field}`);
    }
    if (!Array.isArray(result.replacementCandidateFor)) {
      failures.push(`${ruleId}: external tool result must include replacementCandidateFor array`);
    }
    if (result.toolRuntime === 'dependency-cruiser') {
      if (!Array.isArray(result.ruleFamilies) || result.ruleFamilies.length === 0) {
        failures.push(`${ruleId}: dependency-cruiser result must include related ruleFamilies`);
      }
      if (result.summary.ruleFamilyCount !== result.ruleFamilies.length) {
        failures.push(`${ruleId}: dependency-cruiser result summary must match ruleFamilies`);
      }
      if (result.currentMode === 'strict') {
        if (result.summary.ruleFamilyViolationCount !== 0) {
          failures.push(`${ruleId}: strict dependency-cruiser family must have 0 violations`);
        }
        if (result.summary.ruleFamilyNewViolationCount !== 0) {
          failures.push(`${ruleId}: strict dependency-cruiser family must have 0 new violations`);
        }
      }
    }
    if (result.toolRuntime === 'scorecard' && result.toolRuleFamily) {
      if (result.summary.scorecardThreshold === null) {
        failures.push(`${ruleId}: OpenSSF check result must declare a scorecard threshold`);
      }
      if (result.summary.scorecardCheckPresent === null) {
        failures.push(`${ruleId}: OpenSSF check result must expose check presence`);
      }
      if (result.currentMode === 'strict') {
        if (result.outputStatus !== 'executed') {
          failures.push(`${ruleId}: strict OpenSSF check requires executed live evidence`);
        }
        if (result.summary.scorecardThresholdSatisfied !== true) {
          failures.push(`${ruleId}: strict OpenSSF check must satisfy its threshold`);
        }
      }
    }
  }
}

function validateGovernanceCompletion(report) {
  if (!report) return;
  if (report.ok !== true) failures.push('governance completion report must be internally ok');
  if (!Array.isArray(report.criteria) || report.criteria.length === 0) {
    failures.push('governance completion report must expose criteria');
    return;
  }
  if (
    report.satisfiedCount + report.internalFailureCount + report.evidenceRequiredCount !==
    report.criteria.length
  ) {
    failures.push('governance completion report status counts must match criteria length');
  }
  if (report.criteriaStatusCounts?.satisfied !== report.satisfiedCount) {
    failures.push('governance completion report satisfied count must match criteriaStatusCounts');
  }
  if (report.criteriaStatusCounts?.missing !== report.internalFailureCount) {
    failures.push('governance completion report missing count must match criteriaStatusCounts');
  }
  if (report.criteriaStatusCounts?.evidenceRequired !== report.evidenceRequiredCount) {
    failures.push(
      'governance completion report evidence-required count must match criteriaStatusCounts',
    );
  }
  if (
    !Array.isArray(report.missingCriteria) ||
    report.missingCriteria.length !== report.internalFailureCount
  ) {
    failures.push('governance completion report missingCriteria must match internalFailureCount');
  }
  if (
    !Array.isArray(report.evidenceRequiredCriteria) ||
    report.evidenceRequiredCriteria.length !== report.evidenceRequiredCount
  ) {
    failures.push(
      'governance completion report evidenceRequiredCriteria must match evidenceRequiredCount',
    );
  }
  for (const id of [
    'source-of-truth-selected',
    'inventory-aligned',
    'governance-local-toolchain',
    'dependency-cruiser-classified',
    'pre-route-workflow-evidence',
    'opa-policy-inputs',
    'woodpecker-governance-policy-workflow',
    'catalog-metadata-complete',
  ]) {
    if (!report.criteria.some(item => item.id === id)) {
      failures.push(`governance completion report must include criterion ${id}`);
    }
  }
  if (report.internalFailureCount !== 0) {
    failures.push('governance completion report must have no internal failures');
  }
  if (report.status === 'incomplete') {
    failures.push('governance completion report must not be incomplete');
  }
  validateGovernanceCompletionMarkdown(report);
}

function validateGovernanceCompletionMarkdown(report) {
  if (!report.markdownPath) {
    failures.push('governance completion report must expose markdownPath');
    return;
  }

  const markdown = readOptionalText(report.markdownPath);
  if (!markdown) {
    failures.push('governance completion markdown report must exist');
    return;
  }

  for (const requiredText of [
    '# Governance Completion Report',
    '## Criteria',
    '## Remaining Evidence',
    '## Reports',
  ]) {
    if (!markdown.includes(requiredText)) {
      failures.push(`governance completion markdown report must include ${requiredText}`);
    }
  }

  for (const criterion of report.criteria ?? []) {
    if (!markdown.includes(criterion.id)) {
      failures.push(`${criterion.id}: governance completion markdown must list criterion`);
    }
  }
}

function validateWoodpeckerEnvironment() {
  if (!process.env.CI_REPO && !process.env.CI_REPO_NAME) {
    failures.push('Woodpecker validation requires CI_REPO or CI_REPO_NAME');
  }
  if (!process.env.GITHUB_AUTH_TOKEN && !process.env.GITHUB_TOKEN) {
    failures.push('Woodpecker validation requires GitHub token env for Scorecard live evidence');
  }
  if (process.env.GOVERNANCE_OPENSSF_RUN_CONTEXT !== 'woodpecker') {
    failures.push('Woodpecker validation requires GOVERNANCE_OPENSSF_RUN_CONTEXT=woodpecker');
  }
}
