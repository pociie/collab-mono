#!/usr/bin/env node
// @ts-check
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  ciPipeline,
  pipelineProfileForEnvironment,
  requiredTaskIds,
} from '../../pipeline/definition.mjs';
import {
  admissionInputSchema,
  governancePolicyReportSchema,
  normalizedExternalEvidenceSchema,
  opaEvaluationSchema,
  parseJsonContract,
  parseJsonContractFile,
  taskEvidenceSchema,
  validateContract,
} from '../../pipeline/contracts.mjs';
import { createExternalEvidence, evidenceDigest } from '../../pipeline/evidence.mjs';
import {
  governancePolicyTools,
  governanceToolBinaryPath,
} from '../../../../governance/toolchain/governance-policy-tool-paths.mjs';

const OPENSSF_REPORT_PATH = process.env.CICD_OPENSSF_EVIDENCE_PATH ?? ciPipeline.openSsfReportPath;
const GOVERNANCE_EVIDENCE_MAX_AGE_SECONDS = 24 * 60 * 60;

const strict = process.argv.includes('--strict');
const profile = pipelineProfileForEnvironment();
const taskIds = requiredTaskIds(profile.id);
const subject = Object.freeze({
  gitSha: commitSha(),
  repository: process.env.CI_REPO ?? repositoryFromGit(),
  branch: process.env.CI_COMMIT_SOURCE_BRANCH ?? process.env.CI_COMMIT_BRANCH ?? currentBranch(),
});
const evaluatedAt = new Date();
const tasks = Object.fromEntries(taskIds.map(taskId => [taskId, readTaskEvidence(taskId)]));
const governance = normalizedGovernanceEvidence(subject);
const openSsf = profile.openSsfEvidenceMaxAgeSeconds
  ? normalizedOpenSsfEvidence(profile.openSsfEvidenceMaxAgeSeconds)
  : null;
const policyPath = decisionPolicyPath(profile.decisionKind);
const input = {
  schemaVersion: 'collab-ci-admission-input/v2',
  subject,
  decision: {
    kind: profile.decisionKind,
    policyPath,
    evaluatedAt: evaluatedAt.toISOString(),
  },
  contract: {
    schemaVersion: ciPipeline.schemaVersion,
    revisionDigest: evidenceDigest({
      pipelineId: ciPipeline.id,
      profile,
      requiredTaskIds: taskIds,
    }),
    pipelineId: ciPipeline.id,
    requiredEvidenceIds: taskIds,
    pipelineRunId: pipelineRunId(),
    profileId: profile.id,
    declaredExecutionMode: profile.executionMode,
    openSsfEvidenceMaxAgeSeconds: profile.openSsfEvidenceMaxAgeSeconds,
  },
  evidence: { tasks, governance, openSsf },
};
const inputValidation = validateContract(input, admissionInputSchema, 'admission input');

mkdirSync(dirname(ciPipeline.policyInputPath), { recursive: true });
writeFileSync(ciPipeline.policyInputPath, `${JSON.stringify(input, null, 2)}\n`);

const opaTool = governancePolicyTools.find(tool => tool.name === 'opa');
const opaPath = opaTool ? governanceToolBinaryPath(opaTool) : null;
const evaluation = inputValidation.ok
  ? evaluateWithOpa(opaPath, policyPath)
  : { ok: false, status: null, value: null, error: inputValidation.error };
const decision = evaluation.value ?? {
  allow: false,
  denials: [evaluation.error ?? 'OPA returned no admission decision'],
};
const ok = evaluation.ok && decision.allow === true;
const report = {
  schemaVersion: 'collab-ci-admission-report/v2',
  ok,
  reportOnly: false,
  status: ok ? 'allowed' : 'denied',
  subject,
  policy: policyPath,
  profileId: profile.id,
  decisionKind: profile.decisionKind,
  inputPath: ciPipeline.policyInputPath,
  decision,
  opa: { path: opaPath, status: evaluation.status, error: evaluation.error },
  checkedAt: evaluatedAt.toISOString(),
};

