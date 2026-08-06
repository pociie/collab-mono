import type { DesignPromptTargetSnapshot } from './design-concept-contracts.js';

export const DESIGN_CONVERSATION_ARTIFACT_VERSION = 'design-editor/conversations/v1' as const;
export const DESIGN_CONVERSATION_THREAD_VERSION = 'design-editor/conversation-thread/v1' as const;
export const DESIGN_CONVERSATION_TURN_VERSION = 'design-editor/conversation-turn/v1' as const;

export type DesignConversationAssistantState =
  | 'queued'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'unavailable';

export interface DesignConversationMessageRecord {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface DesignConversationVariantSetReference {
  conceptSetId: string;
  conceptSetArtifactRevision: number;
  planFingerprint: string;
  requestId: string;
  linkedAt: string;
}

export interface DesignConversationTurn {
  schemaVersion: typeof DESIGN_CONVERSATION_TURN_VERSION;
  id: string;
  threadId: string;
  revision: number;
  userMessage: DesignConversationMessageRecord & { role: 'user' };
  assistantMessage: DesignConversationMessageRecord & { role: 'assistant' };
  assistantState: DesignConversationAssistantState;
  targetSnapshot: DesignPromptTargetSnapshot | null;
  variantSetRefs: DesignConversationVariantSetReference[];
  createdAt: string;
  completedAt?: string;
}

export interface DesignConversationThread {
  schemaVersion: typeof DESIGN_CONVERSATION_THREAD_VERSION;
  id: string;
  turns: DesignConversationTurn[];
  createdAt: string;
  updatedAt: string;
}

export interface DesignConversationIdempotencyRecord {
  key: string;
  fingerprint: string;
  command: 'begin-turn' | 'finalize-turn' | 'append-turn' | 'link-variant-set';
  threadId: string;
  turnId: string;
  createdAt: string;
}

export interface DesignConversationArtifact {
  schemaVersion: typeof DESIGN_CONVERSATION_ARTIFACT_VERSION;
  appId: string;
  runId: string;
  revision: number;
  generatedAt: string;
  threads: DesignConversationThread[];
  idempotencyRecords: DesignConversationIdempotencyRecord[];
  sourceApplyAllowed: false;
  notes: string[];
}

export interface DesignConversationSummary {
  revision: number;
  threadCount: number;
  turnCount: number;
  threads: DesignConversationThread[];
  sourceApplyAllowed: false;
  notes: string[];
}

export interface DesignConversationCommandResult {
  status: 'committed' | 'replayed';
  revision: number;
  thread: DesignConversationThread;
  turn: DesignConversationTurn;
  sourceApplyAllowed: false;
}

export interface CommitDesignConversationTurnInput {
  expectedRevision?: number;
  idempotencyKey: string;
  threadId: string;
  turnId: string;
  userMessage: {
    id: string;
    content: string;
    createdAt: string;
  };
  assistantMessage: {
    id: string;
    content: string;
    createdAt: string;
  };
  assistantState: Exclude<DesignConversationAssistantState, 'queued'>;
  targetSnapshot?: DesignPromptTargetSnapshot | null;
  createdAt: string;
  completedAt: string;
  notes?: string;
}

export interface BeginDesignConversationTurnInput {
  expectedRevision?: number;
  idempotencyKey: string;
  threadId: string;
  turnId: string;
  userMessage: {
    id: string;
    content: string;
    createdAt: string;
  };
  assistantMessageId: string;
  targetSnapshot?: DesignPromptTargetSnapshot | null;
  createdAt: string;
  notes?: string;
}

export interface FinalizeDesignConversationTurnInput {
  expectedRevision?: number;
  expectedTurnRevision: number;
  idempotencyKey: string;
  threadId: string;
  turnId: string;
  assistantMessage: {
    id: string;
    content: string;
    createdAt: string;
  };
  assistantState: Exclude<DesignConversationAssistantState, 'queued'>;
  completedAt: string;
  notes?: string;
}

export interface RecoverDesignConversationTurnInput {
  expectedRevision?: number;
  expectedTurnRevision: number;
  idempotencyKey: string;
  threadId: string;
  turnId: string;
  recovery: 'cancel' | 'retry';
  recoveredAt: string;
  notes?: string;
}

export interface LinkDesignConversationVariantSetInput {
  expectedRevision?: number;
  idempotencyKey: string;
  threadId: string;
  turnId: string;
  conceptSetId: string;
  conceptSetArtifactRevision: number;
  planFingerprint: string;
  requestId: string;
  notes?: string;
}
