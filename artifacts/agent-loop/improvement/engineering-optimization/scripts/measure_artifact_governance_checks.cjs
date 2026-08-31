#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const FOCUSED_COMMANDS = [
  {
    id: 'agent-loop-source',
    command: 'node',
    args: ['artifacts/agent-loop/spec/scripts/check_agent_loops.cjs'],
  },
  {
    id: 'loop-links-strict',
    command: 'python3',
    args: [
      'artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py',
      '--strict',
      'artifacts/loop-architecture',
    ],
  },
  {
    id: 'documentation-surface',
    command: 'node',
    args: [
      'artifacts/agent-loop/document/documentation-surface/scripts/check_documentation_surface_policy.cjs',
      '--pretty',
    ],
  },
  {
    id: 'architecture-domain-research-fitness',
    command: 'node',
    args: [
      'artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/scripts/check_architecture_domain_research_fitness.cjs',
      '--pretty',
    ],
  },
  {
    id: 'loop-registry-projection',
    command: 'python3',
    args: [
      'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/check_loop_registry.py',
      '--strict',
    ],
  },
  {
    id: 'deprecated-artifact-roots',
    command: 'node',
    args: [
      'artifacts/agent-loop/improvement/engineering-optimization/scripts/check_deprecated_artifact_roots.cjs',
      '--baseline',
      'artifacts/agent-loop/improvement/engineering-optimization/examples/deprecated-artifact-root-baseline.example.json',
      '--pretty',
    ],
  },
];
const REPOSITORY_FITNESS = {
  id: 'repository-fitness',
  command: 'npm',
  args: ['run', 'fitness'],
  aggregate: true,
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
        !/average .* (?:memory|size)/.test(line) &&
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
  return user === null || system === null ? null : Math.round((user + system) * 1000);
}

function parseRss(stderr) {
  const match = stderr.match(/^\s*(\d+)\s+maximum resident set size$/m);
  return match ? Number(match[1]) : null;
}

function normalizeFindingText(value, fallback) {
  return String(value ?? fallback)
    .replace(/\r\n|\r/g, '\n')
    .trim();
}

const FINDING_ID_DISPLAY_LIMIT = 120;
const FINDING_MESSAGE_DISPLAY_LIMIT = 500;

function contentProjection(fullText, limit) {
  const display = fullText.slice(0, limit);
  const fullLength = fullText.length;
  const suffixDigest = sha256(fullText.slice(limit));
  return {
    display,
    fullLength,
    suffixDigest,
    digest: sha256(JSON.stringify([display, limit, fullLength, suffixDigest])),
  };
}

function retainedFindingProjection(finding) {
  const binding = finding.contentBinding;
  if (!Array.isArray(binding) || binding.length !== 7) {
    throw new TypeError('retained finding content binding must contain exactly seven items');
  }
  const [idLimit, idLength, idSuffixDigest, messageLimit, messageLength, messageSuffixDigest] =
    binding;
  const digestPattern = /^sha256:[0-9a-f]{64}$/;
  if (
    typeof finding.id !== 'string' ||
    typeof finding.message !== 'string' ||
    idLimit !== FINDING_ID_DISPLAY_LIMIT ||
    messageLimit !== FINDING_MESSAGE_DISPLAY_LIMIT ||
    !Number.isInteger(idLength) ||
    !Number.isInteger(messageLength) ||
    idLength < finding.id.length ||
    messageLength < finding.message.length ||
    finding.id.length !== Math.min(idLimit, idLength) ||
    finding.message.length !== Math.min(messageLimit, messageLength) ||
    !digestPattern.test(idSuffixDigest) ||
    !digestPattern.test(messageSuffixDigest) ||
    (idLength <= idLimit && idSuffixDigest !== sha256('')) ||
    (messageLength <= messageLimit && messageSuffixDigest !== sha256('')) ||
    !Number.isInteger(finding.occurrenceCount) ||
    finding.occurrenceCount < 1
  ) {
    throw new TypeError('retained finding content binding metadata is invalid');
  }
  const idDigest = sha256(JSON.stringify([finding.id, idLimit, idLength, idSuffixDigest]));
  const messageDigest = sha256(
    JSON.stringify([finding.message, messageLimit, messageLength, messageSuffixDigest]),
  );
  const identity = sha256(JSON.stringify([idDigest, messageDigest]));
  if (
    finding.idDigest !== idDigest ||
    finding.messageDigest !== messageDigest ||
    finding.identity !== identity ||
    binding[6] !== sha256(JSON.stringify([identity, finding.occurrenceCount]))
  ) {
    throw new TypeError('retained finding content commitments are invalid');
  }
  return {
    id: {
      display: finding.id,
      fullLength: idLength,
      suffixDigest: idSuffixDigest,
      digest: idDigest,
    },
    message: {
      display: finding.message,
      fullLength: messageLength,
      suffixDigest: messageSuffixDigest,
      digest: messageDigest,
    },
    identity,
    occurrenceCount: finding.occurrenceCount,
  };
}

