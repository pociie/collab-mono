import { describe, expect, it } from 'vitest';
import {
  PromptRunContextReferences,
} from '../index.js';

describe('PromptRunContextReferences', () => {
  it('exposes context reference collection facts without leaking array checks', () => {
    const refs = PromptRunContextReferences.from([{
      kind: 'chat_message',
      id: 'msg-1',
      label: 'Message',
      excerpt: 'excerpt',
      content: 'content',
    }]);

    expect(refs.hasItems()).toBe(true);
    expect(refs.count()).toBe(1);
    expect(refs.items()).toEqual([{
      kind: 'chat_message',
      id: 'msg-1',
      label: 'Message',
      excerpt: 'excerpt',
      content: 'content',
    }]);
  });

  it('treats missing references as an empty collection', () => {
    const refs = PromptRunContextReferences.from(undefined);

    expect(refs.hasItems()).toBe(false);
    expect(refs.count()).toBe(0);
    expect(refs.items()).toEqual([]);
  });
});
