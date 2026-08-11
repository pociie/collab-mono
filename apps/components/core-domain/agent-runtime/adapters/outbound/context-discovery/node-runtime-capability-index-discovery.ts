import { createHash } from 'node:crypto';
import { lstat, readdir, readFile, realpath } from 'node:fs/promises';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import type {
  DiscoverRuntimeCapabilityIndexInput,
  RuntimeCapabilityIndexDiscovery,
} from '../../../application/ports/outbound/runtime-capability-index-discovery.js';
import type {
  RuntimeCapabilityDescriptorSnapshot,
  RuntimeCapabilityIndexSnapshot,
  RuntimeCapabilityKind,
  RuntimeDisclosureLevel,
} from '../../../domain/runtime-context-discovery/index.js';

const DEFAULT_MAX_DEPTH = 12;
const DEFAULT_MAX_VISITED_ENTRIES = 20_000;
const DEFAULT_MAX_FILE_BYTES = 128_000;
const DEFAULT_MAX_TOTAL_SOURCE_BYTES = 4_000_000;
const DEFAULT_MAX_DESCRIPTORS = 512;

const EXCLUDED_DIRECTORIES = new Set([
  '.git',
  '.turbo',
  '.collab.artifact',
  'node_modules',
  'dist',
  'build',
  'coverage',
]);

export type RuntimeCapabilityDiscoveryFailureReason =
  | 'workspace_root_unavailable'
  | 'visited_entry_limit_exceeded'
  | 'source_byte_limit_exceeded'
  | 'descriptor_limit_exceeded'
  | 'source_root_escape';

export class RuntimeCapabilityDiscoveryError extends Error {
  readonly name = 'RuntimeCapabilityDiscoveryError';

  constructor(readonly reason: RuntimeCapabilityDiscoveryFailureReason) {
    super(`runtime capability discovery failed: ${reason}`);
  }
}

export interface NodeRuntimeCapabilityIndexDiscoveryOptions {
  readonly maxDepth?: number;
  readonly maxVisitedEntries?: number;
  readonly maxFileBytes?: number;
  readonly maxTotalSourceBytes?: number;
  readonly maxDescriptors?: number;
}

interface ResolvedDiscoveryLimits {
  readonly maxDepth: number;
  readonly maxVisitedEntries: number;
  readonly maxFileBytes: number;
  readonly maxTotalSourceBytes: number;
  readonly maxDescriptors: number;
}

interface DiscoveryState {
  sourceBytes: number;
  readonly descriptors: RuntimeCapabilityDescriptorSnapshot[];
}

interface SourceFile {
  readonly absolutePath: string;
  readonly relativePath: string;
  readonly kind: 'agent' | 'skill' | 'mcp' | 'loop';
}

export function createNodeRuntimeCapabilityIndexDiscovery(
  options: NodeRuntimeCapabilityIndexDiscoveryOptions = {},
): RuntimeCapabilityIndexDiscovery {
  const limits = resolvedLimits(options);

  return {
    async discover(input): Promise<RuntimeCapabilityIndexSnapshot> {
      return discoverRuntimeCapabilityIndex(input, limits);
    },
  };
}

async function discoverRuntimeCapabilityIndex(
  input: DiscoverRuntimeCapabilityIndexInput,
  limits: ResolvedDiscoveryLimits,
): Promise<RuntimeCapabilityIndexSnapshot> {
  const root = await canonicalWorkspaceRoot(input.workspaceRoot);
  const sourceFiles = await discoverSourceFiles(root, limits);
  const state: DiscoveryState = {
    sourceBytes: 0,
    descriptors: [],
  };

  for (const sourceFile of sourceFiles) {
    const body = await boundedSourceBody(root, sourceFile, limits, state);
    if (body === undefined) continue;
    const sourceDigest = digest(body);
    const descriptors = descriptorsFrom(sourceFile, body, sourceDigest);
    for (const descriptor of descriptors) {
      if (state.descriptors.length >= limits.maxDescriptors) {
        throw new RuntimeCapabilityDiscoveryError('descriptor_limit_exceeded');
      }
      state.descriptors.push(descriptor);
    }
  }

  const descriptors = state.descriptors.sort(
    (left, right) =>
      left.kind.localeCompare(right.kind) ||
      left.name.localeCompare(right.name) ||
      left.id.localeCompare(right.id),
  );
  const descriptorDigest = digest(JSON.stringify(descriptors));
  const sourceRevision = input.sourceRevision?.trim() || `workspace:${descriptorDigest}`;

  return {
    indexDigest: digest(JSON.stringify({ sourceRevision, descriptors })),
    sourceRevision,
    descriptors,
    authorityEffect: 'none',
  };
}