function findingIdentity(finding) {
  if (finding.contentBinding) return retainedFindingProjection(finding).identity;
  const id = contentProjection(
    normalizeFindingText(finding.id, 'finding:unknown'),
    FINDING_ID_DISPLAY_LIMIT,
  );
  const message = contentProjection(
    normalizeFindingText(finding.message || finding.reason, 'checker finding'),
    FINDING_MESSAGE_DISPLAY_LIMIT,
  );
  return sha256(JSON.stringify([id.digest, message.digest]));
}

function normalizeFindingSet(findings) {
  const byIdentity = new Map();
  for (const item of findings || []) {
    const retained = item.contentBinding ? retainedFindingProjection(item) : null;
    const idProjection = retained
      ? retained.id
      : contentProjection(
          normalizeFindingText(item.id, 'finding:unknown'),
          FINDING_ID_DISPLAY_LIMIT,
        );
    const messageProjection = retained
      ? retained.message
      : contentProjection(
          normalizeFindingText(item.message ?? item.reason, 'checker finding'),
          FINDING_MESSAGE_DISPLAY_LIMIT,
        );
    const idDigest = idProjection.digest;
    const messageDigest = messageProjection.digest;
    const identity = sha256(JSON.stringify([idDigest, messageDigest]));
    const occurrenceCount = retained ? retained.occurrenceCount : item.occurrenceCount || 1;
    const existing = byIdentity.get(identity);
    if (existing) {
      existing.occurrenceCount += occurrenceCount;
      continue;
    }
    byIdentity.set(identity, {
      id: idProjection.display,
      message: messageProjection.display,
      idDigest,
      messageDigest,
      identity,
      occurrenceCount,
      contentBinding: [
        FINDING_ID_DISPLAY_LIMIT,
        idProjection.fullLength,
        idProjection.suffixDigest,
        FINDING_MESSAGE_DISPLAY_LIMIT,
        messageProjection.fullLength,
        messageProjection.suffixDigest,
        null,
      ],
    });
  }
  return [...byIdentity.values()]
    .map(item => {
      item.contentBinding[6] = sha256(JSON.stringify([item.identity, item.occurrenceCount]));
      return item;
    })
    .sort((left, right) => left.identity.localeCompare(right.identity));
}

