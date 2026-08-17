import { describe, expect, it } from 'vitest';

import type { OperationDocumentSource } from '../../../domain/document-source.js';
import { LangiumOperationDocumentGraphAdapter } from './langium-operation-document-graph-adapter.js';

const source = (name: string, content: string): OperationDocumentSource => ({
  uri: `memory:/${name}.loopop`,
  content,
});

const inspect = async (
  sources: readonly OperationDocumentSource[],
  changedDocumentIds: readonly string[] = [],
) =>
  new LangiumOperationDocumentGraphAdapter().inspect({
    sources,
    changedDocumentIds,
  });

describe('Langium operation document graph adapter', () => {
  it('parses, links and projects valid explicitly imported documents', async () => {
    const graph = await inspect([
      source('plan', 'document planDoc { plan delivery }'),
      source('phase', 'document phaseDoc { import planDoc phase build of delivery }'),
    ]);
    expect(graph.hasErrors).toBe(false);
    expect(graph.snapshot().references).toContainEqual({
      sourceDocumentId: 'phaseDoc',
      sourceSymbolId: 'build',
      targetId: 'delivery',
      expectedKind: 'plan',
      targetDocumentId: 'planDoc',
      resolved: true,
    });
  });

  it('reports syntax errors without scanning an ambient workspace', async () => {
    const graph = await inspect([source('broken', 'document brokenDoc { phase incomplete')]);
    expect(graph.snapshot().diagnostics.some(item => item.code === 'syntax_error')).toBe(true);
  });

  it('distinguishes a missing reference from a reference with the wrong type', async () => {
    const missing = await inspect([
      source('missing', 'document missingDoc { phase build of unknownPlan }'),
    ]);
    const wrong = await inspect([
      source('wrong', 'document wrongDoc { profile delivery phase build of delivery }'),
    ]);
    expect(missing.snapshot().diagnostics.some(item => item.code === 'missing_reference')).toBe(
      true,
    );
    expect(wrong.snapshot().diagnostics.some(item => item.code === 'wrong_reference_type')).toBe(
      true,
    );
  });

  it('rejects duplicate operation identifiers across documents', async () => {
    const graph = await inspect([
      source('one', 'document oneDoc { policy unique }'),
      source('two', 'document twoDoc { evidence unique }'),
    ]);
    expect(graph.snapshot().diagnostics.some(item => item.code === 'duplicate_id')).toBe(true);
  });

  it('returns a partial report for duplicate document identifiers instead of throwing', async () => {
    const graph = await inspect([
      source('one', 'document sameDoc { policy one }'),
      source('two', 'document sameDoc { policy two }'),
    ]);
    expect(graph.hasErrors).toBe(true);
    expect(graph.snapshot().projectionCompleteness).toBe('partial');
    expect(graph.snapshot().documents).toHaveLength(1);
    expect(
      graph
        .snapshot()
        .diagnostics.some(
          item => item.code === 'duplicate_id' && item.message.includes('document identifier'),
        ),
    ).toBe(true);
  });

  it('reports an import that has no matching bounded document', async () => {
    const graph = await inspect([
      source('one', 'document oneDoc { import absentDoc policy localPolicy }'),
    ]);
    expect(graph.snapshot().diagnostics.some(item => item.code === 'missing_import')).toBe(true);
  });

  it('requires explicit imports for cross-document references', async () => {
    const graph = await inspect([
      source('policy', 'document policyDoc { policy safety }'),
      source('work', 'document workDoc { work-order delivery policy safety }'),
    ]);
    expect(
      graph.snapshot().diagnostics.some(item => item.code === 'import_scope_violation'),
    ).toBe(true);
  });

  it('detects cycles in the explicit document dependency graph', async () => {
    const graph = await inspect([
      source('one', 'document oneDoc { import twoDoc policy one }'),
      source('two', 'document twoDoc { import oneDoc policy two }'),
    ]);
    expect(graph.snapshot().diagnostics.some(item => item.code === 'dependency_cycle')).toBe(true);
  });

  it('projects transitive change impact through bounded dependencies', async () => {
    const graph = await inspect(
      [
        source('plan', 'document planDoc { plan delivery }'),
        source('phase', 'document phaseDoc { import planDoc phase build of delivery }'),
        source('review', 'document reviewDoc { import phaseDoc review readiness }'),
        source('unrelated', 'document unrelatedDoc { policy isolated }'),
      ],
      ['planDoc'],
    );
    expect(graph.snapshot().affectedDocumentIds).toEqual(['phaseDoc', 'planDoc', 'reviewDoc']);
  });

  it('rejects a changed identifier outside the parsed bounded source set', async () => {
    await expect(
      inspect([source('one', 'document oneDoc { policy safety }')], ['absentDoc']),
    ).rejects.toThrow(/changed document does not exist/u);
  });
});
