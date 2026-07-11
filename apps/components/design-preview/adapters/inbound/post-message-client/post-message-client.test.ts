import { describe, expect, it } from 'vitest';
import { createPreviewHostUrl } from './post-message-client.js';

describe('postMessage preview client adapter', () => {
  it('adds the preview host flag and optional design editor origins', () => {
    const url = createPreviewHostUrl('http://127.0.0.1:5176/path?foo=bar', {
      allowedOrigins: ['http://127.0.0.1:5192'],
    });

    expect(url).toBe('http://127.0.0.1:5176/path?foo=bar&designPreviewHost=1&designEditorOrigins=http%3A%2F%2F127.0.0.1%3A5192');
  });
});
