import { describe, expect, it } from 'vitest';
import {
  DESIGN_PREVIEW_PROTOCOL,
  isDesignPreviewDocumentSizeEvent,
  isDesignPreviewHoverEvent,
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

  it('accepts hover and document-size events while rejecting malformed shapes', () => {
    expect(isDesignPreviewHoverEvent({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'hover',
      appId: 'app',
      target: null,
    })).toBe(true);

    expect(isDesignPreviewHoverEvent({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'hover',
      appId: 'app',
      target: {
        selector: '[data-slot="value"]',
        label: 'Value',
      },
    })).toBe(true);

    expect(isDesignPreviewHoverEvent({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'hover',
      target: { selector: '[data-slot="value"]' },
    })).toBe(false);

    expect(isDesignPreviewDocumentSizeEvent({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'document-size',
      appId: 'app',
      documentSize: { width: 1280, height: 720 },
    })).toBe(true);

    expect(isDesignPreviewDocumentSizeEvent({
      protocol: DESIGN_PREVIEW_PROTOCOL,
      kind: 'document-size',
      documentSize: { width: '1280', height: 720 },
    })).toBe(false);
  });
});
