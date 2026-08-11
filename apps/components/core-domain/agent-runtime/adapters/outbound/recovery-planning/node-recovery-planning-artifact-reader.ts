import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import type { RecoveryPlanningArtifactReader } from '../../../application/ports/outbound/recovery-planning-artifact-reader.js';
import type {
  WorkCheckpointSnapshot,
  WorkspaceCheckpointArtifactInspection,
  WorkspaceResourceContentKind,
} from '../../../domain/work-history/index.js';

export interface NodeRecoveryPlanningArtifactReaderOptions {
  readonly artifactRoot: string;
  readonly resolveArtifactPath?: (artifactRef: string) => string;
}

function sha256(value: Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

function contentKind(value: Uint8Array): Exclude<WorkspaceResourceContentKind, 'absent'> {
  return value.includes(0) ? 'binary' : 'text';
}

function containedPath(root: string, candidate: string): string {
  if (!candidate || isAbsolute(candidate) || candidate.includes('\0')) {
    throw new Error('artifact path must be a non-empty relative path');
  }
  const absoluteRoot = resolve(root);
  if (lstatSync(absoluteRoot).isSymbolicLink()) {
    throw new Error('artifact root must not be a symlink');
  }
  const absolute = resolve(absoluteRoot, candidate);
  const fromRoot = relative(absoluteRoot, absolute);
  if (fromRoot === '..' || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) {
    throw new Error('artifact path escapes the artifact root');
  }
  let cursor = dirname(absolute);
  while (cursor !== absoluteRoot) {
    try {
      if (lstatSync(cursor).isSymbolicLink()) throw new Error('artifact path crosses a symlink');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    const parent = dirname(cursor);
    if (parent === cursor) throw new Error('artifact path escapes the artifact root');
    cursor = parent;
  }
  return absolute;
}

export class NodeRecoveryPlanningArtifactReader implements RecoveryPlanningArtifactReader {
  private readonly artifactRoot: string;
  private readonly resolveArtifactPath: (artifactRef: string) => string;

  constructor(options: NodeRecoveryPlanningArtifactReaderOptions) {
    this.artifactRoot = resolve(options.artifactRoot);
    this.resolveArtifactPath = options.resolveArtifactPath ?? (artifactRef => artifactRef);
  }

  async inspectCheckpointArtifacts(
    checkpoint: WorkCheckpointSnapshot,
  ): Promise<readonly WorkspaceCheckpointArtifactInspection[]> {
    return checkpoint.resourceSnapshots
      .map(resource => {
        if (resource.recovery !== 'restorable' || !resource.artifactRef) {
          return {
            resourceRef: resource.resourceRef,
            artifactRef: resource.artifactRef,
            expectedDigest: resource.contentDigest,
            state: 'not_required' as const,
          };
        }
        try {
          const absolute = containedPath(
            this.artifactRoot,
            this.resolveArtifactPath(resource.artifactRef),
          );
          const stat = lstatSync(absolute);
          if (!stat.isFile() || stat.isSymbolicLink()) {
            return {
              resourceRef: resource.resourceRef,
              artifactRef: resource.artifactRef,
              expectedDigest: resource.contentDigest,
              state: 'corrupt' as const,
            };
          }
          const content = readFileSync(absolute);
          const actualDigest = sha256(content);
          return {
            resourceRef: resource.resourceRef,
            artifactRef: resource.artifactRef,
            expectedDigest: resource.contentDigest,
            actualDigest,
            contentKind: contentKind(content),
            state:
              actualDigest === resource.contentDigest
                ? ('available' as const)
                : ('corrupt' as const),
          };
        } catch (error) {
          return {
            resourceRef: resource.resourceRef,
            artifactRef: resource.artifactRef,
            expectedDigest: resource.contentDigest,
            state:
              (error as NodeJS.ErrnoException).code === 'ENOENT'
                ? ('missing' as const)
                : ('corrupt' as const),
          };
        }
      })
      .sort((left, right) => left.resourceRef.localeCompare(right.resourceRef));
  }
}
