#!/usr/bin/env node

import { positiveIntegerFromEnvironment, runCompose } from './compose-utils.mjs';

const tail = positiveIntegerFromEnvironment('POSTGRES_LOG_TAIL', 100, 10_000);

runCompose(['logs', '--no-color', '--tail', tail, 'postgresql']);
