import { describe, expect, it } from 'vitest';
import { GateRef } from './gate-ref.js';
import { Revision, RevisionEvidence, RevisionRef } from './revision.js';
import { Signal } from './signal.js';

describe('decision gate primitives', () => {
  it('normalizes, snapshots, restores, and compares gate references', () => {
    const ref = GateRef.of('  gate:review  ');
    expect(ref.toString()).toBe('gate:review');
    expect(ref.snapshot()).toEqual({ id: 'gate:review' });
    expect(GateRef.fromSnapshot(ref.snapshot()).equals(ref)).toBe(true);
    expect(GateRef.of('gate:other').equals(ref)).toBe(false);
    expect(() => GateRef.of('   ')).toThrow('Gate reference id is required.');
  });

  it('constructs guardrail, confidence, and missing-context signals', () => {
    const blocked = Signal.guardrailBlocked({ hookName: 'security' });
    expect(blocked.kind()).toBe('guardrail');
    expect(blocked.summary()).toBe('security blocked runtime preparation.');
    expect(blocked.evidenceRefs()).toEqual(['security']);
    expect(
      Signal.guardrailBlocked({ hookName: 'security', reason: 'Explicit reason.' }).summary(),
    ).toBe('Explicit reason.');

    const confidence = Signal.confidence({ decision: 'continue', score: 0.9, threshold: 0.8 });
    expect(confidence.score()?.snapshot()).toEqual({ value: 0.9, threshold: 0.8 });
    expect(confidence.snapshot()).toEqual({
      kind: 'confidence',
      summary: 'Runtime confidence decision is continue.',
      score: { value: 0.9, threshold: 0.8 },
      evidenceRefs: ['continue'],
    });

    expect(Signal.contextMissing(['owner', 'scope']).summary()).toBe(
      'Missing context: owner, scope',
    );
    expect(Signal.contextMissing([]).summary()).toBe(
      'Runtime confidence requires additional context.',
    );
    expect(() => Signal.of({ kind: 'quality', summary: '  ', evidenceRefs: [] })).toThrow(
      'Gate signal summary is required.',
    );
  });

  it('returns defensive evidence snapshots for unscored signals', () => {
    const signal = Signal.of({
      kind: 'verification',
      summary: '  Verified  ',
      evidenceRefs: ['evidence:1'],
    });
    const refs = signal.evidenceRefs() as string[];
    refs.push('evidence:mutated');
    expect(signal.summary()).toBe('Verified');
    expect(signal.score()).toBeUndefined();
    expect(signal.evidenceRefs()).toEqual(['evidence:1']);
    expect(signal.snapshot()).toEqual({
      kind: 'verification',
      summary: 'Verified',
      score: undefined,
      evidenceRefs: ['evidence:1'],
    });
  });

  it('validates and restores revision references and evidence', () => {
    const revision = Revision.of({
      id: ' revision:1 ',
      summary: ' Reviewed change ',
      evidenceRef: ' evidence:1 ',
    });
    expect(revision.ref().toString()).toBe('revision:1');
    expect(revision.hasEvidenceRef()).toBe(true);
    expect(revision.evidence().evidenceRef()).toBe('evidence:1');
    expect(Revision.fromSnapshot(revision.snapshot()).snapshot()).toEqual(revision.snapshot());
    expect(RevisionRef.fromSnapshot({ id: ' revision:2 ' }).snapshot()).toEqual({
      id: 'revision:2',
    });
    expect(() => RevisionRef.of(' ')).toThrow('Gate revision reference id is required.');
    expect(() =>
      Revision.of({ id: 'revision:1', summary: ' ', evidenceRef: 'evidence:1' }),
    ).toThrow('Gate revision summary is required.');
    expect(() => Revision.of({ id: 'revision:1', summary: 'ok', evidenceRef: ' ' })).toThrow(
      'Gate revision evidence reference is required.',
    );
    expect(
      RevisionEvidence.fromSnapshot({
        id: { id: 'revision:none' },
        summary: 'No evidence',
        evidenceRef: '',
      }).snapshot(),
    ).toEqual({ evidenceRef: '', hasEvidenceRef: false });
  });
});