async function canonicalWorkspaceRoot(workspaceRoot: string): Promise<string> {
  try {
    const root = await realpath(resolve(workspaceRoot));
    const meta = await lstat(root);
    if (!meta.isDirectory()) throw new Error('workspace root is not a directory');
    return root;
  } catch {
    throw new RuntimeCapabilityDiscoveryError('workspace_root_unavailable');
  }
}

async function discoverSourceFiles(
  root: string,
  limits: ResolvedDiscoveryLimits,
): Promise<SourceFile[]> {
  const files: SourceFile[] = [];
  const state = { visitedEntries: 0 };

  async function walk(current: string, depth: number): Promise<void> {
    if (depth > limits.maxDepth) return;
    const entries = await readdir(current, { withFileTypes: true }).catch(() => []);
    entries.sort((left, right) => left.name.localeCompare(right.name));

    for (const entry of entries) {
      state.visitedEntries += 1;
      if (state.visitedEntries > limits.maxVisitedEntries) {
        throw new RuntimeCapabilityDiscoveryError('visited_entry_limit_exceeded');
      }
      if (entry.isSymbolicLink()) continue;

      const absolutePath = join(current, entry.name);
      const relativePath = repositoryRelativePath(root, absolutePath);
      if (entry.isDirectory()) {
        if (EXCLUDED_DIRECTORIES.has(entry.name)) continue;
        await walk(absolutePath, depth + 1);
        continue;
      }
      if (!entry.isFile()) continue;

      const kind = sourceKindFor(relativePath);
      if (kind) files.push({ absolutePath, relativePath, kind });
    }
  }

  await walk(root, 0);
  return files;
}

async function boundedSourceBody(
  root: string,
  sourceFile: SourceFile,
  limits: ResolvedDiscoveryLimits,
  state: DiscoveryState,
): Promise<string | undefined> {
  const meta = await lstat(sourceFile.absolutePath).catch(() => undefined);
  if (!meta?.isFile() || meta.isSymbolicLink()) return undefined;
  if (meta.size > limits.maxFileBytes) return undefined;
  if (state.sourceBytes + meta.size > limits.maxTotalSourceBytes) {
    throw new RuntimeCapabilityDiscoveryError('source_byte_limit_exceeded');
  }

  const canonicalPath = await realpath(sourceFile.absolutePath).catch(() => undefined);
  if (!canonicalPath) return undefined;
  assertInsideRoot(root, canonicalPath);

  const body = await readFile(canonicalPath, 'utf8').catch(() => undefined);
  if (body === undefined) return undefined;
  state.sourceBytes += Buffer.byteLength(body, 'utf8');
  if (state.sourceBytes > limits.maxTotalSourceBytes) {
    throw new RuntimeCapabilityDiscoveryError('source_byte_limit_exceeded');
  }
  return body;
}

function sourceKindFor(relativePath: string): SourceFile['kind'] | undefined {
  if (basename(relativePath) === 'SKILL.md') return 'skill';
  if (/^artifacts\/agents\/[^/]+\/agents\/[^/]+\.ya?ml$/u.test(relativePath)) {
    return 'agent';
  }
  if (/^artifacts\/agent-loop\/.+\/loop\.yaml$/u.test(relativePath)) return 'loop';
  if (/(^|\/)(?:\.mcp|mcp-config|mcp-servers)\.json$/u.test(relativePath)) return 'mcp';
  return undefined;
}

