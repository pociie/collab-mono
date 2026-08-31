// @ts-check
import { verificationCommand } from '../scripts/core/verification-operation.mjs';

/** @typedef {'pr' | 'promotion' | 'local'} ProfileId */
/** @typedef {'merge_admission' | 'promotion_admission' | 'verification'} DecisionKind */
/** @typedef {'affected' | 'full'} ExecutionMode */
/** @typedef {'full' | 'changed-packages'} GlobalImpactExecution */
/** @typedef {'pull_request' | 'push' | 'manual'} WoodpeckerEvent */
/** @typedef {readonly [executable: string, ...args: string[]]} Command */
/**
 * @typedef {object} WoodpeckerCondition
 * @property {WoodpeckerEvent} event
 * @property {string} [branch]
 */
/**
 * @typedef {object} PipelineProfile
 * @property {ProfileId} id
 * @property {DecisionKind} decisionKind
 * @property {ExecutionMode} executionMode
 * @property {number | null} openSsfEvidenceMaxAgeSeconds
 * @property {readonly Readonly<WoodpeckerCondition>[]} woodpeckerWhen
 */
/**
 * @typedef {object} PipelineTaskOptions
 * @property {boolean} [affected]
 * @property {readonly string[]} [dependsOn]
 * @property {readonly ProfileId[]} [profiles]
 * @property {Partial<Record<ProfileId, readonly string[]>>} [profileArgs]
 * @property {boolean} [githubToken]
 * @property {GlobalImpactExecution} [globalImpactExecution]
 */
/**
 * @typedef {object} PipelineTask
 * @property {string} id
 * @property {Command} command
 * @property {boolean} affected
 * @property {readonly string[]} dependsOn
 * @property {readonly ProfileId[]} profiles
 * @property {Readonly<Partial<Record<ProfileId, readonly string[]>>>} profileArgs
 * @property {boolean} githubToken
 * @property {GlobalImpactExecution} globalImpactExecution
 * @property {true} required
 */
/**
 * @typedef {object} TestCoverageDelegate
 * @property {string} coverageOwner
 * @property {string} testCommand
 */
/**
 * @typedef {object} PipelineDefinition
 * @property {'collab-ci-pipeline/v1'} schemaVersion
 * @property {string} id
 * @property {string} workflowPath
 * @property {string} nodeImage
 * @property {string} turboCacheDirectory
 * @property {string} evidenceDirectory
 * @property {string} policyInputPath
 * @property {string} policyReportPath
 * @property {string} governancePolicyReportPath
 * @property {string} openSsfReportPath
 * @property {Readonly<Record<ProfileId, PipelineProfile>>} profiles
 * @property {Readonly<Record<string, TestCoverageDelegate>>} testCoverageDelegates
 * @property {readonly PipelineTask[]} tasks
 * @property {Readonly<{ id: string, command: Command }>} finalStep
 */

/** @type {readonly ProfileId[]} */
const PROFILE_IDS = Object.freeze(['pr', 'promotion', 'local']);

