import type { DisplayBridgeMessage } from '../../../domain/display-bridge/index.js';
import type { DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import type { DisplayTarget } from '../outbound/display-target-registry-port.js';

export interface DisplaySystemPort {
  getPreferences(): DisplayPrefsSnapshot;
  setPreferences(preferences: Partial<DisplayPrefsSnapshot>, options?: { broadcast?: boolean }): DisplayPrefsSnapshot;
  applyPreferences(preferences?: Partial<DisplayPrefsSnapshot>): DisplayPrefsSnapshot;
  savePreferences(preferences: Partial<DisplayPrefsSnapshot>): DisplayPrefsSnapshot;
  subscribe(listener: (preferences: DisplayPrefsSnapshot) => void): () => void;
  registerTarget(target: DisplayTarget): () => void;
  broadcastPreferences(preferences?: Partial<DisplayPrefsSnapshot>): void;
  appendPreferencesToUrl(url: URL | string, preferences?: Partial<DisplayPrefsSnapshot>): string;
  handleBridgeMessage(message: DisplayBridgeMessage, event?: { source?: DisplayTarget['endpoint'] | null; origin?: string }): void;
  startBridge(): () => void;
}
