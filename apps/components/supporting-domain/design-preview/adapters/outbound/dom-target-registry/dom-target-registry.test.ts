// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest';
import { createDomTargetRegistry } from './dom-target-registry.js';

describe('DOM target registry', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <section data-component="runtime-risk-overview">
        <img
          data-design-preview-instance="risk-visual"
          alt="Runtime risk visual"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
        />
      </section>
    `;
  });

  it('registers a semantic image inside an editable component as an image target', () => {
    const registry = createDomTargetRegistry();
    const image = document.querySelector<HTMLImageElement>('img')!;

    const candidate = registry.candidateFromElement(image);

    expect(candidate?.element).toBe(image);
    expect(candidate?.target).toMatchObject({
      selector: "[data-design-preview-instance='risk-visual']",
      instanceSelector: "[data-design-preview-instance='risk-visual']",
      source: 'semantic',
      editable: true,
      nodeId: 'runtime-risk-overview',
      targetKind: 'image',
      parentSelector: "[data-component='runtime-risk-overview']",
    });
  });
});
