import { describe, expect, it } from 'vitest';
import {
  RuntimeHandoffManifestMaterial,
  RuntimeHandoffManifestPolicyMaterial,
  RuntimeHandoffManifestPresence,
  type RuntimeHandoffManifestSource,
} from './runtime-handoff-manifest.js';

describe('RuntimeHandoffManifestMaterial', () => {
  it('projects a handoff flow into a runtime manifest entry', () => {
    const material = RuntimeHandoffManifestMaterial.fromHandoff({
      id: 'front-review',
      fromAgentId: 'frontend',
      toAgentId: 'review',
      spec: { trigger: 'review', context: 'diff' },
      policy: { maxSessionWait: 'PT5M', maxCoordination: 2 },
      confidencePolicy: {
        threshold: 0.7,
        spawnBudgetHint: 1,
        lowConfidenceAction: 'add_review_agent',
      },
    });

    expect(material.entry()).toEqual({
      flowId: 'front-review',
      fromAgentId: 'frontend',
      toAgentId: 'review',
      trigger: 'review',
      context: 'diff',
      policy: { maxSessionWait: 'PT5M', maxCoordination: 2 },
      confidencePolicy: {
        threshold: 0.7,
        spawnBudgetHint: 1,
        lowConfidenceAction: 'add_review_agent',
      },
    });
  });

  it('keeps absent handoff material out of the manifest', () => {
    expect(RuntimeHandoffManifestPresence.from(undefined).available()).toBe(false);
    expect(RuntimeHandoffManifestMaterial.fromHandoff(undefined).entry()).toBeUndefined();
  });

  it('keeps confidence policy reads immutable', () => {
    const source: RuntimeHandoffManifestSource = {
      id: 'handoff-1',
      confidencePolicy: {
        threshold: 0.8,
        spawnBudgetHint: 2,
        lowConfidenceAction: 'request_context',
      },
    };
    const material = RuntimeHandoffManifestMaterial.fromHandoff(source);
    const firstRead = material.entry();

    if (firstRead?.confidencePolicy) {
      (firstRead.confidencePolicy as { threshold: number }).threshold = 0.1;
    }

    expect(material.entry()?.confidencePolicy).toEqual({
      threshold: 0.8,
      spawnBudgetHint: 2,
      lowConfidenceAction: 'request_context',
    });
    expect(material.entry()?.policy).toEqual({
      maxSessionWait: undefined,
      maxCoordination: undefined,
    });
  });

  it('expresses handoff manifest policy as an isolated read material', () => {
    const material = RuntimeHandoffManifestPolicyMaterial.from({
      maxSessionWait: 'PT10M',
      maxCoordination: 3,
    });
    const firstRead = material.snapshot();
    (firstRead as { maxCoordination?: number }).maxCoordination = 99;

    expect(RuntimeHandoffManifestPresence.from({
      id: 'handoff-present',
    }).available()).toBe(true);
    expect(material.snapshot()).toEqual({
      maxSessionWait: 'PT10M',
      maxCoordination: 3,
    });
    expect(RuntimeHandoffManifestPolicyMaterial.from(undefined).snapshot()).toEqual({
      maxSessionWait: undefined,
      maxCoordination: undefined,
    });
  });
});
