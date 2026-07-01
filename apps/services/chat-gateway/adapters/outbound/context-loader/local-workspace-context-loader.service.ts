import { Injectable } from '@nestjs/common';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import type {
  WorkspaceContextLoader,
} from '../../../application/ports/outbound/context/workspace-context-loader.js';
import type {
  PromptRunHydratedWorkspaceContextRef,
  PromptRunWorkspaceDirectoryContextFile,
  PromptRunWorkspaceContextRef,
} from '../../../domain/prompt-run/index.js';
import {
  PromptRunWorkspaceContextHydration,
} from '../../../domain/prompt-run/index.js';

const BLOCKED_CONTEXT_PATHS = /(^|\/)(?:\.env(?:\..*)?|\.ssh|secrets)(?:\/|$)|token/i;
const DEFAULT_MAX_FILE_CHARS = 8_000;
const DEFAULT_MAX_DIR_DEPTH = 2;
const MAX_DIR_ENTRIES_PER_LEVEL = 40;
const CONTEXT_FILE_NAMES = ['.collab.md', 'AGENTS.md', 'CLAUDE.md', '.cursorrules', '.hermes.md'];
const MAX_CONTEXT_FILES = 6;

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
    lines.push(`${'  '.repeat(depth)}... 외 ${entries.length - MAX_DIR_ENTRIES_PER_LEVEL}개`);
  }
  return { lines, count };
}

async function discoverContextFiles(
  targetDir: string,
  root: string,
  seen: Set<string>,
): Promise<readonly PromptRunWorkspaceDirectoryContextFile[]> {
  const results: PromptRunWorkspaceDirectoryContextFile[] = [];
  let current = targetDir;
  while (true) {
    for (const name of CONTEXT_FILE_NAMES) {
      if (results.length >= MAX_CONTEXT_FILES) return results;
      const candidate = join(current, name);
      if (seen.has(candidate)) continue;
      if (!isWithinRoot(root, candidate) || BLOCKED_CONTEXT_PATHS.test(relative(root, candidate))) continue;
      const raw = await readFile(candidate, 'utf8').catch(() => null);
      if (raw === null) continue;
      seen.add(candidate);
      results.push({
        name,
        path: candidate,
        content: raw.slice(0, DEFAULT_MAX_FILE_CHARS),
        truncated: raw.length > DEFAULT_MAX_FILE_CHARS,
      });
    }
    if (current === root) break;
    const parent = dirname(current);
    if (parent === current || !isWithinRoot(root, parent)) break;
    current = parent;
  }
  return results;
}

@Injectable()
export class LocalWorkspaceContextLoaderService implements WorkspaceContextLoader {
  async hydrateWorkspaceRefs(input: {
    readonly refs: readonly PromptRunWorkspaceContextRef[];
    readonly workspacePath: string;
  }): Promise<readonly PromptRunHydratedWorkspaceContextRef[]> {
    const root = resolve(input.workspacePath);
    const results: PromptRunHydratedWorkspaceContextRef[] = [];
    const seen = new Set<string>();

    for (const ref of input.refs) {
      const hydration = PromptRunWorkspaceContextHydration.from(ref);
      const hydrationState = hydration.state();
      const targetPath = isAbsolute(ref.path) ? resolve(ref.path) : resolve(root, ref.path);
      if (!isWithinRoot(root, targetPath) || BLOCKED_CONTEXT_PATHS.test(relative(root, targetPath))) continue;
      const hydrationStep = hydrationState.hydrationStep();
      const knownFileContent = hydration.knownFileContent();
      if (knownFileContent) {
        if (seen.has(targetPath)) continue;
        seen.add(targetPath);
        results.push(knownFileContent);
        continue;
      }
      if (hydrationStep.kind === 'load_file_content') {
        if (seen.has(targetPath)) continue;
        const raw = await readFile(targetPath, 'utf8').catch(() => null);
        if (raw !== null) {
          const hydrated = hydration.withFileContent(raw, DEFAULT_MAX_FILE_CHARS);
          if (!hydrated) continue;
          seen.add(targetPath);
          results.push(hydrated);
        }
        continue;
      }
      if (hydrationStep.kind !== 'load_directory_context') continue;
      const { lines, count } = await listDirectoryTree(targetPath, DEFAULT_MAX_DIR_DEPTH);
      const contextFiles = await discoverContextFiles(targetPath, root, seen);
      const hydrated = hydration.withDirectoryContext({
        tree: lines.join('\n'),
        fileCount: count,
        ...(contextFiles.length > 0 ? { contextFiles } : {}),
      });
      if (hydrated) results.push(hydrated);
    }

    return results;
  }
}
