import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import type {
  CollabAgentEntry,
  RuntimeArtifactAssistantHookRef,
  RuntimeArtifactBundle,
  RuntimeArtifactMcpCapabilitySnapshot,
  RuntimeArtifactMcpServerRef,
  RuntimeArtifactPolicySnapshot,
  RuntimeArtifactSkillRef,
} from '../../../domain/prompt-run/index.js';
import type { RuntimeArtifactReader } from '../../../application/ports/outbound/runtime/runtime-artifact-reader.js';
import type { AgentRuntimeUserProfile } from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import {
  runtimeTeamArtifactRoot,
  runtimeUserProfilePath,
  sourceWorkAreaArtifactRoot,
} from '../agent-profile/runtime-agent-configuration-paths.js';

type ArtifactManifest = {
  kind?: string;
  sourceLayer?: 'project_profile';
  scope?: 'personal' | 'team';
  generatedAt?: string;
  agents?: Array<{
    id: string;
    name?: string;
    tier?: 'personal' | 'team';
    scope?: string[];
    projectPath: string;
    profileRef?: string;
  }>;
};

type ArtifactAgentProject = {
  kind?: string;
  id: string;
  name?: string;
  tier?: 'personal' | 'team';
  scope?: string[];
  instructionsPath?: string;
  initScriptPath?: string;
  skillManifestPath?: string;
  mcpManifestPath?: string;
  assistantHookManifestPath?: string;
  preferredModel?: string;
  preferredProvider?: string;
  skills?: RuntimeArtifactSkillRef[];
  mcps?: RuntimeArtifactMcpServerRef[];
  assistantHooks?: RuntimeArtifactAssistantHookRef[];
  profileRef?: string;
};

type SkillManifest = {
  skills?: RuntimeArtifactSkillRef[];
};

type McpManifest = {
  mcps?: RuntimeArtifactMcpServerRef[];
  servers?: RuntimeArtifactMcpServerRef[];
  capabilitySnapshots?: RuntimeArtifactMcpCapabilitySnapshot[];
};

type AssistantHookManifest = {
  assistantHooks?: RuntimeArtifactAssistantHookRef[];
  hooks?: RuntimeArtifactAssistantHookRef[];
};

type RuntimeAgentCapabilityAssets = {
  readonly entry: CollabAgentEntry;
  readonly skillPackages: readonly RuntimeArtifactSkillRef[];
  readonly mcpServers: readonly RuntimeArtifactMcpServerRef[];
  readonly mcpCapabilitySnapshots: readonly RuntimeArtifactMcpCapabilitySnapshot[];
  readonly assistantHooks: readonly RuntimeArtifactAssistantHookRef[];
  readonly policies?: RuntimeArtifactPolicySnapshot;
};

async function readJson<T>(path: string): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(path, 'utf-8')) as T;
  } catch {
    return undefined;
  }
}

async function readText(path: string | undefined): Promise<string | undefined> {
  if (!path) return undefined;
  try {
    return await readFile(path, 'utf-8');
  } catch {
    return undefined;
  }
}