function sanitizeFindings(stdout, stderr, options = {}) {
  const structured = [];
  const collect = value => {
    if (Array.isArray(value)) {
      for (const item of value) collect(item);
      return;
    }
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value.findings)) {
      for (const item of value.findings) {
        if (!item || typeof item !== 'object') continue;
        const message = item.reason ?? item.message;
        structured.push({
          id:
            item.id ??
            `structured:${sha256(String(message ?? 'checker finding')).slice(
              'sha256:'.length,
              'sha256:'.length + 16,
            )}`,
          message,
        });
      }
    }
    for (const [key, item] of Object.entries(value)) if (key !== 'findings') collect(item);
  };
  for (const candidate of [stdout, stderr]) {
    try {
      collect(JSON.parse(candidate));
    } catch {
      // Non-JSON output is normalized below.
    }
  }
  if (structured.length > 0) return normalizeFindingSet(structured);
  if (options.structuredOnly) return [];
  const lines = `${stripDynamicOutput(stdout || '')}\n${stripTimeMetrics(stderr || '')}`
    .split(/\r?\n/)
    .map(line => ({ raw: line, display: line.trim() }))
    .filter(({ display }) => Boolean(display))
    .filter(({ display }) => !/^(?:#|[-=]+$)/.test(display))
    .filter(
      ({ display }) =>
        !/^(?:[-*]\s*)?(?:issues?|warnings?|errors?|findings?|tests?|passes?|failures?|passed|failed)\s*[:=]\s*\d+\s*$/i.test(
          display,
        ) &&
        !/^(?:[-*]\s*)?.*\b\d+\s+(?:issues?|warnings?|errors?|findings?|tests?|passed|failed)\b.*$/i.test(
          display,
        ) &&
        !/^(?:time|duration|elapsed)\s*[:=]/i.test(display) &&
        !/^(?:ok|pass(?:ed)?|success)(?:\b|\s*[:=])/i.test(display),
    );
  return normalizeFindingSet(
    lines.map(({ raw, display }) => ({
      id: `unstructured:${sha256(display).slice('sha256:'.length, 'sha256:'.length + 16)}`,
      message: raw,
    })),
  );
}

function withOccurrenceCount(item, occurrenceCount) {
  const result = { ...item, occurrenceCount, contentBinding: [...item.contentBinding] };
  result.contentBinding[6] = sha256(JSON.stringify([result.identity, occurrenceCount]));
  return result;
}

function classifyFindingDelta(committed, overlay, comparisonStatus = 'comparable') {
  if (comparisonStatus === 'conflicting') {
    return { status: 'conflicting', preexisting: [], new: [], resolved: [] };
  }
  if (!Array.isArray(committed) || !Array.isArray(overlay)) {
    return { status: 'unavailable', preexisting: [], new: [], resolved: [] };
  }
  const committedSet = normalizeFindingSet(committed);
  const overlaySet = normalizeFindingSet(overlay);
  const committedByIdentity = new Map(committedSet.map(item => [item.identity, item]));
  const overlayByIdentity = new Map(overlaySet.map(item => [item.identity, item]));
  return {
    status: 'comparable',
    preexisting: overlaySet
      .filter(item => committedByIdentity.has(item.identity))
      .map(item =>
        withOccurrenceCount(
          item,
          Math.min(item.occurrenceCount, committedByIdentity.get(item.identity).occurrenceCount),
        ),
      ),
    new: overlaySet
      .filter(
        item =>
          item.occurrenceCount > (committedByIdentity.get(item.identity)?.occurrenceCount || 0),
      )
      .map(item =>
        withOccurrenceCount(
          item,
          item.occurrenceCount - (committedByIdentity.get(item.identity)?.occurrenceCount || 0),
        ),
      ),
    resolved: committedSet
      .filter(
        item => item.occurrenceCount > (overlayByIdentity.get(item.identity)?.occurrenceCount || 0),
      )
      .map(item =>
        withOccurrenceCount(
          item,
          item.occurrenceCount - (overlayByIdentity.get(item.identity)?.occurrenceCount || 0),
        ),
      ),
  };
}

function classifyDisposition(packet, baseline, delta = null) {
  if (packet.structuralValidity === 'unavailable') return 'unavailable';
  if (packet.structuralValidity === 'conflicting') return 'conflicting';
  if (!baseline || baseline.structuralValidity === 'unavailable') return 'unavailable';
  const findingDelta =
    delta || classifyFindingDelta(baseline.findings || [], packet.findings || []);
  if (findingDelta.status !== 'comparable') return findingDelta.status;
  if (findingDelta.new.length > 0) return 'new';
  if (findingDelta.resolved.length > 0) return 'resolved';
  if (findingDelta.preexisting.length > 0) return 'preexisting';
  return 'none';
}

function variance(values) {
  if (values.length < 2) return null;
  const mean = values.reduce((total, value) => total + value, 0) / values.length;
  return values.reduce((total, value) => total + (value - mean) ** 2, 0) / (values.length - 1);
}

function runOnce(repoRoot, specification) {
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
  return {
    result,
    wallMs: Math.ceil(performance.now() - started),
    stderr: result.stderr || '',
    timeExecutable,
  };
}

function executeCommand(repoRoot, specification, target, condition, repetitions, sourceDigest) {
  const warmupRuns = condition === 'warm' ? 1 : 0;
  for (let warmup = 0; warmup < warmupRuns; warmup += 1) runOnce(repoRoot, specification);
  const samples = [];
  for (let repetition = 0; repetition < repetitions; repetition += 1)
    samples.push(runOnce(repoRoot, specification));
  const statuses = samples.map(sample =>
    sample.result.error || sample.result.status === null
      ? 'unavailable'
      : sample.result.status === 0
        ? 'passed'
        : 'failed',
  );
  const status = new Set(statuses).size > 1 ? 'conflicting' : statuses[0];
  const normalizedResult = JSON.stringify(
    samples.map(sample => ({
      exitCode: sample.result.status,
      signal: sample.result.signal,
      error: sample.result.error?.code || null,
      stdout: stripDynamicOutput(sample.result.stdout || ''),
      stderr: stripTimeMetrics(sample.stderr),
    })),
  );
  const resultDigest = status === 'unavailable' ? null : sha256(normalizedResult);
  const wallValues = samples.map(sample => sample.wallMs);
  const cpuValues = samples
    .map(sample => (sample.timeExecutable === '/usr/bin/time' ? parseCpuMs(sample.stderr) : null))
    .filter(value => value !== null);
  const rssValues = samples
    .map(sample => (sample.timeExecutable === '/usr/bin/time' ? parseRss(sample.stderr) : null))
    .filter(value => value !== null);
  const sanitizedFindings = normalizeFindingSet(
    samples.flatMap(sample =>
      sanitizeFindings(sample.result.stdout || '', sample.stderr || '', {
        structuredOnly: specification.aggregate === true,
      }),
    ),
  );
  const findings =
    status === 'passed'
      ? []
      : sanitizedFindings.length > 0
        ? sanitizedFindings
        : normalizeFindingSet([
            {
              id: `process-exit:${samples[0].result.status ?? 'unavailable'}`,
              message: 'checker exited non-zero without a structured finding',
            },
          ]);
  const inputDigest = sha256(
    JSON.stringify({ command: specification.command, args: specification.args }),
  );
  const observation = {
    id: `check:${specification.id}-${target}-${condition}`,
    target,
    condition,
    status,
    wallMs: Math.round(wallValues.reduce((total, value) => total + value, 0) / repetitions),
    cpuMs:
      cpuValues.length === repetitions
        ? Math.round(cpuValues.reduce((total, value) => total + value, 0) / repetitions)
        : null,
    maxRssBytes: rssValues.length === repetitions ? Math.max(...rssValues) : null,
    processCount: repetitions + warmupRuns,
    filesRead: null,
    parseCount: null,
    hashCount: null,
    resultDigest,
    inputDigest,
    sourceDigest,
    commandDigest: inputDigest,
    warmupRuns,
    repetitions,
    wallVarianceMs2: variance(wallValues),
  };
  return {
    observation,
    structuralValidity: status === 'passed' ? 'valid' : status === 'failed' ? 'invalid' : status,
    findings,
    limitation:
      status === 'unavailable'
        ? 'checker process could not be executed'
        : status === 'conflicting'
          ? 'repetitions produced conflicting structural results'
          : null,
  };
}

function runCommand(repoRoot, specification, condition, repetitions = 1) {
  return executeCommand(
    repoRoot,
    specification,
    'overlay',
    condition,
    repetitions,
    sha256('unspecified-source'),
  ).observation;
}

function createCommittedRoot(record, repoRoot) {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-governance-head-'));
  const clone = spawnSync(
    'git',
    ['clone', '--local', '--no-hardlinks', '--no-checkout', repoRoot, temporaryRoot],
    { cwd: repoRoot, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 },
  );
  if (clone.status !== 0 || clone.error) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
    throw clone.error || new Error(`git clone failed: ${clone.stderr || clone.status}`);
  }
  const checkout = spawnSync('git', ['checkout', '--detach', record.objective.head], {
    cwd: temporaryRoot,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (checkout.status !== 0 || checkout.error) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
    throw checkout.error || new Error(`git checkout failed: ${checkout.stderr || checkout.status}`);
  }
  const observedHead = spawnSync('git', ['rev-parse', 'HEAD'], {
    cwd: temporaryRoot,
    encoding: 'utf8',
  });
  const observedTree = spawnSync('git', ['rev-parse', 'HEAD^{tree}'], {
    cwd: temporaryRoot,
    encoding: 'utf8',
  });
  if (
    observedHead.status !== 0 ||
    observedTree.status !== 0 ||
    observedHead.stdout.trim() !== record.objective.head ||
    observedTree.stdout.trim() !== record.objective.tree
  ) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
    throw new Error('ephemeral committed clone did not resolve the exact requested HEAD and tree');
  }
  const dependencies = path.join(repoRoot, 'node_modules');
  if (fs.existsSync(dependencies))
    fs.symlinkSync(
      dependencies,
      path.join(temporaryRoot, 'node_modules'),
      process.platform === 'win32' ? 'junction' : 'dir',
    );
  return temporaryRoot;
}

