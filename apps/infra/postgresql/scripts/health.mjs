#!/usr/bin/env node

import { runCompose, runDocker } from './compose-utils.mjs';

const containerId = runCompose(['ps', '--quiet', 'postgresql'], { capture: true });

if (!containerId) {
  throw new Error('PostgreSQL is not running. Start it before checking health.');
}

const health = runDocker(
  [
    'inspect',
    '--format',
    '{{if .State.Health}}{{.State.Health.Status}}{{else}}missing{{end}}',
    containerId,
  ],
  { capture: true },
);

if (health !== 'healthy') {
  throw new Error(`PostgreSQL health is ${health}`);
}

console.log('PostgreSQL is healthy.');
