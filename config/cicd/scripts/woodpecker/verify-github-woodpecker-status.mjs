#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions, readEnvFile } from '../local-smoke/local-service-common.mjs';

const DEFAULT_WOODPECKER_ENV = 'config/cicd/woodpecker/woodpecker.env';
const REQUIRED_CHECKS_MANIFEST = 'config/cicd/woodpecker/required-checks.json';

function run(command, args) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function runWithInput(command, args, input, extraEnv = {}) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    input,
    env: {
      ...process.env,
      ...extraEnv,
    },
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 5000,
  });
}

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence });
}

function render(findings) {
  const rank = { blocker: 3, warn: 2, pass: 1 };
  for (const finding of [...findings].sort((a, b) => rank[b.status] - rank[a.status])) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence) {
      console.log(`        - ${evidence}`);
    }
  }
}

function failIfStrict(findings, strict) {
  if (strict && findings.some(finding => finding.status === 'blocker')) {
    process.exit(1);
  }
}

async function finish({
  findings,
  strict,
  outputJson,
  reportPath,
  envFile,
  repoFullName,
  branch,
  ref,
}) {
  const summary = {
    schemaVersion: 'collab-github-woodpecker-status-verification/v1',
    ok: !findings.some(finding => finding.status === 'blocker'),
    blockers: findings.filter(finding => finding.status === 'blocker').length,
    warnings: findings.filter(finding => finding.status === 'warn').length,
    passes: findings.filter(finding => finding.status === 'pass').length,
    envFile,
    repoFullName,
    branch,
    ref,
    findings,
  };

  if (reportPath) {
    const absoluteReportPath = path.resolve(process.cwd(), reportPath);
    await mkdir(path.dirname(absoluteReportPath), { recursive: true });
    await writeFile(absoluteReportPath, `${JSON.stringify(summary, null, 2)}\n`);
  }

  if (outputJson) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    if (reportPath) {
      console.log(`[verify-github-woodpecker-status] report=${reportPath}`);
    }
    render(findings);
  }

  failIfStrict(findings, strict);
}

function deriveRepoFullName() {
  const remote = run('git', ['remote', 'get-url', 'origin']);
  if (remote.status !== 0) return '';
  const value = remote.stdout.trim();
  const match = value.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+)(?:\.git)?$/);
  if (!match?.groups) return '';
  return `${match.groups.owner}/${match.groups.repo}`;
}

function gitValue(args) {
  const result = run('git', args);
  return result.status === 0 ? result.stdout.trim() : '';
}

function commandExists(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0;
}

function githubCliToken() {
  if (!commandExists('gh')) return '';
  const result = run('gh', ['auth', 'token', '-h', 'github.com']);
  return result.status === 0 ? result.stdout.trim() : '';
}

function gitCredentialToken(repoFullName) {
  if (!repoFullName) return '';
  const result = runWithInput(
    'git',
    ['credential', 'fill'],
    `protocol=https\nhost=github.com\npath=${repoFullName}\n\n`,
    { GIT_TERMINAL_PROMPT: '0' },
  );
  if (result.status !== 0) return '';
  const credential = Object.fromEntries(
    result.stdout
      .split(/\r?\n/)
      .filter(line => line.includes('='))
      .map(line => {
        const separatorIndex = line.indexOf('=');
        return [line.slice(0, separatorIndex), line.slice(separatorIndex + 1)];
      }),
  );
  return credential.password || '';
}

function resolveGitHubToken(fileEnv, repoFullName) {
  const sources = [
    ['COLLAB_GITHUB_TOKEN environment variable', process.env.COLLAB_GITHUB_TOKEN],
    ['GITHUB_AUTH_TOKEN environment variable', process.env.GITHUB_AUTH_TOKEN],
    ['GITHUB_TOKEN environment variable', process.env.GITHUB_TOKEN],
    ['GH_TOKEN environment variable', process.env.GH_TOKEN],
    ['GITHUB_AUTH_TOKEN in Woodpecker env file', fileEnv.GITHUB_AUTH_TOKEN],
    ['GITHUB_TOKEN in Woodpecker env file', fileEnv.GITHUB_TOKEN],
    ['GH_TOKEN in Woodpecker env file', fileEnv.GH_TOKEN],
  ];

  for (const [source, value] of sources) {
    if (value?.trim()) return { token: value.trim(), source };
  }

  const ghToken = githubCliToken();
  if (ghToken) return { token: ghToken, source: 'GitHub CLI auth token' };

  const credentialToken = gitCredentialToken(repoFullName);
  if (credentialToken) return { token: credentialToken, source: 'git credential helper' };

  return { token: '', source: '' };
}

function normalizeBaseUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    url.hash = '';
    url.search = '';
    url.pathname = url.pathname.replace(/\/+$/, '');
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

async function githubJson(url, token) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'collab-local-ci-verifier',
    },
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { raw: text };
  }
  return {
    ok: response.ok,
    status: response.status,
    body,
    acceptedPermissions: response.headers.get('x-accepted-github-permissions') || '',
    oauthScopes: response.headers.get('x-oauth-scopes') || '',
  };
}

function githubFailureEvidence(result, fallback = []) {
  return [
    result.body?.message ? `GitHub message: ${result.body.message}` : '',
    result.acceptedPermissions ? `accepted permissions: ${result.acceptedPermissions}` : '',
    result.oauthScopes ? `oauth scopes: ${result.oauthScopes}` : '',
    ...fallback,
  ].filter(Boolean);
}

function statusMatchesWoodpecker(item, woodpeckerHost) {
  const values = [
    item.context,
    item.name,
    item.app?.name,
    item.app?.slug,
    item.target_url,
    item.details_url,
    item.html_url,
  ]
    .filter(Boolean)
    .map(value => String(value).toLowerCase());

  if (values.some(value => value.includes('woodpecker'))) return true;
  if (woodpeckerHost) {
    const host = woodpeckerHost.toLowerCase();
    return values.some(value => value.startsWith(host) || value.includes(host));
  }
  return false;
}

function statusName(item) {
  return String(item.context || item.name || item.target_url || item.details_url || '<unnamed>');
}

function statusStateText(item) {
  return String(item.state || item.conclusion || item.status || 'unknown').toLowerCase();
}

