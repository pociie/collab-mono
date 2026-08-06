import type { BridgeResponse } from './toolTypes';
import { designEditorToolSessionHeaders } from './toolSessionBinding';

export async function callDesignEditorBridge<T>(
  tool: string,
  toolArguments: Record<string, unknown>,
): Promise<BridgeResponse<T>> {
  const response = await fetch('/api/design-editor', {
    method: 'POST',
    headers: designEditorToolSessionHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ tool, arguments: toolArguments }),
  });
  const payload = (await response.json()) as BridgeResponse<T>;
  if (!response.ok || !payload.ok) {
    throw new Error(payload.payload?.summary || `Design editor bridge call failed: ${tool}`);
  }
  return payload;
}
