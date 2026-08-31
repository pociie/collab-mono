#!/usr/bin/env node
// @ts-check
import { pathToFileURL } from 'node:url';

/**
 * @typedef {object} PullRequestObservation
 * @property {number} [number]
 * @property {string | null} [merged_at]
 * @property {string | null} [merge_commit_sha]
 * @property {{ ref?: string }} [base]
 * @property {{ ref?: string }} [head]
 */
/** @typedef {Readonly<Record<string, string | undefined>>} RuntimeEnvironment */

const WORK_BRANCH_PATTERNS = [
  /^agent\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/,
  /^docs\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/,
  /^infra\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/,
  /^fix\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/,
];
const HOTFIX_BRANCH_PATTERN = /^hotfix\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;

/** @param {boolean} ok @param {string} reason @param {readonly string[]} [evidence] */
function accepted(ok, reason, evidence = []) {
  return {
    schemaVersion: 'collab-branch-flow-policy-result/v1',
    ok,
    reason,
    evidence,
    control: {
      mode: 'compensating-control',
      providerEnforced: false,
      limitations: [
        'cannot-block-github-merge',
        'cannot-block-direct-push-before-ci-observation',
        'status-checks-are-not-required-by-github',
      ],
    },
  };
}

/** @param {string} branch */
export function isOrdinaryWorkBranch(branch) {
  return WORK_BRANCH_PATTERNS.some(pattern => pattern.test(branch));
}

/** @param {string} branch */
export function isHotfixBranch(branch) {
  return HOTFIX_BRANCH_PATTERN.test(branch);
}

/** @param {{ sourceBranch: string | undefined, targetBranch: string | undefined }} input */
export function evaluatePullRequestPolicy({ sourceBranch, targetBranch }) {
  if (!sourceBranch || !targetBranch) {
    return accepted(false, 'pull_request_branch_identity_missing');
  }

  if (targetBranch === 'integration') {
    if (isOrdinaryWorkBranch(sourceBranch)) {
      return accepted(true, 'ordinary_work_targets_integration', [
        `source=${sourceBranch}`,
        `target=${targetBranch}`,
      ]);
    }
    if (sourceBranch === 'main') {
      return accepted(true, 'main_reconciliation_targets_integration', [
        `source=${sourceBranch}`,
        `target=${targetBranch}`,
      ]);
    }
    return accepted(false, 'integration_rejects_unclassified_source', [
      `source=${sourceBranch}`,
      `target=${targetBranch}`,
    ]);
  }

  if (targetBranch === 'main') {
    if (sourceBranch === 'integration') {
      return accepted(true, 'promotion_targets_main', [
        `source=${sourceBranch}`,
        `target=${targetBranch}`,
      ]);
    }
    if (isHotfixBranch(sourceBranch)) {
      return accepted(true, 'hotfix_targets_main', [
        `source=${sourceBranch}`,
        `target=${targetBranch}`,
      ]);
    }
    return accepted(false, 'main_rejects_non_promotion_source', [
      `source=${sourceBranch}`,
      `target=${targetBranch}`,
    ]);
  }

  return accepted(false, 'unsupported_pull_request_target', [
    `source=${sourceBranch}`,
    `target=${targetBranch}`,
  ]);
}

/**
 * @param {{ pullRequest: PullRequestObservation, branch: string, sha: string }} input
 */
function mergedPullRequestMatches({ pullRequest, branch, sha }) {
  if (!pullRequest?.merged_at || pullRequest?.merge_commit_sha !== sha) return false;
  if (pullRequest?.base?.ref !== branch) return false;
  const sourceBranch = pullRequest?.head?.ref || '';
  return branch === 'main'
    ? sourceBranch === 'integration' || isHotfixBranch(sourceBranch)
    : isOrdinaryWorkBranch(sourceBranch) || sourceBranch === 'main';
}

/**
 * @param {{ branch?: string, sha?: string, pullRequests?: readonly PullRequestObservation[], mainSha?: string | null }} input
 */
