#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const DEFAULT_OUTPUT = 'e2e/resources/routing-knowledge-manifest.json';
const DEFAULT_ROOTS = [
  'docs/plan',
  'docs/routing-inspection-report.md',
  'docs/negotiation-smoke.md',
  'docs/collab-overview-smoke.md',
  'apps/components/core-domain/conversation/domain/input/instruction-intent.ts',
  'apps/components/core-domain/conversation/domain/execution/agent-workflow-route-contract.ts',
  'apps/components/core-domain/conversation/domain/execution/workflow-control-surface.ts',
  'apps/components/core-domain/conversation/domain/execution/coordination-request.ts',
  'e2e/resources/conversation-route-cases.json',
];
const DEFAULT_EXCLUDED_PATHS = new Set([
  'docs/plan/project-structure/resources-harness-cleanup-plan.md',
]);

const args = parseArgs(process.argv.slice(2));
const cwd = process.cwd();
const outputPath = resolve(cwd, args.output ?? DEFAULT_OUTPUT);
const rootInputs = args.sources.length > 0 ? args.sources : DEFAULT_ROOTS;
const sourceFiles = rootInputs.flatMap(input => collectFiles(resolve(cwd, input), cwd));
const documents = sourceFiles.flatMap(filePath => createDocuments(filePath, cwd));

const manifest = {
  version: 1,
  generatedAt: new Date().toISOString(),
  generator: 'e2e/scripts/routing/routing-knowledge-build.mjs',
  sourceRoots: rootInputs,
  documentCount: documents.length,
  documents,
};

writeJson(outputPath, manifest);
console.log(`routing-knowledge-build: ${documents.length} documents`);
console.log(`manifest: ${relative(cwd, outputPath)}`);

function collectFiles(path, cwd) {
  if (!existsSync(path)) return [];
  const stat = statSync(path);
  if (stat.isFile()) return isSupportedFile(path) && !isExcluded(path, cwd) ? [path] : [];
  if (!stat.isDirectory()) return [];

  return readdirSync(path)
    .flatMap(entry => collectFiles(resolve(path, entry), cwd))
    .filter(filePath => !relative(cwd, filePath).includes('/dist/'));
}

function isExcluded(path, cwd) {
  return DEFAULT_EXCLUDED_PATHS.has(relative(cwd, path));
}

function isSupportedFile(path) {
  return path.endsWith('.md') || path.endsWith('.ts') || path.endsWith('.json');
}

function createDocuments(filePath, cwd) {
  const rel = relative(cwd, filePath);
  const text = readFileSync(filePath, 'utf8');
  if (rel.endsWith('routing-scenarios.json') || rel.endsWith('conversation-route-cases.json')) {
    return scenarioDocuments(rel, text);
  }
  return [
    documentForText({
      id: `file.${slug(rel)}`,
      kind: kindForPath(rel),
      sourcePath: rel,
      title: titleFor(rel, text),
      text,
    }),
  ];
}

