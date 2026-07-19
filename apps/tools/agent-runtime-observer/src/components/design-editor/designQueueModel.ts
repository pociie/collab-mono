import type { EditableDesignNode } from '../../contracts/editableDesignModel';

export type DesignGapClassification =
  | 'design-contract-gap'
  | 'information-slot-gap'
  | 'token-taxonomy-gap'
  | 'layout-contract-gap'
  | 'selector-gap'
  | 'measurement-gap'
  | 'masking-gap'
  | 'editable-model-gap'
  | 'preview-gap'
  | 'source-apply-gap'
  | 'validation-gap'
  | 'batching-gap'
  | 'governance-gap';

export type DesignEditRequest = {
  schemaVersion: 'design-edit-request/v1';
  id: string;
  createdAt: string;
  surfaceId: string;
  requestText: string;
  status:
    | 'queued'
    | 'decomposed'
    | 'previewing'
    | 'accepted'
    | 'rejected'
    | 'blocked'
    | 'completed';
  targetNodeIds: string[];
  targetPropertyIds: string[];
  targetOverlayIds: string[];
  targetOverlaySelectors: string[];
  gapClassification: DesignGapClassification[];
  notes: string;
};

export type DesignEditTask = {
  schemaVersion: 'design-edit-task/v1';
  id: string;
  requestId: string;
  taskKind:
    | 'component'
    | 'slot'
    | 'token'
    | 'layout'
    | 'state'
    | 'density'
    | 'adapter'
    | 'validation'
    | 'read-only-review';
  targetNodeId: string;
  targetPropertyIds: string[];
  targetOverlayIds: string[];
  targetOverlaySelectors: string[];
  status: 'queued' | 'running' | 'preview-ready' | 'accepted' | 'blocked' | 'completed';
  writeScope: string[];
  parallelSafety: 'parallel-safe' | 'serial-required' | 'read-only' | 'blocked';
  inputs: string[];
  expectedOutputs: string[];
};

export type DesignEditBatch = {
  schemaVersion: 'design-edit-batch/v1';
  id: string;
  batchKind: 'serial' | 'parallel-safe' | 'read-only-review' | 'monitor' | 'blocked';
  taskIds: string[];
  status: 'planned' | 'running' | 'preview-ready' | 'accepted' | 'completed' | 'blocked';
  conflictReasons: string[];
  validationRequired: boolean;
};

export type DesignQueueSnapshot = {
  requests: DesignEditRequest[];
  tasks: DesignEditTask[];
  batches: DesignEditBatch[];
};

export function createDesignEditRequest({
  id,
  createdAt,
  requestText,
  targetNodeIds,
  targetPropertyIds = [],
  targetOverlayIds = [],
  targetOverlaySelectors = [],
  status = 'queued',
  notes = 'Queued from the dev-only design editor. Dynamic values remain live and are not part of the request.',
}: {
  id: string;
  createdAt: string;
  requestText: string;
  targetNodeIds: string[];
  targetPropertyIds?: string[];
  targetOverlayIds?: string[];
  targetOverlaySelectors?: string[];
  status?: DesignEditRequest['status'];
  notes?: string;
}): DesignEditRequest {
  return {
    schemaVersion: 'design-edit-request/v1',
    id,
    createdAt,
    surfaceId: 'agent-runtime-observer',
    requestText,
    status,
    targetNodeIds,
    targetPropertyIds,
    targetOverlayIds,
    targetOverlaySelectors,
    gapClassification: ['editable-model-gap', 'preview-gap', 'source-apply-gap', 'batching-gap'],
    notes,
  };
}

export function createDesignQueueSnapshot(
  requests: DesignEditRequest[],
  nodes: EditableDesignNode[],
): DesignQueueSnapshot {
  const tasks = requests.flatMap(request => createDesignEditTasks(request, nodes));
  const batches = createDesignEditBatches(tasks);
  return { requests, tasks, batches };
}

