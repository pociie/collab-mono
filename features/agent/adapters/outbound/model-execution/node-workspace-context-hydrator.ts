import { readFile, readdir } from 'node:fs/promises';
import { resolve, relative, isAbsolute, join, dirname } from 'node:path';
import type {
  WorkspaceContextHydrator,
  WorkspaceContextHydratorOptions,
  WorkspaceRef,
  HydratedWorkspaceRef,
  DiscoveredContextFile,
} from '../../../application/ports/outbound/workspace-context-hydrator.js';

const BLOCKED_PATTERNS = /(^|\/)(?:\.env(?:\..*)?|\.ssh|secrets)(?:\/|$)|token/i;

const DEFAULT_MAX_FILE_CHARS = 8_000;
const DEFAULT_MAX_DIR_DEPTH = 2;
const MAX_DIR_ENTRIES_PER_LEVEL = 40;

// Hermes/Collab 관례의 프로젝트 지침 파일. 디렉터리 hydrate 시 주변에서 발견해 prompt에 싣는다.
const CONTEXT_FILE_NAMES = ['.collab.md', 'AGENTS.md', 'CLAUDE.md', '.cursorrules', '.hermes.md'];
const MAX_CONTEXT_FILES = 6;

// targetDir에서 workspaceRoot까지 상위로 올라가며 알려진 context 파일을 발견한다.
// 이미 읽은 path(seen)는 건너뛰어 request-local 중복 read를 막는다.
async function discoverContextFiles(
  targetDir: string,
  root: string,
  maxFileChars: number,
  seen: Set<string>,
): Promise<DiscoveredContextFile[]> {
  const results: DiscoveredContextFile[] = [];
  let cur = targetDir;
  while (true) {
    for (const name of CONTEXT_FILE_NAMES) {
      if (results.length >= MAX_CONTEXT_FILES) return results;
      const candidate = join(cur, name);
      if (seen.has(candidate)) continue;
      if (!isWithinRoot(root, candidate) || BLOCKED_PATTERNS.test(relative(root, candidate))) continue;
      const raw = await readFile(candidate, 'utf8').catch(() => null);
      if (raw === null) continue;
      seen.add(candidate);
      results.push({
        name,
        path: candidate,
        content: raw.slice(0, maxFileChars),
        truncated: raw.length > maxFileChars,
      });
    }
    if (cur === root) break;
    const parent = dirname(cur);
    if (parent === cur || !isWithinRoot(root, parent)) break;
    cur = parent;
  }
  return results;
}

function isWithinRoot(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

async function listDirectoryTree(
  dirPath: string,
  maxDepth: number,
  depth = 0,
): Promise<{ lines: string[]; count: number }> {
  if (depth > maxDepth) return { lines: [], count: 0 };
  const entries = await readdir(dirPath, { withFileTypes: true }).catch(() => []);
  const lines: string[] = [];
  let count = 0;
  const visible = entries.slice(0, MAX_DIR_ENTRIES_PER_LEVEL);
  for (const entry of visible) {
    const indent = '  '.repeat(depth);
    if (entry.isDirectory()) {
      lines.push(`${indent}${entry.name}/`);
      const sub = await listDirectoryTree(join(dirPath, entry.name), maxDepth, depth + 1);
      lines.push(...sub.lines);
      count += sub.count;
    } else {
      lines.push(`${indent}${entry.name}`);
      count++;
    }
  }
  if (entries.length > MAX_DIR_ENTRIES_PER_LEVEL) {
    lines.push(`${'  '.repeat(depth)}… 외 ${entries.length - MAX_DIR_ENTRIES_PER_LEVEL}개`);
  }
  return { lines, count };
}

export const nodeWorkspaceContextHydrator: WorkspaceContextHydrator = {
  async hydrate(
    refs: readonly WorkspaceRef[],
    workspaceRoot: string,
    options: WorkspaceContextHydratorOptions = {},
  ): Promise<readonly HydratedWorkspaceRef[]> {
    const root = resolve(workspaceRoot);
    const maxFileChars = options.maxFileChars ?? DEFAULT_MAX_FILE_CHARS;
    const maxDirDepth = options.maxDirectoryDepth ?? DEFAULT_MAX_DIR_DEPTH;
    const results: HydratedWorkspaceRef[] = [];
    // request-local 중복 read 방지: 같은 file path는 한 번만 읽는다.
    const seen = new Set<string>();

    for (const ref of refs) {
      const targetPath = isAbsolute(ref.path)
        ? resolve(ref.path)
        : resolve(root, ref.path);

      if (
        !isWithinRoot(root, targetPath) ||
        BLOCKED_PATTERNS.test(relative(root, targetPath))
      ) {
        continue;
      }

      if (ref.kind === 'workspace_file') {
        if (seen.has(targetPath)) continue;
        if (ref.content) {
          seen.add(targetPath);
          results.push({ ...ref, content: ref.content, truncated: false });
          continue;
        }
        const raw = await readFile(targetPath, 'utf8').catch(() => null);
        if (raw !== null) {
          seen.add(targetPath);
          results.push({
            kind: 'workspace_file',
            path: ref.path,
            name: ref.name,
            content: raw.slice(0, maxFileChars),
            truncated: raw.length > maxFileChars,
          });
        }
      } else {
        const { lines, count } = await listDirectoryTree(targetPath, maxDirDepth);
        const contextFiles = await discoverContextFiles(targetPath, root, maxFileChars, seen);
        results.push({
          kind: 'workspace_directory',
          path: ref.path,
          name: ref.name,
          role: ref.role,
          tree: lines.join('\n'),
          fileCount: count,
          ...(contextFiles.length > 0 ? { contextFiles } : {}),
        });
      }
    }

    return results;
  },
};
