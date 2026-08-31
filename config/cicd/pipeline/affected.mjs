// @ts-check
import { spawnSync } from 'node:child_process';

/**
 * @typedef {object} AffectedContext
 * @property {'affected'} mode
 * @property {string} base
 * @property {string} head
 * @property {string} filter
 * @property {string} reason
 * @property {readonly string[]} changedFiles
 * @property {ImpactClassification} impact
 */
/**
 * @typedef {object} FullContext
 * @property {'full'} mode
 * @property {null} base
 * @property {string | null} head
 * @property {null} filter
 * @property {string} reason
 * @property {readonly string[]} changedFiles
 * @property {ImpactClassification} impact
 */
/** @typedef {AffectedContext | FullContext} AffectedResolution */
/** @typedef {{ readonly classification: 'local' | 'global' | 'unknown', readonly reasons: readonly string[] }} ImpactClassification */

const GLOBAL_IMPACT_PATHS = Object.freeze([
  '.woodpecker/',
  'config/cicd/',
  'governance/',
  'artifacts/loop-architecture/',
  'artifacts/agent-loop/spec/',
]);
const GLOBAL_IMPACT_FILES = new Set([
  'package.json',
  'package-lock.json',
  'turbo.json',
  'tsconfig.json',
  'tsconfig.base.json',
  'eslint.config.js',
  'prettier.config.js',
]);

/**
 * @param {{ cwd?: string, env?: NodeJS.ProcessEnv, globalImpactMode?: 'expand' | 'preserve' }} [options]
 * @returns {AffectedResolution}
 */
export function resolveAffectedContext({
  cwd = process.cwd(),
  env = process.env,
  globalImpactMode = 'expand',
} = {}) {
  const head = resolveCommit('HEAD', cwd);
  if (!head) return fullContext('HEAD is not available');

  const explicitBase = env.CICD_BASE_REF?.trim();
  if (explicitBase) {
    const base = mergeBase(explicitBase, head, cwd) ?? resolveCommit(explicitBase, cwd);
    return base
      ? affectedContext(base, head, `CICD_BASE_REF=${explicitBase}`, cwd, globalImpactMode)
      : fullContext(`CICD_BASE_REF could not be resolved: ${explicitBase}`, head);
  }

  if (env.CI_PIPELINE_EVENT === 'pull_request') {
    const targetBranch = env.CI_COMMIT_TARGET_BRANCH || env.CI_COMMIT_BRANCH;
    for (const candidate of targetCandidates(targetBranch)) {
      const base = mergeBase(candidate, head, cwd);
      if (base) {
        return affectedContext(
          base,
          head,
          `pull request target ${candidate}`,
          cwd,
          globalImpactMode,
        );
      }
    }

    const firstParent = resolveCommit('HEAD^1', cwd);
    const secondParent = resolveCommit('HEAD^2', cwd);
    if (firstParent && secondParent) {
      return affectedContext(
        firstParent,
        head,
        'pull request merge candidate first parent',
        cwd,
        globalImpactMode,
      );
    }

    return fullContext('pull request merge base ancestry is unavailable', head);
  }

  if (env.CI_PIPELINE_EVENT === 'push') {
    const firstParent = resolveCommit('HEAD^1', cwd);
    const secondParent = resolveCommit('HEAD^2', cwd);
    if (firstParent && secondParent) {
      return affectedContext(
        firstParent,
        head,
        'push merge commit first parent',
        cwd,
        globalImpactMode,
      );
    }
  }

  const previousCommit = env.CI_PREV_COMMIT_SHA?.trim();
  if (previousCommit) {
    const base = resolveCommit(previousCommit, cwd);
    if (base) return affectedContext(base, head, 'CI_PREV_COMMIT_SHA', cwd, globalImpactMode);
  }

  const parent = resolveCommit('HEAD^', cwd);
  return parent
    ? affectedContext(parent, head, 'HEAD parent fallback', cwd, globalImpactMode)
    : fullContext('no comparison base is available', head);
}

/** @param {AffectedResolution} context @returns {string[]} */
export function turboAffectedArguments(context) {
  return context.mode === 'affected' ? ['--filter', context.filter] : [];
}

/** @param {string | undefined} targetBranch */
function targetCandidates(targetBranch) {
  if (!targetBranch) return [];
  return [`refs/remotes/origin/${targetBranch}`, `origin/${targetBranch}`, targetBranch];
}

/**
 * @param {string} base
 * @param {string} head
 * @param {string} reason
 * @param {string} cwd
 * @param {'expand' | 'preserve'} globalImpactMode
 * @returns {AffectedResolution}
 */
function affectedContext(base, head, reason, cwd, globalImpactMode) {
  const changedFiles = gitLines(
    ['diff', '--name-only', '--diff-filter=ACMRTUXB', `${base}...${head}`, '--'],
    cwd,
  );
  const impact = classifyVerificationImpact(changedFiles);
  if (impact.classification === 'global' && globalImpactMode === 'expand') {
    return fullContext(
      `global-impact change requires full verification: ${impact.reasons.join(', ')}`,
      head,
      changedFiles,
      impact,
    );
  }
  return {
    mode: 'affected',
    base,
    head,
    filter: `...[${base}]`,
    reason,
    changedFiles,
    impact,
  };
}

/**
 * Classify changes before selecting affected execution. Changes to the
 * selector, build graph, shared configuration, schemas, or governance always
 * escalate to full verification.
 *
 * @param {readonly string[]} changedFiles
 * @returns {ImpactClassification}
 */
export function classifyVerificationImpact(changedFiles) {
  const reasons = changedFiles.flatMap(filePath => {
    if (GLOBAL_IMPACT_FILES.has(filePath)) return [filePath];
    if (GLOBAL_IMPACT_PATHS.some(prefix => filePath.startsWith(prefix))) return [filePath];
    if (/(^|\/)package\.json$/.test(filePath)) return [filePath];
    if (/(^|\/)tsconfig(?:\.[^/]+)?\.json$/.test(filePath)) return [filePath];
    if (/(^|\/)(?:vite|vitest)\.config\.[^/]+$/.test(filePath)) return [filePath];
    if (/(^|\/)[^/]*\.schema\.json$/.test(filePath)) return [filePath];
    return [];
  });
  return Object.freeze({
    classification: reasons.length > 0 ? 'global' : 'local',
    reasons: Object.freeze([...new Set(reasons)]),
  });
}

/**
 * @param {string} reason
 * @param {string | null} [head]
 * @param {readonly string[]} [changedFiles]
 * @param {ImpactClassification} [impact]
 * @returns {FullContext}
 */
function fullContext(
  reason,
  head = null,
  changedFiles = [],
  impact = Object.freeze({ classification: 'unknown', reasons: Object.freeze([reason]) }),
) {
  return { mode: 'full', base: null, head, filter: null, reason, changedFiles, impact };
}

/** @param {string} ref @param {string} cwd */
function resolveCommit(ref, cwd) {
  return gitLine(['rev-parse', '--verify', `${ref}^{commit}`], cwd);
}

/** @param {string} left @param {string} right @param {string} cwd */
function mergeBase(left, right, cwd) {
  return gitLine(['merge-base', left, right], cwd);
}

/** @param {readonly string[]} args @param {string} cwd */
function gitLine(args, cwd) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  return result.status === 0 ? result.stdout.trim() || null : null;
}

/** @param {readonly string[]} args @param {string} cwd */
function gitLines(args, cwd) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  return result.status === 0
    ? result.stdout
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
    : [];
}
