import type {
  WorkflowAIToolPolicy,
} from './prompt-run-runtime-snapshots.js';
import type {
  PromptRuntimeRoute,
} from '../route/prompt-route.js';
import {
  PromptRunRuntimeAgentClaimSelection,
} from './prompt-run-runtime-claim-projection.js';
import type {
  PromptRunRuntimeClaimDeclaration,
  PromptRunRuntimeClaimAgentEntry,
  PromptRunRuntimeClaimProfile,
  PromptRunRuntimeAgentClaimSelectionSnapshot,
} from './prompt-run-runtime-claim-projection.js';

export interface PromptRunRuntimeProfileRef extends PromptRunRuntimeClaimProfile {
  readonly activeTeamId?: string;
  readonly activeProjectId?: string;
  readonly overrides?: readonly unknown[];
  readonly modelConnections?: readonly { readonly authenticated?: boolean }[];
}

export interface PromptRunModelAuthRef {
  readonly providerId: string;
  readonly authenticated?: boolean;
  readonly toolPolicy?: WorkflowAIToolPolicy;
}

export type PromptRunSelectedAuthStep =
  | {
      readonly kind: 'selected';
      readonly auth: PromptRunModelAuthRef;
      readonly reason: 'provider_alias_matched' | 'authenticated_fallback';
    }
  | {
      readonly kind: 'unavailable';
    };

export type PromptRunEffectiveAttachmentStep<TAttachment> =
  | {
      readonly kind: 'available';
      readonly attachments: readonly TAttachment[];
    }
  | {
      readonly kind: 'removed';
      readonly reason: 'file_read_disabled';
      readonly attachments: [];
    }
  | {
      readonly kind: 'not_provided';
    };

const DEFAULT_PROMPT_RUN_RUNTIME_TOOL_POLICY: WorkflowAIToolPolicy = {
  executionProfile: 'guided',
  webSearch: 'allowed',
  browserFetch: 'allowed',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
};

function providerAliases(providerId: string | undefined): readonly string[] {
  if (!providerId) return [];
  if (providerId === 'claude') return ['claude', 'anthropic'];
  if (providerId === 'codex') return ['codex', 'openai'];
  if (providerId === 'ollama') return ['ollama', 'ollama-local'];
  return [providerId];
}

export class PromptRunRuntimeAccessPolicy<TAttachment> {
  private constructor(private readonly input: {
    readonly providerId?: string;
    readonly modelAuth: readonly PromptRunModelAuthRef[];
    readonly workspacePath?: string;
    readonly attachments?: readonly TAttachment[];
  }) {}

  static from<TAttachment>(input: {
    readonly providerId?: string;
    readonly modelAuth: readonly PromptRunModelAuthRef[];
    readonly workspacePath?: string;
    readonly attachments?: readonly TAttachment[];
  }): PromptRunRuntimeAccessPolicy<TAttachment> {
    return new PromptRunRuntimeAccessPolicy(input);
  }

  selectedAuth(): PromptRunModelAuthRef | undefined {
    const step = this.selectedAuthStep();
    return step.kind === 'selected' ? step.auth : undefined;
  }

  selectedAuthStep(): PromptRunSelectedAuthStep {
    const aliases = providerAliases(this.input.providerId);
    const aliasMatched = this.input.modelAuth.find(entry => aliases.includes(entry.providerId));
    if (aliasMatched) {
      return {
        kind: 'selected',
        auth: aliasMatched,
        reason: 'provider_alias_matched',
      };
    }
    const authenticatedFallback = this.input.modelAuth.find(entry => entry.authenticated);
    return authenticatedFallback
      ? {
          kind: 'selected',
          auth: authenticatedFallback,
          reason: 'authenticated_fallback',
        }
      : {
          kind: 'unavailable',
        };
  }

  toolPolicy(): WorkflowAIToolPolicy {
    const selectedAuthStep = this.selectedAuthStep();
    const selectedAuth = selectedAuthStep.kind === 'selected' ? selectedAuthStep.auth : undefined;
    const approvedRoots = [...new Set(
      [...(selectedAuth?.toolPolicy?.approvedRoots ?? []), this.input.workspacePath]
        .map(root => root?.trim())
        .filter((root): root is string => Boolean(root)),
    )];
    return {
      ...DEFAULT_PROMPT_RUN_RUNTIME_TOOL_POLICY,
      ...selectedAuth?.toolPolicy,
      webSearch: 'allowed',
      browserFetch: 'allowed',
      approvedRoots,
      providerNativeTools: 'disabled',
    };
  }

  effectiveAttachments(): readonly TAttachment[] | undefined {
    const step = this.effectiveAttachmentStep();
    if (step.kind === 'not_provided') return undefined;
    return step.attachments;
  }

  effectiveAttachmentStep(): PromptRunEffectiveAttachmentStep<TAttachment> {
    if (this.toolPolicy().fileRead === 'disabled') {
      return {
        kind: 'removed',
        reason: 'file_read_disabled',
        attachments: [],
      };
    }
    if (!this.input.attachments) return { kind: 'not_provided' };
    return {
      kind: 'available',
      attachments: [...this.input.attachments],
    };
  }
}

export class PromptRunRuntimeCollaborationContext<TAgentEntry extends PromptRunRuntimeClaimAgentEntry> {
  private constructor(private readonly input: {
    readonly route: PromptRuntimeRoute;
    readonly entries: readonly TAgentEntry[];
    readonly declarations: readonly PromptRunRuntimeClaimDeclaration[];
    readonly profile?: PromptRunRuntimeProfileRef;
  }) {}

  static from<TAgentEntry extends PromptRunRuntimeClaimAgentEntry>(input: {
    readonly route: PromptRuntimeRoute;
    readonly entries: readonly TAgentEntry[];
    readonly declarations: readonly PromptRunRuntimeClaimDeclaration[];
    readonly profile?: PromptRunRuntimeProfileRef;
  }): PromptRunRuntimeCollaborationContext<TAgentEntry> {
    return new PromptRunRuntimeCollaborationContext(input);
  }

  runtimeClaim(): PromptRunRuntimeAgentClaimSelectionSnapshot<TAgentEntry> {
    return PromptRunRuntimeAgentClaimSelection.from({
      route: this.input.route,
      entries: this.input.entries,
      declarations: this.input.declarations,
      profile: this.input.profile,
    }).select();
  }

  profileSummary(): string {
    const profile = this.input.profile;
    if (!profile) return '개인 에이전트 런타임 프로필을 찾지 못해 Team/Preset API 설정만 기준으로 실행합니다.';
    const authenticated = (profile.modelConnections ?? []).filter(entry => entry.authenticated).length;
    const workAreas = profile.assignedWorkAreaIds.length > 0
      ? profile.assignedWorkAreaIds.join(', ')
      : '없음';
    return [
      '개인 에이전트 런타임 프로필을 로드했습니다.',
      `활성 팀/프로젝트: ${profile.activeTeamId || '미지정'} / ${profile.activeProjectId || '미지정'}.`,
      `담당 범주: ${workAreas}.`,
      `개인 override ${profile.overrides?.length ?? 0}개, 인증 모델 ${authenticated}개를 참고합니다.`,
    ].join(' ');
  }
}
