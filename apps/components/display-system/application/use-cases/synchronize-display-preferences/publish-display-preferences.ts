import { createDisplayPreferencesChangedMessage } from '../../../domain/display-bridge/index.js';
import type { DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import type { DisplayTargetRegistryPort } from '../../ports/outbound/display-target-registry-port.js';

export function publishDisplayPreferences(
  targets: DisplayTargetRegistryPort | null | undefined,
  preferences: DisplayPrefsSnapshot,
) {
  targets?.post(createDisplayPreferencesChangedMessage(preferences));
}
