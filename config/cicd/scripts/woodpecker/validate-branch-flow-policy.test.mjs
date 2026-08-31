import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluatePullRequestPolicy,
  evaluatePushPolicy,
  evaluateRuntimePolicy,
  isHotfixBranch,
  isOrdinaryWorkBranch,
} from './validate-branch-flow-policy.mjs';

const SHA = 'a'.repeat(40);
const OTHER_SHA = 'b'.repeat(40);

function mergedPullRequest({ number = 101, source, target, mergeSha = SHA, merged = true }) {
  return {
    number,
    merged_at: merged ? '2026-08-14T00:00:00Z' : null,
    merge_commit_sha: mergeSha,
    head: { ref: source },
    base: { ref: target },
  };
}

test('ordinary work branch patterns are bounded and lowercase', () => {
  assert.equal(isOrdinaryWorkBranch('agent/github-free-branch-policy'), true);
  assert.equal(isOrdinaryWorkBranch('docs/issue-12/decision'), true);
  assert.equal(isOrdinaryWorkBranch('judangs/legacy-branch'), false);
  assert.equal(isOrdinaryWorkBranch('agent/Uppercase'), false);
  assert.equal(isHotfixBranch('hotfix/runtime-startup'), true);
  assert.equal(isHotfixBranch('fix/runtime-startup'), false);
});

test('ordinary work and main reconciliation target integration', () => {
  assert.equal(
    evaluatePullRequestPolicy({
      sourceBranch: 'agent/github-free-branch-policy',
      targetBranch: 'integration',
    }).ok,
    true,
  );
  assert.equal(
    evaluatePullRequestPolicy({ sourceBranch: 'main', targetBranch: 'integration' }).ok,
    true,
  );
  assert.equal(
    evaluatePullRequestPolicy({
      sourceBranch: 'judangs/legacy-branch',
      targetBranch: 'integration',
    }).ok,
    false,
  );
});

test('only promotion and hotfix sources target main', () => {
  assert.equal(
    evaluatePullRequestPolicy({ sourceBranch: 'integration', targetBranch: 'main' }).ok,
    true,
  );
  assert.equal(
    evaluatePullRequestPolicy({ sourceBranch: 'hotfix/runtime-startup', targetBranch: 'main' }).ok,
    true,
  );
  assert.equal(
    evaluatePullRequestPolicy({ sourceBranch: 'agent/feature', targetBranch: 'main' }).ok,
    false,
  );
});

test('main push requires an exact merged promotion or hotfix PR', () => {
  assert.equal(
    evaluatePushPolicy({
      branch: 'main',
      sha: SHA,
      pullRequests: [mergedPullRequest({ source: 'integration', target: 'main' })],
    }).ok,
    true,
  );
  assert.equal(
    evaluatePushPolicy({
      branch: 'main',
      sha: SHA,
      pullRequests: [mergedPullRequest({ source: 'agent/feature', target: 'main' })],
    }).ok,
    false,
  );
  assert.equal(
    evaluatePushPolicy({
      branch: 'main',
      sha: SHA,
      pullRequests: [
        mergedPullRequest({ source: 'integration', target: 'main', mergeSha: OTHER_SHA }),
      ],
    }).ok,
    false,
  );
});

test('integration push accepts merged work PRs and exact main reconciliation', () => {
  assert.equal(
    evaluatePushPolicy({
      branch: 'integration',
      sha: SHA,
      pullRequests: [mergedPullRequest({ source: 'infra/branch-policy', target: 'integration' })],
      mainSha: OTHER_SHA,
    }).ok,
    true,
  );
  assert.equal(
    evaluatePushPolicy({
      branch: 'integration',
      sha: SHA,
      pullRequests: [],
      mainSha: SHA,
    }).ok,
    true,
  );
  assert.equal(
    evaluatePushPolicy({
      branch: 'integration',
      sha: SHA,
      pullRequests: [
        mergedPullRequest({ source: 'hotfix/runtime-startup', target: 'integration' }),
      ],
      mainSha: OTHER_SHA,
    }).ok,
    false,
  );
});

test('closed but unmerged PRs do not provide push provenance', () => {
  assert.equal(
    evaluatePushPolicy({
      branch: 'integration',
      sha: SHA,
      pullRequests: [
        mergedPullRequest({
          source: 'agent/github-free-branch-policy',
          target: 'integration',
          merged: false,
        }),
      ],
      mainSha: OTHER_SHA,
    }).ok,
    false,
  );
});

test('runtime PR policy reads Woodpecker source and target branches', async () => {
  const result = await evaluateRuntimePolicy({
    env: {
      CI_PIPELINE_EVENT: 'pull_request',
      CI_COMMIT_SOURCE_BRANCH: 'docs/branch-flow',
      CI_COMMIT_TARGET_BRANCH: 'integration',
    },
  });
  assert.equal(result.ok, true);
  assert.equal(result.reason, 'ordinary_work_targets_integration');
  assert.equal(result.control.providerEnforced, false);
  assert.ok(result.control.limitations.includes('cannot-block-github-merge'));
});

test('runtime push policy fails closed without provider context', async () => {
  const result = await evaluateRuntimePolicy({
    env: {
      CI_PIPELINE_EVENT: 'push',
      CI_REPO: 'pociie/collab-mono',
      CI_COMMIT_BRANCH: 'main',
      CI_COMMIT_SHA: SHA,
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'push_provider_context_missing');
  assert.ok(result.evidence.includes('token=missing'));
});

test('manual promotion uses the same provider observation as a main push', async () => {
  const result = await evaluateRuntimePolicy({
    env: {
      CI_PIPELINE_EVENT: 'manual',
      CI_REPO: 'pociie/collab-mono',
      CI_COMMIT_BRANCH: 'main',
      CI_COMMIT_SHA: SHA,
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'push_provider_context_missing');
});
