#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

const WORK_BRANCH_PATTERNS = [
  /^agent\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/,
  /^docs\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/,
  /^infra\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/,
  /^fix\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/,
];
const HOTFIX_BRANCH_PATTERN = /^hotfix\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;

function accepted(ok, reason, evidence = []) {
  return {
    schemaVersion: 'collab-branch-flow-policy-result/v1',
    ok,
    reason,
    evidence,
  };
}

export function isOrdinaryWorkBranch(branch) {
  return WORK_BRANCH_PATTERNS.some(pattern => pattern.test(branch));
}

export function isHotfixBranch(branch) {
  return HOTFIX_BRANCH_PATTERN.test(branch);
}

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

function mergedPullRequestMatches({ pullRequest, branch, sha }) {
  if (!pullRequest?.merged_at || pullRequest?.merge_commit_sha !== sha) return false;
  if (pullRequest?.base?.ref !== branch) return false;
  const sourceBranch = pullRequest?.head?.ref || '';
  return branch === 'main'
    ? sourceBranch === 'integration' || isHotfixBranch(sourceBranch)
    : isOrdinaryWorkBranch(sourceBranch) || sourceBranch === 'main';
}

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
    `source=${matchedPullRequest.head.ref}`,
    `target=${matchedPullRequest.base.ref}`,
  ]);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function githubJson({ repo, path, token }) {
  const response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'collab-branch-flow-policy',
    },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status}: ${body?.message || 'request failed'}`);
  }
  return body;
}

async function observePushPolicy({ repo, branch, sha, token }) {
  const pullRequests = await githubJson({
    repo,
    path: `/commits/${encodeURIComponent(sha)}/pulls`,
    token,
  });
  const main =
    branch === 'integration' ? await githubJson({ repo, path: '/branches/main', token }) : null;
  return evaluatePushPolicy({
    branch,
    sha,
    pullRequests: Array.isArray(pullRequests) ? pullRequests : [],
    mainSha: main?.commit?.sha || null,
  });
}

export async function evaluateRuntimePolicy({ env = process.env, attempts = 6, pollMs = 5000 }) {
  const event = env.CI_PIPELINE_EVENT;
  if (event === 'pull_request') {
    return evaluatePullRequestPolicy({
      sourceBranch: env.CI_COMMIT_SOURCE_BRANCH,
      targetBranch: env.CI_COMMIT_TARGET_BRANCH || env.CI_COMMIT_BRANCH,
    });
  }
  if (event !== 'push') {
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