function descriptorsFrom(
  sourceFile: SourceFile,
  body: string,
  sourceDigest: string,
): readonly RuntimeCapabilityDescriptorSnapshot[] {
  switch (sourceFile.kind) {
    case 'agent':
      return [agentDescriptor(sourceFile.relativePath, body, sourceDigest)];
    case 'skill':
      return [skillDescriptor(sourceFile.relativePath, body, sourceDigest)];
    case 'loop':
      return [loopDescriptor(sourceFile.relativePath, body, sourceDigest)];
    case 'mcp':
      return mcpDescriptors(sourceFile.relativePath, body, sourceDigest);
  }
}

function agentDescriptor(
  sourceRef: string,
  body: string,
  sourceDigest: string,
): RuntimeCapabilityDescriptorSnapshot {
  const name = yamlScalar(body, 'name') || basename(sourceRef).replace(/\.ya?ml$/u, '');
  const summary = yamlScalar(body, 'purpose') || 'Repository agent profile.';
  return descriptor({
    kind: 'agent',
    name,
    summary,
    tags: ['agent', 'profile'],
    sourceRef,
    sourceDigest,
    maxDisclosureLevel: 'body',
    estimatedBodyTokens: estimateTokens(body),
  });
}

function skillDescriptor(
  sourceRef: string,
  body: string,
  sourceDigest: string,
): RuntimeCapabilityDescriptorSnapshot {
  const frontmatter = markdownFrontmatter(body);
  const name = frontmatter.name || basename(sourceRef.replace(/\/SKILL\.md$/u, ''));
  return descriptor({
    kind: 'skill',
    name,
    summary: frontmatter.description || 'Repository skill package.',
    tags: ['skill'],
    sourceRef,
    sourceDigest,
    maxDisclosureLevel: 'body',
    estimatedBodyTokens: estimateTokens(body),
  });
}

function loopDescriptor(
  sourceRef: string,
  body: string,
  sourceDigest: string,
): RuntimeCapabilityDescriptorSnapshot {
  const name = yamlScalar(body, 'id') || basename(sourceRef.replace(/\/loop\.yaml$/u, ''));
  const status = sanitizeText(yamlScalar(body, 'status') || 'unknown');
  return descriptor({
    kind: 'loop',
    name,
    summary: `Repository runtime loop with status ${status}.`,
    tags: ['loop', status],
    sourceRef,
    sourceDigest,
    maxDisclosureLevel: 'descriptor',
    estimatedBodyTokens: 0,
  });
}

function mcpDescriptors(
  sourceRef: string,
  body: string,
  sourceDigest: string,
): readonly RuntimeCapabilityDescriptorSnapshot[] {
  const parsed = parseJsonObject(body);
  if (!parsed) return [];
  const servers = recordValue(parsed.mcpServers) ?? parsed;
  const descriptors: RuntimeCapabilityDescriptorSnapshot[] = [];

  for (const [name, rawServer] of Object.entries(servers).sort(([left], [right]) =>
    left.localeCompare(right),
  )) {
    const server = recordValue(rawServer);
    if (!server || !looksLikeMcpServer(server)) continue;
    descriptors.push(
      descriptor({
        kind: 'mcp',
        name,
        summary:
          typeof server.description === 'string'
            ? server.description
            : 'Repository MCP server capability.',
        tags: ['mcp'],
        sourceRef,
        sourceDigest,
        maxDisclosureLevel: 'descriptor',
        estimatedBodyTokens: 0,
        idSalt: name,
      }),
    );
  }
  return descriptors;
}

function descriptor(input: {
  readonly kind: RuntimeCapabilityKind;
  readonly name: string;
  readonly summary: string;
  readonly tags: readonly string[];
  readonly sourceRef: string;
  readonly sourceDigest: string;
  readonly maxDisclosureLevel: RuntimeDisclosureLevel;
  readonly estimatedBodyTokens: number;
  readonly idSalt?: string;
}): RuntimeCapabilityDescriptorSnapshot {
  const name = sanitizeText(input.name) || input.kind;
  return {
    id: `${input.kind}:${slug(name)}:${shortDigest(`${input.sourceRef}:${input.idSalt ?? ''}`)}`,
    kind: input.kind,
    name,
    summary: sanitizeText(input.summary) || `Repository ${input.kind} capability.`,
    tags: input.tags.map(sanitizeText).filter(Boolean),
    sourceRef: input.sourceRef,
    sourceDigest: input.sourceDigest,
    maxDisclosureLevel: input.maxDisclosureLevel,
    estimatedBodyTokens: input.estimatedBodyTokens,
    authorityEffect: 'none',
  };
}

