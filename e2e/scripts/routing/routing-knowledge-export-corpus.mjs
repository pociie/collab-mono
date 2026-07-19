#!/usr/bin/env node

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const DEFAULT_MANIFEST = 'e2e/resources/routing-knowledge-manifest.json';
const DEFAULT_OUTPUT_DIR = 'docs/plan/rag/lightrag/inputs';
const DEFAULT_CORPUS_MANIFEST = 'docs/plan/rag/lightrag/corpus-manifest.json';
const DEFAULT_WORKSPACE = 'collab_routing';
const PROFILE_DOCUMENT_IDS = {
  'free-smoke': [
    'scenario.subagent-permission-accept-reject',
    'scenario.frontend-design-three-images',
    'scenario.planning-info-request',
  ],
  'routing-core': [
    'file.resources-plan-conversation-agent-workflow-routing-plan-md',
    'file.resources-plan-conversation-subagent-coordination-control-plane-md',
    'file.features-conversation-domain-input-instruction-intent-ts',
    'scenario.subagent-permission-accept-reject',
    'scenario.frontend-design-three-images',
    'scenario.planning-info-request',
  ],
};

const args = parseArgs(process.argv.slice(2));
const cwd = process.cwd();
const manifestPath = resolve(cwd, args.manifest ?? DEFAULT_MANIFEST);
const baseOutputDir = resolve(cwd, args.outputDir ?? DEFAULT_OUTPUT_DIR);
const workspace = sanitizeWorkspace(args.workspace ?? DEFAULT_WORKSPACE);
const outputDir = args.workspaceSubdir ? resolve(baseOutputDir, workspace) : baseOutputDir;
const corpusManifestPath = resolve(cwd, args.corpusManifest ?? DEFAULT_CORPUS_MANIFEST);

