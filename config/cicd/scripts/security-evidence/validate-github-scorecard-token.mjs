#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions } from '../local-smoke/local-service-common.mjs';
import {
  addFinding,
  defaultEnvFile,
  defaultManifestPath,
  deriveRepoFullName,
  loadOperatorEnv,
  projectRoot,
  readManifest,
  renderFindings,
  sourceValue,
  summarize,
} from '../woodpecker-secrets/woodpecker-secret-common.mjs';

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    method: options.method ?? 'GET',
    headers: options.headers,
    body: options.body,
  });
  const body = await response.json().catch(() => null);
  return {
    ok: response.ok,
    status: response.status,
    body,
  };
}

function repoParts(repoFullName) {
  const [owner, repo] = repoFullName.split('/');
  return { owner, repo };
}

async function writeReport(reportPath, summary) {
  if (!reportPath) return;
  const absoluteReportPath = path.resolve(projectRoot, reportPath);
  await mkdir(path.dirname(absoluteReportPath), { recursive: true });
  await writeFile(absoluteReportPath, `${JSON.stringify(summary, null, 2)}\n`);
}

const options = parseOptions(process.argv.slice(2));
const outputJson = Boolean(options.json);
const metadataOnly = Boolean(options.metadata_only);
const reportPath =
  options.report_path || '.tmp/ci-woodpecker/github-scorecard-token-preflight.json';
const manifest = readManifest(options.manifest || defaultManifestPath);
const { env, envSource } = await loadOperatorEnv(
  options.woodpecker_env || options.env_file || defaultEnvFile,
);
const repoFullName = options.repo || manifest.repo || deriveRepoFullName();
const sourceMode = manifest.sourceMode || 'local-operator-env';
const githubSecret = manifest.secrets.find(secret => secret.preflight === 'github-scorecard-token');
const token = githubSecret
  ? sourceValue(githubSecret, env).value
  : env.GITHUB_AUTH_TOKEN || env.GITHUB_TOKEN || env.GH_TOKEN || '';
const findings = [];

addFinding(
  findings,
  repoFullName ? 'pass' : 'blocker',
  'github-scorecard-token:repo',
  repoFullName
    ? `Repository full name resolved: ${repoFullName}`
    : 'Repository full name is missing.',
);

addFinding(
  findings,
  token ? 'pass' : metadataOnly || sourceMode === 'vercel-runtime' ? 'warn' : 'blocker',
  'github-scorecard-token:value',
  token
    ? 'GitHub token source value is available.'
    : sourceMode === 'vercel-runtime'
      ? 'GitHub token source value is expected from Vercel runtime env, so local preflight is skipped.'
      : metadataOnly
        ? 'GitHub token source value is not required by the metadata-only CI profile.'
        : 'GitHub token source value is missing from GITHUB_AUTH_TOKEN, GITHUB_TOKEN, or GH_TOKEN.',
);

addFinding(
  findings,
  'pass',
  'github-scorecard-token:network-mode',
  metadataOnly
    ? 'GitHub API capability probes are disabled by the metadata-only CI profile.'
    : 'GitHub API capability probes are required by the live promotion profile.',
);

if (!metadataOnly && repoFullName && token) {
  const { owner, repo } = repoParts(repoFullName);
  const headers = {
    accept: 'application/vnd.github+json',
    authorization: `Bearer ${token}`,
    'x-github-api-version': '2022-11-28',
  };

  const repoResult = await fetchJson(`https://api.github.com/repos/${owner}/${repo}`, {
    headers,
  });
  addFinding(
    findings,
    repoResult.ok ? 'pass' : 'blocker',
    'github-scorecard-token:rest-repo',
    repoResult.ok
      ? 'GitHub REST repository lookup succeeded.'
      : `GitHub REST repository lookup failed: HTTP ${repoResult.status}`,
    repoResult.body?.message ? [repoResult.body.message] : [],
  );

  const commitsResult = await fetchJson(
    `https://api.github.com/repos/${owner}/${repo}/commits?per_page=1`,
    { headers },
  );
  addFinding(
    findings,
    commitsResult.ok ? 'pass' : 'blocker',
    'github-scorecard-token:rest-commits',
    commitsResult.ok
      ? 'GitHub REST commit list lookup succeeded.'
      : `GitHub REST commit list lookup failed: HTTP ${commitsResult.status}`,
    commitsResult.body?.message ? [commitsResult.body.message] : [],
  );

  const graphQlResult = await fetchJson('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      query: `
        query CollabScorecardTokenPreflight($owner: String!, $repo: String!) {
          repository(owner: $owner, name: $repo) {
            id
            isPrivate
            defaultBranchRef {
              name
              target {
                ... on Commit {
                  history(first: 1) {
                    totalCount
                    nodes { oid }
                  }
                }
              }
            }
          }
        }
      `,
      variables: { owner, repo },
    }),
  });
  const graphQlErrors = graphQlResult.body?.errors ?? [];
  const history = graphQlResult.body?.data?.repository?.defaultBranchRef?.target?.history;
  addFinding(
    findings,
    graphQlResult.ok && graphQlErrors.length === 0 && Number.isInteger(history?.totalCount)
      ? 'pass'
      : 'blocker',
    'github-scorecard-token:graphql-commit-history',
    graphQlResult.ok && graphQlErrors.length === 0 && Number.isInteger(history?.totalCount)
      ? 'GitHub GraphQL default branch commit history lookup succeeded.'
      : `GitHub GraphQL default branch commit history lookup failed: HTTP ${graphQlResult.status}`,
    graphQlErrors.map(error => error.message).slice(0, 3),
  );
}

const summary = summarize({
  schemaVersion: 'collab-github-scorecard-token-preflight/v1',
  findings,
  extra: { envSource, repoFullName, sourceMode, metadataOnly },
});
await writeReport(reportPath, summary);

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  renderFindings(findings);
  console.log(
    `[validate-github-scorecard-token] passes=${summary.passes} warnings=${summary.warnings} blockers=${summary.blockers}`,
  );
  console.log(`[validate-github-scorecard-token] report=${reportPath}`);
}

process.exit(summary.blockers > 0 ? 1 : 0);
