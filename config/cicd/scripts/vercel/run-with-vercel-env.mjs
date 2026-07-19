#!/usr/bin/env node

import {
  defaultManifestPath,
  readVercelManifest,
  resolveVercelProject,
  runVercel,
  withVercelProject,
} from './vercel-cli-common.mjs';

const options = parseArgs(process.argv.slice(2));
const manifest = readVercelManifest();
const project = resolveVercelProject(options, manifest);
const { environment, command } = options;

if (command.length === 0) {
  console.error(
    'Usage: node config/cicd/scripts/vercel/run-with-vercel-env.mjs --environment preview [--project collab] -- <command>',
  );
  process.exit(1);
}

if (!project) {
  console.error(
    `Vercel project is not declared. Set ${defaultManifestPath} project or pass --project <name>.`,
  );
  process.exit(1);
}

const args = withVercelProject(['env', 'run', '-e', environment, '--', ...command], project);
const result = runVercel(args, { stdio: 'inherit' });
process.exit(result.status ?? 1);

function parseArgs(args) {
  let environment = 'preview';
  let project = '';
  const separatorIndex = args.indexOf('--');
  const optionArgs = separatorIndex >= 0 ? args.slice(0, separatorIndex) : [];
  const command = separatorIndex >= 0 ? args.slice(separatorIndex + 1) : args;

  for (let index = 0; index < optionArgs.length; index += 1) {
    const arg = optionArgs[index];
    if ((arg === '--environment' || arg === '-e') && optionArgs[index + 1]) {
      environment = optionArgs[index + 1];
      index += 1;
      continue;
    }
    if ((arg === '--project' || arg === '-p') && optionArgs[index + 1]) {
      project = optionArgs[index + 1];
      index += 1;
      continue;
    }
    if (arg.startsWith('--project=')) {
      project = arg.slice('--project='.length);
    }
  }

  return { environment, project, command };
}
