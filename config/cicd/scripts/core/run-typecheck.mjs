#!/usr/bin/env node
import { run } from './run-command.mjs';

run('npm', ['run', 'typecheck', '--', '--force']);
