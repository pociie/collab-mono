import { createBrowserToolRuntime } from '@collab/app-tool-runtime/composition';

export const presetTooling = createBrowserToolRuntime({
  env: import.meta.env,
});
