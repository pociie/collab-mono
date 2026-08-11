#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';

const PROFILE_SCHEMA = 'collab-loop-execution-profile/v1';
const REPORT_SCHEMA = 'collab-loop-resolution-report/v1';

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonical(value[key])]),
    );
  }
  return value;
}

function hash(value) {
  return createHash('sha256')
    .update(JSON.stringify(canonical(value)))
    .digest('hex');
}

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
}

function resolveInside(root, reference, label) {
  if (typeof reference !== 'string' || reference.length === 0 || path.isAbsolute(reference)) {
    throw new Error(`${label} must be a non-empty repository-relative path`);
  }
  const resolved = path.resolve(root, reference);
  const relative = path.relative(root, resolved);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`${label} escapes repository root: ${reference}`);
  }
  return resolved;
}

async function loadLoop(repositoryRoot, selected) {
  const loopDirectory = resolveInside(repositoryRoot, selected.loopRef, 'selectedLoops.loopRef');
  const loopPath = path.join(loopDirectory, 'loop.yaml');
  const document = YAML.parse(await fs.readFile(loopPath, 'utf8'));
  assertObject(document, `loop profile ${selected.loopRef}`);
  if (document.schema !== 'harness-loop/v1' || typeof document.id !== 'string') {
    throw new Error(`invalid loop profile: ${selected.loopRef}`);
  }
  return { document, loopPath };
}

function selectedForRun(selected, phaseRef, signals) {
  const phaseAllowed =
    selected.phaseRefs.length === 0 ||
    selected.phaseRefs.includes('*') ||
    selected.phaseRefs.includes(phaseRef);
  if (!phaseAllowed) return { active: false, reason: 'phase-not-selected' };
  if (selected.activation === 'required')
    return { active: true, reason: 'required-by-execution-profile' };
  const matching = selected.whenSignals.filter(signal => signals.has(signal));
  return matching.length > 0
    ? { active: true, reason: `matched-signal:${matching.join(',')}` }
    : { active: false, reason: 'conditional-signal-not-present' };
}

