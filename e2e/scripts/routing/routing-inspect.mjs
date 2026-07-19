#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { instructionRoutingUseCases } from '@collab/feature-conversation/composition';
import { retrieveRoutingKnowledge } from './routing-knowledge-query.mjs';

const DEFAULT_FIXTURE = 'e2e/resources/conversation-route-cases.json';
const DEFAULT_JSON_REPORT = '.tmp/routing/routing-inspection-report.json';
const DEFAULT_MD_REPORT = '.tmp/routing/routing-inspection-report.md';
const DEFAULT_KNOWLEDGE_MANIFEST = 'e2e/resources/routing-knowledge-manifest.json';
const DEFAULT_LIGHTRAG_BASE_URL = 'http://127.0.0.1:9621';
const PLAN_ROOT = 'docs/plan';

const defaultAgents = [
  {
    agentId: 'orchestrator',
    label: 'Orchestrator',
    role: 'workflow-coordinator',
    capabilities: [
      'conversation.respond',
      'template.prompt',
      'workspace.search',
      'routing.inspect',
      'workflow.inspect',
      'workflow.transition',
    ],
    preferredTopologies: ['direct', 'chain', 'human_interrupt', 'parallel'],
    modelTier: 'strong',
    toolPolicyHints: ['guided'],
    contextRequirements: ['plan_document'],
    qualityScore: 0.95,
  },
  {
    agentId: 'design-subagent',
    label: 'Design Subagent',
    role: 'ui-designer',
    capabilities: [
      'design.generate.alternatives',
      'artifact.preview',
      'workspace.read',
      'workspace.edit.proposal',
    ],
    preferredTopologies: ['orchestrator_worker', 'human_interrupt'],
    modelTier: 'strong',
    toolPolicyHints: ['artifact_preview', 'approval_required'],
    contextRequirements: ['workspace_path'],
    qualityScore: 0.91,
  },
  {
    agentId: 'engineering-subagent',
    label: 'Engineering Subagent',
    role: 'implementation-worker',
    capabilities: [
      'workspace.read',
      'workspace.edit',
      'workspace.edit.proposal',
      'permission_gate',
      'quality.evaluate',
    ],
    preferredTopologies: ['orchestrator_worker', 'evaluator_optimizer', 'human_interrupt'],
    modelTier: 'strong',
    toolPolicyHints: ['workspace_edit', 'approval_required'],
    contextRequirements: ['workspace_path'],
    qualityScore: 0.89,
  },
];

const args = parseArgs(process.argv.slice(2));
const cwd = process.cwd();
const fixturePath = resolve(cwd, args.fixture ?? DEFAULT_FIXTURE);
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
const fixtureScenarios = Array.isArray(fixture.scenarios)
  ? fixture.scenarios
  : Array.isArray(fixture.cases)
    ? fixture.cases
    : [];
const planDocScenarios = args.includePlanDocs
  ? createPlanDocScenarios(resolve(cwd, PLAN_ROOT), cwd)
  : [];
const scenarios = [...fixtureScenarios, ...planDocScenarios];
const useCase = instructionRoutingUseCases().routeInstructionRequest;

const results = await Promise.all(
  scenarios.map((scenario, index) => inspectScenario(useCase, scenario, index)),
);
const report = {
  generatedAt: new Date().toISOString(),
  fixture: relative(cwd, fixturePath),
  includePlanDocs: Boolean(args.includePlanDocs),
  withRag: Boolean(args.withRag),
  knowledgeManifest: args.withRag
    ? relative(cwd, resolve(cwd, args.knowledgeManifest ?? DEFAULT_KNOWLEDGE_MANIFEST))
    : undefined,
  knowledgeProvider: args.withRag ? args.knowledgeProvider : undefined,
  total: results.length,
  passed: results.filter(result => result.ok).length,
  failed: results.filter(result => !result.ok).length,
  results,
};

const jsonReportPath = resolve(cwd, args.saveJson ?? DEFAULT_JSON_REPORT);
const mdReportPath = resolve(cwd, args.saveMd ?? DEFAULT_MD_REPORT);
writeTextFile(jsonReportPath, `${JSON.stringify(report, null, 2)}\n`);
writeTextFile(mdReportPath, renderMarkdown(report));

