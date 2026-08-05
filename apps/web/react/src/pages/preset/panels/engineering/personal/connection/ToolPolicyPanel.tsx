import { usePresetStore } from '../../../../store/preset-store';
import type { ModelProviderId } from '../model-provider-config';
import type { WorkflowAIToolPolicy } from '@collab/app-admin';

type ToolProfile = NonNullable<WorkflowAIToolPolicy['executionProfile']>;
type SelectableToolPolicyKey = 'fileRead' | 'shellCommand' | 'workspaceEdit';

const PROFILE_OPTIONS: Array<{
  value: ToolProfile;
  label: string;
  description: string;
  policy: Required<
    Pick<
      WorkflowAIToolPolicy,
      | 'executionProfile'
      | 'webSearch'
      | 'browserFetch'
      | 'fileRead'
      | 'shellCommand'
      | 'workspaceEdit'
      | 'providerNativeTools'
    >
  >;
}> = [
  {
    value: 'guided',
    label: 'Guided',
    description: '웹/브라우저 조회는 항상 허용하고, 로컬 작업은 확인 중심으로 제한합니다.',
    policy: {
      executionProfile: 'guided',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      shellCommand: 'disabled',
      workspaceEdit: 'proposalOnly',
      providerNativeTools: 'disabled',
    },
  },
  {
    value: 'loosePersonal',
    label: 'Loose Personal',
    description: '개인 로컬 작업용입니다. 파일 읽기와 읽기 전용 명령을 더 유연하게 허용합니다.',
    policy: {
      executionProfile: 'loosePersonal',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      shellCommand: 'readOnly',
      workspaceEdit: 'proposalOnly',
      providerNativeTools: 'disabled',
    },
  },
  {
    value: 'strict',
    label: 'Strict',
    description: '웹/브라우저 조회는 유지하되 로컬 명령과 수정을 최소화합니다.',
    policy: {
      executionProfile: 'strict',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      shellCommand: 'disabled',
      workspaceEdit: 'proposalOnly',
      providerNativeTools: 'disabled',
    },
  },
];

const TOOL_POLICY_ROWS: Array<{
  key: SelectableToolPolicyKey;
  label: string;
  description: string;
  options: Array<{ value: string; label: string }>;
}> = [
  {
    key: 'fileRead',
    label: '로컬 파일 읽기',
    description: '채팅에 첨부된 워크스페이스 파일을 AI 컨텍스트로 읽습니다.',
    options: [
      { value: 'workspaceOnly', label: '워크스페이스만' },
      { value: 'allowedRoots', label: '허용된 루트' },
      { value: 'disabled', label: '사용 안 함' },
    ],
  },
  {
    key: 'shellCommand',
    label: '쉘 명령',
    description: '로컬 CLI/SDK가 제공하는 터미널 도구 사용 범위를 정합니다.',
    options: [
      { value: 'disabled', label: '사용 안 함' },
      { value: 'readOnly', label: '읽기 전용' },
      { value: 'allowed', label: '허용' },
    ],
  },
  {
    key: 'workspaceEdit',
    label: '워크스페이스 수정',
    description: '파일 수정이 필요한 경우 직접 수정할지 제안만 할지 정합니다.',
    options: [
      { value: 'proposalOnly', label: '제안만' },
      { value: 'allowed', label: '허용' },
      { value: 'disabled', label: '사용 안 함' },
    ],
  },
];

const DEFAULT_TOOL_POLICY: Required<WorkflowAIToolPolicy> = {
  executionProfile: 'guided',
  webSearch: 'allowed',
  browserFetch: 'allowed',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
  approvedRoots: [],
  blockedPatterns: [],
};

function normalizedPolicy(
  policy: WorkflowAIToolPolicy | undefined,
): Required<WorkflowAIToolPolicy> {
  return {
    ...DEFAULT_TOOL_POLICY,
    ...policy,
    webSearch: 'allowed',
    browserFetch: 'allowed',
  };
}

export function ToolPolicyPanel({ providerId }: { providerId: ModelProviderId }) {
  const modelAuth = usePresetStore(state => state.modelAuth);
  const updateModelAuth = usePresetStore(state => state.updateModelAuth);
  const policy = normalizedPolicy(modelAuth[providerId]?.toolPolicy);

  function updatePolicy(key: SelectableToolPolicyKey, value: string) {
    updateModelAuth(providerId, {
      toolPolicy: {
        ...policy,
        webSearch: 'allowed',
        browserFetch: 'allowed',
        [key]: value,
      },
    });
  }

  function updateProfile(profile: ToolProfile) {
    const next = PROFILE_OPTIONS.find(option => option.value === profile)?.policy;
    if (!next) return;
    updateModelAuth(providerId, {
      toolPolicy: {
        ...policy,
        ...next,
        webSearch: 'allowed',
        browserFetch: 'allowed',
      },
    });
  }

  return (
    <section className="eng-tool-policy">
      <div className="eng-tool-policy__header">
        <strong>도구 실행 모드</strong>
        <span>
          웹 검색과 브라우저 조회는 항상 허용됩니다. 이곳에서는 로컬 파일/명령/수정 권한만
          조정합니다.
        </span>
      </div>

      <div className="eng-tool-policy__profiles">
        {PROFILE_OPTIONS.map(option => (
          <button
            key={option.value}
            type="button"
            className={`eng-tool-policy__profile${policy.executionProfile === option.value ? ' is-active' : ''}`}
            onClick={() => updateProfile(option.value)}
          >
            <strong>{option.label}</strong>
            <span>{option.description}</span>
          </button>
        ))}
      </div>

      <div className="eng-tool-policy__list">
        {TOOL_POLICY_ROWS.map(row => (
          <label key={row.key} className="eng-tool-policy__row">
            <span className="eng-tool-policy__copy">
              <strong>{row.label}</strong>
              <span>{row.description}</span>
            </span>
            <select
              className="eng-select eng-select--compact"
              value={policy[row.key]}
              onChange={event => updatePolicy(row.key, event.target.value)}
            >
              {row.options.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </section>
  );
}
