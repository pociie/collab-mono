import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import type {
  InspectRecoveryPlanningSourceStateInput,
  RecoveryPlanningSourceStateReader,
  RecoveryPlanningSourceStateSnapshot,
} from '../../../application/ports/outbound/recovery-planning-source-state-reader.js';
import type {
  WorkspaceResourceChange,
  WorkspaceResourceContentKind,
  WorkspaceResourceDrift,
} from '../../../domain/work-history/index.js';

export interface ReadOnlyGitCommand {
  readonly args: readonly string[];
  readonly cwd: string;
}

export type ReadOnlyGitCommandRunner = (command: ReadOnlyGitCommand) => Uint8Array;

export interface ReadOnlyGitRecoveryPlanningSourceStateReaderOptions {
  readonly workspaceRoot: string;
  readonly listOwnedResourceRefs?: (
    input: InspectRecoveryPlanningSourceStateInput,
  ) => Promise<readonly string[]>;
  readonly resolveResourcePath?: (resourceRef: string) => string;
  readonly runGit?: ReadOnlyGitCommandRunner;
}

function defaultRunGit(command: ReadOnlyGitCommand): Uint8Array {
  const allowed = new Set(['rev-parse', 'status']);
  const operation = command.args.find(value => !value.startsWith('-'));
  if (!operation || !allowed.has(operation))
    throw new Error('Git command is not read-only allowlisted');
  return execFileSync('git', [...command.args], {
    cwd: command.cwd,
    encoding: 'buffer',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function sha256(value: Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

function contentKind(value: Uint8Array): Exclude<WorkspaceResourceContentKind, 'absent'> {
  return value.includes(0) ? 'binary' : 'text';
}

function safeRelativePath(root: string, candidate: string): string {
  if (!candidate || isAbsolute(candidate) || candidate.includes('\0')) {
    throw new Error('resource path must be a non-empty relative path');
  }
  const absoluteRoot = resolve(root);
  if (lstatSync(absoluteRoot).isSymbolicLink()) {
    throw new Error('workspace root must not be a symlink');
  }
  const absolute = resolve(absoluteRoot, candidate);
  const fromRoot = relative(absoluteRoot, absolute);
  if (fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
    throw new Error('resource path escapes the workspace');
  }
  let cursor = existsSync(absolute) ? absolute : dirname(absolute);
  while (cursor !== absoluteRoot) {
    if (existsSync(cursor) && lstatSync(cursor).isSymbolicLink()) {
      throw new Error('resource path crosses a symlink');
    }
    const parent = dirname(cursor);
    if (parent === cursor) throw new Error('resource path escapes the workspace');
    cursor = parent;
  }
  return fromRoot;
}

function inspectFile(
  root: string,
  resourcePath: string,
): {
  readonly exists: boolean;
  readonly digest?: string;
  readonly contentKind: WorkspaceResourceContentKind;
} {
  const relativePath = safeRelativePath(root, resourcePath);
  const absolute = resolve(root, relativePath);
  if (!existsSync(absolute)) return { exists: false, contentKind: 'absent' };
  const stat = lstatSync(absolute);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('resource is not a regular file');
  const content = readFileSync(absolute);
  return { exists: true, digest: sha256(content), contentKind: contentKind(content) };
}

function parseStatus(
  output: Uint8Array,
): readonly { path: string; change: WorkspaceResourceChange }[] {
  const entries = Buffer.from(output).toString('utf8').split('\0');
  const parsed: Array<{ path: string; change: WorkspaceResourceChange }> = [];
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (!entry || entry.length < 4) continue;
    const status = entry.slice(0, 2);
    const path = entry.slice(3);
    if (status.includes('R') || status.includes('C')) index += 1;
    parsed.push({
      path,
      change: status === '??' ? 'added' : status.includes('D') ? 'deleted' : 'changed',
    });
  }
  return parsed;
}

function overlaps(left: string, right: string): boolean {
  return left === right || left.startsWith(`${right}/`) || right.startsWith(`${left}/`);
}

export class ReadOnlyGitRecoveryPlanningSourceStateReader implements RecoveryPlanningSourceStateReader {
  private readonly workspaceRoot: string;
  private readonly listOwnedResourceRefs: NonNullable<
    ReadOnlyGitRecoveryPlanningSourceStateReaderOptions['listOwnedResourceRefs']
  >;
  private readonly resolveResourcePath: (resourceRef: string) => string;
  private readonly runGit: ReadOnlyGitCommandRunner;

  constructor(options: ReadOnlyGitRecoveryPlanningSourceStateReaderOptions) {
    this.workspaceRoot = resolve(options.workspaceRoot);
    this.listOwnedResourceRefs = options.listOwnedResourceRefs ?? (async () => []);
    this.resolveResourcePath = options.resolveResourcePath ?? (resourceRef => resourceRef);
    this.runGit = options.runGit ?? defaultRunGit;
  }

  async inspectSourceState(
    input: InspectRecoveryPlanningSourceStateInput,
  ): Promise<RecoveryPlanningSourceStateSnapshot> {
    try {
      const checkpointResources = new Map(
        input.checkpoint.resourceSnapshots.map(
          resource => [resource.resourceRef, resource] as const,
        ),
      );
      const ownedRefs = [
        ...new Set([...checkpointResources.keys(), ...(await this.listOwnedResourceRefs(input))]),
      ].sort();
      const ownedPaths = new Map(
        ownedRefs.map(
          resourceRef =>
            [
              resourceRef,
              safeRelativePath(this.workspaceRoot, this.resolveResourcePath(resourceRef)),
            ] as const,
        ),
      );
      const drift: WorkspaceResourceDrift[] = [];

      for (const resourceRef of ownedRefs) {
        const checkpoint = checkpointResources.get(resourceRef);
        try {
          const current = inspectFile(this.workspaceRoot, ownedPaths.get(resourceRef)!);
          if (!checkpoint && current.exists) {
            drift.push({
              resourceRef,
              change: 'added',
              ownership: 'owned',
              contentKind: current.contentKind,
              currentDigest: current.digest,
              checkpointArtifactState: 'not_required',
              restorable: true,
            });
          } else if (checkpoint && !current.exists) {
            drift.push({
              resourceRef,
              change: 'deleted',
              ownership: 'owned',
              contentKind: 'absent',
              checkpointDigest: checkpoint.contentDigest,
              checkpointArtifactRef: checkpoint.artifactRef,
              restorable: checkpoint.recovery === 'restorable' && Boolean(checkpoint.artifactRef),
            });
          } else if (checkpoint && current.digest !== checkpoint.contentDigest) {
            drift.push({
              resourceRef,
              change: 'changed',
              ownership: 'owned',
              contentKind: current.contentKind,
              checkpointDigest: checkpoint.contentDigest,
              currentDigest: current.digest,
              checkpointArtifactRef: checkpoint.artifactRef,
              restorable: checkpoint.recovery === 'restorable' && Boolean(checkpoint.artifactRef),
            });
          }
        } catch {
          drift.push({
            resourceRef,
            change: 'changed',
            ownership: 'conflicted',
            contentKind: 'unknown',
            inspectionFailure: 'unsafe_or_unreadable_owned_resource',
            restorable: false,
          });
        }
      }

      const status = parseStatus(
        this.runGit({
          args: ['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--untracked-files=all'],
          cwd: this.workspaceRoot,
        }),
      );
      const ownedPathValues = [...ownedPaths.entries()];
      for (const entry of [...status].sort((left, right) => left.path.localeCompare(right.path))) {
        if (ownedPathValues.some(([, path]) => path === entry.path)) continue;
        const overlap = ownedPathValues.find(([, path]) => overlaps(path, entry.path));
        let currentDigest: string | undefined;
        let kind: WorkspaceResourceContentKind = entry.change === 'deleted' ? 'absent' : 'unknown';
        try {
          const current = inspectFile(this.workspaceRoot, entry.path);
          currentDigest = current.digest;
          kind = current.contentKind;
        } catch {
          // The policy receives an explicit conflict below; no raw filesystem error is retained.
        }
        drift.push({
          resourceRef: entry.path,
          change: entry.change,
          ownership: overlap ? 'conflicted' : 'unowned',
          contentKind: kind,
          currentDigest,
          overlapsResourceRef: overlap?.[0],
          restorable: false,
        });
      }

      const sourceRevisionRef = Buffer.from(
        this.runGit({
          args: ['--no-optional-locks', 'rev-parse', '--verify', 'HEAD'],
          cwd: this.workspaceRoot,
        }),
      )
        .toString('utf8')
        .trim();
      return {
        sourceRevisionRef,
        inspectionState: 'ready',
        resourceDrift: drift.sort((left, right) =>
          left.resourceRef.localeCompare(right.resourceRef),
        ),
      };
    } catch {
      return {
        inspectionState: 'failed',
        inspectionFailure: 'read_only_source_inspection_failed',
        resourceDrift: [],
      };
    }
  }
}