/** @satisfies {PipelineDefinition} */
export const ciPipeline = Object.freeze({
  schemaVersion: 'collab-ci-pipeline/v1',
  id: 'ci-governance-policy',
  workflowPath: '.woodpecker/ci-governance-policy.yml',
  nodeImage: 'node:22.22.0-bookworm',
  turboCacheDirectory: '.turbo/ci',
  evidenceDirectory: '.tmp/cicd/task-evidence',
  policyInputPath: '.tmp/cicd/pipeline-policy-input.json',
  policyReportPath: '.tmp/cicd/pipeline-policy-report.json',
  governancePolicyReportPath: '.tmp/governance/opa/governance-policy-report.json',
  openSsfReportPath: '.tmp/governance/openssf-scorecard/scorecard.json',
  profiles: Object.freeze({
    pr: profile('pr', 'merge_admission', 'affected', null, [
      { event: 'pull_request', branch: '[integration, main]' },
    ]),
    promotion: profile('promotion', 'promotion_admission', 'full', 604800, [
      { event: 'push', branch: 'main' },
      { event: 'manual', branch: 'main' },
    ]),
    local: profile('local', 'verification', 'full', null),
  }),
  testCoverageDelegates: Object.freeze({
    '@collab/app-design-tooling': Object.freeze({
      coverageOwner: '@collab/app-tool-runtime',
      testCommand: 'npm --prefix ../tool-runtime test',
    }),
  }),
  tasks: Object.freeze([
    task('ci-definition', verificationCommand('ci-definition')),
    task(
      'branch-flow',
      ['node', 'config/cicd/scripts/woodpecker/validate-branch-flow-policy.mjs'],
      { profiles: ['pr', 'promotion'], githubToken: true },
    ),
    task('quality', verificationCommand('quality'), {
      affected: true,
    }),
    task('fitness', ['npm', 'run', 'fitness']),
    task('typecheck', verificationCommand('typecheck'), {
      affected: true,
      dependsOn: ['build'],
    }),
    task('typecheck-references', verificationCommand('typecheck-references'), {
      profiles: ['promotion', 'local'],
    }),
    task('build', verificationCommand('build'), {
      affected: true,
    }),
    task('test', verificationCommand('test'), {
      affected: true,
      dependsOn: ['build'],
    }),
    task('coverage', verificationCommand('coverage'), {
      affected: true,
      dependsOn: ['build'],
      globalImpactExecution: 'changed-packages',
    }),
    task('governance', ['node', 'governance/ci/run-governance-policy-tooling.mjs'], {
      dependsOn: ['build'],
      githubToken: true,
      profileArgs: {
        pr: ['--woodpecker'],
        promotion: ['--woodpecker', '--require-live-openssf'],
        local: ['--require-policy-cli'],
      },
    }),
  ]),
  finalStep: Object.freeze({
    id: 'governance-policy',
    command: Object.freeze(
      /** @type {Command} */ ([
        'node',
        'config/cicd/scripts/pipeline/evaluate-pipeline-policy.mjs',
        '--strict',
      ]),
    ),
  }),
});

/**
 * @param {ProfileId} id
 * @param {DecisionKind} decisionKind
 * @param {ExecutionMode} executionMode
 * @param {number | null} openSsfEvidenceMaxAgeSeconds
 * @param {readonly WoodpeckerCondition[]} [woodpeckerWhen]
 * @returns {Readonly<PipelineProfile>}
 */
function profile(
  id,
  decisionKind,
  executionMode,
  openSsfEvidenceMaxAgeSeconds,
  woodpeckerWhen = [],
) {
  return Object.freeze({
    id,
    decisionKind,
    executionMode,
    openSsfEvidenceMaxAgeSeconds,
    woodpeckerWhen: Object.freeze(woodpeckerWhen.map(condition => Object.freeze(condition))),
  });
}

/**
 * @param {string} id
 * @param {Command} command
 * @param {PipelineTaskOptions} [options]
 * @returns {Readonly<PipelineTask>}
 */
function task(id, command, options = {}) {
  /** @type {Readonly<Partial<Record<ProfileId, readonly string[]>>>} */
  const profileArgs = Object.fromEntries(
    Object.entries(options.profileArgs ?? {}).map(([profileId, args]) => [
      profileId,
      Object.freeze(args),
    ]),
  );
  return Object.freeze({
    id,
    command: Object.freeze(command),
    affected: options.affected ?? false,
    dependsOn: Object.freeze(options.dependsOn ?? ['install']),
    profiles: Object.freeze(options.profiles ?? PROFILE_IDS),
    profileArgs: Object.freeze(profileArgs),
    githubToken: options.githubToken ?? false,
    globalImpactExecution: options.globalImpactExecution ?? 'full',
    required: true,
  });
}

/** @param {string | undefined} taskId */
export function taskById(taskId) {
  return ciPipeline.tasks.find(task => task.id === taskId) ?? null;
}

/**
 * @param {string} profileId
 * @param {PipelineDefinition} [pipeline]
 */
export function pipelineProfileById(profileId, pipeline = ciPipeline) {
  return isProfileId(profileId) ? pipeline.profiles[profileId] : null;
}

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @param {PipelineDefinition} [pipeline]
 */
