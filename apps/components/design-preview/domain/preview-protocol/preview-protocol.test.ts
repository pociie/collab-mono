import { describe, expect, it } from 'vitest';
import {
  DESIGN_PREVIEW_PROTOCOL,
  isDesignPreviewRequest,
  isDesignPreviewResponse,
  isDesignPreviewSelectionEvent,
} from './preview-protocol.js';

describe('design preview protocol guards', () => {
  it('accepts valid preview requests and rejects unrelated messages', () => {
    expect(isDesignPreviewRequest({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'measure',
      requestId: 'request-1',
      selector: '[data-component="x"]',
    })).toBe(true);

    expect(isDesignPreviewRequest({
      protocol: 'other',
      kind: 'measure',
      requestId: 'request-1',
    })).toBe(false);
  });

  it('accepts valid response and selection event shapes', () => {
    expect(isDesignPreviewResponse({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'response',
      requestId: 'request-1',
      ok: true,
      responseTo: 'handshake',
    })).toBe(true);

    expect(isDesignPreviewSelectionEvent({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'selection',
      appId: 'app',
      target: {
        selector: '[data-slot="value"]',
        label: 'Value',
        source: 'data-slot',
      },
    })).toBe(true);
  });
});
