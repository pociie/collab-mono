import {
  normalizeDesignEditorImageLaunchPolicy,
  type DesignEditorImageLaunchPolicy,
  type ModelConnectionCapability,
} from '../tool-settings/index.js';

export type ToolInterfaceReadinessStatus =
  | 'ready'
  | 'needs-configuration'
  | 'not-running'
  | 'unsupported'
  | 'blocked';

export type ToolInterfaceReadiness = {
  interfaceId: string;
  label: string;
  status: ToolInterfaceReadinessStatus;
  message: string;
  actionId?: string;
};

export type ToolLaunchTarget = {
  toolId: string;
  surfaceId?: string;
  url?: string;
  external: boolean;
  requiredInterfaces: ToolInterfaceReadiness[];
};

export type DesignEditorImageCredentialStatus =
  | 'ready'
  | 'not_authenticated'
  | 'missing'
  | 'invalid'
  | 'unavailable'
  | 'unknown'
  | 'migration_required';

export type DesignEditorImageConnectionReadModel = {
  connectionRef: string;
  providerId: string;
  credentialStatus: DesignEditorImageCredentialStatus;
  capabilities: ModelConnectionCapability[];
  availableModels?: string[];
};

export type DesignEditorImageLaunchReadinessReason =
  | 'policy-missing'
  | 'policy-invalid'
  | 'connection-not-found'
  | 'credential-not-ready'
  | 'capability-missing'
  | 'provider-mismatch'
  | 'model-not-supported'
  | 'ready';

export type DesignEditorImageLaunchReadiness = {
  status: 'ready' | 'needs-configuration' | 'blocked';
  reason: DesignEditorImageLaunchReadinessReason;
  message: string;
  connectionRef?: string;
  subject?: 'generator' | 'critic';
};

export function resolveDesignEditorImageLaunchReadiness(input: {
  policy?: DesignEditorImageLaunchPolicy | null;
  connections: readonly DesignEditorImageConnectionReadModel[];
}): DesignEditorImageLaunchReadiness {
  if (!input.policy) {
    return readiness('needs-configuration', 'policy-missing', '이미지 실행 정책을 저장해 주세요.');
  }
  const policy = normalizeDesignEditorImageLaunchPolicy(input.policy);
  if (!policy) {
    return readiness('blocked', 'policy-invalid', '이미지 실행 정책이 유효하지 않습니다.');
  }
  const generator = validateConnection({
    subject: 'generator',
    connectionRef: policy.generator.connectionRef,
    providerId: policy.generator.providerId,
    modelId: policy.generator.modelId,
    capability: 'image.generate',
    connections: input.connections,
  });
  if (generator.reason !== 'ready') return generator;

  if (policy.critic.enabled) {
    const critic = validateConnection({
      subject: 'critic',
      connectionRef: policy.critic.connectionRef,
      providerId: policy.critic.providerId,
      modelId: policy.critic.modelId,
      capability: 'image.evaluate',
      connections: input.connections,
    });
    if (critic.reason !== 'ready') return critic;
  }

  return readiness(
    'ready',
    'ready',
    '인증 연결과 이미지 실행 정책을 launch broker에서 검증할 수 있습니다.',
    policy.generator.connectionRef,
  );
}

function validateConnection(input: {
  subject: 'generator' | 'critic';
  connectionRef: string;
  providerId: string;
  modelId: string;
  capability: ModelConnectionCapability;
  connections: readonly DesignEditorImageConnectionReadModel[];
}): DesignEditorImageLaunchReadiness {
  const connection = input.connections.find(
    candidate => candidate.connectionRef === input.connectionRef,
  );
  if (!connection) {
    return readiness(
      'needs-configuration',
      'connection-not-found',
      '선택한 인증 연결을 찾을 수 없습니다.',
      input.connectionRef,
      input.subject,
    );
  }
  if (connection.credentialStatus !== 'ready') {
    return readiness(
      'needs-configuration',
      'credential-not-ready',
      '선택한 HTTP 인증 연결이 준비되지 않았습니다.',
      input.connectionRef,
      input.subject,
    );
  }
  if (!connection.capabilities.includes(input.capability)) {
    return readiness(
      'needs-configuration',
      'capability-missing',
      `${input.capability} capability가 확인된 연결을 선택해 주세요.`,
      input.connectionRef,
      input.subject,
    );
  }
  if (connection.providerId !== input.providerId) {
    return readiness(
      'blocked',
      'provider-mismatch',
      '정책의 provider와 인증 연결의 provider가 일치하지 않습니다.',
      input.connectionRef,
      input.subject,
    );
  }
  if (
    connection.availableModels &&
    connection.availableModels.length > 0 &&
    !connection.availableModels.includes(input.modelId)
  ) {
    return readiness(
      'needs-configuration',
      'model-not-supported',
      '선택한 모델이 인증 연결의 capability catalog에 없습니다.',
      input.connectionRef,
      input.subject,
    );
  }
  return readiness(
    'ready',
    'ready',
    '연결 준비가 완료되었습니다.',
    input.connectionRef,
    input.subject,
  );
}

function readiness(
  status: DesignEditorImageLaunchReadiness['status'],
  reason: DesignEditorImageLaunchReadinessReason,
  message: string,
  connectionRef?: string,
  subject?: 'generator' | 'critic',
): DesignEditorImageLaunchReadiness {
  return {
    status,
    reason,
    message,
    ...(connectionRef ? { connectionRef } : {}),
    ...(subject ? { subject } : {}),
  };
}
