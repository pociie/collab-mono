import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type {
  AgentRuntimeAgentProject,
  AgentRuntimeArtifactManifest,
  AgentRuntimeMcpRef,
  AgentRuntimeSkillRef,
  AgentRuntimeUserProfile,
} from '@collab/feature-agent-runtime/read-model';
import type { TeamAgentSettingsDto } from '../../../read-model.js';
import type { CollabPersonalSettings } from '../storage/team-contracts.js';

export interface AgentRuntimeArtifactStorageConfig {
  readonly collabRoot: string;
}

const DESIGN_DRAFT_SKILLS: AgentRuntimeSkillRef[] = [
  {
    name: 'frontend-design',
    source: 'repository',
    path: 'https://github.com/nexu-io/open-design/tree/main/skills/frontend-design',
    description:
      'Production-grade UI composition, layout, visual hierarchy, and design-system alignment.',
  },
  {
    name: 'design-review',
    source: 'local-artifact',
    path: 'resources/artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md',
    description: 'Review generated UI drafts against the app design language before handoff.',
  },
];

const DEFAULT_ROLE_SKILLS: Record<string, AgentRuntimeSkillRef[]> = {
  design: DESIGN_DRAFT_SKILLS,
  front: [
    {
      name: 'frontend-design',
      source: 'repository',
      path: 'https://github.com/nexu-io/open-design/tree/main/skills/frontend-design',
      description: 'Implement UI using existing React patterns and design tokens.',
    },
    {
      name: 'incremental-implementation',
      source: 'local-artifact',
      path: 'resources/artifacts/agents/agent-operation/skill/incremental-implementation/SKILL.md',
      description: 'Deliver changes in small verifiable slices.',
    },
  ],
  review: [
    {
      name: 'code-review-and-quality',
      source: 'local-artifact',
      path: 'resources/artifacts/agents/engineering/skill/code-review-and-quality/SKILL.md',
      description: 'Review implementation risks, regressions, and missing verification.',
    },
  ],
};

function slugify(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'agent'
  );
}

function roleLabel(role: string): string {
  const labels: Record<string, string> = {
    plan: 'Plan Agent',
    doc: 'Document Agent',
    design: 'Design Draft Agent',
    front: 'Frontend Code Agent',
    back: 'Backend Agent',
    data: 'Data AI Agent',
    devops: 'DevOps Agent',
    review: 'Review Agent',
  };
  return labels[role] ?? `${role} Agent`;
}

function agentProjectPath(scope: 'personal' | 'team', agentId: string): string {
  return join('agents', scope, agentId);
}

function defaultInstructions(input: {
  name: string;
  scope: string[];
  tier: 'personal' | 'team';
  additionalInstructions?: string;
}): string {
  return [
    `# ${input.name}`,
    '',
    '이 에이전트 프로젝트는 Collab 서비스 레이어가 생성한 런타임 아티팩트입니다.',
    'Hermes 계열 skill 구조처럼 필요한 지침, skill, MCP, 초기화 스크립트를 단계적으로 로드할 수 있도록 구성합니다.',
    '',
    `- Tier: ${input.tier}`,
    `- Scope: ${input.scope.join(', ') || 'general'}`,
    '',
    '## Runtime Contract',
    '',
    '- Orchestrator가 전달한 요청과 명시 컨텍스트를 우선합니다.',
    '- handoff 지침이 있으면 해당 지침을 작업 범위의 상위 계약으로 봅니다.',
    '- 파일 수정과 셸 실행은 사용자의 모델 Tool 정책과 승인 상태를 따릅니다.',
    '- 결과는 다음 agent가 이어받을 수 있도록 요약과 근거를 함께 남깁니다.',
    input.additionalInstructions
      ? ['', '## Personal Override', '', input.additionalInstructions]
      : [],
  ]
    .flat()
    .join('\n');
}

function initScript(agentId: string): string {
  return [
    '#!/usr/bin/env node',
    `console.log(${JSON.stringify(`Collab agent ${agentId} runtime artifact is ready.`)});`,
  ].join('\n');
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, 'utf-8');
}

export class AgentRuntimeProfileArtifactAdapter {
  constructor(private readonly config: AgentRuntimeArtifactStorageConfig) {}

  async writeUserProfile(settings: CollabPersonalSettings): Promise<void> {
    const profile = this.toRuntimeProfile(settings);
    const personalRoot = join(this.config.collabRoot, '.collab.artifact', 'agents', 'personal');
    await mkdir(personalRoot, { recursive: true });
    await writeJson(join(personalRoot, 'active-profile.json'), profile);

    const agentRoles = this.personalAgentRoles(settings);
    const agents: AgentRuntimeAgentProject[] = [];
    for (const role of agentRoles) {
      const override = settings.workflowOverrides?.find(item => item.agentRole === role);
      agents.push(
        await this.writeAgentProject({
          tier: 'personal',
          id: slugify(role),
          name: roleLabel(role),
          scope: [role],
          preferredModel: override?.preferredModel,
          preferredProvider: override?.preferredProvider,
          additionalInstructions: override?.additionalInstructions,
          skills: DEFAULT_ROLE_SKILLS[role] ?? [],
          mcps: [],
        }),
      );
    }

    await this.writeManifest('personal', agents);
  }

