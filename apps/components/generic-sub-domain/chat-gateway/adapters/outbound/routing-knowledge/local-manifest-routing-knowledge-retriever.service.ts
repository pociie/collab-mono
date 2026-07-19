import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import type { RoutingKnowledgeRetriever } from '../../../application/ports/outbound/routing/routing-knowledge-retriever.js';
import type {
  PromptRunRoutingKnowledgeSearchContext,
  PromptRunRoutingKnowledgeSearchMode,
} from '../../../domain/prompt-run/index.js';
import {
  LocalManifestRoutingKnowledgeSearch,
  type LocalManifestRoutingKnowledgeDocument,
} from './local-manifest-routing-knowledge-search.js';

const DEFAULT_MANIFEST_PATH = 'e2e/resources/routing-knowledge-manifest.json';
const DEFAULT_LIMIT = 5;
const DEFAULT_MODE: PromptRunRoutingKnowledgeSearchMode = 'mix';

type RoutingKnowledgeManifest = {
  documentCount?: number;
  documents?: LocalManifestRoutingKnowledgeDocument[];
};

export function createNullRoutingKnowledgeRetriever(): RoutingKnowledgeRetriever {
  return {
    async retrieve(input) {
      return emptyKnowledgeContext(input.content, input.mode ?? DEFAULT_MODE);
    },
  };
}

export function createLocalManifestRoutingKnowledgeRetriever(
  input: {
    manifestPath?: string;
    enabled?: boolean;
  } = {},
): RoutingKnowledgeRetriever {
  if (input.enabled === false) return createNullRoutingKnowledgeRetriever();
  const manifestPath = resolveManifestPath(input.manifestPath ?? DEFAULT_MANIFEST_PATH);
  return new LocalManifestRoutingKnowledgeRetriever(manifestPath);
}

export class LocalManifestRoutingKnowledgeRetriever implements RoutingKnowledgeRetriever {
  private manifestCache?: RoutingKnowledgeManifest;

  constructor(private readonly manifestPath: string) {}

  async retrieve(input: {
    content: string;
    workspacePath?: string;
    contextRefKinds: readonly string[];
    maxDocuments?: number;
    mode?: PromptRunRoutingKnowledgeSearchMode;
  }): Promise<PromptRunRoutingKnowledgeSearchContext> {
    const mode = input.mode ?? DEFAULT_MODE;
    const manifest = this.readManifest();
    if (!manifest) return emptyKnowledgeContext(input.content, mode);

    const search = LocalManifestRoutingKnowledgeSearch.from({
      documents: manifest.documents ?? [],
      content: input.content,
      workspacePath: input.workspacePath,
      contextRefKinds: input.contextRefKinds,
      mode,
    });
    const query = search.query();
    const documents = search.documents(input.maxDocuments ?? DEFAULT_LIMIT);

    return {
      provider: 'local_manifest',
      mode,
      query,
      documentCount: manifest.documentCount ?? manifest.documents?.length ?? 0,
      documents,
      policyHints: unique(documents.flatMap(document => document.policyHints)),
      similarScenarios: documents
        .filter(document => document.kind === 'routing_scenario')
        .map(document => ({
          id: document.scenarioId ?? document.id,
          title: document.title,
          sourcePath: document.sourcePath,
          score: document.score,
        })),
      knownFailures: documents
        .filter(document => document.tags.includes('failure'))
        .map(document => ({
          id: document.id,
          title: document.title,
          sourcePath: document.sourcePath,
          score: document.score,
        })),
    };
  }

  private readManifest(): RoutingKnowledgeManifest | undefined {
    if (this.manifestCache) return this.manifestCache;
    if (!existsSync(this.manifestPath)) return undefined;
    this.manifestCache = JSON.parse(
      readFileSync(this.manifestPath, 'utf8'),
    ) as RoutingKnowledgeManifest;
    return this.manifestCache;
  }
}

function emptyKnowledgeContext(
  query: string,
  mode: PromptRunRoutingKnowledgeSearchMode,
): PromptRunRoutingKnowledgeSearchContext {
  return {
    provider: 'none',
    mode,
    query,
    documentCount: 0,
    documents: [],
    policyHints: [],
    similarScenarios: [],
    knownFailures: [],
  };
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

function resolveManifestPath(manifestPath: string): string {
  if (isAbsolute(manifestPath)) return manifestPath;

  let current = process.cwd();
  for (let depth = 0; depth < 8; depth += 1) {
    const candidate = resolve(current, manifestPath);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }

  return resolve(process.cwd(), manifestPath);
}