function pathWithin(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function artifactPath(artifactRoot: string, path: string | undefined): string | undefined {
  if (!path) return undefined;
  const target = resolve(artifactRoot, path);
  return pathWithin(artifactRoot, target) ? target : undefined;
}

function normalizeSkills(skills: readonly RuntimeArtifactSkillRef[] | undefined): string[] {
  return [...new Set((skills ?? []).map(skill => skill.name).filter(Boolean))];
}

function normalizeMcps(mcps: readonly RuntimeArtifactMcpServerRef[] | undefined): string[] {
  return [...new Set((mcps ?? []).map(mcp => mcp.name).filter(Boolean))];
}

function normalizeAssistantHooks(
  hooks: readonly RuntimeArtifactAssistantHookRef[] | undefined,
): string[] {
  return [...new Set((hooks ?? []).map(hook => hook.name).filter(Boolean))];
}

function normalizeSkillRefs(skills: readonly RuntimeArtifactSkillRef[]): RuntimeArtifactSkillRef[] {
  return skills.map(skill => ({
    ...skill,
    loadMode: skill.loadMode ?? skill.selection?.loadMode,
  }));
}

function normalizeMcpRefs(
  mcps: readonly RuntimeArtifactMcpServerRef[],
  snapshots: readonly RuntimeArtifactMcpCapabilitySnapshot[],
): RuntimeArtifactMcpServerRef[] {
  return mcps.map(mcp => {
    const snapshot = snapshots.find(item => item.serverName === mcp.name);
    return snapshot
      ? {
          ...mcp,
          capabilitySnapshot: {
            tools: snapshot.tools,
            resources: snapshot.resources,
            prompts: snapshot.prompts,
            requiresConsent: snapshot.requiresConsent,
            descriptorHash: snapshot.descriptorHash,
            approvedDescriptorHash: snapshot.approvedDescriptorHash,
            source: snapshot.source,
            approvedSource: snapshot.approvedSource,
            version: snapshot.version,
            approvedVersion: snapshot.approvedVersion,
          },
        }
      : mcp;
  });
}

async function readAgentPolicies(
  projectRoot: string,
): Promise<RuntimeArtifactPolicySnapshot | undefined> {
  const context = await readJson<Record<string, unknown>>(
    resolve(projectRoot, 'policy', 'context.json'),
  );
  const tools = await readJson<Record<string, unknown>>(
    resolve(projectRoot, 'policy', 'tools.json'),
  );
  const handoff = await readJson<Record<string, unknown>>(
    resolve(projectRoot, 'policy', 'handoff.json'),
  );
  if (!context && !tools && !handoff) return undefined;
  return { context, tools, handoff };
}

async function readAgentEntry(
  artifactRoot: string,
  manifestAgent: NonNullable<ArtifactManifest['agents']>[number],
): Promise<RuntimeAgentCapabilityAssets | undefined> {
  const projectRoot = resolve(artifactRoot, manifestAgent.projectPath);
  if (!pathWithin(artifactRoot, projectRoot)) return undefined;
  const project = await readJson<ArtifactAgentProject>(resolve(projectRoot, 'agent.json'));
  if (!project?.id) return undefined;

  const skillManifest = await readJson<SkillManifest>(
    artifactPath(artifactRoot, project.skillManifestPath) ??
      resolve(projectRoot, 'skills', 'manifest.json'),
  );
  const mcpManifest = await readJson<McpManifest>(
    artifactPath(artifactRoot, project.mcpManifestPath) ??
      resolve(projectRoot, 'mcps', 'manifest.json'),
  );
  const assistantHookManifest = await readJson<AssistantHookManifest>(
    artifactPath(artifactRoot, project.assistantHookManifestPath) ??
      resolve(projectRoot, 'assistant-hooks', 'manifest.json'),
  );
  const instructions = await readText(artifactPath(artifactRoot, project.instructionsPath));
  const initScript = await readText(artifactPath(artifactRoot, project.initScriptPath));
  const skills = skillManifest?.skills ?? project.skills ?? [];
  const mcps = mcpManifest?.servers ?? mcpManifest?.mcps ?? project.mcps ?? [];
  const capabilitySnapshots = mcpManifest?.capabilitySnapshots ?? [];
  const assistantHooks =
    assistantHookManifest?.assistantHooks ??
    assistantHookManifest?.hooks ??
    project.assistantHooks ??
    [];
  const skillRefs = normalizeSkillRefs(skills);
  const mcpRefs = normalizeMcpRefs(mcps, capabilitySnapshots);
  const policies = await readAgentPolicies(projectRoot);

  return {
    entry: {
      agent: {
        id: project.id,
        name: project.name ?? manifestAgent.name,
        tier: project.tier ?? manifestAgent.tier ?? 'personal',
        scope: project.scope ?? manifestAgent.scope ?? [],
        instructions,
        skills: normalizeSkills(skillRefs),
        mcps: normalizeMcps(mcpRefs),
        assistantHooks: normalizeAssistantHooks(assistantHooks),
        skillRefs,
        mcpRefs,
        assistantHookRefs: [...assistantHooks],
        policies,
        initScript,
      },
      policy: {
        allowModelOverride: true,
        allowInstructionAppend: true,
        requiresApproval: false,
        preferredModel: project.preferredModel ?? '',
        preferredProvider: project.preferredProvider,
      },
    },
    skillPackages: skillRefs,
    mcpServers: mcpRefs,
    mcpCapabilitySnapshots: capabilitySnapshots,
    assistantHooks,
    policies,
  };
}

export function createFileRuntimeArtifactReader(
  config: {
    readonly collabRoot?: string;
  } = {},
): RuntimeArtifactReader {
  const collabRoot = config.collabRoot ?? process.env['COLLAB_ROOT'] ?? process.cwd();
  return {
    async read(input): Promise<RuntimeArtifactBundle | undefined> {
      const preferredScope = input.tierPreference ?? 'personal';
      const scopes =
        preferredScope === 'personal'
          ? (['personal', 'team'] as const)
          : (['team', 'personal'] as const);
      const profile = await readJson<AgentRuntimeUserProfile>(
        runtimeUserProfilePath(collabRoot, input.userId),
      );
      const candidates = scopes.map(scope =>
        scope === 'personal'
          ? {
              scope,
              artifactRoot: sourceWorkAreaArtifactRoot(collabRoot),
              manifestPath: resolve(sourceWorkAreaArtifactRoot(collabRoot), 'manifest.json'),
            }
          : {
              scope,
              artifactRoot: runtimeTeamArtifactRoot(collabRoot),
              manifestPath: resolve(
                runtimeTeamArtifactRoot(collabRoot),
                'agents',
                'team',
                'manifest.json',
              ),
            },
      );

      for (const candidate of candidates) {
        const manifest = await readJson<ArtifactManifest>(candidate.manifestPath);
        if (manifest?.kind !== 'collab-agent-artifact-manifest' || !manifest.agents?.length) {
          continue;
        }
        if (candidate.scope === 'personal' && manifest.sourceLayer !== 'project_profile') {
          continue;
        }
        const selectedAgents =
          candidate.scope === 'personal'
            ? selectPersonalAgents(manifest.agents, profile, input.userId)
            : manifest.agents;
        const agentArtifacts = (
          await Promise.all(
            selectedAgents.map(agent => readAgentEntry(candidate.artifactRoot, agent)),
          )
        ).filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
        if (agentArtifacts.length === 0) continue;

        const projectedArtifacts =
          candidate.scope === 'personal'
            ? agentArtifacts.map(artifact =>
                applyPersonalProjection(artifact, profile, input.userId),
              )
            : agentArtifacts;
        return {
          source: 'compiled-artifact',
          scope: manifest.scope ?? candidate.scope,
          generatedAt: manifest.generatedAt,
          entries: projectedArtifacts.map(artifact => artifact.entry),
          skillPackages: projectedArtifacts.flatMap(artifact => artifact.skillPackages),
          mcpServers: projectedArtifacts.flatMap(artifact => artifact.mcpServers),
          mcpCapabilitySnapshots: projectedArtifacts.flatMap(
            artifact => artifact.mcpCapabilitySnapshots,
          ),
          assistantHooks: projectedArtifacts.flatMap(artifact => artifact.assistantHooks),
          policies: projectedArtifacts.reduce<RuntimeArtifactPolicySnapshot | undefined>(
            (acc, artifact) => {
              if (!artifact.policies) return acc;
              return {
                context: acc?.context ?? artifact.policies.context,
                tools: acc?.tools ?? artifact.policies.tools,
                handoff: acc?.handoff ?? artifact.policies.handoff,
              };
            },
            undefined,
          ),
        };
      }
      return undefined;
    },
  };
}

function validProfile(
  profile: AgentRuntimeUserProfile | undefined,
  userId: string,
): profile is AgentRuntimeUserProfile {
  return profile?.kind === 'collab-agent-runtime-profile' && profile.userId === userId;
}

function selectPersonalAgents(
  agents: NonNullable<ArtifactManifest['agents']>,
  profile: AgentRuntimeUserProfile | undefined,
  userId: string,
): NonNullable<ArtifactManifest['agents']> {
  if (!validProfile(profile, userId)) return agents;
  const assigned = new Set(profile.assignedWorkAreaIds);
  return agents.filter(
    agent => assigned.has(agent.id) || agent.scope?.some(scope => assigned.has(scope)),
  );
}

function applyPersonalProjection(
  artifact: RuntimeAgentCapabilityAssets,
  profile: AgentRuntimeUserProfile | undefined,
  userId: string,
): RuntimeAgentCapabilityAssets {
  if (!validProfile(profile, userId)) return artifact;
  const override = profile.overrides.find(
    item =>
      item.agentRole === artifact.entry.agent.id ||
      artifact.entry.agent.scope.includes(item.agentRole),
  );
  if (!override) return artifact;
  const additionalInstructions = override.additionalInstructions?.trim();
  return {
    ...artifact,
    entry: {
      agent: {
        ...artifact.entry.agent,
        instructions: additionalInstructions
          ? [
              artifact.entry.agent.instructions,
              '## Narrower Personal Instruction',
              additionalInstructions,
            ]
              .filter(Boolean)
              .join('\n\n')
          : artifact.entry.agent.instructions,
      },
      policy: {
        ...artifact.entry.policy,
        preferredModel: override.preferredModel ?? artifact.entry.policy.preferredModel,
        preferredProvider: override.preferredProvider ?? artifact.entry.policy.preferredProvider,
      },
    },
  };
}
