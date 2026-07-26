import { OPTION_E_COMPONENTS, type OptionEComponentId } from './optionEComponentRegistry';
import type { OptionETargetValueMask } from './optionEComponentRegistry';

export const OPTION_E_GLOBAL_VALUE_MASK_SELECTORS = [
  "[data-slot='metric-value']",
  "[data-slot='status-value']",
  "[data-slot='event-time']",
  '.notification-command strong',
  '.alert-chip strong',
] as const;

export const OPTION_E_DYNAMIC_SLOTS_BY_COMPONENT = OPTION_E_COMPONENTS.reduce(
  (slotsByComponent, component) => ({
    ...slotsByComponent,
    [component.id]: component.dynamicSlots,
  }),
  {} as Record<OptionEComponentId, readonly string[]>,
);

export const OPTION_E_TARGET_VALUE_MASKS_BY_COMPONENT = OPTION_E_COMPONENTS.reduce(
  (masksByComponent, component) => ({
    ...masksByComponent,
    [component.id]: component.targetValueMasks,
  }),
  {} as Record<OptionEComponentId, readonly OptionETargetValueMask[]>,
);

export function optionEValueMaskSelectors() {
  const selectors = new Set<string>(OPTION_E_GLOBAL_VALUE_MASK_SELECTORS);
  for (const component of OPTION_E_COMPONENTS) {
    for (const slot of component.dynamicSlots) {
      selectors.add(`${component.selector} [data-slot='${slot}']`);
    }
  }
  return [...selectors];
}
