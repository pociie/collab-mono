import { describe, expect, it, vi } from 'vitest';
import {
  SessionSearchWorkflowService,
} from './session-search-workflow.service.js';

describe('SessionSearchWorkflowService', () => {
  it('searches message and run output recall hits for the resolved workspace session', async () => {
    const hits = [{
      kind: 'message' as const,
      refId: 'message-1',
      sessionId: 'session-1',
      excerpt: 'hello',
      source: 'message',
      createdAt: 1000,
    }];
    const store = {
      search: vi.fn(async () => hits),
    };
    const resolver = {
      resolve: vi.fn(() => ({
        store,
        sessionId: 'session-1',
        workspacePath: '/workspace',
      })),
    };

    const result = await new SessionSearchWorkflowService(resolver as never, publisher() as never).search({
      queryId: 'query-1',
      query: '  hello  ',
      workspacePath: '/workspace',
    });

    expect(resolver.resolve).toHaveBeenCalledWith({ workspacePath: '/workspace' });
    expect(store.search).toHaveBeenCalledWith({
      sessionId: 'session-1',
      query: 'hello',
      kinds: ['message', 'run_output'],
      limit: 8,
    });
    expect(result).toEqual({
      queryId: 'query-1',
      hits,
    });
  });

  it('returns an empty result when query is blank', async () => {
    const resolver = {
      resolve: vi.fn(() => ({
        store: { search: vi.fn() },
        sessionId: 'session-1',
      })),
    };

    await expect(new SessionSearchWorkflowService(resolver as never, publisher() as never).search({
      queryId: 'query-1',
      query: '   ',
      workspacePath: '/workspace',
    })).resolves.toEqual({
      queryId: 'query-1',
      hits: [],
    });
  });

  it('returns an empty result when no workspace session can be resolved', async () => {
    const resolver = {
      resolve: vi.fn(() => undefined),
    };

    await expect(new SessionSearchWorkflowService(resolver as never, publisher() as never).search({
      queryId: 'query-1',
      query: 'hello',
    })).resolves.toEqual({
      queryId: 'query-1',
      hits: [],
    });
  });

  it('returns an empty result when session search fails', async () => {
    const resolver = {
      resolve: vi.fn(() => ({
        store: {
          search: vi.fn(async () => {
            throw new Error('search unavailable');
          }),
        },
        sessionId: 'session-1',
      })),
    };

    await expect(new SessionSearchWorkflowService(resolver as never, publisher() as never).search({
      queryId: 'query-1',
      query: 'hello',
      workspacePath: '/workspace',
    })).resolves.toEqual({
      queryId: 'query-1',
      hits: [],
    });
  });

  it('publishes session search results through the client publisher', async () => {
    const projection = publisher();
    const client = { emit: vi.fn() };
    const service = new SessionSearchWorkflowService({
      resolve: vi.fn(() => undefined),
    } as never, projection as never);

    await service.publishResults(client as never, {
      queryId: 'query-1',
      query: 'hello',
    });

    expect(projection.sessionSearchResults).toHaveBeenCalledWith(client, {
      queryId: 'query-1',
      hits: [],
    });
  });
});

function publisher() {
  return {
    sessionSearchResults: vi.fn(),
  };
}
