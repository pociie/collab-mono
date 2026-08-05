import type { IncomingMessage } from 'node:http';
import {
  InvalidDesignEditorToolSessionError,
  type DesignEditorToolSessionRegistry,
} from './designEditorToolSessionRegistry';
import {
  designEditorSessionBindingFromRequest,
  designEditorSessionIdFromCookie,
} from './designEditorToolSessionCookie';

export function requireAuthenticatedToolSession(
  req: IncomingMessage,
  registry: DesignEditorToolSessionRegistry,
  options: { allowQueryBinding?: boolean } = {},
): string {
  const binding = designEditorSessionBindingFromRequest(req, {
    allowQuery: options.allowQueryBinding,
  });
  const sessionId = binding
    ? designEditorSessionIdFromCookie(req.headers.cookie, binding)
    : undefined;
  if (!binding || !sessionId) {
    throw new InvalidDesignEditorToolSessionError();
  }
  const context = registry.context(sessionId);
  if (context.binding !== binding) throw new InvalidDesignEditorToolSessionError();
  return sessionId;
}
