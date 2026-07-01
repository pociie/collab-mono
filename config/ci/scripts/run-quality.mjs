#!/usr/bin/env node
import { run } from './run-command.mjs';

run('npx', ['turbo', 'run', 'format:check']);
run('npx', ['turbo', 'run', 'lint']);
run('node', ['scripts/check-ui-boundaries.mjs']);
