#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { parseOptions, readEnvFile } from './local-service-common.mjs';

function fail(message) {
  console.error(`[describe-woodpecker-github-oauth] ${message}`);
  process.exit(1);
}

function normalizeBaseUrl(value) {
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

function joinUrl(baseUrl, pathname) {
  return `${baseUrl}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

async function probe(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      redirect: 'manual',
      signal: controller.signal,
    });
    return {
      ok: response.status >= 200 && response.status < 500,
      status: response.status,
    };
  } catch (error) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
      });
      return {
        ok: response.status >= 200 && response.status < 500,
        status: response.status,
      };
    } catch {
      return {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  } finally {
    clearTimeout(timeout);
  }
}

const options = parseOptions(process.argv.slice(2));
const envFile =
  options.woodpecker_env || options.env_file || 'config/ci/woodpecker/woodpecker.env';

if (!existsSync(envFile)) {
  fail(`Woodpecker env file is missing: ${envFile}`);
}

const env = await readEnvFile(envFile);
const baseUrl = normalizeBaseUrl(env.WOODPECKER_HOST);

if (!baseUrl) {
  fail(`WOODPECKER_HOST must be an http(s) URL in ${envFile}.`);
}

const callbackUrl = joinUrl(baseUrl, '/authorize');
const probeResult = await probe(baseUrl, Number(options.timeout_ms ?? 5000));
const result = {
  schemaVersion: 'collab-woodpecker-github-oauth/v1',
  envFile,
  woodpeckerHost: baseUrl,
  githubOAuthApp: {
    applicationName: options.name || 'collab CICD',
    homepageUrl: baseUrl,
    authorizationCallbackUrl: callbackUrl,
    setupPath: 'GitHub Developer settings -> OAuth Apps -> New OAuth App',
    notGitHubApp: true,
  },
  reachability: probeResult,
  nextActions: [
    'Use GitHub OAuth Apps, not GitHub Apps. Repository/organization/account permission sections are not used for this setup.',
    'Create or update the GitHub OAuth App with the homepage and callback URL above. The authorization callback URL must exactly match the redirect_uri sent by Woodpecker.',
    'Set WOODPECKER_GITHUB_CLIENT and WOODPECKER_GITHUB_SECRET from the OAuth App.',
    'Generate WOODPECKER_AGENT_SECRET locally; it is not a GitHub credential.',
    'Run npm run ci:woodpecker:validate-public-reachable before activating the repository.',
  ],
};

if (options.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log('[describe-woodpecker-github-oauth] GitHub OAuth App values');
  console.log(`GitHub setup path: ${result.githubOAuthApp.setupPath}`);
  console.log(`Application name: ${result.githubOAuthApp.applicationName}`);
  console.log(`Homepage URL: ${result.githubOAuthApp.homepageUrl}`);
  console.log(`Authorization callback URL: ${result.githubOAuthApp.authorizationCallbackUrl}`);
  console.log('Permissions: GitHub App permission sections are not used by this OAuth setup.');
  if (probeResult.ok) {
    console.log(`Reachability: HTTP ${probeResult.status}`);
  } else {
    console.log(
      `Reachability: not reachable${probeResult.error ? ` (${probeResult.error})` : ''}`,
    );
  }
  console.log('Next actions:');
  for (const action of result.nextActions) {
    console.log(`- ${action}`);
  }
}