writeFileSync(ciPipeline.policyReportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(
  `[pipeline-policy] ${profile.decisionKind} ${report.status} denials=${Array.isArray(decision.denials) ? decision.denials.length : 'unknown'}`,
);
for (const denial of decision.denials ?? []) console.error(`[pipeline-policy] ${denial}`);
if (strict && !ok) process.exitCode = 1;

/** @param {string | null} binaryPath @param {string} query */
function evaluateWithOpa(binaryPath, query) {
  if (!binaryPath || !existsSync(binaryPath)) {
    return { ok: false, status: null, value: null, error: 'required OPA binary is unavailable' };
  }
  const result = spawnSync(
    binaryPath,
    [
      'eval',
      '--fail',
      '--strict-builtin-errors',
      '--format',
      'json',
      '--data',
      'governance/policy/opa/pipeline.rego',
      '--input',
      ciPipeline.policyInputPath,
      query,
    ],
    { cwd: resolve('.'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  if (result.error) {
    return { ok: false, status: result.status, value: null, error: result.error.message };
  }
  if (result.status !== 0) {
    return {
      ok: false,
      status: result.status,
      value: null,
      error: result.stderr.trim() || result.stdout.trim() || `OPA exited with ${result.status}`,
    };
  }
  const parsed = parseJsonContract(result.stdout, opaEvaluationSchema, 'OPA evaluation');
  if (!parsed.ok) return { ok: false, status: 0, value: null, error: parsed.error };
  const value = parsed.value.result[0]?.expressions[0]?.value;
  return value
    ? { ok: true, status: 0, value, error: null }
    : { ok: false, status: 0, value: null, error: 'OPA decision was undefined' };
}

/** @param {string} taskId */
function readTaskEvidence(taskId) {
  const parsed = parseJsonContractFile(
    `${ciPipeline.evidenceDirectory}/${taskId}.json`,
    taskEvidenceSchema,
    `task evidence ${taskId}`,
  );
  if (parsed.ok) return parsed.value;
  console.error(`[pipeline-policy] ${parsed.error}`);
  return null;
}

/** @param {{ gitSha: string, repository: string | null, branch: string | null }} currentSubject */
function normalizedGovernanceEvidence(currentSubject) {
  const report = parseJsonContractFile(
    ciPipeline.governancePolicyReportPath,
    governancePolicyReportSchema,
    'governance policy report',
  );
  if (!report.ok) {
    console.error(`[pipeline-policy] ${report.error}`);
    return missingExternalEvidence(
      'governance',
      currentSubject,
      'governance/policy/opa',
      report.error,
      GOVERNANCE_EVIDENCE_MAX_AGE_SECONDS,
    );
  }
  return checkedExternalEvidence(
    createExternalEvidence({
      id: 'governance',
      subject: report.value.subject,
      producer: { id: 'governance/policy/opa', version: report.value.cliVersion ?? 'unknown' },
      contract: { policy: 'data.collab.governance' },
      sourceInput: report.value,
      status: report.value.ok ? 'passed' : 'failed',
      payload: report.value.policyDecision,
      observedAt: parseDate(report.value.checkedAt),
      maxAgeSeconds: GOVERNANCE_EVIDENCE_MAX_AGE_SECONDS,
    }),
    'governance evidence',
  );
}

/** @param {number} maxAgeSeconds */
function normalizedOpenSsfEvidence(maxAgeSeconds) {
  const report = readJsonObject(OPENSSF_REPORT_PATH);
  if (!report) {
    return missingExternalEvidence(
      'openssf-posture',
      subject,
      'openssf/scorecard',
      `OpenSSF report is missing: ${OPENSSF_REPORT_PATH}`,
      maxAgeSeconds,
    );
  }
  return checkedExternalEvidence(
    createExternalEvidence({
      id: 'openssf-posture',
      subject: evidenceSubject(report.subject),
      producer: { id: 'openssf/scorecard', version: stringValue(report.cliVersion) ?? 'unknown' },
      contract: { maxAgeSeconds },
      sourceInput: report,
      status: report.ok === true && report.status === 'executed' ? 'passed' : 'failed',
      payload: objectPayload(report.normalizedPolicyInput),
      observedAt: parseDate(report.checkedAt),
      maxAgeSeconds,
      limitations: ['repository-posture-evidence'],
    }),
    'OpenSSF evidence',
  );
}

/**
 * @param {string} id
 * @param {{ gitSha: string, repository: string | null, branch: string | null }} evidenceSubjectValue
 * @param {string} producerId
 * @param {string} reason
 * @param {number} maxAgeSeconds
 */
function missingExternalEvidence(id, evidenceSubjectValue, producerId, reason, maxAgeSeconds) {
  return createExternalEvidence({
    id,
    subject: evidenceSubjectValue,
    producer: { id: producerId, version: 'unavailable' },
    contract: { required: true },
    sourceInput: null,
    status: 'missing',
    payload: null,
    observedAt: evaluatedAt,
    maxAgeSeconds,
    limitations: [reason],
  });
}

/** @param {ReturnType<typeof createExternalEvidence>} evidence @param {string} label */
function checkedExternalEvidence(evidence, label) {
  const parsed = validateContract(evidence, normalizedExternalEvidenceSchema, label);
  if (parsed.ok) return parsed.value;
  console.error(`[pipeline-policy] ${parsed.error}`);
  return null;
}

/** @param {'merge_admission' | 'promotion_admission' | 'verification'} kind */
function decisionPolicyPath(kind) {
  return Object.freeze({
    merge_admission: 'data.collab.cicd.merge_admission',
    promotion_admission: 'data.collab.cicd.promotion_admission',
    verification: 'data.collab.cicd.verification_decision',
  })[kind];
}

function pipelineRunId() {
  return process.env.CI_PIPELINE_NUMBER || process.env.CICD_PIPELINE_RUN_ID || 'local';
}

function commitSha() {
  if (process.env.CI_COMMIT_SHA) return process.env.CI_COMMIT_SHA;
  return gitValue(['rev-parse', 'HEAD']) ?? 'unresolved';
}

function currentBranch() {
  return gitValue(['branch', '--show-current']);
}

function repositoryFromGit() {
  const remote = gitValue(['remote', 'get-url', 'origin']);
  const match = remote?.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+?)(?:\.git)?$/);
  return match?.groups ? `${match.groups.owner}/${match.groups.repo}` : null;
}

/** @param {readonly string[]} args */
function gitValue(args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() || null : null;
}

/** @param {string} path @returns {Record<string, unknown> | null} */
function readJsonObject(path) {
  try {
    const value = /** @type {unknown} */ (JSON.parse(readFileSync(path, 'utf8')));
    return value && typeof value === 'object' && !Array.isArray(value)
      ? /** @type {Record<string, unknown>} */ (value)
      : null;
  } catch {
    return null;
  }
}

/** @param {unknown} value */
function evidenceSubject(value) {
  if (!value || typeof value !== 'object') {
    return { gitSha: 'unresolved', repository: null, branch: null };
  }
  const record = /** @type {Record<string, unknown>} */ (value);
  return {
    gitSha: stringValue(record.gitSha) ?? 'unresolved',
    repository: stringValue(record.repository),
    branch: stringValue(record.branch),
  };
}

/** @param {unknown} value */
function objectPayload(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? /** @type {Record<string, unknown>} */ (value)
    : null;
}

/** @param {unknown} value */
function stringValue(value) {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** @param {unknown} value */
function parseDate(value) {
  const date = new Date(typeof value === 'string' ? value : Number.NaN);
  return Number.isNaN(date.getTime()) ? evaluatedAt : date;
}
