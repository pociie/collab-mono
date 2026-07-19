#!/usr/bin/env node

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const projectRoot = resolve('.');
const catalogPath = resolve(projectRoot, 'governance/catalog/governance-rule-catalog.json');
const reportPath = resolve(projectRoot, '.tmp/governance/catalog-report.json');

const allowedModes = new Set([
  'strict',
  'report-only',
  'warning',
  'advisory',
  'planned-report-only',
]);
const allowedCategories = new Set([
  'architecture',
  'ddd',
  'documentation',
  'environment',
  'governance-process',
  'harness',
  'hexagonal-architecture',
  'module-boundaries',
  'public-surfaces',
  'refactor-coupling',
  'security',
  'typescript',
  'web',
]);
const allowedMaintenanceCosts = new Set(['low', 'medium', 'high']);
const allowedReviewCadences = new Set(['per-slice', 'per-pr', 'weekly', 'per-release']);
const allowedCiSurfaces = new Set([
  'local',
  'woodpecker-docker',
  'woodpecker-local',
  'github',
  'manual',
]);
const allowedToolRuntimes = new Set(['node', 'python', 'scorecard', 'opa', 'dependency-cruiser']);
const allowedPromotionReviews = new Set([
  'keep-report-only',
  'warning',
  'strict-candidate',
  'retire',
]);
const allowedConstraintTypes = new Set([
  'import-graph',
  'package-metadata',
  'policy-decision',
  'security-posture',
  'cicd-contract',
]);
const allowedDecisionLayers = new Set(['framework', 'team', 'individual']);
const allowedSourceOfTruth = new Set([
  'node',
  'dependency-cruiser',
  'openssf-scorecard',
  'opa',
  'woodpecker',
]);
const allowedFailureHandling = new Set([
  'report-only',
  'warning',
  'strict',
  'hard-gate',
  'waiver-required',
]);
const allowedControlStrengths = new Set(['S', 'M', 'L', 'XL']);

const failures = [];
const warnings = [];

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
const rules = Array.isArray(catalog.rules) ? catalog.rules : [];
const byId = new Map();
const byScript = new Map();

for (const rule of rules) {
  validateRule(rule);
  if (rule.id) {
    if (byId.has(rule.id)) failures.push(`duplicate rule id: ${rule.id}`);
    byId.set(rule.id, rule);
  }
  if (rule.script) {
    const existing = byScript.get(rule.script);
    if (existing && !canShareScript(existing, rule)) {
      failures.push(`duplicate rule script: ${rule.script}`);
    }
    byScript.set(rule.script, rule);
  }
}

for (const script of governanceScripts()) {
  if (!byScript.has(script)) {
    failures.push(`${script}: governance script is missing from rule catalog`);
  }
}