function toolRevision(executable, repoRoot) {
  const normalized = path.basename(executable) === 'node' ? process.execPath : executable;
  const result = spawnSync(normalized, ['--version'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024,
  });
  const revision = `${result.stdout || ''}\n${result.stderr || ''}`.trim().split(/\r?\n/)[0];
  const id = path.basename(executable).replace(/\d+$/, '') || executable;
  return result.status === 0 && revision
    ? {
        id,
        status: 'observed',
        revision,
        evidenceRef: `tool:${path.basename(executable)}`,
        limitation: null,
      }
    : {
        id,
        status: 'unavailable',
        revision: null,
        evidenceRef: `tool:${path.basename(executable)}`,
        limitation: `revision probe unavailable: ${result.error?.code || result.status || 'unknown'}`,
      };
}

function unavailableExecution(command, condition, record, error) {
  const inputDigest = sha256(JSON.stringify({ command: command.command, args: command.args }));
  return {
    observation: {
      id: `check:${command.id}-committed-${condition}`,
      target: 'committed',
      condition,
      status: 'unavailable',
      wallMs: null,
      cpuMs: null,
      maxRssBytes: null,
      processCount: null,
      filesRead: null,
      parseCount: null,
      hashCount: null,
      resultDigest: null,
      inputDigest,
      sourceDigest: record.sourceSnapshots.committed.contentManifestDigest,
      commandDigest: inputDigest,
      warmupRuns: condition === 'warm' ? 1 : 0,
      repetitions: 1,
      wallVarianceMs2: null,
    },
    structuralValidity: 'unavailable',
    findings: [],
    limitation: `committed HEAD comparison unavailable: ${error?.code || error?.message || 'unknown'}`,
  };
}