function yamlScalar(body: string, key: string): string | undefined {
  const match = new RegExp(`^\\s*${key}\\s*:\\s*(.+?)\\s*$`, 'mu').exec(body);
  if (!match?.[1]) return undefined;
  return sanitizeText(match[1].replace(/^['"]|['"]$/gu, '')) || undefined;
}

function markdownFrontmatter(body: string): Readonly<Record<string, string>> {
  const match = /^---\s*\n([\s\S]*?)\n---/u.exec(body);
  if (!match?.[1]) return {};
  const result: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const parsed = /^\s*([\w-]+)\s*:\s*(.+?)\s*$/u.exec(line);
    if (!parsed?.[1] || !parsed[2]) continue;
    result[parsed[1]] = sanitizeText(parsed[2].replace(/^['"]|['"]$/gu, ''));
  }
  return result;
}

function parseJsonObject(body: string): Record<string, unknown> | undefined {
  try {
    return recordValue(JSON.parse(body));
  } catch {
    return undefined;
  }
}

function recordValue(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

function looksLikeMcpServer(server: Readonly<Record<string, unknown>>): boolean {
  return (
    typeof server.command === 'string' ||
    typeof server.url === 'string' ||
    typeof server.type === 'string'
  );
}

function sanitizeText(value: string): string {
  return value
    .replace(/\bBearer\s+[^\s,;]+/giu, 'Bearer [redacted]')
    .replace(
      /\b(api[-_]?key|access[-_]?token|refresh[-_]?token|token|password|secret|authorization|credential)s?\b\s*[:=]\s*[^\s,;]+/giu,
      '$1=[redacted]',
    )
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, 400);
}

function estimateTokens(body: string): number {
  return Math.max(1, Math.ceil(Buffer.byteLength(body, 'utf8') / 4));
}

function repositoryRelativePath(root: string, target: string): string {
  assertInsideRoot(root, target);
  return relative(root, target).split(sep).join('/');
}

function assertInsideRoot(root: string, target: string): void {
  const candidate = relative(root, target);
  if (
    candidate === '' ||
    (!candidate.startsWith(`..${sep}`) && candidate !== '..' && !isAbsolute(candidate))
  ) {
    return;
  }
  throw new RuntimeCapabilityDiscoveryError('source_root_escape');
}

function resolvedLimits(
  options: NodeRuntimeCapabilityIndexDiscoveryOptions,
): ResolvedDiscoveryLimits {
  return {
    maxDepth: nonNegativeLimit(options.maxDepth ?? DEFAULT_MAX_DEPTH, 'maxDepth'),
    maxVisitedEntries: positiveLimit(
      options.maxVisitedEntries ?? DEFAULT_MAX_VISITED_ENTRIES,
      'maxVisitedEntries',
    ),
    maxFileBytes: positiveLimit(options.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES, 'maxFileBytes'),
    maxTotalSourceBytes: positiveLimit(
      options.maxTotalSourceBytes ?? DEFAULT_MAX_TOTAL_SOURCE_BYTES,
      'maxTotalSourceBytes',
    ),
    maxDescriptors: positiveLimit(
      options.maxDescriptors ?? DEFAULT_MAX_DESCRIPTORS,
      'maxDescriptors',
    ),
  };
}

function positiveLimit(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive safe integer`);
  }
  return value;
}

function nonNegativeLimit(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative safe integer`);
  }
  return value;
}

function slug(value: string): string {
  const normalized = value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 48);
  return normalized || 'capability';
}

function digest(value: string): string {
  return `sha256:${createHash('sha256').update(value).digest('hex')}`;
}

function shortDigest(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 12);
}
