#!/usr/bin/env node
import { parseArgs, readProfile } from './profile-utils.mjs';

const args = parseArgs(process.argv.slice(2));
const profile = await readProfile(String(args.profile ?? 'profiles/local-dev.json'));
const timeoutMs = Number(args.timeoutMs ?? 2000);

let failed = false;
for (const service of profile.services) {
  const daprUrl = `http://127.0.0.1:${service.daprHttpPort}/v1.0/healthz`;
  const appUrl = `http://127.0.0.1:${service.appPort}${service.healthPath ?? '/health'}`;
  const invocationUrl = `http://127.0.0.1:${service.daprHttpPort}/v1.0/invoke/${encodeURIComponent(service.appId)}/method${normalizePath(service.healthPath ?? '/health')}`;
  await check(`${service.name} dapr`, daprUrl);
  await check(`${service.name} app`, appUrl);
  await check(`${service.name} invocation`, invocationUrl);
  if (service.subscriptionPath) {
    await check(
      `${service.name} subscriptions`,
      `http://127.0.0.1:${service.appPort}${service.subscriptionPath}`,
    );
  }
}

process.exit(failed ? 1 : 0);

async function check(label, url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      failed = true;
      console.error(`[fail] ${label} ${url} -> ${response.status}`);
      return;
    }
    console.log(`[ok] ${label} ${url}`);
  } catch (error) {
    failed = true;
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[fail] ${label} ${url} -> ${message}`);
  } finally {
    clearTimeout(timeout);
  }
}

function normalizePath(value) {
  return value.startsWith('/') ? value : `/${value}`;
}
