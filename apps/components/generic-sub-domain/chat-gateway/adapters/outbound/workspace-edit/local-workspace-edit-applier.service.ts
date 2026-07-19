import { Injectable } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import type {
  WorkspaceEditApplier,
} from '../../../application/ports/outbound/workspace/workspace-edit-applier.js';
import { friendlyAIErrorMessage } from '../../../domain/prompt-run/index.js';
import type {
  PromptRunGitDiffFileSummary,
} from '../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditApplicationResult,
  WorkspaceEditDiffSummary,
  WorkspaceEditPlan,
} from '../../../domain/prompt-run/index.js';

const execFileAsync = promisify(execFile);
const MAX_PATCH_FILES = 8;
const MAX_PATCH_CHARS = 8_000;

function pathWithin(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function isBlockedWorkspacePath(path: string): boolean {
  return /(^|\/)(?:\.env(?:\..*)?|\.ssh|secrets)(?:\/|$)|token/i.test(path);
}

function resolveWorkspaceFile(root: string, filePath: string): string {
  const workspaceRoot = resolve(root);
  const target = isAbsolute(filePath)
    ? resolve(filePath)
    : resolve(workspaceRoot, filePath);
  if (!pathWithin(workspaceRoot, target)) {
    throw new Error(`워크스페이스 밖 파일은 수정할 수 없습니다: ${filePath}`);
  }
  const rel = relative(workspaceRoot, target);
  if (isBlockedWorkspacePath(rel)) {
    throw new Error(`보호된 경로는 수정할 수 없습니다: ${filePath}`);
  }
  return target;
}

async function filePatch(root: string, path: string, untracked: boolean): Promise<string | undefined> {
  const args = untracked
    ? ['-C', root, 'diff', '--no-index', '--unified=3', '--', '/dev/null', path]
    : ['-C', root, 'diff', 'HEAD', '--unified=3', '--', path];
  const result = await execFileAsync('git', args, { timeout: 8_000, maxBuffer: 1024 * 512 })
    .catch((err: { stdout?: string }) => ({ stdout: err?.stdout ?? '' }));
  const stdout = String(result.stdout ?? '').trim();
  if (!stdout) return undefined;
  return stdout.length > MAX_PATCH_CHARS ? `${stdout.slice(0, MAX_PATCH_CHARS)}\n… (생략됨)` : stdout;
}

@Injectable()
export class LocalWorkspaceEditApplierService implements WorkspaceEditApplier {
  async applyPlan(root: string, plan: WorkspaceEditPlan): Promise<WorkspaceEditApplicationResult> {
    const writtenPaths: string[] = [];
    const relativePaths: string[] = [];
    const workspaceRoot = resolve(root);

    for (const file of plan.files ?? []) {
      if (!file.path?.trim()) continue;
      const target = resolveWorkspaceFile(workspaceRoot, file.path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, file.content ?? '', 'utf8');
      writtenPaths.push(target);
      relativePaths.push(relative(workspaceRoot, target));
    }

    return { writtenPaths, relativePaths };
  }

  async summarizeDiff(root: string, relativePaths: readonly string[]): Promise<WorkspaceEditDiffSummary> {
    const paths = relativePaths.filter(Boolean);
    const pathArgs = paths.length > 0 ? ['--', ...paths] : [];

    try {
      const [numstat, status] = await Promise.all([
        execFileAsync('git', ['-C', root, 'diff', 'HEAD', '--numstat', ...pathArgs], {
          timeout: 8_000,
          maxBuffer: 1024 * 256,
        }).catch(() => ({ stdout: '', stderr: '' })),
        execFileAsync('git', ['-C', root, 'status', '--short', ...pathArgs], {
          timeout: 8_000,
          maxBuffer: 1024 * 256,
        }).catch(() => ({ stdout: '', stderr: '' })),
      ]);
      const statusByPath = new Map<string, string>();
      for (const line of String(status.stdout ?? '').split(/\r?\n/)) {
        const match = /^(.{2})\s+(.+)$/.exec(line.trimEnd());
        if (match) statusByPath.set(match[2].replace(/^"|"$/g, ''), match[1].trim());
      }
      const files: PromptRunGitDiffFileSummary[] = [];
      for (const line of String(numstat.stdout ?? '').split(/\r?\n/).filter(Boolean)) {
        const [addedRaw, deletedRaw, ...pathParts] = line.split('\t');
        const path = pathParts.join('\t');
        const binary = addedRaw === '-' || deletedRaw === '-';
        files.push({
          path,
          additions: binary ? undefined : Number(addedRaw),
          deletions: binary ? undefined : Number(deletedRaw),
          binary,
          status: statusByPath.get(path),
        });
      }
      const pathsToEnsure = paths.length > 0 ? paths : [...statusByPath.keys()];
      for (const path of pathsToEnsure) {
        if (!files.some(file => file.path === path) && statusByPath.has(path)) {
          files.push({ path, status: statusByPath.get(path) });
        }
      }

      const patches = await Promise.all(files.slice(0, MAX_PATCH_FILES).map(async file => {
        if (file.binary) return;
        const untracked = (file.status ?? '').includes('?');
        return {
          path: file.path,
          patch: await filePatch(root, file.path, untracked),
        };
      }));
      const patchByPath = new Map(
        patches
          .filter((patch): patch is { path: string; patch: string } => Boolean(patch))
          .map(patch => [patch.path, patch.patch]),
      );
      const filesWithPatches = files.map(file => ({
        ...file,
        patch: patchByPath.get(file.path),
      }));

      const additions = filesWithPatches.reduce((sum, file) => sum + (file.additions ?? 0), 0);
      const deletions = filesWithPatches.reduce((sum, file) => sum + (file.deletions ?? 0), 0);
      const binaryCount = filesWithPatches.filter(file => file.binary).length;
      return {
        summary: `${filesWithPatches.length} files · +${additions} -${deletions}${binaryCount ? ` · binary ${binaryCount}` : ''}`,
        files: filesWithPatches,
      };
    } catch (err) {
      return {
        summary: friendlyAIErrorMessage(err),
        files: paths.map(path => ({ path })),
      };
    }
  }
}
