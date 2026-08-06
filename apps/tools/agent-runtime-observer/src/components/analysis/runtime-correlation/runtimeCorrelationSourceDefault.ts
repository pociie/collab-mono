import {
  RUNTIME_CORRELATION_RECIPE_IDS,
  type RuntimeCorrelationRecipeId,
  type RuntimeCorrelationRecipePropValue,
} from './runtimeCorrelationRecipeRegistry';

/**
 * Authoritative source default for the runtime-correlation renderer.
 *
 * Design Editor source mapping may target only this registered value through a
 * dedicated adapter and an exact approval packet. Preview operations never edit it.
 */
// DESIGN_EDITOR_RUNTIME_CORRELATION_SOURCE_DEFAULT_BEGIN
export const RUNTIME_CORRELATION_SOURCE_DEFAULT: Readonly<{
  recipeId: RuntimeCorrelationRecipeId;
  props: Readonly<Record<string, RuntimeCorrelationRecipePropValue>>;
}> = Object.freeze({
  recipeId: RUNTIME_CORRELATION_RECIPE_IDS.scatter,
  props: Object.freeze({"annotationMode":"selected"}),
});
// DESIGN_EDITOR_RUNTIME_CORRELATION_SOURCE_DEFAULT_END
