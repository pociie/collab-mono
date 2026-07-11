import type { DisplayBridgeMessage } from '../../../domain/display-bridge/index.js';
import type {
  DisplayTarget,
  DisplayTargetRegistryPort,
} from '../../../application/ports/outbound/display-target-registry-port.js';

export function createBrowserDisplayTargetRegistry(initialTargets: DisplayTarget[] = []): DisplayTargetRegistryPort {
  const targets = new Map<string, DisplayTarget>();
  initialTargets.forEach(target => targets.set(target.id, target));

  return {
    register(target) {
      targets.set(target.id, target);
      return () => {
        targets.delete(target.id);
      };
    },
    list() {
      return [...targets.values()].filter(target => !target.endpoint.isClosed());
    },
    pruneClosedTargets() {
      [...targets.entries()].forEach(([id, target]) => {
        if (target.endpoint.isClosed()) targets.delete(id);
      });
    },
    post(message: DisplayBridgeMessage) {
      this.pruneClosedTargets();
      this.list().forEach(target => {
        target.endpoint.post(message, target.origin ?? '*');
      });
    },
  };
}
