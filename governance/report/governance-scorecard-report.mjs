#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const projectRoot = resolve('.');
const catalog = readJson('governance/catalog/governance-rule-catalog.json');
const reportPath = resolve(projectRoot, '.tmp/governance/governance-scorecard.json');
const reportOutputPath = '.tmp/governance/governance-scorecard.json';
const openSsfThresholds = {
  'Branch-Protection': 7,
  'Code-Review': 8,
  'Token-Permissions': 8,
};

const categories = new Map();
const blockingViolations = [];
const missingReports = [];
const externalToolResults = [];
const ruleIntentSummary = [];
const metadataCoverage = {
  requiredFields: [
    'sourceOfTruth',
    'failureHandling',
    'constraintType',
    'decisionLayer',
    'controlStrength',
    'replacementCandidateFor',
  ],
  missing: [],
};

for (const rule of catalog.rules) {
  const bucket = categories.get(rule.category) ?? {
    category: rule.category,
    ruleCount: 0,
    strictCount: 0,
    reportOnlyCount: 0,
    missingReportCount: 0,
    maintenanceCost: {},
    reviewCadence: {},
    ciSurface: {},
    toolRuntime: {},
    score: 100,
  };
  bucket.ruleCount += 1;
  if (rule.currentMode === 'strict') bucket.strictCount += 1;
  if (rule.currentMode !== 'strict') bucket.reportOnlyCount += 1;
  increment(bucket.maintenanceCost, rule.maintenanceCost);
  increment(bucket.reviewCadence, rule.reviewCadence);
  increment(bucket.ciSurface, rule.ciSurface);
  increment(bucket.toolRuntime, rule.toolRuntime);
  if (
    rule.outputPath &&
    rule.outputPath !== reportOutputPath &&
    !existsSync(resolve(projectRoot, rule.outputPath))
  ) {
    bucket.missingReportCount += 1;
    missingReports.push({ ruleId: rule.id, outputPath: rule.outputPath });
  }
  const missingMetadata = missingGovernanceMetadata(rule);
  if (missingMetadata.length > 0) {
    metadataCoverage.missing.push({ ruleId: rule.id, fields: missingMetadata });
  }
  ruleIntentSummary.push({
    ruleId: rule.id,
    category: rule.category,
    currentMode: rule.currentMode,
    blocking: rule.blocking,
    valueProtected: rule.valueProtected ?? null,
    riskIfFailed: rule.riskIfFailed ?? null,
    maintenanceCost: rule.maintenanceCost ?? null,
    reviewCadence: rule.reviewCadence ?? null,
    ciSurface: rule.ciSurface ?? null,
    toolRuntime: rule.toolRuntime ?? null,
    constraintType: rule.constraintType ?? null,
    decisionLayer: rule.decisionLayer ?? null,
    sourceOfTruth: rule.sourceOfTruth ?? null,
    failureHandling: rule.failureHandling ?? null,
    controlStrength: rule.controlStrength ?? null,
    toolRuleFamily: rule.toolRuleFamily ?? null,
    replacementCandidateFor: rule.replacementCandidateFor ?? [],
  });
  if (
    rule.id.startsWith('GOV-DEPGRAPH-') ||
    rule.id.startsWith('GOV-SECURITY-') ||
    rule.id.startsWith('GOV-POLICY-')
  ) {
    const toolResult = externalToolResult(rule);
    externalToolResults.push(toolResult);
    const blockingViolation = externalToolBlockingViolation(toolResult);
    if (blockingViolation) blockingViolations.push(blockingViolation);
  }
  categories.set(rule.category, bucket);
}

for (const bucket of categories.values()) {
  bucket.score = Math.max(0, 100 - bucket.missingReportCount * 10);
}

const activeCategories = [...categories.values()];
const score = activeCategories.length
  ? Math.round(
      activeCategories.reduce((sum, bucket) => sum + bucket.score, 0) / activeCategories.length,
    )
  : 100;
const status = blockingViolations.length > 0 ? 'blocked' : score >= 80 ? 'healthy' : 'at-risk';

