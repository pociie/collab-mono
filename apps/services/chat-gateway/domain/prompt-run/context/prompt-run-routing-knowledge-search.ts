export type PromptRunRoutingKnowledgeSearchMode = 'local' | 'global' | 'hybrid' | 'naive' | 'mix';

export type PromptRunRoutingKnowledgeSearchProvider = 'none' | 'local_manifest' | 'lightrag';

export interface PromptRunRoutingKnowledgeSearchDocument {
  readonly id: string;
  readonly kind: string;
  readonly sourcePath: string;
  readonly scenarioId?: string;
  readonly title: string;
  readonly tags: readonly string[];
  readonly policyHints: readonly string[];
  readonly score: number;
  readonly excerpt: string;
}

export interface PromptRunRoutingScenarioExample {
  readonly id: string;
  readonly title: string;
  readonly sourcePath: string;
  readonly score: number;
}

export interface PromptRunRoutingFailureCase {
  readonly id: string;
  readonly title: string;
  readonly sourcePath: string;
  readonly score: number;
}

export interface PromptRunRoutingKnowledgeSearchContext {
  readonly provider: PromptRunRoutingKnowledgeSearchProvider;
  readonly mode: PromptRunRoutingKnowledgeSearchMode;
  readonly query: string;
  readonly documentCount: number;
  readonly documents: readonly PromptRunRoutingKnowledgeSearchDocument[];
  readonly policyHints: readonly string[];
  readonly similarScenarios: readonly PromptRunRoutingScenarioExample[];
  readonly knownFailures: readonly PromptRunRoutingFailureCase[];
}
