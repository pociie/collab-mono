export type ModelProviderId = 'claude' | 'codex' | 'ollama';

export interface ModelProviderViewConfig {
  id: ModelProviderId;
  name: string;
  shortName: string;
  description: string;
  color: string;
  primaryAction: string;
  installCommands: string[];
  models: string[];
}

export const MODEL_PROVIDER_CONFIGS: ModelProviderViewConfig[] = [
  {
    id: 'claude',
    name: 'Claude CLI',
    shortName: 'Claude',
    description: '기획, 문서 작성과 리뷰에 사용하는 대화형 모델입니다.',
    color: '#d97757',
    primaryAction: '브라우저 로그인',
    installCommands: ['npm install -g @anthropic-ai/claude-code', 'claude auth login'],
    models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  },
  {
    id: 'codex',
    name: 'Codex CLI',
    shortName: 'Codex',
    description: '코드 작성, 리팩터링과 테스트 생성을 담당합니다.',
    color: '#4c9a78',
    primaryAction: '브라우저 로그인',
    installCommands: ['npm install -g @openai/codex', 'codex login'],
    models: ['codex-mini-latest', 'o3', 'o4-mini'],
  },
  {
    id: 'ollama',
    name: 'Ollama',
    shortName: 'Ollama',
    description: '로컬 Ollama CLI에서 사용 가능한 무료 Cloud 모델을 연결합니다.',
    color: '#7c83d7',
    primaryAction: '브라우저 인증',
    installCommands: ['brew install ollama', 'ollama signin'],
    models: ['gemma4:31b-cloud'],
  },
];

export const MODEL_PROVIDER_CONFIG_BY_ID = Object.fromEntries(
  MODEL_PROVIDER_CONFIGS.map(config => [config.id, config]),
) as Record<ModelProviderId, ModelProviderViewConfig>;
