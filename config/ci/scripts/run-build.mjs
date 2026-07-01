#!/usr/bin/env node
import { run } from './run-command.mjs';

run('npx', ['turbo', 'run', 'test']);
run('npx', ['turbo', 'run', 'build']);