if (args.assert && report.failed > 0) {
  for (const failed of results.filter(result => !result.ok)) {
    console.error(`[routing-inspect] ${failed.id}: ${failed.failures.join('; ')}`);
  }
  process.exitCode = 1;
}

console.log(`routing-inspect: ${report.passed}/${report.total} passed`);
console.log(`json: ${relative(cwd, jsonReportPath)}`);
console.log(`markdown: ${relative(cwd, mdReportPath)}`);

async function inspectScenario(useCase, scenario, index) {
  const requestRefId = scenario.requestRefId ?? `routing-${scenario.id ?? index + 1}`;
  const output = useCase.conduct({
    content: scenario.content,
    requestRefId,
    workspacePath: scenario.workspacePath,
    hasWriteAccess: scenario.hasWriteAccess,
    contextRefKinds: scenario.contextRefKinds,
    availableAgents: scenario.availableAgents ?? defaultAgents,
    providerId: scenario.providerId ?? 'codex',
    modelId: scenario.modelId ?? 'gpt-5.5',
    structuredJudgement: scenario.structuredJudgement,
  });
  const contract = output.routeContract;
  const actual = summarizeContract(contract, output);
  const failures = compareExpected(scenario.expected ?? {}, actual);
  const knowledge = args.withRag ? await retrieveScenarioKnowledge(scenario) : undefined;

  return {
    id: scenario.id ?? requestRefId,
    title: scenario.title ?? scenario.id ?? requestRefId,
    source: scenario.source ?? 'fixture',
    content: scenario.content,
    ok: failures.length === 0,
    failures,
    expected: scenario.expected ?? {},
    actual,
    knowledge,
    trace: {
      classifier: contract.trace.classifier,
      confidence: contract.trace.confidence,
      reasoning: contract.trace.reasoning,
      policyRuleIds: contract.trace.policyRuleIds,
      evidenceIds: contract.trace.evidenceIds,
    },
  };
}

function summarizeContract(contract, output) {
  return {
    intentKind: output.intent.kind,
    routeKind: contract.routeKind,
    topology: contract.topology,
    selectedAgents: contract.selectedAgents.map(agent => agent.agentId),
    modelTier: contract.modelSelection.tier,
    workspaceEdit: contract.toolPolicy.workspaceEdit,
    webSearch: contract.toolPolicy.webSearch,
    localTools: contract.toolPolicy.localTools,
    approvalRequired: contract.approvalPolicy.required,
    approvalKind: contract.approvalPolicy.approvalKind,
    requiredContextKinds: contract.contextPlan.requiredKinds,
    optionalContextKinds: contract.contextPlan.optionalKinds,
    missingContextKinds: contract.contextPlan.missingKinds,
    surfaceKinds: contract.controlPlane.surfaces.map(surface => surface.kind),
    artifactKinds: contract.controlPlane.artifactExpectations.map(artifact => artifact.kind),
    defaultSurfaceId: contract.controlPlane.defaultSurfaceId,
  };
}

function compareExpected(expected, actual) {
  const failures = [];
  for (const key of [
    'routeKind',
    'topology',
    'workspaceEdit',
    'approvalRequired',
    'approvalKind',
    'modelTier',
  ]) {
    if (Object.hasOwn(expected, key) && actual[key] !== expected[key]) {
      failures.push(
        `${key}: expected ${JSON.stringify(expected[key])}, got ${JSON.stringify(actual[key])}`,
      );
    }
  }
  for (const key of ['surfaceKinds', 'artifactKinds']) {
    if (!Object.hasOwn(expected, key)) continue;
    const missing = expected[key].filter(value => !actual[key].includes(value));
    if (missing.length > 0) {
      failures.push(`${key}: missing ${missing.join(', ')}`);
    }
  }
  if (Object.hasOwn(expected, 'requiredContextKindsIncludes')) {
    const missing = expected.requiredContextKindsIncludes.filter(
      value =>
        !actual.requiredContextKinds.includes(value) &&
        !actual.optionalContextKinds.includes(value),
    );
    if (missing.length > 0) {
      failures.push(`contextKinds: missing ${missing.join(', ')}`);
    }
  }
  return failures;
}

