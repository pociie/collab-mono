import { createDisplayPreferencesRequestMessage } from '../../../domain/display-bridge/index.js';

export function requestDisplayPreferences(requestId = cryptoSafeId()) {
  return createDisplayPreferencesRequestMessage(requestId);
}

function cryptoSafeId() {
  return `display-${Math.random().toString(36).slice(2, 10)}`;
}