const report = {
  ok: failures.length === 0,
  ruleCount: rules.length,
  failures,
  warnings,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

if (warnings.length > 0) {
  console.warn('[governance catalog] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0) {
  console.error('[governance catalog] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`[governance catalog] ok (${rules.length} rules)`);
}

function validateRule(rule) {
  for (const field of [
    'id',
    'name',
    'category',
    'owner',
    'script',
    'scopeSource',
    'defaultMode',
    'currentMode',
    'blocking',
    'evidence',
    'promotionCriteria',
    'waiverPolicy',
    'valueProtected',
    'riskIfFailed',
    'maintenanceCost',
    'reviewCadence',
    'ciSurface',
    'toolRuntime',
  ]) {
    if (rule[field] === undefined || rule[field] === null || rule[field] === '') {
      failures.push(`${rule.id ?? '<missing-id>'}: missing required field ${field}`);
    }
  }

  if (rule.category && !allowedCategories.has(rule.category)) {
    failures.push(`${rule.id}: unknown category ${rule.category}`);
  }
  if (rule.defaultMode && !allowedModes.has(rule.defaultMode)) {
    failures.push(`${rule.id}: unknown defaultMode ${rule.defaultMode}`);
  }
  if (rule.currentMode && !allowedModes.has(rule.currentMode)) {
    failures.push(`${rule.id}: unknown currentMode ${rule.currentMode}`);
  }
  if (!Array.isArray(rule.evidence) || rule.evidence.length === 0) {
    failures.push(`${rule.id}: evidence must be a non-empty array`);
  }
  if (rule.maintenanceCost && !allowedMaintenanceCosts.has(rule.maintenanceCost)) {
    failures.push(`${rule.id}: unknown maintenanceCost ${rule.maintenanceCost}`);
  }
  if (rule.reviewCadence && !allowedReviewCadences.has(rule.reviewCadence)) {
    failures.push(`${rule.id}: unknown reviewCadence ${rule.reviewCadence}`);
  }
  if (rule.ciSurface && !allowedCiSurfaces.has(rule.ciSurface)) {
    failures.push(`${rule.id}: unknown ciSurface ${rule.ciSurface}`);
  }
  if (rule.toolRuntime && !allowedToolRuntimes.has(rule.toolRuntime)) {
    failures.push(`${rule.id}: unknown toolRuntime ${rule.toolRuntime}`);
  }
  if (rule.currentMode === 'strict' && (!rule.valueProtected || !rule.riskIfFailed)) {
    failures.push(`${rule.id}: strict rule must describe valueProtected and riskIfFailed`);
  }
  if (isExternalToolRule(rule) && (!rule.ciSurface || !rule.toolRuntime || !rule.reviewCadence)) {
    failures.push(`${rule.id}: external tool-backed rule must describe CI surface and cadence`);
  }
  validateConstraintMetadata(rule);
  if (isExternalToolRule(rule) && !allowedPromotionReviews.has(rule.promotionReview)) {
    failures.push(
      `${rule.id}: external tool-backed rule must set promotionReview to keep-report-only, warning, strict-candidate, or retire`,
    );
  }
  if (rule.currentMode !== 'strict' && !rule.outputPath) {
    warnings.push(`${rule.id}: non-strict rule has no outputPath`);
  }
  if (rule.currentMode === 'strict' && rule.blocking !== true) {
    failures.push(`${rule.id}: strict rule must be blocking`);
  }
  if (rule.script && !existsSync(resolve(projectRoot, rule.script))) {
    failures.push(`${rule.id}: script does not exist: ${rule.script}`);
  }
}

function validateConstraintMetadata(rule) {
  for (const field of [
    'constraintType',
    'decisionLayer',
    'sourceOfTruth',
    'failureHandling',
    'controlStrength',
    'replacementCandidateFor',
  ]) {
    if (rule[field] === undefined || rule[field] === null || rule[field] === '') {
      failures.push(`${rule.id}: governance constraint missing ${field}`);
    }
  }

  if (rule.constraintType && !allowedConstraintTypes.has(rule.constraintType)) {
    failures.push(`${rule.id}: unknown constraintType ${rule.constraintType}`);
  }
  if (rule.decisionLayer && !allowedDecisionLayers.has(rule.decisionLayer)) {
    failures.push(`${rule.id}: unknown decisionLayer ${rule.decisionLayer}`);
  }
  if (rule.sourceOfTruth && !allowedSourceOfTruth.has(rule.sourceOfTruth)) {
    failures.push(`${rule.id}: unknown sourceOfTruth ${rule.sourceOfTruth}`);
  }
  if (rule.failureHandling && !allowedFailureHandling.has(rule.failureHandling)) {
    failures.push(`${rule.id}: unknown failureHandling ${rule.failureHandling}`);
  }
  if (rule.controlStrength && !allowedControlStrengths.has(rule.controlStrength)) {
    failures.push(`${rule.id}: unknown controlStrength ${rule.controlStrength}`);
  }
  if (!Array.isArray(rule.replacementCandidateFor)) {
    failures.push(`${rule.id}: replacementCandidateFor must be an array`);
  }
  if (rule.sourceOfTruth === 'dependency-cruiser' && !rule.toolRuleFamily) {
    failures.push(`${rule.id}: dependency-cruiser constraint must declare toolRuleFamily`);
  }
}

function isExternalToolRule(rule) {
  return ['dependency-cruiser', 'scorecard', 'opa'].includes(rule.toolRuntime);
}

function canShareScript(left, right) {
  if (left.script !== right.script) return false;
  if (!isExternalToolRule(left) || !isExternalToolRule(right)) return false;
  return left.outputPath && left.outputPath === right.outputPath;
}

function governanceScripts() {
  const scripts = [];
  const visit = directory => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      const rel = relative(projectRoot, path);
      if (entry.isDirectory()) {
        if (entry.name === 'lib') continue;
        visit(path);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith('.mjs')) continue;
      if (rel.endsWith('/fixture.mjs')) continue;
      if (rel.endsWith('/dependency-cruiser-rule-families.mjs')) continue;
      if (rel === 'governance/module-boundaries/module-boundary-map.mjs') continue;
      scripts.push(rel);
    }
  };
  visit(resolve(projectRoot, 'governance'));
  return scripts.sort();
}
