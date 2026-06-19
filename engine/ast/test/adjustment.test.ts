import { describe, expect, it } from 'vitest';
import {
  createAdjustmentRequest,
  createCompileDocumentPairUseCase,
  createSerializeDocumentSidecarUseCase,
} from '../index.js';

describe('AST adjustment', () => {
  it('materializes a canonical request without legacy options for qa review', () => {
    const request = createAdjustmentRequest({
      id: 'adjustment-qa',
      goalId: 'goal-1',
      missionId: 'mission-1',
      workflowId: 'workflow-1',
      promptTemplateId: 'prompt-1',
      requestedBy: { userId: 'user-1', agentId: 'qa' },
      category: 'QA',
      type: 'qa_review',
      title: '실패 시나리오 검토',
      question: '재현 조건을 확인해주세요.',
      interaction: {
        kind: 'qa_review',
        items: [{ id: 'timeout', label: 'PG timeout' }],
      },
      provenance: {
        promptRunId: 'run-1',
        schemaVersion: 1,
        parserVersion: '1',
      },
    });

    expect(request).toMatchObject({
      id: 'adjustment-qa',
      status: 'waiting_feedback',
      options: [],
      interaction: { kind: 'qa_review' },
      provenance: { promptRunId: 'run-1' },
    });
  });

  it('normalizes and serializes a sidecar snapshot through injected capabilities', () => {
    const snapshot = {
      version: 1,
      doc: {
        id: 'doc-1',
        source: 'doc.md',
        workAreaId: 'plan',
        dueDate: '2026-06-30',
      },
      missions: [{ id: 'mission-1', goals: [{ id: 'goal-1' }] }],
    };
    const sidecarCodec = {
      decode: () => ({ snapshot, diagnostics: [] }),
      encode: JSON.stringify,
    };
    const compiler = createCompileDocumentPairUseCase({
      markdownParser: { parse: () => ({ anchors: {}, blocks: [], diagnostics: [] }) },
      sidecarCodec,
    });
    const serializer = createSerializeDocumentSidecarUseCase(sidecarCodec);
    const compiled = compiler.execute({
      markdown: { path: 'doc.md', body: '' },
      sidecar: { path: 'doc.collab.yaml', body: '' },
    });

    expect(compiled.doc.missions[0]?.goals[0]?.vertexHierarchy.path).toEqual([
      'doc-1',
      'mission-1',
      'goal-1',
    ]);
    expect(JSON.parse(serializer.execute(compiled.doc))).toMatchObject({
      doc: {
        id: 'doc-1',
        workAreaId: 'plan',
        dueDate: '2026-06-30',
      },
    });
  });

  it('reports required document metadata when the sidecar omits it', () => {
    const sidecarCodec = {
      decode: () => ({
        snapshot: {
          version: 1,
          doc: { id: 'doc-1', source: 'doc.md' },
        },
        diagnostics: [],
      }),
      encode: JSON.stringify,
    };
    const compiler = createCompileDocumentPairUseCase({
      markdownParser: { parse: () => ({ anchors: {}, blocks: [], diagnostics: [] }) },
      sidecarCodec,
    });
    const compiled = compiler.execute({
      markdown: { path: 'doc.md', body: '' },
      sidecar: { path: 'doc.collab.yaml', body: '' },
    });

    expect(compiled.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'doc.work_area_missing' }),
        expect.objectContaining({ code: 'doc.due_date_missing' }),
      ]),
    );
  });
});
