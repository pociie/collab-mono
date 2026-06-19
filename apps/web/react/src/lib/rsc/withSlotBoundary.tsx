import type { ComponentType } from 'react';
import { SlotBoundary } from '@/lib/rsc/SlotBoundary';

export interface SlotBoundaryOptions {
  slotId: string;
  loadingLabel: string;
  errorTitle: string;
  errorDetail?: string;
}

export function withSlotBoundary(options: SlotBoundaryOptions) {
  return function wrapSlot<P extends object>(
    Component: ComponentType<P>,
  ): ComponentType<P> {
    function WrappedSlot(props: P) {
      return (
        <SlotBoundary {...options} resetKeys={Object.values(props)}>
          <Component {...props} />
        </SlotBoundary>
      );
    }
    WrappedSlot.displayName = `withSlotBoundary(${options.slotId})`;
    return WrappedSlot;
  };
}
