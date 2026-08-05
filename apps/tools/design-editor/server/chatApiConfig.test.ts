import { describe, expect, it } from 'vitest';
import { resolveDesignEditorChatApi, resolveDesignEditorChatNamespace } from './chatApiConfig';

describe('Design Editor chat API config', () => {
  it('uses one default port for both MCP and conversation transports', () => {
    expect(resolveDesignEditorChatApi({} as NodeJS.ProcessEnv)).toBe('http://localhost:3001');
    expect(resolveDesignEditorChatNamespace({} as NodeJS.ProcessEnv)).toBe(
      'http://localhost:3001/chat',
    );
  });

  it('honors the shared API override and avoids duplicate namespace suffixes', () => {
    const environment = {
      COLLAB_CHAT_API: 'http://127.0.0.1:3301/chat/',
    } as NodeJS.ProcessEnv;

    expect(resolveDesignEditorChatApi(environment)).toBe('http://127.0.0.1:3301/chat');
    expect(resolveDesignEditorChatNamespace(environment)).toBe('http://127.0.0.1:3301/chat');
  });

  it('falls back to CHAT_PORT only when the shared API override is absent', () => {
    const environment = { CHAT_PORT: '3312' } as NodeJS.ProcessEnv;

    expect(resolveDesignEditorChatNamespace(environment)).toBe('http://localhost:3312/chat');
  });
});
