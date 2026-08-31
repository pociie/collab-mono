#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  ciPipeline,
  pipelineProfileForEnvironment,
  taskAppliesToProfile,
  taskById,
  taskCommand,
} from '../../pipeline/definition.mjs';
import { resolveAffectedContext } from '../../pipeline/affected.mjs';
import { taskEvidenceSchema, validateContract } from '../../pipeline/contracts.mjs';
import { createTaskEvidence } from '../../pipeline/evidence.mjs';

const taskId = process.argv[2];
const task = taskById(taskId);
if (!task) {
  console.error(`[run-pipeline-task] unknown task: ${taskId ?? '<missing>'}`);
  process.exit(2);
}

const profile = pipelineProfileForEnvironment();
if (!taskAppliesToProfile(task, profile.id)) {
  console.error(`[run-pipeline-task] task=${task.id} is not active for profile=${profile.id}`);
  process.exit(2);
}

const useAffected = task.affected && affectedExecutionRequested(profile);
const preserveGlobalImpact = useAffected && task.globalImpactExecution === 'changed-packages';
const affectedContext = useAffected
  ? resolveAffectedContext({ globalImpactMode: preserveGlobalImpact ? 'preserve' : 'expand' })
  : null;
const resolvedCommand = taskCommand(task, profile);
const commandArgs = [
  ...resolvedCommand.slice(1),
  ...(useAffected ? ['--affected'] : []),
  ...(preserveGlobalImpact ? ['--preserve-global-impact'] : []),
];
const startedAt = new Date();
const startedNs = process.hrtime.bigint();

console.log(
  `[run-pipeline-task] profile=${profile.id} task=${task.id} mode=${affectedContext?.mode ?? 'full'} command=${resolvedCommand[0]} ${commandArgs.join(' ')}`,
);

const result = spawnSync(resolvedCommand[0], commandArgs, {
  cwd: resolve('.'),
  env: process.env,
  stdio: 'inherit',
  shell: false,
});
const exitCode = result.error ? 1 : (result.status ?? 1);
const finishedAt = new Date();
const report = createTaskEvidence({
  subject: {
    gitSha: commitSha() ?? 'unresolved',
    repository: process.env.CI_REPO ?? repositoryFromGit(),
    branch: process.env.CI_COMMIT_SOURCE_BRANCH ?? process.env.CI_COMMIT_BRANCH ?? currentBranch(),
  },
  pipelineId: ciPipeline.id,
  pipelineRunId: pipelineRunId(),
  profileId: profile.id,
  decisionKind: profile.decisionKind,
  taskId: task.id,
  required: task.required,
  declaredExecutionMode: profile.executionMode,
  resolvedExecutionMode: affectedContext?.mode ?? 'full',
  openSsfEvidenceMaxAgeSeconds: profile.openSsfEvidenceMaxAgeSeconds,
  command: [resolvedCommand[0], ...commandArgs],
  affectedContext,
  result: {
    status: exitCode === 0 ? 'passed' : 'failed',
    exitCode,
    error: result.error?.message ?? null,
    signal: result.signal ?? null,
  },
  timing: {
    startedAt,
    finishedAt,
    durationMs: Number(process.hrtime.bigint() - startedNs) / 1_000_000,
  },
});

const validatedReport = validateContract(report, taskEvidenceSchema, `task evidence ${task.id}`);
if (validatedReport.ok) {
  writeEvidence(validatedReport.value);
} else {
  console.error(`[run-pipeline-task] ${validatedReport.error}`);
}
console.log(
  `[run-pipeline-task] task=${task.id} status=${report.result.status} exitCode=${exitCode}`,
);
process.exitCode = validatedReport.ok ? exitCode : 1;

/** @param {ReturnType<typeof pipelineProfileForEnvironment>} profile */
function affectedExecutionRequested(profile) {
  if (process.env.CICD_EXECUTION_MODE === 'affected') return true;
  if (process.env.CICD_EXECUTION_MODE === 'full') return false;
  return profile.executionMode === 'affected';
}

function pipelineRunId() {
  return process.env.CI_PIPELINE_NUMBER || process.env.CICD_PIPELINE_RUN_ID || 'local';
}

function commitSha() {
  if (process.env.CI_COMMIT_SHA) return process.env.CI_COMMIT_SHA;
  const result = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : null;
}

function currentBranch() {
  const result = spawnSync('git', ['branch', '--show-current'], { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() || null : null;
}

function repositoryFromGit() {
  const result = spawnSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' });
  const match =
    result.status === 0
      ? result.stdout.trim().match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+?)(?:\.git)?$/)
      : null;
  return match?.groups ? `${match.groups.owner}/${match.groups.repo}` : null;
}

/** @param {import('zod').infer<typeof taskEvidenceSchema>} report */
function writeEvidence(report) {
  mkdirSync(ciPipeline.evidenceDirectory, { recursive: true });
  const outputPath = `${ciPipeline.evidenceDirectory}/${report.contract.taskId}.json`;
  const temporaryPath = `${outputPath}.${process.pid}.tmp`;
  writeFileSync(temporaryPath, `${JSON.stringify(report, null, 2)}\n`);
  renameSync(temporaryPath, outputPath);
}
