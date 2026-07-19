import { describe, expect, it } from 'vitest';
import {
  PromptRunSessionSearch,
} from '../index.js';

describe('PromptRunSessionSearch', () => {
  it('normalizes query text and creates a recall search request', () => {
    expect(PromptRunSessionSearch.from({
      queryId: 'query-1',
      query: '  routing context  ',
    }).recallRequest('session-1')).toEqual({
      sessionId: 'session-1',
      query: 'routing context',
      kinds: ['message', 'run_output'],
      limit: 8,
    });
  });

  it('does not create recall requests for blank query text', () => {
    const search = PromptRunSessionSearch.from({
      queryId: 'query-1',
      query: '   ',
    });

    expect(search.recallRequest('session-1')).toBeUndefined();
    expect(search.emptyResults()).toEqual({
      queryId: 'query-1',
      hits: [],
    });
  });

  it('keeps the query id with projected hits', () => {
    expect(PromptRunSessionSearch.from({
      queryId: 'query-1',
      query: 'context',
    }).results([{
      kind: 'message',
      refId: 'message-1',
      sessionId: 'session-1',
      excerpt: 'context evidence',
      source: 'message',
      createdAt: 1000,
    }])).toEqual({
      queryId: 'query-1',
      hits: [{
        kind: 'message',
        refId: 'message-1',
        sessionId: 'session-1',
        excerpt: 'context evidence',
        source: 'message',
        createdAt: 1000,
      }],
    });
  });
});
