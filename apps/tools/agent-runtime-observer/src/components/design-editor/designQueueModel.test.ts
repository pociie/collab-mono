import { describe, expect, it } from 'vitest';
import { AGENT_RUNTIME_OBSERVER_EDITABLE_NODES } from '../../contracts/editableDesignModel';
import {
  createDesignEditBatches,
  createDesignEditRequest,
  createDesignEditTasks,
  createDesignQueueSnapshot,
} from './designQueueModel';

describe('design queue model', () => {
  it('creates a schema-shaped edit request for selected design nodes', () => {
    const request = createDesignEditRequest({
      id: 'req-test',
      createdAt: '2026-07-09T00:00:00+09:00',
      requestText: 'Tighten selected table rhythm.',
      targetNodeIds: ['module-priority-table'],
    });

    expect(request).toMatchObject({
      schemaVersion: 'design-edit-request/v1',
      id: 'req-test',
      surfaceId: 'agent-runtime-observer',
      requestText: 'Tighten selected table rhythm.',
      status: 'queued',
      targetNodeIds: ['module-priority-table'],
    });
    expect(request.gapClassification).toEqual(
      expect.arrayContaining(['batching-gap', 'preview-gap']),
    );
  });

  it('decomposes a request into component tasks with write scope and property ids', () => {
    const request = createDesignEditRequest({
      id: 'req-table',
      createdAt: '2026-07-09T00:00:00+09:00',
      requestText: 'Adjust table density.',
      targetNodeIds: ['module-priority-table'],
      status: 'previewing',
    });

    const tasks = createDesignEditTasks(request, AGENT_RUNTIME_OBSERVER_EDITABLE_NODES);

    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      schemaVersion: 'design-edit-task/v1',
      id: 'task-req-table-module-priority-table',
      requestId: 'req-table',
      taskKind: 'component',
      targetNodeId: 'module-priority-table',
      status: 'preview-ready',
      parallelSafety: 'serial-required',
    });
    expect(tasks[0]?.targetPropertyIds).toEqual(
      expect.arrayContaining(['module-table-density', 'module-table-min-width']),
    );
    expect(tasks[0]?.writeScope).toContain('apps/tools/agent-runtime-observer/src/styles.css');
  });

  it('groups shared stylesheet tasks into an explainable serial batch', () => {
    const request = createDesignEditRequest({
      id: 'req-pilot',
      createdAt: '2026-07-09T00:00:00+09:00',
      requestText: 'Prepare all pilot nodes.',
      targetNodeIds: AGENT_RUNTIME_OBSERVER_EDITABLE_NODES.map(node => node.id),
      status: 'previewing',
    });
    const tasks = createDesignEditTasks(request, AGENT_RUNTIME_OBSERVER_EDITABLE_NODES);

    const batches = createDesignEditBatches(tasks);

    expect(batches).toHaveLength(1);
    expect(batches[0]).toMatchObject({
      schemaVersion: 'design-edit-batch/v1',
      id: 'batch-design-editor-serial-preview',
      batchKind: 'serial',
      status: 'preview-ready',
      validationRequired: true,
    });
    expect(batches[0]?.taskIds).toHaveLength(AGENT_RUNTIME_OBSERVER_EDITABLE_NODES.length);
    expect(batches[0]?.conflictReasons[0]).toContain('shared');
  });

  it('creates a full snapshot from queued requests', () => {
    const request = createDesignEditRequest({
      id: 'req-status',
      createdAt: '2026-07-09T00:00:00+09:00',
      requestText: 'Tune status strip density.',
      targetNodeIds: ['system-status-strip'],
    });

    const snapshot = createDesignQueueSnapshot([request], AGENT_RUNTIME_OBSERVER_EDITABLE_NODES);

    expect(snapshot.requests).toHaveLength(1);
    expect(snapshot.tasks).toHaveLength(1);
    expect(snapshot.batches).toHaveLength(1);
    expect(snapshot.tasks[0]?.targetPropertyIds).toEqual(
      expect.arrayContaining([
        'status-strip-density',
        'status-progress-style',
        'status-alert-chip-density',
      ]),
    );
  });

  it('preserves selected overlay target groups as source-apply-aware tasks', () => {
    const request = createDesignEditRequest({
      id: 'req-runtime-target-group',
      createdAt: '2026-07-09T00:00:00+09:00',
      requestText: 'Tune selected repeated metric value targets.',
      targetNodeIds: ['runtime-risk-overview'],
      targetPropertyIds: ['runtime-card-value-scale'],
      targetOverlayIds: ['runtime-card-value-scale::0', 'runtime-card-value-scale::1'],
      targetOverlaySelectors: ["[data-slot='metric-value']"],
      status: 'previewing',
    });

    const [task] = createDesignEditTasks(request, AGENT_RUNTIME_OBSERVER_EDITABLE_NODES);

    expect(task).toMatchObject({
      taskKind: 'token',
      targetNodeId: 'runtime-risk-overview',
      targetPropertyIds: ['runtime-card-value-scale'],
      targetOverlayIds: ['runtime-card-value-scale::0', 'runtime-card-value-scale::1'],
      targetOverlaySelectors: ["[data-slot='metric-value']"],
      parallelSafety: 'serial-required',
      status: 'preview-ready',
    });
    expect(task?.expectedOutputs[0]).toContain('group edit task');
  });
});
