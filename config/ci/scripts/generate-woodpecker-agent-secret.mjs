#!/usr/bin/env node
import { randomBytes } from 'node:crypto';

const secret = randomBytes(32).toString('hex');

console.log(`# Add this to your local Woodpecker env file; do not commit populated secrets.`);
console.log(`WOODPECKER_AGENT_SECRET=${secret}`);
