import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

export interface CollabToolPayload<T> {
  ok: boolean;
  summary: string;
  data?: T;
  nextActions?: string[];
}

export function toolResult<T>(payload: CollabToolPayload<T>): CallToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

export function toolError(message: string, data?: unknown): CallToolResult {
  return {
    isError: true,
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          ok: false,
          summary: message,
          data,
        }, null, 2),
      },
    ],
  };
}

export function summarizeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}
