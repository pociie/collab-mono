import type { DisplayBridgeMessage } from '../../../domain/display-bridge/index.js';

export interface DisplayTargetEndpoint {
  post(message: DisplayBridgeMessage, targetOrigin?: string): void;
  isClosed(): boolean;
}

export interface DisplayTarget {
  id: string;
  endpoint: DisplayTargetEndpoint;
  origin?: string;
}

export interface DisplayTargetRegistryPort {
  register(target: DisplayTarget): () => void;
  list(): DisplayTarget[];
  pruneClosedTargets(): void;
  post(message: DisplayBridgeMessage): void;
}
