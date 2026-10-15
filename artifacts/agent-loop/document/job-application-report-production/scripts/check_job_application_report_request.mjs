#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkJobApplicationReportRequest } from './check_job_application_report.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));

function usage() {
  console.error(
    'usage: check_job_application_report_request.mjs --request <request.json> [--profile <five-set-pdf-profile.json>]',
  );
}

const args = process.argv.slice(2);
const valueAfter = name => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? path.resolve(args[index + 1]) : null;
};
const requestPath = valueAfter('--request');
const profilePath =
  valueAfter('--profile') || path.join(owner, 'profiles', 'five-set-pdf-report.profile.json');

if (!requestPath) {
  usage();
  process.exitCode = 2;
} else {
  try {
    const issues = checkJobApplicationReportRequest({
      request: load(requestPath),
      profile: load(profilePath),
    });
    if (issues.length) {
      for (const issue of issues) console.error(`- ${issue}`);
      process.exitCode = 1;
    } else console.log('OK job-application-report request preflight');
  } catch (error) {
    console.error(`- request:preflight:unreadable:${error.message}`);
    process.exitCode = 1;
  }
}
