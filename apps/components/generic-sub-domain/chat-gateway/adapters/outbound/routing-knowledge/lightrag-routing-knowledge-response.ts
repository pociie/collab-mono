import type {
  PromptRunRoutingFailureCase,
  PromptRunRoutingKnowledgeSearchDocument,
  PromptRunRoutingScenarioExample,
} from '../../../domain/prompt-run/index.js';

export class LightRagRoutingKnowledgeResponse {
  private constructor(private readonly value: unknown) {}

  static from(value: unknown): LightRagRoutingKnowledgeResponse {
    return new LightRagRoutingKnowledgeResponse(value);
  }

  documents(limit: number): PromptRunRoutingKnowledgeSearchDocument[] {
    const contexts = this.contextItems();
    const sourceText = typeof this.value === 'string' ? this.value : JSON.stringify(this.value);
    const fallback = contexts.length > 0 ? contexts : [{
      sourcePath: 'lightrag://query',
      title: 'LightRAG retrieved context',
      text: sourceText,
    }];

    return fallback.slice(0, limit).map((item, index) => {
      const text = item.text ?? item.content ?? item.excerpt ?? '';
      return {
        id: `lightrag-${index + 1}`,
        kind: stringValue(item.kind) ?? 'retrieved_context',
        sourcePath: stringValue(item.sourcePath) ??
          stringValue(item.file_path) ??
          stringValue(item.source) ??
          `lightrag://context/${index + 1}`,
        scenarioId: stringValue(item.scenarioId),
        title: stringValue(item.title) ?? stringValue(item.sourcePath) ?? `LightRAG context ${index + 1}`,
        tags: inferTags(text),
        policyHints: inferPolicyHints(text),
        score: typeof item.score === 'number' ? item.score : Math.max(0.1, 1 - index * 0.1),
        excerpt: normalizeSearchText(text).slice(0, 600),
      };
    });
  }

  policyHints(documents: readonly PromptRunRoutingKnowledgeSearchDocument[]): string[] {
    return unique([
      ...documents.flatMap(document => document.policyHints),
      ...inferPolicyHints(JSON.stringify(this.value)),
    ]);
  }

  similarScenarios(documents: readonly PromptRunRoutingKnowledgeSearchDocument[]): PromptRunRoutingScenarioExample[] {
    return documents
      .filter(document => document.kind.includes('scenario') || Boolean(document.scenarioId))
      .map(document => ({
        id: document.scenarioId ?? document.id,
        title: document.title,
        sourcePath: document.sourcePath,
        score: document.score,
      }));
  }

  knownFailures(documents: readonly PromptRunRoutingKnowledgeSearchDocument[]): PromptRunRoutingFailureCase[] {
    return documents
      .filter(document => document.tags.includes('failure'))
      .map(document => ({
        id: document.id,
        title: document.title,
        sourcePath: document.sourcePath,
        score: document.score,
      }));
  }

  private contextItems(): Array<Record<string, unknown> & {
    text?: string;
    content?: string;
    excerpt?: string;
    sourcePath?: string;
    scenarioId?: string;
    kind?: string;
    title?: string;
    score?: number;
  }> {
    if (!this.value || typeof this.value !== 'object') return [];
    const root = this.value as Record<string, unknown>;
    const candidates = [
      root.contexts,
      root.retrieved_contexts,
      root.sources,
      root.chunks,
      root.data,
      typeof root.response === 'object' && root.response ? (root.response as Record<string, unknown>).contexts : undefined,
    ];
    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        return candidate.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object');
      }
    }
    const text = textFromResponse(root);
    return text ? [{ text, title: 'LightRAG response context', sourcePath: 'lightrag://response' }] : [];
  }
}

function textFromResponse(value: Record<string, unknown>): string {
  for (const key of ['response', 'result', 'answer', 'content', 'context']) {
    const candidate = value[key];
    if (typeof candidate === 'string') return candidate;
  }
  return JSON.stringify(value);
}

function inferTags(text: string): string[] {
  const lower = text.toLowerCase();
  const tags = new Set<string>();
  const rules: readonly [string, RegExp][] = [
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

function inferPolicyHints(text: string): string[] {
  const tags = inferTags(text);
  const hints = new Set<string>();
  const lower = text.toLowerCase();
  if (tags.includes('workspace-write') && tags.includes('approval')) hints.add('workspace_write_should_surface_permission_gate');
  if (tags.includes('coordination') && tags.includes('permission-gate')) hints.add('subagent_permission_decision_should_create_coordination_surface');
  if (tags.includes('design-artifact')) hints.add('design_artifact_requests_should_preserve_artifact_expectations');
  if (tags.includes('plan-inspection') && /read-only|read only|검토|점검/.test(lower)) hints.add('plan_inspection_should_not_imply_workspace_write');
  if (tags.includes('tool-policy')) hints.add('tool_execution_should_be_reflected_in_route_contract');
  if (tags.includes('failure')) hints.add('known_failure_should_be_used_as_regression_evidence');
  return [...hints].sort();
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function normalizeSearchText(text: string): string {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}