function scenarioDocuments(sourcePath, text) {
  const parsed = JSON.parse(text);
  const scenarios = Array.isArray(parsed.scenarios)
    ? parsed.scenarios
    : Array.isArray(parsed.cases)
      ? parsed.cases
      : [];
  return scenarios.map(scenario => {
    const scenarioText = [
      scenario.title,
      scenario.content,
      scenario.expected ? `Expected: ${JSON.stringify(scenario.expected)}` : '',
      scenario.structuredJudgement
        ? `Structured judgement: ${JSON.stringify(scenario.structuredJudgement)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    return documentForText({
      id: `scenario.${scenario.id ?? slug(scenario.title ?? scenario.content ?? sourcePath)}`,
      kind: 'routing_scenario',
      sourcePath,
      title: scenario.title ?? scenario.id ?? 'Routing scenario',
      text: scenarioText,
      scenarioId: scenario.id,
    });
  });
}

function documentForText(input) {
  const headings = extractHeadings(input.text);
  const tags = inferTags(`${input.title}\n${input.text}\n${input.sourcePath}`);
  const policyHints = inferPolicyHints(`${input.title}\n${input.text}\n${input.sourcePath}`, tags);
  return {
    id: input.id,
    kind: input.kind,
    sourcePath: input.sourcePath,
    scenarioId: input.scenarioId,
    title: input.title,
    headings,
    tags,
    policyHints,
    excerpt: excerpt(input.text),
    searchText: normalizeSearchText(input.text).slice(0, 6000),
  };
}

function kindForPath(path) {
  if (path.startsWith('docs/plan/')) return 'plan_document';
  if (path.startsWith('docs/')) return 'inspection_report';
  if (path.includes('/domain/')) return 'domain_source';
  if (path.endsWith('.json')) return 'fixture';
  return 'source';
}

function titleFor(path, text) {
  const firstHeading = text.split('\n').find(line => line.startsWith('# '));
  if (firstHeading) return firstHeading.replace(/^#\s+/, '').trim();
  return path.split('/').at(-1) ?? path;
}

function extractHeadings(text) {
  return text
    .split('\n')
    .filter(line => /^#{1,3}\s+/.test(line))
    .slice(0, 12)
    .map(line => line.replace(/^#{1,3}\s+/, '').trim());
}

function inferTags(text) {
  const lower = text.toLowerCase();
  const tags = new Set();
  const rules = [
    ['approval', /approval|approve|reject|승인|수락|거절|허가|권한/],
    ['permission-gate', /permission_gate|permission gate|권한|승인 대기/],
    ['coordination', /coordination|negotiation|조정|의견|proposal|subagent|orchestrator/],
    ['workspace-write', /workspace|edit|write|문서 작성|파일 수정|수정|작성/],
    ['design-artifact', /design|ui|frontend|프론트|디자인|시안|image|artifact|gallery/],
    ['routing', /routing|route|라우팅|router|judgement|intent/],
    ['tool-policy', /tool|mcp|도구|policy|guard/],
    ['rag', /rag|retrieval|knowledge|lightrag|검색|지식/],
    ['continuation', /handoff|continuation|이어|계속|session/],
    ['failure', /fail|failure|smoke|retry|복구|실패/],
    ['plan-inspection', /plan|계획|inspection|점검|검토/],
  ];
  for (const [tag, pattern] of rules) {
    if (pattern.test(lower)) tags.add(tag);
  }
  return [...tags].sort();
}

function inferPolicyHints(text, tags) {
  const hints = new Set();
  const lower = text.toLowerCase();
  if (tags.includes('workspace-write') && tags.includes('approval')) {
    hints.add('workspace_write_should_surface_permission_gate');
  }
  if (tags.includes('coordination') && tags.includes('permission-gate')) {
    hints.add('subagent_permission_decision_should_create_coordination_surface');
  }
  if (tags.includes('design-artifact')) {
    hints.add('design_artifact_requests_should_preserve_artifact_expectations');
  }
  if (tags.includes('plan-inspection') && /read-only|read only|검토|점검/.test(lower)) {
    hints.add('plan_inspection_should_not_imply_workspace_write');
  }
  if (tags.includes('tool-policy')) {
    hints.add('tool_execution_should_be_reflected_in_route_contract');
  }
  if (tags.includes('failure')) {
    hints.add('known_failure_should_be_used_as_regression_evidence');
  }
  return [...hints].sort();
}

function excerpt(text) {
  return normalizeSearchText(text).slice(0, 420);
}

function normalizeSearchText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function parseArgs(argv) {
  const parsed = { sources: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--output') {
      parsed.output = argv[++index];
    } else if (arg === '--source') {
      parsed.sources.push(argv[++index]);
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
      'Usage: node e2e/scripts/routing/routing-knowledge-build.mjs [options]',
      '',
      'Options:',
      `  --output <path>   Manifest output path. Default: ${DEFAULT_OUTPUT}`,
      '  --source <path>   Source file or directory. Can be provided multiple times.',
    ].join('\n'),
  );
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/gi, '-')
    .replace(/^-|-$/g, '');
}