function statusSucceeded(item) {
  if (item.state) return String(item.state).toLowerCase() === 'success';
  if (item.conclusion) return String(item.conclusion).toLowerCase() === 'success';
  return false;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function statusText(item) {
  return [
    item.context,
    item.name,
    item.app?.name,
    item.app?.slug,
    item.target_url,
    item.details_url,
    item.html_url,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function entryMatchesText(entry, value) {
  const lowerValue = String(value).toLowerCase();
  return entry.matchPatterns.every(pattern => lowerValue.includes(String(pattern).toLowerCase()));
}

function entryMatchesStatus(entry, item) {
  return entryMatchesText(entry, statusText(item));
}

function matchingRequiredNames(entry, requiredNames) {
  return requiredNames.filter(name => entryMatchesText(entry, name));
}

function pathExistsInGitRef(ref, filePath) {
  if (!ref || !filePath) return false;
  const result = run('git', ['cat-file', '-e', `${ref}:${filePath}`]);
  return result.status === 0;
}

function verifyWorkflowFilesExistInRef(requiredChecks, ref, findings) {
  const workflowPaths = [
    ...new Set(
      [...(requiredChecks?.pullRequestMerge ?? []), ...(requiredChecks?.mainPushSmoke ?? [])].map(
        entry => entry.workflow,
      ),
    ),
  ].filter(Boolean);
  const requiredPaths = [...workflowPaths, REQUIRED_CHECKS_MANIFEST];
  const missing = requiredPaths.filter(filePath => !pathExistsInGitRef(ref, filePath));
  add(
    findings,
    missing.length === 0 ? 'pass' : 'blocker',
    'github:woodpecker-workflows-in-ref',
    missing.length === 0
      ? 'Current commit contains the Woodpecker workflow and status-projection manifest files.'
      : 'Current commit does not contain the Woodpecker workflow files required to publish expected statuses.',
    missing.length === 0 ? requiredPaths : missing.map(filePath => `${ref}:${filePath}`),
  );
}

function stepBlock(text, stepName) {
  const escapedStepName = stepName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `(^|\\n)\\s*- name: ${escapedStepName}\\n([\\s\\S]*?)(?=\\n\\s*- name: |\\n\\S|$)`,
  );
  return text.match(pattern)?.[0] ?? '';
}

async function loadRequiredChecks(manifestPath, findings) {
  if (!existsSync(manifestPath)) {
    add(
      findings,
      'blocker',
      'github:required-checks-manifest',
      `Woodpecker status projection manifest is missing: ${manifestPath}`,
    );
    return null;
  }

  let manifest = null;
  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch (error) {
    add(
      findings,
      'blocker',
      'github:required-checks-manifest',
      `Woodpecker status projection manifest could not be parsed: ${manifestPath}`,
      [error instanceof Error ? error.message : String(error)],
    );
    return null;
  }

  const pullRequestMerge = Array.isArray(manifest.pullRequestMerge)
    ? manifest.pullRequestMerge
    : [];
  const mainPushSmoke = Array.isArray(manifest.mainPushSmoke) ? manifest.mainPushSmoke : [];
  const allEntries = [...pullRequestMerge, ...mainPushSmoke];
  const entryErrors = [];

  for (const entry of allEntries) {
    if (!entry?.id || !entry?.workflow || !entry?.step) {
      entryErrors.push(`entry is missing id/workflow/step: ${JSON.stringify(entry)}`);
      continue;
    }
    if (!Array.isArray(entry.matchPatterns) || entry.matchPatterns.length === 0) {
      entryErrors.push(`${entry.id} must include matchPatterns`);
      continue;
    }
    const workflowPath = path.resolve(process.cwd(), entry.workflow);
    if (!existsSync(workflowPath)) {
      entryErrors.push(`${entry.id} workflow does not exist: ${entry.workflow}`);
      continue;
    }
    const workflowText = await readFile(workflowPath, 'utf8');
    if (!stepBlock(workflowText, entry.step)) {
      entryErrors.push(`${entry.id} references missing step ${entry.step} in ${entry.workflow}`);
    }
  }

  add(
    findings,
    entryErrors.length === 0 ? 'pass' : 'blocker',
    'github:required-checks-manifest',
    entryErrors.length === 0
      ? `Woodpecker status projection manifest loaded with ${pullRequestMerge.length} PR observation(s) and ${mainPushSmoke.length} main observation(s).`
      : 'Woodpecker status projection manifest has invalid entries.',
    entryErrors.length === 0 ? [manifestPath] : entryErrors,
  );

  return {
    ...manifest,
    pullRequestMerge,
    mainPushSmoke,
  };
}

const options = parseOptions(process.argv.slice(2));
const strict = Boolean(options.strict);
const outputJson = Boolean(options.json);
const reportPath = options.report_path;
const requiredGroup = options.required_group;
const requireSuccess = Boolean(options.require_success);
const requestedSkipBranchProtection = Boolean(options.skip_branch_protection);
const waitMs = Number(options.wait_ms ?? 0);
const pollMs = Number(options.poll_ms ?? 15000);
const envFile = options.woodpecker_env || options.env_file || DEFAULT_WOODPECKER_ENV;
const requiredChecksManifestPath = options.required_checks || REQUIRED_CHECKS_MANIFEST;
const repoFullName = options.repo || deriveRepoFullName();
const branch = options.branch || 'main';
let ref = options.ref || gitValue(['rev-parse', 'HEAD']);
const findings = [];
let woodpeckerHost = '';
let fileEnv = {};

if (existsSync(envFile)) {
  fileEnv = await readEnvFile(envFile);
}

const env = { ...fileEnv, ...process.env };
woodpeckerHost = normalizeBaseUrl(env.WOODPECKER_GATEWAY_PUBLIC_HOST || env.WOODPECKER_HOST);

const requiredChecks = await loadRequiredChecks(requiredChecksManifestPath, findings);
const providerEnforcementUnavailable =
  requiredChecks?.providerControl?.enforcement?.protectedBranches === false;
const skipBranchProtection = requestedSkipBranchProtection || providerEnforcementUnavailable;
if (requiredChecks) {
  verifyWorkflowFilesExistInRef(requiredChecks, ref, findings);
}

const { token, source: tokenSource } = resolveGitHubToken(fileEnv, repoFullName);

add(
  findings,
  repoFullName ? 'pass' : 'blocker',
  'github:repo-name',
  repoFullName
    ? `Repository full name resolved: ${repoFullName}`
    : 'Repository full name is missing.',
);

add(
  findings,
  ref ? 'pass' : 'blocker',
  'github:ref',
  ref ? `Commit ref resolved: ${ref}` : 'Commit ref could not be resolved.',
);

if (!token) {
  add(
    findings,
    'blocker',
    'github:token',
    'GitHub token could not be resolved, so GitHub status observations cannot be verified.',
    [
      'Set GITHUB_TOKEN or GH_TOKEN, authenticate GitHub CLI, or configure a Git credential helper token for github.com.',
      'Create a GitHub token with repository read access.',
      `Set GITHUB_TOKEN in ${DEFAULT_WOODPECKER_ENV} or run: GITHUB_TOKEN=<token> node config/cicd/scripts/woodpecker/verify-github-woodpecker-status.mjs`,
    ],
  );
  await finish({ findings, strict, outputJson, reportPath, envFile, repoFullName, branch, ref });
  process.exit(0);
}

add(findings, 'pass', 'github:token-source', `GitHub token resolved from ${tokenSource}.`);

if (
  !options.ref &&
  requiredGroup === 'pullRequestMerge' &&
  process.env.CI_PIPELINE_EVENT === 'pull_request_closed' &&
  process.env.CI_COMMIT_PULL_REQUEST &&
  repoFullName
) {
  const [owner, repo] = repoFullName.split('/');
  const pullRequestUrl = `https://api.github.com/repos/${owner}/${repo}/pulls/${process.env.CI_COMMIT_PULL_REQUEST}`;
  const pullRequestResult = await githubJson(pullRequestUrl, token);
  const pullRequestHeadSha = pullRequestResult.body?.head?.sha;
  const pullRequestMerged = pullRequestResult.body?.merged;
  if (pullRequestResult.ok && pullRequestMerged === true && pullRequestHeadSha) {
    ref = pullRequestHeadSha;
    add(
      findings,
      'pass',
      'github:pull-request-closed-ref',
      `Resolved merged pull request head SHA for status verification: #${process.env.CI_COMMIT_PULL_REQUEST}`,
      [`head=${pullRequestHeadSha}`],
    );
  } else {
    add(
      findings,
      'blocker',
      'github:pull-request-closed-ref',
      `Could not resolve a merged pull request head SHA for #${process.env.CI_COMMIT_PULL_REQUEST}.`,
      githubFailureEvidence(pullRequestResult, [
        `merged=${String(pullRequestMerged)}`,
        `head=${pullRequestHeadSha ?? '<missing>'}`,
      ]),
    );
  }
}

if (repoFullName && ref) {
  const [owner, repo] = repoFullName.split('/');
  const statusUrl = `https://api.github.com/repos/${owner}/${repo}/commits/${ref}/status`;
  const checksUrl = `https://api.github.com/repos/${owner}/${repo}/commits/${ref}/check-runs`;
  const protectionUrl = `https://api.github.com/repos/${owner}/${repo}/branches/${branch}/protection`;
  const expectedChecks =
    requiredGroup === 'mainPushSmoke'
      ? (requiredChecks?.mainPushSmoke ?? [])
      : (requiredChecks?.pullRequestMerge ?? []);
  const deadline = Date.now() + waitMs;
  let statusResult = null;
  let checksResult = null;
  let protectionResult = null;
  let statuses = [];
  let checkRuns = [];
  let woodpeckerStatuses = [];
  let visibleMissingChecks = [];
  let unsuccessfulChecks = [];

  do {
    const requests = [
      githubJson(statusUrl, token),
      githubJson(checksUrl, token),
      skipBranchProtection ? Promise.resolve(null) : githubJson(protectionUrl, token),
    ];
    [statusResult, checksResult, protectionResult] = await Promise.all(requests);
    statuses = statusResult.ok ? (statusResult.body?.statuses ?? []) : [];
    checkRuns = checksResult.ok ? (checksResult.body?.check_runs ?? []) : [];
    woodpeckerStatuses = [
      ...statuses.filter(status => statusMatchesWoodpecker(status, woodpeckerHost)),
      ...checkRuns.filter(checkRun => statusMatchesWoodpecker(checkRun, woodpeckerHost)),
    ];
    visibleMissingChecks = expectedChecks.filter(
      entry => !woodpeckerStatuses.some(item => entryMatchesStatus(entry, item)),
    );
    unsuccessfulChecks = expectedChecks.filter(entry => {
      const matches = woodpeckerStatuses.filter(item => entryMatchesStatus(entry, item));
      return matches.length === 0 || !matches.some(statusSucceeded);
    });
    if (visibleMissingChecks.length === 0 && (!requireSuccess || unsuccessfulChecks.length === 0)) {
      break;
    }
    if (Date.now() < deadline) {
      await sleep(Math.max(1000, pollMs));
    }
  } while (Date.now() < deadline);

  add(
    findings,
    statusResult.ok ? 'pass' : 'blocker',
    'github:combined-status',
    statusResult.ok
      ? `Combined status query succeeded with ${statuses.length} status item(s).`
      : `Combined status query failed with HTTP ${statusResult.status}.`,
  );

  add(
    findings,
    checksResult.ok ? 'pass' : 'warn',
    'github:check-runs',
    checksResult.ok
      ? `Check-runs query succeeded with ${checkRuns.length} check-run item(s).`
      : `Check-runs query failed with HTTP ${checksResult.status}. This can be expected for tokens without checks visibility.`,
    checksResult.ok ? [] : githubFailureEvidence(checksResult),
  );

  add(
    findings,
    woodpeckerStatuses.length > 0 ? 'pass' : 'blocker',
    'github:woodpecker-status-visible',
    woodpeckerStatuses.length > 0
      ? `Woodpecker status evidence is visible on commit ${ref}.`
      : `No Woodpecker status or check-run evidence is visible on commit ${ref}.`,
    woodpeckerStatuses.map(item => item.context || item.name || item.target_url || '<unnamed>'),
  );

  if (expectedChecks.length > 0) {
    add(
      findings,
      visibleMissingChecks.length === 0 ? 'pass' : 'blocker',
      'github:woodpecker-required-checks-visible',
      visibleMissingChecks.length === 0
        ? `Expected Woodpecker ${requiredGroup || 'pullRequestMerge'} checks are visible on the commit.`
        : `Some expected Woodpecker ${requiredGroup || 'pullRequestMerge'} checks are not visible on the commit.`,
      visibleMissingChecks.length === 0
        ? woodpeckerStatuses.map(statusName)
        : visibleMissingChecks.map(
            entry => `${entry.id}: expected patterns ${entry.matchPatterns.join(' + ')}`,
          ),
    );
  }

  if (requireSuccess && expectedChecks.length > 0) {
    add(
      findings,
      unsuccessfulChecks.length === 0 ? 'pass' : 'blocker',
      'github:woodpecker-required-checks-success',
      unsuccessfulChecks.length === 0
        ? `Expected Woodpecker ${requiredGroup || 'pullRequestMerge'} checks have succeeded.`
        : `Some expected Woodpecker ${requiredGroup || 'pullRequestMerge'} checks have not succeeded.`,
      unsuccessfulChecks.length === 0
        ? expectedChecks.map(entry => entry.id)
        : unsuccessfulChecks.map(entry => {
            const matches = woodpeckerStatuses.filter(item => entryMatchesStatus(entry, item));
            const states = matches.map(item => `${statusName(item)}=${statusStateText(item)}`);
            return `${entry.id}: ${states.length > 0 ? states.join(', ') : 'not visible'}`;
          }),
    );
  }

  if (skipBranchProtection) {
    add(
      findings,
      'pass',
      'github:branch-protection-skipped',
      providerEnforcementUnavailable
        ? 'Branch protection verification is not applicable to the declared GitHub Free private-repository control mode.'
        : 'Branch protection verification was explicitly skipped for this status observation.',
    );
  } else if (!protectionResult.ok) {
    add(
      findings,
      'warn',
      'github:branch-protection',
      `Branch protection could not be read for ${branch}; HTTP ${protectionResult.status}.`,
      githubFailureEvidence(protectionResult, [
        'Use a token with repository administration read permission to verify required status checks.',
        'Private repositories may also require a GitHub plan that supports branch protection.',
      ]),
    );
  } else {
    const requiredStatusChecks = protectionResult.body?.required_status_checks;
    const contexts = requiredStatusChecks?.contexts ?? [];
    const checks = requiredStatusChecks?.checks?.map(check => check.context) ?? [];
    const requiredNames = [...new Set([...contexts, ...checks])];
    const missingBranchProtectionChecks = expectedChecks.filter(
      entry => matchingRequiredNames(entry, requiredNames).length === 0,
    );

    add(
      findings,
      missingBranchProtectionChecks.length === 0 && expectedChecks.length > 0 ? 'pass' : 'blocker',
      'github:branch-protection-woodpecker',
      missingBranchProtectionChecks.length === 0 && expectedChecks.length > 0
        ? `Branch protection for ${branch} requires the expected Woodpecker pull request checks.`
        : `Branch protection for ${branch} does not yet prove all expected Woodpecker checks are required.`,
      missingBranchProtectionChecks.length === 0
        ? requiredNames
        : [
            ...missingBranchProtectionChecks.map(
              entry => `${entry.id}: expected patterns ${entry.matchPatterns.join(' + ')}`,
            ),
            ...(requiredNames.length > 0
              ? [`configured required checks: ${requiredNames.join(', ')}`]
              : ['No required status context names returned.']),
          ],
    );
  }
}

await finish({ findings, strict, outputJson, reportPath, envFile, repoFullName, branch, ref });
