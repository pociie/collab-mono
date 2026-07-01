import type {
  CliModelAdapter,
  CliModelTool,
} from './cli-model-adapter.js';
import { ClaudeCliModelAdapter } from './claude-cli-model-adapter.js';
import { CodexCliModelAdapter } from './codex-cli-model-adapter.js';
import { OllamaCliModelAdapter } from './ollama-cli-model-adapter.js';

const adapterFactories: Record<CliModelTool, () => CliModelAdapter> = {
  claude: () => new ClaudeCliModelAdapter(),
  codex: () => new CodexCliModelAdapter(),
  ollama: () => new OllamaCliModelAdapter(),
};

export function createCliModelAdapter(tool: CliModelTool): CliModelAdapter {
  return adapterFactories[tool]();
}

export type {
  CliModelAdapter,
  CliModelTool,
};
