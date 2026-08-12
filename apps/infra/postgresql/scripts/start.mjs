#!/usr/bin/env node

import { positiveIntegerFromEnvironment, runCompose } from './compose-utils.mjs';

const waitTimeout = positiveIntegerFromEnvironment('POSTGRES_START_TIMEOUT_SECONDS', 90, 600);

runCompose(['up', '--detach', '--wait', '--wait-timeout', waitTimeout, 'postgresql']);