export function pipelineProfileForEnvironment(env = process.env, pipeline = ciPipeline) {
  if (env.CICD_PIPELINE_PROFILE) {
    const explicitProfile = pipelineProfileById(env.CICD_PIPELINE_PROFILE, pipeline);
    if (!explicitProfile) {
      throw new Error(`Unknown CICD_PIPELINE_PROFILE: ${env.CICD_PIPELINE_PROFILE}`);
    }
    return explicitProfile;
  }
  if (env.CI_PIPELINE_EVENT === 'pull_request') return pipeline.profiles.pr;
  if (
    (env.CI_PIPELINE_EVENT === 'manual' && env.CI_COMMIT_BRANCH === 'main') ||
    (env.CI_PIPELINE_EVENT === 'push' && env.CI_COMMIT_BRANCH === 'main')
  ) {
    return pipeline.profiles.promotion;
  }
  return pipeline.profiles.local;
}

/** @param {PipelineTask} task @param {ProfileId} profileId */
export function taskAppliesToProfile(task, profileId) {
  return task.profiles.includes(profileId);
}

/** @param {PipelineTask} task @param {PipelineProfile} profile @returns {Command} */
export function taskCommand(task, profile) {
  return /** @type {Command} */ ([...task.command, ...(task.profileArgs[profile.id] ?? [])]);
}

/**
 * Resolve task execution scope without letting a profile-wide full default
 * erase a task's explicit changed-package policy. An operator override remains
 * authoritative, and tasks that do not support affected execution stay full.
 *
 * @param {PipelineTask} task
 * @param {PipelineProfile} profile
 * @param {string | undefined} executionModeOverride
 */
export function taskUsesAffectedExecution(task, profile, executionModeOverride) {
  if (!task.affected) return false;
  if (executionModeOverride === 'affected') return true;
  if (executionModeOverride === 'full') return false;
  return (
    profile.executionMode === 'affected' || task.globalImpactExecution === 'changed-packages'
  );
}

/** @param {ProfileId} [profileId] */
export function requiredTaskIds(profileId = pipelineProfileForEnvironment().id) {
  return ciPipeline.tasks
    .filter(task => task.required && taskAppliesToProfile(task, profileId))
    .map(task => task.id);
}

