#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { moduleBoundaries } from '../../../config/workspace/project-structure/module-boundary-map.mjs';
import { dependencyCruiserRuleFamilies } from './dependency-cruiser-rule-families.mjs';

const projectRoot = resolve('.');
const outputPath = resolve(projectRoot, '.tmp/governance/dependency-cruiser/report.json');
const configPath = 'governance/tools/dependency-cruiser/dependency-cruiser.config.cjs';
const baselinePath = 'governance/tools/dependency-cruiser/dependency-cruiser-baseline.json';
const baseline = readJsonIfPresent(baselinePath) ?? { knownViolations: [] };
const roots = [
  ...moduleBoundaries
    .map(boundary => boundary.currentPath)
    .filter(path => path.startsWith('apps/components/')),
  'shared',
  'config',
].filter((path, index, all) => all.indexOf(path) === index);

const result = spawnSync(
  resolve(projectRoot, 'node_modules/.bin/depcruise'),
  ['--config', configPath, '--output-type', 'json', ...roots],
  {
    cwd: projectRoot,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 32,
  },
);

let parsed = null;
try {
  parsed = result.stdout ? JSON.parse(result.stdout) : null;
} catch (error) {
  parsed = null;
}

const violations = parsed?.summary?.violations ?? [];
const classifiedViolations = classifyViolations(violations, baseline.knownViolations ?? []);
const newViolations = classifiedViolations.filter(violation => violation.baselineStatus === 'new');
const knownViolations = classifiedViolations.filter(
  violation => violation.baselineStatus === 'known',
);
const retiredBaselineViolations = retiredViolations(
  baseline.knownViolations ?? [],
  classifiedViolations,
);
const ruleFamilies = summarizeRuleFamilies(
  classifiedViolations,
  retiredBaselineViolations,
  dependencyCruiserRuleFamilies,
);
const report = {
  tool: 'dependency-cruiser',
  ok: result.error ? false : true,
  reportOnly: true,
  exitStatus: result.status,
  command: `depcruise --config ${configPath} --output-type json ${roots.join(' ')}`,
  roots,
  configPath,
  baselinePath,
  baselineKnownCount: baseline.knownViolations?.length ?? 0,
  summary: parsed?.summary ?? null,
  violationCount: violations.length,
  knownViolationCount: knownViolations.length,
  newViolationCount: newViolations.length,
  retiredBaselineViolationCount: retiredBaselineViolations.length,
  ruleFamilies,
  classifiedViolations,
  newViolations,
  retiredBaselineViolations,
  constraintInterpretation: {
    sourceOfTruth: 'dependency-cruiser',
    mode: 'report-only',
    promotionStatus:
      newViolations.length === 0
        ? 'baseline-stable'
        : 'new-findings-require-review-before-promotion',
    replacementCandidates: [
      'governance/hexagonal-architecture/component-layer-dependency-fitness.mjs',
      'governance/hexagonal-architecture/composition-boundary-fitness.mjs',
      'governance/ddd/context-map-fitness.mjs',
      'governance/public-surfaces/package-public-import-fitness.mjs',
    ],
  },
  violations,
  stderr: result.stderr.trim(),
  parseError: parsed ? null : result.stdout.slice(0, 2000),
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);

if (result.error) {
  console.warn(`[dependency-cruiser] unavailable: ${result.error.message}`);
} else {
  console.log(
    `[dependency-cruiser] report-only violations: ${violations.length} ` +
      `(known=${knownViolations.length} new=${newViolations.length})`,
  );
}

function readJsonIfPresent(path) {
  const absolutePath = resolve(projectRoot, path);
  return existsSync(absolutePath) ? JSON.parse(readFileSync(absolutePath, 'utf8')) : null;
}

function classifyViolations(violations, baselineViolations) {
  const baselineByKey = new Map(
    baselineViolations.map(violation => [violationKey(violation), violation]),
  );
  return violations.map(violation => {
    const normalized = normalizeViolation(violation);
    const baselineEntry = baselineByKey.get(violationKey(normalized));
    return {
      ...normalized,
      baselineStatus: baselineEntry ? 'known' : 'new',
      baselineReviewStatus: baselineEntry?.status ?? null,
      owner: baselineEntry?.owner ?? null,
    };
  });
}

function normalizeViolation(violation) {
  return {
    type: violation.type ?? null,
    rule: violation.rule?.name ?? null,
    severity: violation.rule?.severity ?? null,
    from: violation.from,
    to: violation.to,
    dependencyTypes: violation.dependencyTypes ?? [],
    cycle:
      violation.cycle?.map(item => ({
        name: item.name,
        dependencyTypes: item.dependencyTypes ?? [],
      })) ?? [],
  };
}

function retiredViolations(baselineViolations, classifiedViolations) {
  const currentKeys = new Set(classifiedViolations.map(violation => violationKey(violation)));
  return baselineViolations
    .filter(violation => !currentKeys.has(violationKey(violation)))
    .map(violation => ({
      rule: violation.rule,
      from: violation.from,
      to: violation.to,
      baselineReviewStatus: violation.status,
      owner: violation.owner,
    }));
}

function summarizeRuleFamilies(
  classifiedViolations,
  retiredBaselineViolations,
  configuredFamilies,
) {
  const families = new Map(
    configuredFamilies.map(family => [
      family.rule,
      {
        rule: family.rule,
        governanceRuleId: family.governanceRuleId,
        constraintFamily: family.constraintFamily,
        promotionMode: family.promotionMode,
        severity: null,
        violationCount: 0,
        knownViolationCount: 0,
        newViolationCount: 0,
        retiredBaselineViolationCount: 0,
        promotionCandidate: false,
      },
    ]),
  );
  for (const violation of classifiedViolations) {
    const family = families.get(violation.rule) ?? {
      rule: violation.rule,
      governanceRuleId: null,
      constraintFamily: 'uncataloged',
      promotionMode: 'review-required',
      severity: violation.severity,
      violationCount: 0,
      knownViolationCount: 0,
      newViolationCount: 0,
      retiredBaselineViolationCount: 0,
      promotionCandidate: false,
    };
    if (!family.severity) family.severity = violation.severity;
    family.violationCount += 1;
    if (violation.baselineStatus === 'known') family.knownViolationCount += 1;
    if (violation.baselineStatus === 'new') family.newViolationCount += 1;
    families.set(violation.rule, family);
  }
  for (const violation of retiredBaselineViolations) {
    const family = families.get(violation.rule) ?? {
      rule: violation.rule,
      governanceRuleId: null,
      constraintFamily: 'uncataloged',
      promotionMode: 'review-required',
      severity: null,
      violationCount: 0,
      knownViolationCount: 0,
      newViolationCount: 0,
      retiredBaselineViolationCount: 0,
      promotionCandidate: false,
    };
    family.retiredBaselineViolationCount += 1;
    families.set(violation.rule, family);
  }
  return [...families.values()].map(family => ({
    ...family,
    promotionCandidate: family.violationCount === 0 && family.retiredBaselineViolationCount === 0,
  }));
}

function violationKey(violation) {
  return [violation.rule, violation.from, violation.to].join('|');
}
