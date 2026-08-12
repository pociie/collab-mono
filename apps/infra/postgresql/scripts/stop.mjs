#!/usr/bin/env node

import { positiveIntegerFromEnvironment, runCompose } from './compose-utils.mjs';

const timeout = positiveIntegerFromEnvironment('POSTGRES_STOP_TIMEOUT_SECONDS', 10, 120);

// Intentionally omit --volumes so ordinary shutdown retains PostgreSQL data.
runCompose(['down', '--remove-orphans', '--timeout', timeout]);
