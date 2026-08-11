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

export interface AgentRuntimeConfigurationStorageConfig {
  readonly collabRoot: string;
}

function slugify(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'agent'
  );
}

function configurationRoot(collabRoot: string): string {
  return join(collabRoot, '.collab', 'memory', 'configuration');
}

function userPathSegment(userId: string): string {
  return encodeURIComponent(userId);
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
    '이 파일은 팀 설정에서 생성한 mutable runtime configuration projection입니다.',
    '재사용 가능한 agent 책임, skill, MCP 권한은 source-managed artifacts와 loop binding이 소유합니다.',
    '',
    `- Tier: ${input.tier}`,
    `- Scope: ${input.scope.join(', ') || 'general'}`,
    '',
    '## Runtime Contract',
    '',
    '- Orchestrator가 전달한 요청과 명시 컨텍스트를 우선합니다.',
    '- source claim, tool capability, validation, commit 권한은 resolved assignment보다 넓힐 수 없습니다.',
    '- MCP 이름이나 init script가 존재한다는 사실만으로 실행 권한을 부여하지 않습니다.',
    '- 결과는 다음 agent가 이어받을 수 있도록 요약과 근거를 함께 남깁니다.',
    input.additionalInstructions
      ? ['', '## Narrower Team Instruction', '', input.additionalInstructions]
      : [],
  ]
    .flat()
    .join('\n');
}

function initScript(agentId: string): string {
  return [
    '#!/usr/bin/env node',
    `console.log(${JSON.stringify(`Runtime team agent projection ${agentId} is ready.`)});`,
  ].join('\n');
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, 'utf-8');
}

export class AgentRuntimeConfigurationProjectionAdapter {
  constructor(private readonly config: AgentRuntimeConfigurationStorageConfig) {}

  async writeUserProfile(settings: CollabPersonalSettings): Promise<void> {
    const profile = this.toRuntimeProfile(settings);
    const userRoot = join(
      configurationRoot(this.config.collabRoot),
      'agents',
      'users',
      userPathSegment(settings.userId),
    );
    await mkdir(userRoot, { recursive: true });
    await writeJson(join(userRoot, 'profile.json'), profile);
  }

  async writeTeamProfile(settings: TeamAgentSettingsDto): Promise<void> {
    const agents: AgentRuntimeAgentProject[] = [];
    for (const entry of settings.entries) {
      agents.push(
        await this.writeTeamAgentProject({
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
            description: `${entry.agent.name ?? entry.agent.id} 팀 설정에서 요청한 MCP capability입니다.`,
          })),
          initScriptBody: entry.agent.initScript,
        }),
      );
    }

    await this.writeTeamManifest(agents);
  }

  private async writeTeamAgentProject(input: {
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
    const runtimeRoot = configurationRoot(this.config.collabRoot);
    const root = join(runtimeRoot, 'agents', 'team', input.id);
    const scriptsDir = join(root, 'scripts');
    const skillsDir = join(root, 'skills');
    const mcpsDir = join(root, 'mcps');
    await mkdir(scriptsDir, { recursive: true });
    await mkdir(skillsDir, { recursive: true });
    await mkdir(mcpsDir, { recursive: true });

    const projectPath = agentProjectPath('team', input.id);
    const instructionsPath = join(projectPath, 'instructions.md');
    const initScriptPath = join(projectPath, 'scripts', 'init.mjs');
    const skillManifestPath = join(projectPath, 'skills', 'manifest.json');
    const mcpManifestPath = join(projectPath, 'mcps', 'manifest.json');

    const project: AgentRuntimeAgentProject = {
      kind: 'collab-agent-project',
      version: 1,
      id: input.id,
      name: input.name,
      tier: 'team',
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

    await writeFile(
      join(root, 'instructions.md'),
      `${defaultInstructions({ ...input, tier: 'team' })}\n`,
      'utf-8',
    );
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

  private async writeTeamManifest(agents: AgentRuntimeAgentProject[]): Promise<void> {
    const root = join(configurationRoot(this.config.collabRoot), 'agents', 'team');
    await mkdir(root, { recursive: true });
    const manifest: AgentRuntimeArtifactManifest = {
      kind: 'collab-agent-artifact-manifest',
      version: 1,
      scope: 'team',
      generatedAt: new Date().toISOString(),
      agents: agents.map(agent => ({
        id: agent.id,
        name: agent.name,
        tier: agent.tier,
        scope: agent.scope,
        projectPath: agentProjectPath('team', agent.id),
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
