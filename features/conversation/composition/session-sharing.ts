import {
  InMemoryShareSessionStore,
} from '../adapters/outbound/in-memory/in-memory-share-session-store.js';
import type {
  EngineShareSessionRecorder,
} from '../adapters/outbound/engine/create-engine-adjustment-resolver.js';

export interface ConversationShareSessionStores {
  inMemory(): EngineShareSessionRecorder;
}

export function conversationShareSessionStores(): ConversationShareSessionStores {
  return {
    inMemory() {
      return new InMemoryShareSessionStore();
    },
  };
}