/** @param {PipelineDefinition} [pipeline] */
export function validatePipelineDefinition(pipeline = ciPipeline) {
  /** @type {string[]} */
  const failures = [];
  if (pipeline.schemaVersion !== 'collab-ci-pipeline/v1') {
    failures.push('schemaVersion must be collab-ci-pipeline/v1');
  }
  if (!/^ci-[a-z0-9-]+$/.test(pipeline.id ?? '')) {
    failures.push('pipeline id must be a stable ci-* identifier');
  }
  if (!pipeline.workflowPath?.startsWith('.woodpecker/')) {
    failures.push('workflowPath must be owned by .woodpecker/');
  }
  if (!pipeline.turboCacheDirectory?.startsWith('.turbo/')) {
    failures.push('turboCacheDirectory must be owned by .turbo/');
  }
  const profileIds = Object.keys(pipeline.profiles ?? {});
  const expectedDecisions = Object.freeze({
    pr: 'merge_admission',
    promotion: 'promotion_admission',
    local: 'verification',
  });
  if (profileIds.length === 0) {
    failures.push('pipeline must declare at least one execution profile');
  }
  for (const profileId of profileIds) {
    const profile = pipelineProfileById(profileId, pipeline);
    if (!profile) {
      failures.push(`pipeline has unknown profile: ${profileId}`);
      continue;
    }
    if (profile.id !== profileId) {
      failures.push(`profile id must match its key: ${profileId}`);
    }
    if (!['affected', 'full'].includes(profile.executionMode)) {
      failures.push(`profile ${profileId} has invalid execution mode: ${profile.executionMode}`);
    }
    if (profile.decisionKind !== expectedDecisions[profile.id]) {
      failures.push(`profile ${profileId} has invalid decision kind: ${profile.decisionKind}`);
    }
    const maxAge = profile.openSsfEvidenceMaxAgeSeconds;
    if (profile.id === 'promotion' && (!Number.isInteger(maxAge) || Number(maxAge) <= 0)) {
      failures.push('promotion profile must declare a positive OpenSSF evidence max age');
    }
    if (profile.id !== 'promotion' && maxAge !== null) {
      failures.push(`profile ${profileId} must not require OpenSSF promotion evidence`);
    }
  }
  for (const [sourceName, delegate] of Object.entries(pipeline.testCoverageDelegates ?? {})) {
    if (
      !sourceName ||
      !delegate?.coverageOwner ||
      !delegate?.testCommand ||
      sourceName === delegate.coverageOwner
    ) {
      failures.push(
        `test coverage delegate is invalid: ${sourceName} -> ${delegate?.coverageOwner ?? '<missing>'}`,
      );
    }
  }
  if (!Array.isArray(pipeline.tasks) || pipeline.tasks.length === 0) {
    failures.push('pipeline must declare at least one task');
    return failures;
  }

  const taskIds = pipeline.tasks.map(task => task.id);
  const knownDependencies = new Set(['install', ...taskIds]);
  for (const task of pipeline.tasks) {
    if (!/^[a-z][a-z0-9-]*$/.test(task.id ?? '')) {
      failures.push(`task id is invalid: ${task.id ?? '<missing>'}`);
    }
    if (taskIds.filter(taskId => taskId === task.id).length > 1) {
      failures.push(`task id must be unique: ${task.id}`);
    }
    if (!Array.isArray(task.command) || task.command.length === 0) {
      failures.push(`task ${task.id} must declare a command`);
    }
    if (!Array.isArray(task.profiles) || task.profiles.length === 0) {
      failures.push(`task ${task.id} must declare at least one profile`);
    }
    if (!['full', 'changed-packages'].includes(task.globalImpactExecution)) {
      failures.push(
        `task ${task.id} has invalid global-impact execution: ${task.globalImpactExecution}`,
      );
    }
    if (task.globalImpactExecution === 'changed-packages' && !task.affected) {
      failures.push(`task ${task.id} cannot preserve global impact without affected execution`);
    }
    for (const profileId of task.profiles ?? []) {
      if (!profileIds.includes(profileId)) {
        failures.push(`task ${task.id} has unknown profile: ${profileId}`);
      }
    }
    for (const profileId of Object.keys(task.profileArgs ?? {})) {
      if (!task.profiles?.includes(profileId)) {
        failures.push(`task ${task.id} has arguments for inactive profile: ${profileId}`);
      }
    }
    for (const dependency of task.dependsOn ?? []) {
      if (!knownDependencies.has(dependency)) {
        failures.push(`task ${task.id} has unknown dependency: ${dependency}`);
      }
      if (dependency === task.id) {
        failures.push(`task ${task.id} cannot depend on itself`);
      }
    }
  }

  if (taskIds.includes(pipeline.finalStep?.id)) {
    failures.push('final step id must not duplicate a task id');
  }
  if (!Array.isArray(pipeline.finalStep?.command) || pipeline.finalStep.command.length === 0) {
    failures.push('final step must declare a command');
  }
  failures.push(...dependencyCycleFailures(pipeline.tasks));
  return [...new Set(failures)];
}

/** @param {readonly PipelineTask[]} tasks */
function dependencyCycleFailures(tasks) {
  /** @type {Map<string, PipelineTask>} */
  const taskById = new Map(tasks.map(task => [task.id, task]));
  /** @type {Set<string>} */
  const visiting = new Set();
  /** @type {Set<string>} */
  const visited = new Set();
  /** @type {string[]} */
  const failures = [];

  /** @param {string} taskId */
  function visit(taskId) {
    if (visiting.has(taskId)) {
      failures.push(`task dependency graph contains a cycle at ${taskId}`);
      return;
    }
    if (visited.has(taskId)) return;
    visiting.add(taskId);
    for (const dependency of taskById.get(taskId)?.dependsOn ?? []) {
      if (taskById.has(dependency)) visit(dependency);
    }
    visiting.delete(taskId);
    visited.add(taskId);
  }

  for (const task of tasks) visit(task.id);
  return failures;
}

/** @param {string} value @returns {value is ProfileId} */
function isProfileId(value) {
  return PROFILE_IDS.includes(/** @type {ProfileId} */ (value));
}