export function createDesignEditTasks(
  request: DesignEditRequest,
  nodes: EditableDesignNode[],
): DesignEditTask[] {
  return request.targetNodeIds
    .map(nodeId => nodes.find(node => node.id === nodeId))
    .filter((node): node is EditableDesignNode => Boolean(node))
    .map(node => {
      const selectedPropertyIds =
        request.targetPropertyIds.length > 0
          ? node.editableProperties
              .filter(property => request.targetPropertyIds.includes(property.id))
              .map(property => property.id)
          : node.editableProperties.map(property => property.id);
      const selectedProperties = node.editableProperties.filter(property =>
        selectedPropertyIds.includes(property.id),
      );
      return {
        schemaVersion: 'design-edit-task/v1',
        id: `task-${request.id}-${node.id}`,
        requestId: request.id,
        taskKind: taskKindForProperties(selectedProperties),
        targetNodeId: node.id,
        targetPropertyIds: selectedPropertyIds,
        targetOverlayIds: request.targetOverlayIds,
        targetOverlaySelectors: request.targetOverlaySelectors,
        status: request.status === 'previewing' ? 'preview-ready' : 'queued',
        writeScope: [
          'apps/tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.ts',
          'apps/tools/agent-runtime-observer/src/contracts/editableDesignModel.ts',
          ...node.writeScopes,
        ],
        parallelSafety: hasSharedStyleScope(node) ? 'serial-required' : 'parallel-safe',
        inputs: [
          'resources/plan/design/editor-model/design-edit-request.schema.json',
          'resources/plan/design/editor-model/design-edit-task.schema.json',
          'resources/plan/design/pilots/agent-runtime-observer/preview-adapter-map.md',
        ],
        expectedOutputs: [
          request.targetOverlayIds.length > 0
            ? 'group edit task for selected overlay targets'
            : 'decomposed design edit task',
          'preview-ready component control',
          'bounded source patch plan candidate',
        ],
      };
    });
}

export function createDesignEditBatches(tasks: DesignEditTask[]): DesignEditBatch[] {
  if (tasks.length === 0) return [];

  const serialTasks = tasks.filter(task => task.parallelSafety === 'serial-required');
  const parallelTasks = tasks.filter(task => task.parallelSafety === 'parallel-safe');
  const batches: DesignEditBatch[] = [];

  if (serialTasks.length > 0) {
    batches.push({
      schemaVersion: 'design-edit-batch/v1',
      id: 'batch-design-editor-serial-preview',
      batchKind: 'serial',
      taskIds: serialTasks.map(task => task.id),
      status: serialTasks.every(task => task.status === 'preview-ready')
        ? 'preview-ready'
        : 'planned',
      conflictReasons: [
        'Tasks touch shared preview infrastructure, source patch planning, or the shared application stylesheet.',
      ],
      validationRequired: true,
    });
  }

  if (parallelTasks.length > 0) {
    batches.push({
      schemaVersion: 'design-edit-batch/v1',
      id: 'batch-design-editor-parallel-preview',
      batchKind: 'parallel-safe',
      taskIds: parallelTasks.map(task => task.id),
      status: parallelTasks.every(task => task.status === 'preview-ready')
        ? 'preview-ready'
        : 'planned',
      conflictReasons: [],
      validationRequired: true,
    });
  }

  return batches;
}

function hasSharedStyleScope(node: EditableDesignNode) {
  return node.writeScopes.some(
    scope =>
      scope.endsWith('/src/styles.css') ||
      scope === 'apps/tools/agent-runtime-observer/src/styles.css',
  );
}

function taskKindForProperties(
  properties: EditableDesignNode['editableProperties'],
): DesignEditTask['taskKind'] {
  const kinds = [...new Set(properties.map(property => property.kind))];
  if (kinds.length !== 1) return 'component';
  const [kind] = kinds;
  if (kind === 'visibility') return 'state';
  return kind;
}
