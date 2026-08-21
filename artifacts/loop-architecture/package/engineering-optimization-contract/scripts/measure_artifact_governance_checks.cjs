#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const FOCUSED_COMMANDS = [
  {
    id: 'loop-architecture',
    command: 'python3',
    args: ['artifacts/loop-architecture/scripts/check_loop_architecture.py'],
  },
  {
    id: 'loop-links-strict',
    command: 'python3',
    args: [
      'artifacts/loop-architecture/scripts/check_loop_links.py',
      '--strict',
      'artifacts/loop-architecture',
    ],
  },
  {
    id: 'documentation-surface',
    command: 'node',
    args: [
      'artifacts/loop-architecture/package/documentation-surface-contract/scripts/check_documentation_surface_catalog.cjs',
      '--pretty',
    ],
  },
  {
    id: 'architecture-domain-research-fitness',
    command: 'node',
    args: [
      'artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_research_fitness.cjs',
      '--pretty',
    ],
  },
  {
    id: 'loop-fitness-strict',
    command: 'python3',
    args: [
      'artifacts/loop-architecture/scripts/loop_fitness.py',
      '--strict',
      'artifacts/loop-architecture',
    ],
  },
  {
    id: 'deprecated-artifact-roots',
    command: 'node',
    args: [
      'artifacts/loop-architecture/package/engineering-optimization-contract/scripts/check_deprecated_artifact_roots.cjs',
      '--pretty',
    ],
  },
];
const REPOSITORY_FITNESS = {
  id: 'repository-fitness',
  command: 'npm',
  args: ['run', 'fitness'],
};

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function stripTimeMetrics(stderr) {
  return stderr
    .split(/\r?\n/)
    .filter(
      line =>
        !/^\s*(?:real|user|sys)\s+\d/.test(line) &&
        !/^\s*\d+(?:\.\d+)?\s+(?:real|user|sys)$/.test(line) &&
        !/maximum resident set size/.test(line) &&
        !/average (?:shared text size|unshared data size|stack size|total size)/.test(line) &&
        !/(?:page reclaims|page faults|swaps|block input operations|block output operations)/.test(
          line,
        ) &&
        !/(?:messages sent|messages received|signals received|voluntary context switches|involuntary context switches)/.test(
          line,
        ) &&
        !/(?:instructions retired|cycles elapsed|peak memory footprint)/.test(line),
    )
    .join('\n')
    .trim();
}

function stripDynamicOutput(output) {
  return output
    .replace(/Time:\s+\d+(?:\.\d+)?(?:ms|s)/g, 'Time: <duration>')
    .replace(/\(\d+(?:\.\d+)?ms\)/g, '(<duration>)')
    .trim();
}

function parseCpuMs(stderr) {
  const read = labels => {
    for (const label of labels) {
      const prefix = stderr.match(new RegExp(`^\\s*${label}\\s+(\\d+(?:\\.\\d+)?)$`, 'm'));
      if (prefix) return Number(prefix[1]);
      const suffix = stderr.match(new RegExp(`^\\s*(\\d+(?:\\.\\d+)?)\\s+${label}$`, 'm'));
      if (suffix) return Number(suffix[1]);
    }
    return null;
  };
  const user = read(['user']);
  const system = read(['sys', 'system']);
  if (user === null || system === null) return null;
  return Math.round((user + system) * 1000);
}

function parseRss(stderr) {
  const match = stderr.match(/^\s*(\d+)\s+maximum resident set size$/m);
  return match ? Number(match[1]) : null;
}

function runCommand(repoRoot, specification, condition) {
  const started = performance.now();
  const timeExecutable = fs.existsSync('/usr/bin/time') ? '/usr/bin/time' : specification.command;
  const args =
    timeExecutable === '/usr/bin/time'
      ? ['-lp', specification.command, ...specification.args]
      : specification.args;
  const result = spawnSync(timeExecutable, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  const wallMs = Math.ceil(performance.now() - started);
  const stderr = result.stderr || '';
  const normalizedResult = JSON.stringify({
    exitCode: result.status,
    signal: result.signal,
    stdout: stripDynamicOutput(result.stdout || ''),
    stderr: stripTimeMetrics(stderr),
  });
  return {
    id: `check:${specification.id}-${condition}`,
    condition,
    status: result.status === 0 ? 'passed' : 'failed',
    wallMs,
    cpuMs: timeExecutable === '/usr/bin/time' ? parseCpuMs(stderr) : null,
    maxRssBytes: timeExecutable === '/usr/bin/time' ? parseRss(stderr) : null,
    processCount: null,
    filesRead: null,
    parseCount: null,
    hashCount: null,
    resultDigest: sha256(normalizedResult),
  };
}

function measure(record, commands, condition, repoRoot) {
  const result = JSON.parse(JSON.stringify(record));
  const retained = result.checkerObservations.filter(
    observation => !commands.some(command => observation.id === `check:${command.id}-${condition}`),
  );
  result.checkerObservations = [
    ...retained,
    ...commands.map(command => runCommand(repoRoot, command, condition)),
  ];
  result.measurement.condition = result.measurement.condition === condition ? condition : 'mixed';
  result.measurement.commandRefs = [
    ...new Set([
      ...result.measurement.commandRefs,
      ...commands.map(command => `command:${command.id}`),
    ]),
  ].sort();
  if (
    !result.limitations.includes(
      'internal subprocess, file-read, parse and hash counts are unavailable without checker instrumentation',
    )
  ) {
    result.limitations.push(
      'internal subprocess, file-read, parse and hash counts are unavailable without checker instrumentation',
    );
  }
  return result;
}

function parseArgs(argv) {
  const result = {
    input: null,
    output: null,
    condition: null,
    includeRepositoryFitness: false,
    pretty: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') result.input = path.resolve(argv[++index]);
    if (argv[index] === '--output') result.output = path.resolve(argv[++index]);
    if (argv[index] === '--condition') result.condition = argv[++index];
    if (argv[index] === '--include-repository-fitness') result.includeRepositoryFitness = true;
    if (argv[index] === '--pretty') result.pretty = true;
  }
  if (!result.input || !result.output) throw new Error('--input and --output are required');
  if (!['cold', 'warm'].includes(result.condition)) {
    throw new Error('--condition must be cold or warm');
  }
  return result;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = path.resolve(__dirname, '../../../../..');
  const record = JSON.parse(fs.readFileSync(args.input, 'utf8'));
  const commands = args.includeRepositoryFitness
    ? [...FOCUSED_COMMANDS, REPOSITORY_FITNESS]
    : FOCUSED_COMMANDS;
  const measured = measure(record, commands, args.condition, repoRoot);
  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, `${JSON.stringify(measured, null, args.pretty ? 2 : 0)}\n`, 'utf8');
}

if (require.main === module) main();

module.exports = {
  FOCUSED_COMMANDS,
  measure,
  runCommand,
  sha256,
  stripDynamicOutput,
  stripTimeMetrics,
};
