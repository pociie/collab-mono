#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { run } from './run-command.mjs';

const hasParentCommit =
  spawnSync('git', ['rev-parse', '--verify', 'HEAD^'], {
    stdio: 'ignore',
  }).status === 0;

if (hasParentCommit) {
  run('git', ['diff', '--check', 'HEAD^', 'HEAD', '--']);
} else {
  console.warn('[run-quality] Skipping patch whitespace check because the checkout is shallow.');
}

run('npm', ['run', 'ci:validate-woodpecker']);