export async function resolveLoopProfile({ profilePath, phaseRef = 'loop-start', signals = [] }) {
  const absoluteProfile = path.resolve(profilePath);
  const profile = JSON.parse(await fs.readFile(absoluteProfile, 'utf8'));
  assertObject(profile, 'execution profile');
  if (profile.schemaVersion !== PROFILE_SCHEMA) {
    throw new Error(`profile schemaVersion must be ${PROFILE_SCHEMA}`);
  }
  for (const field of ['selectedLoops', 'prerequisiteDecisions', 'phaseBindings']) {
    if (!Array.isArray(profile[field])) throw new Error(`${field} must be an array`);
  }
  const repositoryRoot = path.resolve(path.dirname(absoluteProfile), profile.repositoryRoot);
  if (profile.executionPolicy?.reportOnly !== true) {
    throw new Error('executionPolicy.reportOnly must remain true');
  }
  const legacyRuntimeMemory = profile.futureSessionIntegration
    ? { status: 'adapter_required', mode: 'portable-artifact-with-adapter' }
    : null;
  const runtimeMemoryIntegration = profile.runtimeMemoryIntegration ?? legacyRuntimeMemory;
  if (
    !runtimeMemoryIntegration ||
    !new Set(['adapter_required', 'available', 'unsupported']).has(
      runtimeMemoryIntegration.status,
    ) ||
    runtimeMemoryIntegration.mode !== 'portable-artifact-with-adapter'
  ) {
    throw new Error('runtime memory integration must use a portable artifact adapter boundary');
  }
  await fs.access(resolveInside(repositoryRoot, profile.planRef, 'planRef'));
  await fs.access(
    resolveInside(repositoryRoot, profile.evidenceSourceConfigRef, 'evidenceSourceConfigRef'),
  );
  const signalSet = new Set(signals);
  const loaded = new Map();
  const selectedLoops = [];
  const inactiveLoops = [];

  for (const selected of profile.selectedLoops) {
    assertObject(selected, 'selected loop');
    if (loaded.has(selected.loopRef))
      throw new Error(`duplicate selected loop: ${selected.loopRef}`);
    if (!Array.isArray(selected.phaseRefs) || !Array.isArray(selected.whenSignals)) {
      throw new Error(`loop ${selected.loopRef} phaseRefs and whenSignals must be arrays`);
    }
    const activation = selectedForRun(selected, phaseRef, signalSet);
    const { document, loopPath } = await loadLoop(repositoryRoot, selected);
    const resolved = {
      loopRef: selected.loopRef,
      loopId: document.id,
      participation: selected.participation,
      responsibility: selected.responsibility,
      status: document.status ?? 'unknown',
      selectionReason: activation.reason,
      profilePath: path.relative(repositoryRoot, loopPath).split(path.sep).join('/'),
      entrypoint: document.entrypoint ?? null,
      expectedOutputs: document.outputs?.expected ?? [],
    };
    loaded.set(selected.loopRef, { selected, document, resolved, active: activation.active });
    (activation.active ? selectedLoops : inactiveLoops).push(resolved);
  }

  const issues = [];
  const warnings = [];
  if (!profile.runtimeMemoryIntegration && profile.futureSessionIntegration) {
    warnings.push('futureSessionIntegration is deprecated; use runtimeMemoryIntegration');
  }
  const phaseIds = new Set();
  for (const binding of profile.phaseBindings) {
    if (phaseIds.has(binding.phaseRef)) issues.push(`duplicate phase binding: ${binding.phaseRef}`);
    phaseIds.add(binding.phaseRef);
    for (const loopRef of [...(binding.loopRefs ?? []), ...(binding.conditionalLoopRefs ?? [])]) {
      if (!loaded.has(loopRef))
        issues.push(`phase ${binding.phaseRef} references unknown loop ${loopRef}`);
    }
  }
  const primary = selectedLoops.filter(loop => loop.participation === 'primary');
  if (primary.length !== 1)
    issues.push(`exactly one primary loop must be selected; found ${primary.length}`);

  const prerequisites = [];
  for (const active of selectedLoops) {
    const source = loaded.get(active.loopRef);
    for (const declared of source.document.prerequisites ?? []) {
      const decision = profile.prerequisiteDecisions.find(
        item => item.loopRef === active.loopRef && item.prerequisiteLoopRef === declared.loopRef,
      );
      if (!decision) {
        issues.push(`missing prerequisite decision: ${active.loopRef} -> ${declared.loopRef}`);
        prerequisites.push({
          loopRef: active.loopRef,
          prerequisiteLoopRef: declared.loopRef,
          status: 'unresolved',
        });
        continue;
      }
      const prerequisite = loaded.get(declared.loopRef);
      const satisfied =
        decision.decision === 'not_applicable' ||
        (decision.decision === 'selected' && prerequisite?.active);
      if (!satisfied)
        issues.push(
          `selected prerequisite is not active: ${active.loopRef} -> ${declared.loopRef}`,
        );
      prerequisites.push({
        loopRef: active.loopRef,
        prerequisiteLoopRef: declared.loopRef,
        decision: decision.decision,
        reason: decision.reason,
        status: satisfied ? 'satisfied' : 'blocked',
        declaredOutputs: declared.outputs ?? [],
      });
    }
  }

  const phaseMatches = profile.phaseBindings.filter(binding => binding.phaseRef === phaseRef);
  const phaseBinding = phaseMatches[0] ?? null;
  if (!phaseBinding) warnings.push(`no explicit phase binding for ${phaseRef}`);
  if (phaseBinding) {
    for (const loopRef of phaseBinding.loopRefs) {
      if (!loaded.get(loopRef)?.active)
        issues.push(`phase ${phaseRef} requires inactive loop ${loopRef}`);
    }
    for (const loopRef of phaseBinding.conditionalLoopRefs) {
      const candidate = loaded.get(loopRef);
      if (candidate?.active) continue;
      if (candidate?.selected.phaseRefs.includes(phaseRef)) {
        warnings.push(`conditional loop ${loopRef} is inactive because no explicit signal matched`);
      }
    }
  }
  for (const loop of selectedLoops) {
    if (loop.status === 'report_only') continue;
    warnings.push(`loop ${loop.loopRef} has unexpected lifecycle status ${loop.status}`);
  }

  const report = {
    schemaVersion: REPORT_SCHEMA,
    status: issues.length === 0 ? 'ready' : 'blocked',
    reportOnly: true,
    profileRef: path.relative(repositoryRoot, absoluteProfile).split(path.sep).join('/'),
    profileHash: hash(profile),
    planRef: profile.planRef,
    phaseRef,
    signals: [...signalSet].sort(),
    selectedLoops,
    inactiveLoops,
    prerequisites,
    phaseBinding,
    executionPolicy: profile.executionPolicy,
    runtimeMemoryIntegration,
    issues,
    warnings,
  };
  report.resolutionHash = hash(report);
  return { report, profile, repositoryRoot };
}

async function writeJson(destination, value) {
  await fs.mkdir(path.dirname(destination), { recursive: true });
  const temporary = `${destination}.${process.pid}.tmp`;
  await fs.writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx' });
  await fs.rename(temporary, destination);
}

function parseArguments(argv) {
  const args = { signals: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argv[index + 1];
    if (argument === '--profile') args.profilePath = value;
    else if (argument === '--phase') args.phaseRef = value;
    else if (argument === '--signal') args.signals.push(value);
    else if (argument === '--output') args.output = value;
    else throw new Error(`unknown argument: ${argument}`);
    index += 1;
  }
  if (!args.profilePath) throw new Error('--profile is required');
  return args;
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  const resolved = await resolveLoopProfile(args);
  if (args.output) await writeJson(path.resolve(args.output), resolved.report);
  process.stdout.write(`${JSON.stringify(resolved.report, null, 2)}\n`);
  if (resolved.report.status !== 'ready') process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