const report = {
  score,
  status,
  blockingViolations,
  missingReports,
  metadataCoverage: {
    ...metadataCoverage,
    ruleCount: catalog.rules.length,
    coveredRuleCount: catalog.rules.length - metadataCoverage.missing.length,
    complete: metadataCoverage.missing.length === 0,
  },
  externalToolResults,
  ruleIntentSummary,
  categories: activeCategories,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(`[governance scorecard] ${status} (${score})`);

function readJson(path) {
  return JSON.parse(readFileSync(resolve(projectRoot, path), 'utf8'));
}

function missingGovernanceMetadata(rule) {
  return metadataCoverage.requiredFields.filter(field => {
    const value = rule[field];
    if (field === 'replacementCandidateFor') return !Array.isArray(value);
    return value === undefined || value === null || value === '';
  });
}

function externalToolResult(rule) {
  const outputPath = rule.outputPath ? resolve(projectRoot, rule.outputPath) : null;
  const output =
    outputPath && existsSync(outputPath) ? JSON.parse(readFileSync(outputPath, 'utf8')) : null;
  const relatedRuleFamilies = dependencyCruiserRuleFamilies(output, rule);
  const openSsfCheck = openSsfScorecardCheck(output, rule);
  return {
    ruleId: rule.id,
    name: rule.name,
    currentMode: rule.currentMode,
    blocking: rule.blocking,
    valueProtected: rule.valueProtected ?? null,
    riskIfFailed: rule.riskIfFailed ?? null,
    maintenanceCost: rule.maintenanceCost ?? null,
    reviewCadence: rule.reviewCadence ?? null,
    ciSurface: rule.ciSurface ?? null,
    toolRuntime: rule.toolRuntime ?? null,
    constraintType: rule.constraintType ?? null,
    decisionLayer: rule.decisionLayer ?? null,
    sourceOfTruth: rule.sourceOfTruth ?? null,
    failureHandling: rule.failureHandling ?? null,
    controlStrength: rule.controlStrength ?? null,
    toolRuleFamily: rule.toolRuleFamily ?? null,
    replacementCandidateFor: rule.replacementCandidateFor ?? [],
    promotionReview: rule.promotionReview ?? 'unreviewed',
    outputPath: rule.outputPath ?? null,
    outputStatus: output?.status ?? null,
    outputOk: output?.ok ?? null,
    summary: {
      violationCount: output?.violationCount ?? null,
      knownViolationCount: output?.knownViolationCount ?? null,
      newViolationCount: output?.newViolationCount ?? null,
      retiredBaselineViolationCount: output?.retiredBaselineViolationCount ?? null,
      ruleFamilyCount: relatedRuleFamilies.length,
      ruleFamilyViolationCount: sum(relatedRuleFamilies, 'violationCount'),
      ruleFamilyKnownViolationCount: sum(relatedRuleFamilies, 'knownViolationCount'),
      ruleFamilyNewViolationCount: sum(relatedRuleFamilies, 'newViolationCount'),
      ruleFamilyRetiredBaselineViolationCount: sum(
        relatedRuleFamilies,
        'retiredBaselineViolationCount',
      ),
      ruleFamilyPromotionCandidate:
        relatedRuleFamilies.length > 0
          ? relatedRuleFamilies.every(family => family.promotionCandidate === true)
          : null,
      aggregateScore: output?.aggregateScore ?? null,
      scorecardCheck: openSsfCheck?.name ?? null,
      scorecardCheckPresent: openSsfCheck
        ? true
        : rule.toolRuntime === 'scorecard' && rule.toolRuleFamily
          ? false
          : null,
      scorecardScore: openSsfCheck?.score ?? null,
      scorecardThreshold: openSsfScorecardThreshold(rule),
      scorecardThresholdSatisfied: openSsfScorecardThresholdSatisfied(rule, openSsfCheck),
      cliAvailable: output?.cliAvailable ?? null,
      localPolicyEvaluation: output?.localPolicyEvaluation ?? null,
    },
    ruleFamilies: relatedRuleFamilies,
  };
}

function dependencyCruiserRuleFamilies(output, rule) {
  if (rule.toolRuntime !== 'dependency-cruiser') return [];
  const families = output?.ruleFamilies ?? [];
  if (rule.toolRuleFamily === 'all') return families;
  if (rule.toolRuleFamily) {
    return families.filter(
      family =>
        family.rule === rule.toolRuleFamily ||
        family.constraintFamily === rule.toolRuleFamily ||
        family.governanceRuleId === rule.id,
    );
  }
  return families;
}

function openSsfScorecardCheck(output, rule) {
  if (rule.toolRuntime !== 'scorecard' || !rule.toolRuleFamily) return null;
  return (output?.checks ?? []).find(check => check.name === rule.toolRuleFamily) ?? null;
}

function openSsfScorecardThreshold(rule) {
  if (rule.toolRuntime !== 'scorecard' || !rule.toolRuleFamily) return null;
  return openSsfThresholds[rule.toolRuleFamily] ?? null;
}

function openSsfScorecardThresholdSatisfied(rule, check) {
  const threshold = openSsfScorecardThreshold(rule);
  if (threshold === null) return null;
  if (!check || typeof check.score !== 'number') return false;
  return check.score >= threshold;
}

function externalToolBlockingViolation(result) {
  if (result.currentMode !== 'strict' || result.blocking !== true) return null;
  if (result.toolRuntime === 'dependency-cruiser') {
    const violationCount = result.summary.ruleFamilyViolationCount ?? 0;
    const newViolationCount = result.summary.ruleFamilyNewViolationCount ?? 0;
    if (violationCount > 0 || newViolationCount > 0) {
      return {
        ruleId: result.ruleId,
        name: result.name,
        reason: 'strict dependency-cruiser rule family has violations',
        violationCount,
        newViolationCount,
        toolRuleFamily: result.toolRuleFamily,
      };
    }
  }
  if (result.toolRuntime === 'scorecard') {
    if (result.outputStatus !== 'executed') {
      return {
        ruleId: result.ruleId,
        name: result.name,
        reason: 'strict OpenSSF Scorecard rule requires live executed evidence',
        outputPath: result.outputPath,
      };
    }
    if (result.summary.scorecardThresholdSatisfied === false) {
      return {
        ruleId: result.ruleId,
        name: result.name,
        reason: 'strict OpenSSF Scorecard check is below project threshold',
        scorecardCheck: result.summary.scorecardCheck,
        scorecardScore: result.summary.scorecardScore,
        scorecardThreshold: result.summary.scorecardThreshold,
      };
    }
  }
  if (result.outputOk === false) {
    return {
      ruleId: result.ruleId,
      name: result.name,
      reason: 'strict external tool report is not ok',
      outputPath: result.outputPath,
    };
  }
  return null;
}

function sum(rows, key) {
  return rows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
}

function increment(bucket, key) {
  if (!key) return;
  bucket[key] = (bucket[key] ?? 0) + 1;
}