function measure(record, commands, condition, repoRoot, repetitions = 1) {
  const result = JSON.parse(JSON.stringify(record));
  const conditions = condition === 'both' ? ['cold', 'warm'] : [condition];
  let committedRoot = null;
  let committedRootError = null;
  try {
    committedRoot = createCommittedRoot(result, repoRoot);
  } catch (error) {
    committedRootError = error;
  }
  try {
    const executions = [];
    for (const command of commands) {
      for (const currentCondition of conditions) {
        const committed = committedRoot
          ? executeCommand(
              committedRoot,
              command,
              'committed',
              currentCondition,
              repetitions,
              result.sourceSnapshots.committed.contentManifestDigest,
            )
          : unavailableExecution(command, currentCondition, result, committedRootError);
        if (!committedRoot) committed.observation.repetitions = repetitions;
        const overlay = executeCommand(
          repoRoot,
          command,
          'overlay',
          currentCondition,
          repetitions,
          result.sourceSnapshots.dirtyOverlay.loopContentManifestDigest,
        );
        executions.push({ command, condition: currentCondition, committed, overlay });
      }
    }
    const replacedPrefixes = commands.map(command => `check:${command.id}-`);
    result.checkerObservations = [
      ...result.checkerObservations.filter(
        observation => !replacedPrefixes.some(prefix => observation.id.startsWith(prefix)),
      ),
      ...executions.flatMap(item => [item.committed.observation, item.overlay.observation]),
    ];
    result.checkerFindingPackets = [
      ...(result.checkerFindingPackets || []).filter(
        packet => !replacedPrefixes.some(prefix => packet.checkerId.startsWith(prefix)),
      ),
      ...executions.map(item => {
        const comparisonStatus =
          item.committed.structuralValidity === 'unavailable'
            ? 'unavailable'
            : item.committed.structuralValidity === 'conflicting' ||
                item.overlay.structuralValidity === 'conflicting'
              ? 'conflicting'
              : 'comparable';
        const deltas = classifyFindingDelta(
          comparisonStatus === 'unavailable' ? null : item.committed.findings,
          comparisonStatus === 'conflicting' ? null : item.overlay.findings,
          comparisonStatus,
        );
        const packet = {
          checkerId: item.overlay.observation.id,
          baselineCheckerId: item.committed.observation.id,
          structuralValidity: item.overlay.structuralValidity,
          baselineStructuralValidity: item.committed.structuralValidity,
          findingDisposition: 'none',
          resultDigest: item.overlay.observation.resultDigest,
          baselineResultDigest: item.committed.observation.resultDigest,
          committedFindings: item.committed.findings,
          overlayFindings: item.overlay.findings,
          findingDeltas: deltas,
          findings: item.overlay.findings,
          limitation:
            comparisonStatus === 'unavailable'
              ? item.committed.limitation
              : comparisonStatus === 'conflicting'
                ? item.committed.limitation || item.overlay.limitation || 'comparison conflicted'
                : item.overlay.limitation,
        };
        packet.findingDisposition = classifyDisposition(
          packet,
          {
            structuralValidity: packet.baselineStructuralValidity,
            findings: packet.committedFindings,
          },
          deltas,
        );
        return packet;
      }),
    ];
    const exactComparison =
      condition === 'both' &&
      executions.length === commands.length * 2 &&
      executions.every(
        item =>
          !['unavailable', 'conflicting'].includes(item.committed.observation.status) &&
          !['unavailable', 'conflicting'].includes(item.overlay.observation.status) &&
          item.committed.observation.inputDigest === item.overlay.observation.inputDigest &&
          item.committed.observation.commandDigest === item.overlay.observation.commandDigest &&
          item.committed.observation.repetitions === item.overlay.observation.repetitions,
      );
    result.measurement.condition = condition === 'both' ? 'mixed' : condition;
    result.measurement.comparisonStatus = exactComparison ? 'complete' : 'pending';
    result.measurement.commandRefs = [
      ...new Set([
        ...result.measurement.commandRefs,
        ...commands.map(command => `command:${command.id}`),
      ]),
    ].sort();
    const invokedTools = new Set(['git']);
    if (fs.existsSync('/usr/bin/time')) invokedTools.add('/usr/bin/time');
    for (const command of commands) invokedTools.add(command.command);
    result.measurement.toolRevisions = [...invokedTools]
      .map(tool => toolRevision(tool, repoRoot))
      .sort((left, right) => left.id.localeCompare(right.id));
    for (const limitation of [
      'cold observations do not flush operating-system caches; warm observations use one explicit unmeasured preparatory invocation',
      'internal file-read, schema-parse and hash counts remain unavailable without checker instrumentation',
    ])
      if (!result.limitations.includes(limitation)) result.limitations.push(limitation);

    const dimensions = new Map(result.optimizationDimensions.map(item => [item.id, item]));
    const repetitionDimension = dimensions.get('repetition');
    Object.assign(repetitionDimension, {
      status: exactComparison ? 'observed' : 'unavailable',
      value: exactComparison ? repetitions : null,
      unit: 'matched-run-per-checker-condition-target',
      evidenceRefs: exactComparison ? commands.map(command => `command:${command.id}`) : [],
      limitation: exactComparison
        ? null
        : 'cold/warm committed/overlay inputs or repetitions were not exactly matched',
    });
    const variances = executions
      .flatMap(item => [
        item.committed.observation.wallVarianceMs2,
        item.overlay.observation.wallVarianceMs2,
      ])
      .filter(value => value !== null);
    const varianceComplete =
      repetitions > 1 && exactComparison && variances.length === executions.length * 2;
    Object.assign(dimensions.get('variance'), {
      status: varianceComplete ? 'observed' : 'unavailable',
      value: varianceComplete ? Math.max(...variances) : null,
      unit: 'wall-ms-squared',
      evidenceRefs: varianceComplete ? commands.map(command => `command:${command.id}`) : [],
      limitation: varianceComplete
        ? null
        : 'matched repeated observations are required for complete wall-time variance',
    });
    const unavailableTools = result.measurement.toolRevisions.filter(
      item => item.status !== 'observed',
    );
    Object.assign(dimensions.get('tool_revision'), {
      status: unavailableTools.length === 0 ? 'observed' : 'unavailable',
      value:
        unavailableTools.length === 0
          ? result.measurement.toolRevisions.map(item => `${item.id}=${item.revision}`).join('; ')
          : null,
      unit: 'invoked-tool-revision-set',
      evidenceRefs: result.measurement.toolRevisions.map(item => item.evidenceRef),
      limitation:
        unavailableTools.length === 0
          ? null
          : `revision unavailable for invoked tool(s): ${unavailableTools.map(item => item.id).join(', ')}`,
    });
    const requirements = new Map(result.requirementCoverage.pEwo012.map(item => [item.id, item]));
    for (const id of ['repetition', 'variance', 'tool_revision']) {
      const item = requirements.get(id);
      const dimension = dimensions.get(id);
      Object.assign(item, {
        status: dimension.status,
        evidenceRefs: dimension.evidenceRefs,
        limitation: dimension.limitation,
      });
    }
    result.disposition = exactComparison ? 'baseline_available' : 'baseline_collected';
    return result;
  } finally {
    if (committedRoot) fs.rmSync(committedRoot, { recursive: true, force: true });
  }
}

