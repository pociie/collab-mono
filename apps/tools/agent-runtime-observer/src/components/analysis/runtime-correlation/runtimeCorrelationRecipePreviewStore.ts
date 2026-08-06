import { canonicalFingerprint } from './canonicalFingerprint';
import {
  normalizeRuntimeCorrelationRecipeProps,
  runtimeCorrelationRecipeById,
  type RuntimeCorrelationRecipeId,
  type RuntimeCorrelationRecipePropValue,
} from './runtimeCorrelationRecipeRegistry';
import { RUNTIME_CORRELATION_SOURCE_DEFAULT } from './runtimeCorrelationSourceDefault';

export const RUNTIME_CORRELATION_RECIPE_PREVIEW_STATE_SCHEMA =
  'agent-runtime-observer/runtime-correlation-recipe-preview-state/v1' as const;

export type RuntimeCorrelationRecipePreviewSnapshot = {
  schemaVersion: typeof RUNTIME_CORRELATION_RECIPE_PREVIEW_STATE_SCHEMA;
  revision: number;
  recipeId: RuntimeCorrelationRecipeId;
  props: Readonly<Record<string, RuntimeCorrelationRecipePropValue>>;
  operationId?: string;
  sourceApplyAllowed: false;
  mutationMode: 'react-state-only';
};

export type RuntimeCorrelationRecipePreviewStore = {
  getSnapshot(): RuntimeCorrelationRecipePreviewSnapshot;
  subscribe(listener: () => void): () => void;
  preview(input: {
    recipeId: string;
    props?: unknown;
  }):
    | {
        status: 'previewed';
        operationId: string;
        snapshot: RuntimeCorrelationRecipePreviewSnapshot;
      }
    | {
        status: 'blocked';
        reason: string;
      };
  apply(input: {
    operationId: string;
    expectedRevision: number;
    recipeId: string;
    props?: unknown;
  }):
    | {
        status: 'applied';
        operationId: string;
        snapshot: RuntimeCorrelationRecipePreviewSnapshot;
      }
    | {
        status: 'blocked';
        reason: 'renderer-state-conflict' | 'operation-conflict' | string;
      };
  reset(operationId?: string): boolean;
  restoreBaseline(input: {
    recipeId: string;
    props: Readonly<Record<string, RuntimeCorrelationRecipePropValue>>;
    operationId?: string;
  }): RuntimeCorrelationRecipePreviewSnapshot;
};

export function createRuntimeCorrelationRecipePreviewStore(): RuntimeCorrelationRecipePreviewStore {
  const listeners = new Set<() => void>();
  let snapshot = baselineSnapshot(0);

  const publish = (next: RuntimeCorrelationRecipePreviewSnapshot) => {
    snapshot = freezeSnapshot(next);
    for (const listener of listeners) listener();
  };

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    preview(input) {
      const definition = runtimeCorrelationRecipeById(input.recipeId);
      if (!definition) {
        return {
          status: 'blocked',
          reason: `unregistered-recipe-id:${input.recipeId}`,
        };
      }
      const normalized = normalizeRuntimeCorrelationRecipeProps(
        definition,
        input.props,
      );
      if (normalized.status === 'blocked') return normalized;
      const operationId = `runtime-correlation-recipe-preview:${canonicalFingerprint({
        recipeId: definition.recipeId,
        recipeRevision: definition.recipeRevision,
        definitionHash: definition.definitionHash,
        props: normalized.props,
      })}`;
      if (snapshot.operationId === operationId) {
        return { status: 'previewed', operationId, snapshot };
      }
      publish({
        schemaVersion: RUNTIME_CORRELATION_RECIPE_PREVIEW_STATE_SCHEMA,
        revision: snapshot.revision + 1,
        recipeId: definition.recipeId,
        props: normalized.props,
        operationId,
        sourceApplyAllowed: false,
        mutationMode: 'react-state-only',
      });
      return { status: 'previewed', operationId, snapshot };
    },
    apply(input) {
      if (input.expectedRevision !== snapshot.revision) {
        return { status: 'blocked', reason: 'renderer-state-conflict' };
      }
      if (snapshot.operationId) {
        return { status: 'blocked', reason: 'operation-conflict' };
      }
      const definition = runtimeCorrelationRecipeById(input.recipeId);
      if (!definition) {
        return {
          status: 'blocked',
          reason: `unregistered-recipe-id:${input.recipeId}`,
        };
      }
      const normalized = normalizeRuntimeCorrelationRecipeProps(
        definition,
        input.props,
      );
      if (normalized.status === 'blocked') return normalized;
      publish({
        schemaVersion: RUNTIME_CORRELATION_RECIPE_PREVIEW_STATE_SCHEMA,
        revision: snapshot.revision + 1,
        recipeId: definition.recipeId,
        props: normalized.props,
        operationId: input.operationId,
        sourceApplyAllowed: false,
        mutationMode: 'react-state-only',
      });
      return {
        status: 'applied',
        operationId: input.operationId,
        snapshot,
      };
    },
    reset(operationId) {
      if (!snapshot.operationId) return false;
      if (operationId && operationId !== snapshot.operationId) return false;
      publish(baselineSnapshot(snapshot.revision + 1));
      return true;
    },
    restoreBaseline(input) {
      const definition = runtimeCorrelationRecipeById(input.recipeId);
      if (!definition) throw new Error(`Unregistered baseline recipe: ${input.recipeId}`);
      const normalized = normalizeRuntimeCorrelationRecipeProps(definition, input.props);
      if (normalized.status === 'blocked') {
        throw new Error(`Invalid baseline recipe props: ${normalized.reason}`);
      }
      publish({
        schemaVersion: RUNTIME_CORRELATION_RECIPE_PREVIEW_STATE_SCHEMA,
        revision: snapshot.revision + 1,
        recipeId: definition.recipeId,
        props: normalized.props,
        ...(input.operationId ? { operationId: input.operationId } : {}),
        sourceApplyAllowed: false,
        mutationMode: 'react-state-only',
      });
      return snapshot;
    },
  };
}

function baselineSnapshot(revision: number): RuntimeCorrelationRecipePreviewSnapshot {
  const definition = runtimeCorrelationRecipeById(
    RUNTIME_CORRELATION_SOURCE_DEFAULT.recipeId,
  );
  if (!definition) throw new Error('The source-default recipe is not registered.');
  const normalized = normalizeRuntimeCorrelationRecipeProps(
    definition,
    RUNTIME_CORRELATION_SOURCE_DEFAULT.props,
  );
  if (normalized.status === 'blocked') {
    throw new Error('The source-default recipe props must be valid.');
  }
  return freezeSnapshot({
    schemaVersion: RUNTIME_CORRELATION_RECIPE_PREVIEW_STATE_SCHEMA,
    revision,
    recipeId: definition.recipeId,
    props: normalized.props,
    sourceApplyAllowed: false,
    mutationMode: 'react-state-only',
  });
}

function freezeSnapshot(
  snapshot: RuntimeCorrelationRecipePreviewSnapshot,
): RuntimeCorrelationRecipePreviewSnapshot {
  Object.freeze(snapshot.props);
  return Object.freeze(snapshot);
}
