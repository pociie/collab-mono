#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const reportPath = 'resources/fixtures/metrics/refactor-coupling-report.json';
const markdownPath = 'resources/fixtures/metrics/refactor-coupling-report.md';
const governanceReportPath = '.tmp/governance/refactor-coupling/report.json';
const governanceMarkdownPath = '.tmp/governance/refactor-coupling/report.md';
const observerPublicJson = 'apps/web/metrix-observer/public/metrics/refactor-coupling-report.json';
const failOnError = process.argv.includes('--fail-on-error');

const fitnessCommands = [
  {
    id: 'governance',
    moduleId: 'workspace-boundaries',
    command: 'node governance/governance-fitness.mjs',
  },
];

main();

function main() {
  ensureBaseReport();
  const report = readJson(reportPath);
  const configuredFitness = fitnessCommands.map(runFitness);
  const configuredByModule = new Map(configuredFitness.map(result => [result.moduleId, result]));
  const reportModuleIds = new Set(report.modules.map(module => module.id));
  const fitness = report.modules
    .map(
      module =>
        configuredByModule.get(module.id) ?? {
          id: module.id,
          moduleId: module.id,
          status: 'not_configured',
          command: '',
          summary: 'No module fitness command configured.',
          durationMs: 0,
          timedOut: false,
          output: '',
        },
    )
    .concat(configuredFitness.filter(result => !reportModuleIds.has(result.moduleId)));
  const fitnessByModule = new Map(fitness.map(result => [result.moduleId, result]));

  const modules = report.modules.map(module => {
    const result = fitnessByModule.get(module.id);
    if (!result) return { ...module, hasFitness: false };
    const score = result.status === 'fail' ? Math.max(0, module.score - 20) : module.score;
    return {
      ...module,
      hasFitness: result.status !== 'not_configured',
      fitnessStatus: result.status === 'fail' ? 'fail' : module.fitnessStatus,
      score,
    };
  });

  const merged = {
    ...report,
    generatedAt: new Date().toISOString(),
    summary: {
      ...report.summary,
      averageScore: modules.length
        ? Math.round(modules.reduce((sum, module) => sum + module.score, 0) / modules.length)
        : 0,
      failCount: modules.filter(module => module.fitnessStatus === 'fail').length,
      warnCount: modules.filter(module => module.fitnessStatus === 'warn').length,
      fitnessFailureCount: fitness.filter(result => result.status === 'fail').length,
      fitnessWarningCount: fitness.filter(result => result.status === 'warn').length,
      modulesWithFitnessCount: modules.filter(module => module.hasFitness).length,
      modulesMissingFitnessCount: modules.filter(module => !module.hasFitness).length,
    },
    modules,
    fitness,
  };

  writeFileSync(absolute(reportPath), `${JSON.stringify(merged, null, 2)}\n`);
  writeFileSync(absolute(markdownPath), markdownFor(merged));
  ensureDirectory(dirname(absolute(governanceReportPath)));
  writeFileSync(absolute(governanceReportPath), `${JSON.stringify(merged, null, 2)}\n`);
  writeFileSync(absolute(governanceMarkdownPath), markdownFor(merged));
  ensureDirectory(dirname(absolute(observerPublicJson)));
  writeFileSync(absolute(observerPublicJson), `${JSON.stringify(merged, null, 2)}\n`);
  console.log(`Refactor fitness results merged: ${reportPath}`);
  console.log(`Governance refactor fitness results merged: ${governanceReportPath}`);

  if (failOnError && fitness.some(result => result.status === 'fail')) {
    process.exitCode = 1;
  }
}

function ensureBaseReport() {
  if (existsSync(absolute(reportPath))) return;
  const result = spawnSync('node', ['governance/refactor-coupling/refactor-coupling-report.mjs'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`Unable to create base refactor report:\n${result.stderr || result.stdout}`);
  }
}

function runFitness(input) {
  const startedAt = Date.now();
  const [bin, ...args] = input.command.split(/\s+/);
  const result = spawnSync(bin, args, {
    cwd: projectRoot,
    encoding: 'utf8',
    timeout: 20000,
  });
  const timedOut = Boolean(result.error && result.error.code === 'ETIMEDOUT');
  const status = result.status === 0 && !timedOut ? 'pass' : 'fail';
  const output = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
  return {
    id: input.id,
    moduleId: input.moduleId,
    status,
    command: input.command,
    summary:
      output.split(/\r?\n/).filter(Boolean).at(-1) ??
      (status === 'pass' ? 'Fitness passed' : 'Fitness failed'),
    durationMs: Date.now() - startedAt,
    timedOut,
    output: output.slice(0, 4000),
  };
}

function markdownFor(report) {
  const lines = [
    '# Refactor Coupling Report',
    '',
    `Generated: ${report.generatedAt}`,
    '',
    '## Summary',
    '',
    `- Average score: ${report.summary.averageScore}`,
    `- Modules: ${report.summary.moduleCount}`,
    `- Cycles: ${report.summary.cycleCount}`,
    `- Forbidden dependencies: ${report.summary.forbiddenDependencyCount}`,
    `- Encapsulation violations: ${report.summary.encapsulationViolationCount}`,
    `- Hotspots: ${report.summary.hotspotCount}`,
    `- Fitness failures: ${report.summary.fitnessFailureCount ?? 0}`,
    '',
    '## Modules',
    '',
    '| Module | Score | Fan-in | Fan-out | Instability | Abstractness | Distance | Cycles | Violations | Fitness |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
    ...report.modules.map(
      module =>
        `| ${module.id} | ${module.score} | ${module.fanIn} | ${module.fanOut} | ${module.instability} | ${module.abstractness} | ${module.distanceFromMainSequence} | ${module.circularDependencyCount} | ${module.encapsulationViolationCount} | ${module.fitnessStatus} |`,
    ),
    '',
    '## Fitness',
    '',
    ...(report.fitness ?? []).map(
      result => `- **${result.status}** ${result.id}: \`${result.command}\` - ${result.summary}`,
    ),
    '',
    '## Hotspots',
    '',
    ...report.hotspots
      .slice(0, 30)
      .map(
        item =>
          `- **${item.severity}** ${item.moduleId}: \`${item.file}\` ${item.reason} ${item.value}/${item.threshold} - ${item.suggestion}`,
      ),
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function readJson(path) {
  return JSON.parse(readFileSync(absolute(path), 'utf8'));
}

function absolute(path) {
  return resolve(projectRoot, path);
}

function ensureDirectory(directory) {
  if (!existsSync(directory)) mkdirSync(directory, { recursive: true });
}
