import type {
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from './chat-runtime-policy.js';

export interface AgentRuntimeModelConnection {
  providerId: string;
  selectedModel?: string;
  reasoningEffort?: WorkflowAIReasoningEffort;
  toolPolicy?: WorkflowAIToolPolicy;
  connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  authenticated: boolean;
  baseUrl?: string;
  checkedAt?: string;
}

export interface AgentRuntimePersonalOverride {
  agentRole: string;
  preferredModel?: string;
  preferredProvider?: string;
  additionalInstructions?: string;
}

export interface AgentRuntimeSkillRef {
  name: string;
  source: 'local-artifact' | 'open-standard' | 'repository' | 'team-settings';
  path?: string;
  description?: string;
}

export interface AgentRuntimeMcpRef {
  name: string;
  transport?: 'stdio' | 'http' | 'sse';
  command?: string;
  description?: string;
}

export interface AgentRuntimeAgentProject {
  kind: 'collab-agent-project';
  version: 1;
  id: string;
  name: string;
  tier: 'personal' | 'team';
  scope: string[];
  generatedAt: string;
  instructionsPath: string;
  initScriptPath?: string;
  skillManifestPath: string;
  mcpManifestPath: string;
  preferredModel?: string;
  preferredProvider?: string;
  skills: AgentRuntimeSkillRef[];
  mcps: AgentRuntimeMcpRef[];
}

export interface AgentRuntimeArtifactManifest {
  kind: 'collab-agent-artifact-manifest';
  version: 1;
  scope: 'personal' | 'team';
  generatedAt: string;
  agents: Array<{
    id: string;
    name: string;
    tier: 'personal' | 'team';
    scope: string[];
    projectPath: string;
  }>;
}

export interface AgentRuntimeUserProfile {
  kind: 'collab-agent-runtime-profile';
  version: 1;
  scope: 'personal';
  profileId: 'active';
  userId?: string;
  generatedAt: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  role?: string;
  overrides: AgentRuntimePersonalOverride[];
  modelConnections: AgentRuntimeModelConnection[];
}

export interface RuntimeAgentProfileSummarySource {
  readonly activeTeamId?: string;
  readonly activeProjectId?: string;
  readonly assignedWorkAreaIds?: readonly string[];
  readonly overrides?: readonly unknown[];
  readonly modelConnections?: readonly { readonly authenticated?: boolean }[];
}

export interface RuntimeAgentProfileSummarySnapshot {
  readonly loaded: boolean;
  readonly activeTeamId?: string;
  readonly activeProjectId?: string;
  readonly assignedWorkAreaIds: readonly string[];
  readonly overrideCount: number;
  readonly authenticatedModelCount: number;
}

export interface RuntimeAgentProfileManifestEntry {
  readonly activeTeamId: string;
  readonly activeProjectId: string;
  readonly assignedWorkAreaIds: readonly string[];
  readonly overrideCount: number;
  readonly authenticatedModelCount: number;
}

export class RuntimeAgentProfileWorkAreas {
  private constructor(private readonly values: readonly string[]) {}

  static from(workAreaIds?: readonly string[]): RuntimeAgentProfileWorkAreas {
    return new RuntimeAgentProfileWorkAreas([...(workAreaIds ?? [])]);
  }

  assignedWorkAreaIds(): readonly string[] {
    return [...this.values];
  }

  label(): string {
    return this.values.length > 0
      ? this.values.join(', ')
      : '없음';
  }
}

export class RuntimeAgentProfileModelConnections {
  private constructor(
    private readonly values: readonly { readonly authenticated?: boolean }[],
  ) {}

  static from(
    modelConnections?: readonly { readonly authenticated?: boolean }[],
  ): RuntimeAgentProfileModelConnections {
    return new RuntimeAgentProfileModelConnections([...(modelConnections ?? [])]);
  }

  authenticatedCount(): number {
    return this.values.filter(entry => entry.authenticated).length;
  }
}

export class RuntimeAgentProfileSummary {
  private constructor(private readonly value: RuntimeAgentProfileSummarySnapshot) {}

  static from(profile: RuntimeAgentProfileSummarySource | undefined): RuntimeAgentProfileSummary {
    if (!profile) {
      return new RuntimeAgentProfileSummary({
        loaded: false,
        assignedWorkAreaIds: [],
        overrideCount: 0,
        authenticatedModelCount: 0,
      });
    }

    const workAreas = RuntimeAgentProfileWorkAreas.from(profile.assignedWorkAreaIds);
    const modelConnections = RuntimeAgentProfileModelConnections.from(profile.modelConnections);

    return new RuntimeAgentProfileSummary({
      loaded: true,
      activeTeamId: profile.activeTeamId,
      activeProjectId: profile.activeProjectId,
      assignedWorkAreaIds: workAreas.assignedWorkAreaIds(),
      overrideCount: profile.overrides?.length ?? 0,
      authenticatedModelCount: modelConnections.authenticatedCount(),
    });
  }

  loaded(): boolean {
    return this.value.loaded;
  }

  activeTeamId(): string | undefined {
    return this.value.activeTeamId;
  }

  activeProjectId(): string | undefined {
    return this.value.activeProjectId;
  }

  assignedWorkAreaIds(): readonly string[] {
    return [...this.value.assignedWorkAreaIds];
  }

  overrideCount(): number {
    return this.value.overrideCount;
  }

  authenticatedModelCount(): number {
    return this.value.authenticatedModelCount;
  }

  manifestEntry(): RuntimeAgentProfileManifestEntry | undefined {
    if (!this.loaded()) {
      return undefined;
    }

    return {
      activeTeamId: this.activeTeamId() ?? '',
      activeProjectId: this.activeProjectId() ?? '',
      assignedWorkAreaIds: this.assignedWorkAreaIds(),
      overrideCount: this.overrideCount(),
      authenticatedModelCount: this.authenticatedModelCount(),
    };
  }

  workAreaLabel(): string {
    return RuntimeAgentProfileWorkAreas.from(this.value.assignedWorkAreaIds).label();
  }

  runtimeProfileLoadedText(): string {
    if (!this.loaded()) {
      return '개인 에이전트 런타임 프로필을 찾지 못해 Team/Preset API 설정만 기준으로 실행합니다.';
    }

    return [
      '개인 에이전트 런타임 프로필을 로드했습니다.',
      `활성 팀/프로젝트: ${this.activeTeamId() || '미지정'} / ${this.activeProjectId() || '미지정'}.`,
      `담당 범주: ${this.workAreaLabel()}.`,
      `개인 override ${this.overrideCount()}개, 인증 모델 ${this.authenticatedModelCount()}개를 참고합니다.`,
    ].join(' ');
  }

  snapshot(): RuntimeAgentProfileSummarySnapshot {
    return {
      ...this.value,
      assignedWorkAreaIds: [...this.value.assignedWorkAreaIds],
    };
  }
}