  async writeTeamProfile(settings: TeamAgentSettingsDto): Promise<void> {
    const agents: AgentRuntimeAgentProject[] = [];
    for (const entry of settings.entries) {
      agents.push(
        await this.writeAgentProject({
          tier: 'team',
          id: slugify(entry.agent.id),
          name: entry.agent.name ?? entry.agent.id,
          scope: entry.agent.scope,
          preferredModel: entry.policy.preferredModel,
          preferredProvider: entry.policy.preferredProvider,
          additionalInstructions: entry.agent.instructions,
          skills: (entry.agent.skills ?? []).map(name => ({
            name,
            source: 'team-settings' as const,
            description: `${entry.agent.name ?? entry.agent.id} 팀 설정에서 선언된 skill입니다.`,
          })),
          mcps: (entry.agent.mcps ?? []).map(name => ({
            name,
            transport: 'stdio' as const,
            description: `${entry.agent.name ?? entry.agent.id} 팀 설정에서 선언된 MCP입니다.`,
          })),
          initScriptBody: entry.agent.initScript,
        }),
      );
    }

    await this.writeManifest('team', agents);
  }

  private personalAgentRoles(settings: CollabPersonalSettings): string[] {
    const roles = [
      ...(settings.assignedWorkAreaIds ?? []),
      ...(settings.workflowOverrides ?? []).map(override => override.agentRole),
    ].map(slugify);
    return [...new Set(roles)].filter(Boolean);
  }

  private async writeAgentProject(input: {
    tier: 'personal' | 'team';
    id: string;
    name: string;
    scope: string[];
    preferredModel?: string;
    preferredProvider?: string;
    additionalInstructions?: string;
    skills: AgentRuntimeSkillRef[];
    mcps: AgentRuntimeMcpRef[];
    initScriptBody?: string;
  }): Promise<AgentRuntimeAgentProject> {
    const root = join(this.config.collabRoot, '.collab.artifact', 'agents', input.tier, input.id);
    const scriptsDir = join(root, 'scripts');
    const skillsDir = join(root, 'skills');
    const mcpsDir = join(root, 'mcps');
    await mkdir(scriptsDir, { recursive: true });
    await mkdir(skillsDir, { recursive: true });
    await mkdir(mcpsDir, { recursive: true });

    const projectPath = agentProjectPath(input.tier, input.id);
    const instructionsPath = join(projectPath, 'instructions.md');
    const initScriptPath = join(projectPath, 'scripts', 'init.mjs');
    const skillManifestPath = join(projectPath, 'skills', 'manifest.json');
    const mcpManifestPath = join(projectPath, 'mcps', 'manifest.json');

    const project: AgentRuntimeAgentProject = {
      kind: 'collab-agent-project',
      version: 1,
      id: input.id,
      name: input.name,
      tier: input.tier,
      scope: input.scope,
      generatedAt: new Date().toISOString(),
      instructionsPath,
      initScriptPath,
      skillManifestPath,
      mcpManifestPath,
      preferredModel: input.preferredModel,
      preferredProvider: input.preferredProvider,
      skills: input.skills,
      mcps: input.mcps,
    };

    await writeFile(join(root, 'instructions.md'), `${defaultInstructions(input)}\n`, 'utf-8');
    await writeFile(
      join(scriptsDir, 'init.mjs'),
      `${input.initScriptBody?.trim() || initScript(input.id)}\n`,
      'utf-8',
    );
    await writeJson(join(skillsDir, 'manifest.json'), {
      kind: 'collab-agent-skill-manifest',
      version: 1,
      agentId: input.id,
      skills: input.skills,
    });
    await writeJson(join(mcpsDir, 'manifest.json'), {
      kind: 'collab-agent-mcp-manifest',
      version: 1,
      agentId: input.id,
      mcps: input.mcps,
    });
    await writeJson(join(root, 'agent.json'), project);
    return project;
  }

  private async writeManifest(
    scope: 'personal' | 'team',
    agents: AgentRuntimeAgentProject[],
  ): Promise<void> {
    const root = join(this.config.collabRoot, '.collab.artifact', 'agents', scope);
    await mkdir(root, { recursive: true });
    const manifest: AgentRuntimeArtifactManifest = {
      kind: 'collab-agent-artifact-manifest',
      version: 1,
      scope,
      generatedAt: new Date().toISOString(),
      agents: agents.map(agent => ({
        id: agent.id,
        name: agent.name,
        tier: agent.tier,
        scope: agent.scope,
        projectPath: agentProjectPath(scope, agent.id),
      })),
    };
    await writeJson(join(root, 'manifest.json'), manifest);
  }

  private toRuntimeProfile(settings: CollabPersonalSettings): AgentRuntimeUserProfile {
    return {
      kind: 'collab-agent-runtime-profile',
      version: 1,
      scope: 'personal',
      profileId: 'active',
      userId: settings.userId,
      generatedAt: new Date().toISOString(),
      activeTeamId: settings.activeTeamId,
      activeProjectId: settings.activeProjectId,
      assignedWorkAreaIds: settings.assignedWorkAreaIds,
      role: settings.role,
      overrides: (settings.workflowOverrides ?? []).map(override => ({
        agentRole: override.agentRole,
        preferredModel: override.preferredModel,
        preferredProvider: override.preferredProvider,
        additionalInstructions: override.additionalInstructions,
      })),
      modelConnections: (settings.modelAuth ?? []).map(entry => ({
        providerId: entry.providerId,
        selectedModel: entry.selectedModel,
        reasoningEffort: entry.reasoningEffort,
        toolPolicy: entry.toolPolicy,
        connectionMethod: entry.connectionMethod,
        authenticated: entry.authenticated ?? false,
        baseUrl: entry.baseUrl,
        checkedAt: entry.checkedAt,
      })),
    };
  }
}
