import type {
  PromptRunRoutingKnowledgeSearchContext,
  PromptRunRoutingKnowledgeSearchMode,
} from '../../../../domain/prompt-run/index.js';

export const ROUTING_KNOWLEDGE_RETRIEVER = Symbol('ROUTING_KNOWLEDGE_RETRIEVER');

export interface RoutingKnowledgeRetriever {
  retrieve(input: {
    content: string;
    workspacePath?: string;
    contextRefKinds: readonly string[];
    maxDocuments?: number;
    mode?: PromptRunRoutingKnowledgeSearchMode;
  }): Promise<PromptRunRoutingKnowledgeSearchContext>;
}
