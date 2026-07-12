import type { DisplayBridgeMessage } from '../../../domain/display-bridge/index.js';
import type { DisplayTargetEndpoint } from './display-target-registry-port.js';

export interface DisplayMessageEvent {
  data: unknown;
  origin: string;
  source: DisplayTargetEndpoint | null;
}

export interface DisplayMessagePort {
  listen(listener: (event: DisplayMessageEvent) => void): () => void;
  post(target: DisplayTargetEndpoint, message: DisplayBridgeMessage, targetOrigin?: string): void;
}