if (args.rebuildManifest) {
  execFileSync(
    'node',
    ['e2e/scripts/routing/routing-knowledge-build.mjs', '--output', relative(cwd, manifestPath)],
    {
      cwd,
      stdio: 'inherit',
    },
  );
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const documents = selectDocuments(
  Array.isArray(manifest.documents) ? manifest.documents : [],
  args,
);
if (args.clean)
  rmSync(args.workspaceSubdir ? baseOutputDir : outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

const exported = documents.map(document => {
  const fileName = `${safeFileName(document.id)}.md`;
  const filePath = resolve(outputDir, fileName);
  const markdown = renderDocument(document);
  writeFileSync(filePath, markdown, 'utf8');
  return {
    id: document.id,
    kind: document.kind,
    sourcePath: document.sourcePath,
    title: document.title,
    corpusPath: relative(cwd, filePath),
    tags: document.tags ?? [],
    policyHints: document.policyHints ?? [],
  };
});

const corpusManifest = {
  version: 1,
  generatedAt: new Date().toISOString(),
  sourceManifest: relative(cwd, manifestPath),
  baseOutputDir: relative(cwd, baseOutputDir),
  outputDir: relative(cwd, outputDir),
  workspace: args.workspaceSubdir ? workspace : null,
  profile: args.profile ?? null,
  documentCount: exported.length,
  documents: exported,
};
mkdirSync(dirname(corpusManifestPath), { recursive: true });
writeFileSync(corpusManifestPath, `${JSON.stringify(corpusManifest, null, 2)}\n`, 'utf8');

console.log(`routing-knowledge-export-corpus: ${exported.length} files`);
console.log(`inputs: ${relative(cwd, outputDir)}`);
console.log(`manifest: ${relative(cwd, corpusManifestPath)}`);

function renderDocument(document) {
  const tags = (document.tags ?? []).join(', ') || 'none';
  const policyHints = (document.policyHints ?? []).join(', ') || 'none';
  const headings = (document.headings ?? []).map(heading => `- ${heading}`).join('\n') || '- none';
  return [
    `# ${document.title ?? basename(document.sourcePath ?? document.id)}`,
    '',
    '## Routing Knowledge Metadata',
    '',
    `- id: ${document.id}`,
    `- kind: ${document.kind}`,
    `- sourcePath: ${document.sourcePath}`,
    document.scenarioId ? `- scenarioId: ${document.scenarioId}` : undefined,
    `- tags: ${tags}`,
    `- policyHints: ${policyHints}`,
    '',
    '## Headings',
    '',
    headings,
    '',
    '## Excerpt',
    '',
    document.excerpt ?? '',
    '',
    '## Search Text',
    '',
    document.searchText ?? document.excerpt ?? '',
    '',
  ]
    .filter(line => line !== undefined)
    .join('\n');
}

function parseArgs(argv) {
  const parsed = {
    clean: true,
    rebuildManifest: false,
    workspaceSubdir: true,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--manifest') {
      parsed.manifest = argv[++index];
    } else if (arg === '--output-dir') {
      parsed.outputDir = argv[++index];
    } else if (arg === '--corpus-manifest') {
      parsed.corpusManifest = argv[++index];
    } else if (arg === '--workspace') {
      parsed.workspace = argv[++index];
    } else if (arg === '--profile') {
      const profile = argv[++index];
      if (!Object.hasOwn(PROFILE_DOCUMENT_IDS, profile)) {
        throw new Error(
          `Unknown profile: ${profile}. Known profiles: ${Object.keys(PROFILE_DOCUMENT_IDS).join(', ')}`,
        );
      }
      parsed.profile = profile;
    } else if (arg === '--max-documents') {
      parsed.maxDocuments = Number.parseInt(argv[++index], 10);
      if (!Number.isInteger(parsed.maxDocuments) || parsed.maxDocuments < 1) {
        throw new Error('--max-documents must be a positive integer');
      }
    } else if (arg === '--no-workspace-subdir') {
      parsed.workspaceSubdir = false;
    } else if (arg === '--no-clean') {
      parsed.clean = false;
    } else if (arg === '--rebuild-manifest') {
      parsed.rebuildManifest = true;
    } else if (arg === '--help') {
      printHelp();
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return parsed;
}

function printHelp() {
  console.log(
    [
      'Usage: node e2e/scripts/routing/routing-knowledge-export-corpus.mjs [options]',
      '',
      'Options:',
      `  --manifest <path>          Source knowledge manifest. Default: ${DEFAULT_MANIFEST}`,
      `  --output-dir <path>        LightRAG input directory. Default: ${DEFAULT_OUTPUT_DIR}`,
      `  --corpus-manifest <path>   Export manifest path. Default: ${DEFAULT_CORPUS_MANIFEST}`,
      `  --workspace <name>         LightRAG workspace subdirectory. Default: ${DEFAULT_WORKSPACE}`,
      `  --profile <name>           Export a document subset. Known: ${Object.keys(PROFILE_DOCUMENT_IDS).join(', ')}`,
      '  --max-documents <count>    Limit exported documents after profile filtering.',
      '  --no-workspace-subdir      Write files directly under --output-dir.',
      '  --rebuild-manifest         Run routing-knowledge-build before exporting.',
      '  --no-clean                 Do not remove the output directory first.',
    ].join('\n'),
  );
}

function selectDocuments(documents, args) {
  const selected = args.profile
    ? PROFILE_DOCUMENT_IDS[args.profile].map(id => {
        const document = documents.find(candidate => candidate.id === id);
        if (!document)
          throw new Error(`Profile ${args.profile} references missing document: ${id}`);
        return document;
      })
    : documents;

  return args.maxDocuments ? selected.slice(0, args.maxDocuments) : selected;
}

function sanitizeWorkspace(value) {
  return (
    String(value)
      .trim()
      .replace(/[^a-zA-Z0-9_]/g, '_') || DEFAULT_WORKSPACE
  );
}

function safeFileName(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9가-힣._-]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 140);
}