async function retrieveScenarioKnowledge(scenario) {
  if (args.knowledgeProvider === 'lightrag') {
    return retrieveLightRagKnowledge({
      query: scenario.content,
      workspacePath: scenario.workspacePath,
      contextRefKinds: scenario.contextRefKinds ?? [],
      mode: args.knowledgeMode,
      limit: args.knowledgeLimit,
      baseUrl:
        args.lightRagBaseUrl ?? process.env.COLLAB_LIGHTRAG_BASE_URL ?? DEFAULT_LIGHTRAG_BASE_URL,
      apiKey: args.lightRagApiKey ?? process.env.COLLAB_LIGHTRAG_API_KEY,
    });
  }
  return retrieveRoutingKnowledge({
    query: scenario.content,
    workspacePath: scenario.workspacePath,
    contextRefKinds: scenario.contextRefKinds ?? [],
    manifestPath: args.knowledgeManifest ?? DEFAULT_KNOWLEDGE_MANIFEST,
    limit: args.knowledgeLimit,
    mode: args.knowledgeMode,
  });
}

async function retrieveLightRagKnowledge(input) {
  const query = [
    input.query,
    input.workspacePath ? `workspacePath: ${input.workspacePath}` : '',
    input.contextRefKinds.length ? `contextRefKinds: ${input.contextRefKinds.join(', ')}` : '',
    'Return routing-relevant source references, policy hints, similar examples, and tool-call implications.',
  ]
    .filter(Boolean)
    .join('\n');
  const baseUrl = String(input.baseUrl).replace(/\/+$/, '');
  const direct = await tryPostJson(
    `${baseUrl}/query`,
    {
      query,
      mode: input.mode ?? 'mix',
      only_need_context: true,
      response_type: 'Multiple Paragraphs',
    },
    input.apiKey,
  );
  const response = direct.ok
    ? direct.value
    : await tryPostJson(
        `${baseUrl}/api/generate`,
        {
          model: process.env.COLLAB_LIGHTRAG_OLLAMA_MODEL ?? 'lightrag:latest',
          prompt: `/${input.mode ?? 'mix'}context ${query}`,
          stream: false,
        },
        input.apiKey,
      ).then(result =>
        result.ok ? result.value : { error: result.error, fallbackFrom: direct.error },
      );
  const text = typeof response === 'string' ? response : JSON.stringify(response);
  const documents = [
    {
      id: 'lightrag-response',
      kind: 'retrieved_context',
      sourcePath: direct.ok ? 'lightrag://query' : 'lightrag://api/generate',
      title: 'LightRAG retrieved context',
      tags: inferKnowledgeTags(text),
      policyHints: inferKnowledgePolicyHints(text),
      score: direct.ok ? 1 : 0.7,
      excerpt: text.replace(/\s+/g, ' ').slice(0, 600),
    },
  ];
  return {
    provider: 'lightrag',
    mode: input.mode ?? 'mix',
    query,
    documentCount: documents.length,
    documents: documents.slice(0, input.limit ?? 5),
    policyHints: [...new Set(documents.flatMap(document => document.policyHints))],
    similarScenarios: [],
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

async function tryPostJson(url, body, apiKey) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...(apiKey ? { 'X-API-Key': apiKey } : {}),
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    if (!response.ok) return { ok: false, error: `${response.status} ${text}` };
    return { ok: true, value: parseMaybeJson(text) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function parseMaybeJson(text) {
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function inferKnowledgeTags(text) {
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
    ['failure', /fail|failure|smoke|retry|복구|실패/],
    ['plan-inspection', /plan|계획|inspection|점검|검토/],
  ];
  for (const [tag, pattern] of rules) {
    if (pattern.test(lower)) tags.add(tag);
  }
  return [...tags].sort();
}

function inferKnowledgePolicyHints(text) {
  const tags = inferKnowledgeTags(text);
  const hints = new Set();
  const lower = text.toLowerCase();
  if (tags.includes('workspace-write') && tags.includes('approval'))
    hints.add('workspace_write_should_surface_permission_gate');
  if (tags.includes('coordination') && tags.includes('permission-gate'))
    hints.add('subagent_permission_decision_should_create_coordination_surface');
  if (tags.includes('design-artifact'))
    hints.add('design_artifact_requests_should_preserve_artifact_expectations');
  if (tags.includes('plan-inspection') && /read-only|read only|검토|점검/.test(lower))
    hints.add('plan_inspection_should_not_imply_workspace_write');
  if (tags.includes('tool-policy'))
    hints.add('tool_execution_should_be_reflected_in_route_contract');
  if (tags.includes('failure')) hints.add('known_failure_should_be_used_as_regression_evidence');
  return [...hints].sort();
}

function createPlanDocScenarios(planRoot, cwd) {
  if (!existsSync(planRoot)) return [];
  return listMarkdownFiles(planRoot)
    .sort()
    .map(filePath => {
      const rel = relative(cwd, filePath);
      const text = readFileSync(filePath, 'utf8');
      const headings = text
        .split('\n')
        .filter(line => line.startsWith('#'))
        .slice(0, 3)
        .map(line => line.replace(/^#+\s*/, '').trim())
        .filter(Boolean);
      return {
        id: `plan-doc-${slug(rel)}`,
        title: `Plan doc routing inspection: ${rel}`,
        source: rel,
        content: [
          `${rel} 계획 문서를 지침으로 라우팅과 도구 호출 정책을 점검해줘.`,
          headings.length > 0 ? `주요 항목: ${headings.join(' / ')}` : '',
        ]
          .filter(Boolean)
          .join(' '),
        workspacePath: rel,
        contextRefKinds: ['plan_document', 'workspace_file'],
        structuredJudgement: {
          primaryIntent: 'review',
          workflowTopology: 'parallel',
          actionAuthority: 'plan_only',
          complexity: 'compound',
          risk: 'medium',
          needsHumanDecision: false,
          needsMoreContext: false,
          selectedAgentIds: ['orchestrator'],
          requiredCapabilities: ['workspace.search', 'routing.inspect'],
          requiredContextKinds: ['plan_document'],
          recommendedModelTier: 'strong',
          confidence: 0.87,
          reasoning:
            'Plan documents should be inspected as read-only routing guidance before runtime execution.',
        },
        expected: {
          routeKind: 'model_response',
          topology: 'parallel',
          approvalRequired: false,
          modelTier: 'strong',
        },
      };
    });
}

function listMarkdownFiles(dirPath) {
  const entries = readdirSync(dirPath);
  const files = [];
  for (const entry of entries) {
    const fullPath = resolve(dirPath, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      files.push(...listMarkdownFiles(fullPath));
    } else if (entry.endsWith('.md')) {
      files.push(fullPath);
    }
  }
  return files;
}

function renderMarkdown(report) {
  const lines = [
    '# Routing Inspection Report',
    '',
    `- Generated at: ${report.generatedAt}`,
    `- Fixture: ${report.fixture}`,
    `- Include plan docs: ${report.includePlanDocs ? 'yes' : 'no'}`,
    `- With RAG evidence: ${report.withRag ? 'yes' : 'no'}`,
    ...(report.knowledgeProvider ? [`- Knowledge provider: ${report.knowledgeProvider}`] : []),
    ...(report.knowledgeManifest ? [`- Knowledge manifest: ${report.knowledgeManifest}`] : []),
    `- Result: ${report.passed}/${report.total} passed`,
    '',
    '| Scenario | Source | Status | Route | Topology | Tools | Control Surfaces | Artifacts | Knowledge |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];

  for (const result of report.results) {
    lines.push(
      [
        `${cell(result.title)}<br><sub>${cell(result.id)}</sub>`,
        cell(result.source),
        result.ok ? 'PASS' : `FAIL<br><sub>${cellLines(result.failures)}</sub>`,
        cell(result.actual.routeKind),
        cell(result.actual.topology),
        cellLines([
          `workspace: ${result.actual.workspaceEdit}`,
          `local: ${result.actual.localTools}`,
          `web: ${result.actual.webSearch}`,
          `approval: ${result.actual.approvalRequired ? (result.actual.approvalKind ?? 'required') : 'none'}`,
        ]),
        cellLines(result.actual.surfaceKinds),
        cellLines(result.actual.artifactKinds),
        renderKnowledgeCell(result.knowledge),
      ].join(' | '),
    );
  }

  lines.push('', '## Notes', '');
  lines.push(
    '- `--include-plan-docs` expands the inspection set with every Markdown file under `docs/plan/`.',
  );
  lines.push(
    '- `--with-rag` attaches routing knowledge evidence from the local manifest. It does not change the route decision yet.',
  );
  lines.push(
    '- Structured scenarios pass a mocked router judgement into the conversation policy compiler, so this checks whether the conversation contract preserves routing, control-surface, approval, and artifact expectations.',
  );
  lines.push(
    '- Deterministic scenarios omit `structuredJudgement`, which exposes keyword/profile fallback behavior that should shrink over time as chat-gateway structured routing becomes the default.',
  );
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function parseArgs(argv) {
  const parsed = {
    assert: false,
    includePlanDocs: false,
    withRag: false,
    knowledgeProvider: 'local',
    knowledgeLimit: 5,
    knowledgeMode: 'mix',
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--assert') {
      parsed.assert = true;
    } else if (arg === '--include-plan-docs') {
      parsed.includePlanDocs = true;
    } else if (arg === '--with-rag') {
      parsed.withRag = true;
    } else if (arg === '--knowledge-provider') {
      parsed.knowledgeProvider = argv[++index];
    } else if (arg === '--knowledge-manifest') {
      parsed.knowledgeManifest = argv[++index];
    } else if (arg === '--knowledge-limit') {
      parsed.knowledgeLimit = Number(argv[++index]);
    } else if (arg === '--knowledge-mode') {
      parsed.knowledgeMode = argv[++index];
    } else if (arg === '--lightrag-base-url') {
      parsed.lightRagBaseUrl = argv[++index];
    } else if (arg === '--lightrag-api-key') {
      parsed.lightRagApiKey = argv[++index];
    } else if (arg === '--fixture') {
      parsed.fixture = argv[++index];
    } else if (arg === '--save-json') {
      parsed.saveJson = argv[++index];
    } else if (arg === '--save-md') {
      parsed.saveMd = argv[++index];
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
      'Usage: node e2e/scripts/routing/routing-inspect.mjs [options]',
      '',
      'Options:',
      `  --fixture <path>       Scenario fixture path. Default: ${DEFAULT_FIXTURE}`,
      `  --save-json <path>     JSON report path. Default: ${DEFAULT_JSON_REPORT}`,
      `  --save-md <path>       Markdown report path. Default: ${DEFAULT_MD_REPORT}`,
      '  --include-plan-docs    Add generated inspection scenarios for docs/plan/**/*.md.',
      '  --with-rag             Attach routing knowledge evidence.',
      '  --knowledge-provider   local | lightrag. Default: local',
      `  --knowledge-manifest   Knowledge manifest path. Default: ${DEFAULT_KNOWLEDGE_MANIFEST}`,
      '  --knowledge-limit      Retrieved document limit. Default: 5',
      '  --knowledge-mode       local | global | hybrid | naive | mix. Default: mix',
      `  --lightrag-base-url    LightRAG base URL. Default: ${DEFAULT_LIGHTRAG_BASE_URL}`,
      '  --lightrag-api-key     Optional LightRAG API key.',
      '  --assert               Exit non-zero when expectations fail.',
    ].join('\n'),
  );
}

function writeTextFile(filePath, text) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, text, 'utf8');
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/gi, '-')
    .replace(/^-|-$/g, '');
}

function cell(value) {
  return escapeHtml(String(value)).replace(/\|/g, '\\|');
}

function cellLines(values) {
  if (values.length === 0) return '-';
  return values.map(value => cell(value)).join('<br>');
}

function renderKnowledgeCell(knowledge) {
  if (!knowledge) return '-';
  const sources = knowledge.documents
    .slice(0, 3)
    .map(document => `${document.sourcePath} (${document.score})`);
  const hints = knowledge.policyHints.slice(0, 3);
  return cellLines([...sources, ...hints.map(hint => `hint: ${hint}`)]);
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
