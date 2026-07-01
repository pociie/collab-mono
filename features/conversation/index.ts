// Conversation feature boundary.
//
// Import collaboration surfaces through explicit public subpaths:
//
// - @collab/feature-conversation/inbound
// - @collab/feature-conversation/read-model
// - @collab/feature-conversation/composition
//
// The root entry intentionally stays small so application code does not couple
// to a grab-bag barrel of domain objects, use-case factories, and legacy helpers.

export const CONVERSATION_FEATURE_ID = 'conversation' as const;

export type ConversationFeatureId = typeof CONVERSATION_FEATURE_ID;

export type * from './inbound.js';
export type * from './read-model.js';
export * as conversationComposition from './composition/index.js';