function parseArgs(argv) {
  const result = {
    input: null,
    output: null,
    condition: null,
    includeRepositoryFitness: false,
    repetitions: 1,
    pretty: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') result.input = path.resolve(argv[++index]);
    if (argv[index] === '--output') result.output = path.resolve(argv[++index]);
    if (argv[index] === '--condition') result.condition = argv[++index];
    if (argv[index] === '--include-repository-fitness') result.includeRepositoryFitness = true;
    if (argv[index] === '--repetitions') result.repetitions = Number(argv[++index]);
    if (argv[index] === '--pretty') result.pretty = true;
  }
  if (!result.input || !result.output) throw new Error('--input and --output are required');
  if (!['cold', 'warm', 'both'].includes(result.condition))
    throw new Error('--condition must be cold, warm, or both');
  if (!Number.isInteger(result.repetitions) || result.repetitions < 1)
    throw new Error('--repetitions must be a positive integer');
  return result;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = path.resolve(__dirname, '../../../../..');
  const record = JSON.parse(fs.readFileSync(args.input, 'utf8'));
  const commands = args.includeRepositoryFitness
    ? [...FOCUSED_COMMANDS, REPOSITORY_FITNESS]
    : FOCUSED_COMMANDS;
  const measured = measure(record, commands, args.condition, repoRoot, args.repetitions);
  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, `${JSON.stringify(measured, null, args.pretty ? 2 : 0)}\n`, 'utf8');
}

if (require.main === module) main();

module.exports = {
  FOCUSED_COMMANDS,
  classifyDisposition,
  classifyFindingDelta,
  findingIdentity,
  measure,
  normalizeFindingSet,
  runCommand,
  sanitizeFindings,
  sha256,
  stripDynamicOutput,
  stripTimeMetrics,
};