export function evaluatePushPolicy({ branch, sha, pullRequests = [], mainSha = null }) {
  if (!branch || !sha) return accepted(false, 'push_branch_identity_missing');
  if (!['integration', 'main'].includes(branch)) {
    return accepted(false, 'unsupported_protected_branch_push', [`branch=${branch}`]);
  }

  if (branch === 'integration' && mainSha === sha) {
    return accepted(true, 'integration_reconciled_to_main', [
      `branch=${branch}`,
      `sha=${sha}`,
      `mainSha=${mainSha}`,
    ]);
  }

  const matchedPullRequest = pullRequests.find(pullRequest =>
    mergedPullRequestMatches({ pullRequest, branch, sha }),
  );
  if (!matchedPullRequest) {
    return accepted(false, 'push_has_no_accepted_merge_provenance', [
      `branch=${branch}`,
      `sha=${sha}`,
      `associatedPullRequests=${pullRequests.length}`,
    ]);
  }

  return accepted(true, 'push_matches_accepted_merge_provenance', [
    `branch=${branch}`,
    `sha=${sha}`,
    `pullRequest=${matchedPullRequest.number}`,
    `source=${matchedPullRequest.head?.ref ?? '<missing>'}`,
    `target=${matchedPullRequest.base?.ref ?? '<missing>'}`,
  ]);
}

/** @param {number} ms */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * @param {{ repo: string, path: string, token: string }} input
 * @returns {Promise<unknown>}
 */
async function githubJson({ repo, path, token }) {
  const response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'collab-branch-flow-policy',
    },
  });
  const body = /** @type {unknown} */ (await response.json().catch(() => null));
  if (!response.ok) {
    const message =
      body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
        ? body.message
        : 'request failed';
    throw new Error(`GitHub API ${response.status}: ${message}`);
  }
  return body;
}

/** @param {{ repo: string, branch: string, sha: string, token: string }} input */
async function observePushPolicy({ repo, branch, sha, token }) {
  const pullRequestPayload = await githubJson({
    repo,
    path: `/commits/${encodeURIComponent(sha)}/pulls`,
    token,
  });
  const mainPayload =
    branch === 'integration' ? await githubJson({ repo, path: '/branches/main', token }) : null;
  const pullRequests = Array.isArray(pullRequestPayload)
    ? /** @type {PullRequestObservation[]} */ (pullRequestPayload)
    : [];
  const main =
    mainPayload && typeof mainPayload === 'object'
      ? /** @type {{ commit?: { sha?: string } }} */ (mainPayload)
      : null;
  return evaluatePushPolicy({
    branch,
    sha,
    pullRequests,
    mainSha: main?.commit?.sha || null,
  });
}

/**
 * @param {{ env?: RuntimeEnvironment, attempts?: number, pollMs?: number }} [options]
 */
export async function evaluateRuntimePolicy({
  env = process.env,
  attempts = 6,
  pollMs = 5000,
} = {}) {
  const event = env.CI_PIPELINE_EVENT;
  if (event === 'pull_request') {
    return evaluatePullRequestPolicy({
      sourceBranch: env.CI_COMMIT_SOURCE_BRANCH,
      targetBranch: env.CI_COMMIT_TARGET_BRANCH || env.CI_COMMIT_BRANCH,
    });
  }
  if (event !== 'push' && event !== 'manual') {
    return accepted(false, 'unsupported_pipeline_event', [`event=${event || '<missing>'}`]);
  }

  const repo = env.CI_REPO;
  const branch = env.CI_COMMIT_BRANCH;
  const sha = env.CI_COMMIT_SHA;
  const token = env.GITHUB_AUTH_TOKEN;
  if (!repo || !branch || !sha || !token) {
    return accepted(false, 'push_provider_context_missing', [
      `repo=${repo ? 'present' : 'missing'}`,
      `branch=${branch || '<missing>'}`,
      `sha=${sha || '<missing>'}`,
      `token=${token ? 'present' : 'missing'}`,
    ]);
  }

  let lastResult = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      lastResult = await observePushPolicy({ repo, branch, sha, token });
    } catch (error) {
      lastResult = accepted(false, 'branch_policy_observation_failed', [
        error instanceof Error ? error.message : String(error),
      ]);
    }
    if (lastResult.ok) return { ...lastResult, attempt };
    if (attempt < attempts) await sleep(pollMs);
  }
  return { ...lastResult, attempt: attempts };
}

async function main() {
  try {
    const result = await evaluateRuntimePolicy({});
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } catch (error) {
    console.error(
      JSON.stringify(
        accepted(false, 'branch_policy_observation_failed', [
          error instanceof Error ? error.message : String(error),
        ]),
        null,
        2,
      ),
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
