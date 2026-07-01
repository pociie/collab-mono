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
import type {
  RuntimeArtifactReader,
} from '../../../application/ports/outbound/runtime/runtime-artifact-reader.js';

const COLLAB_ROOT = process.env['COLLAB_ROOT'] ?? process.cwd();

type ArtifactManifest = {
  kind?: string;
  scope?: 'personal' | 'team';
  generatedAt?: string;
  agents?: Array<{
    id: string;
    name?: string;
    tier?: 'personal' | 'team';
    scope?: string[];
    projectPath: string;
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

function normalizeAssistantHooks(hooks: readonly RuntimeArtifactAssistantHookRef[] | undefined): string[] {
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
    return snapshot ? {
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
    } : mcp;
  });
}

async function readAgentPolicies(projectRoot: string): Promise<RuntimeArtifactPolicySnapshot | undefined> {
  const context = await readJson<Record<string, unknown>>(resolve(projectRoot, 'policy', 'context.json'));
  const tools = await readJson<Record<string, unknown>>(resolve(projectRoot, 'policy', 'tools.json'));
  const handoff = await readJson<Record<string, unknown>>(resolve(projectRoot, 'policy', 'handoff.json'));
  if (!context && !tools && !handoff) return undefined;
  return { context, tools, handoff };
}

async function readAgentEntry(
  artifactRoot: string,
  manifestAgent: NonNullable<ArtifactManifest['agents']>[number],
): Promise<{
  readonly entry: CollabAgentEntry;
  readonly skillPackages: readonly RuntimeArtifactSkillRef[];
  readonly mcpServers: readonly RuntimeArtifactMcpServerRef[];
  readonly mcpCapabilitySnapshots: readonly RuntimeArtifactMcpCapabilitySnapshot[];
  readonly assistantHooks: readonly RuntimeArtifactAssistantHookRef[];
  readonly policies?: RuntimeArtifactPolicySnapshot;
} | undefined> {
  const projectRoot = resolve(artifactRoot, manifestAgent.projectPath);
  if (!pathWithin(artifactRoot, projectRoot)) return undefined;
  const project = await readJson<ArtifactAgentProject>(resolve(projectRoot, 'agent.json'));
  if (!project?.id) return undefined;

  const skillManifest = await readJson<SkillManifest>(
    artifactPath(artifactRoot, project.skillManifestPath) ?? resolve(projectRoot, 'skills', 'manifest.json'),
  );
  const mcpManifest = await readJson<McpManifest>(
    artifactPath(artifactRoot, project.mcpManifestPath) ?? resolve(projectRoot, 'mcps', 'manifest.json'),
  );
  const assistantHookManifest = await readJson<AssistantHookManifest>(
    artifactPath(artifactRoot, project.assistantHookManifestPath) ?? resolve(projectRoot, 'assistant-hooks', 'manifest.json'),
  );
  const instructions = await readText(artifactPath(artifactRoot, project.instructionsPath));
  const initScript = await readText(artifactPath(artifactRoot, project.initScriptPath));
  const skills = skillManifest?.skills ?? project.skills ?? [];
  const mcps = mcpManifest?.servers ?? mcpManifest?.mcps ?? project.mcps ?? [];
  const capabilitySnapshots = mcpManifest?.capabilitySnapshots ?? [];
  const assistantHooks = assistantHookManifest?.assistantHooks ?? assistantHookManifest?.hooks ?? project.assistantHooks ?? [];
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

export function createFileRuntimeArtifactReader(): RuntimeArtifactReader {
  return {
    async read(input): Promise<RuntimeArtifactBundle | undefined> {
      const artifactRoot = resolve(COLLAB_ROOT, '.collab.artifact');
      const preferredScope = input.tierPreference ?? 'personal';
      const scopes = preferredScope === 'personal' ? ['personal', 'team'] as const : ['team', 'personal'] as const;
      const manifestEntries = await Promise.all(scopes.map(async scope => ({
        scope,
        manifest: await readJson<ArtifactManifest>(resolve(artifactRoot, 'agents', scope, 'manifest.json')),
      })));
      const selected = manifestEntries.find(entry => (
        entry.manifest?.kind === 'collab-agent-artifact-manifest' &&
        entry.manifest.agents?.length
      ));
      if (!selected?.manifest?.agents?.length) return undefined;
      const { manifest } = selected;
      const agents = manifest.agents ?? [];

      const agentArtifacts = (await Promise.all(
        agents.map(agent => readAgentEntry(artifactRoot, agent)),
      )).filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
      const entries = agentArtifacts.map(artifact => artifact.entry);

      if (entries.length === 0) return undefined;
      return {
        source: 'compiled-artifact',
        scope: manifest.scope ?? selected.scope,
        generatedAt: manifest.generatedAt,
        entries,
        skillPackages: agentArtifacts.flatMap(artifact => artifact.skillPackages),
        mcpServers: agentArtifacts.flatMap(artifact => artifact.mcpServers),
        mcpCapabilitySnapshots: agentArtifacts.flatMap(artifact => artifact.mcpCapabilitySnapshots),
        assistantHooks: agentArtifacts.flatMap(artifact => artifact.assistantHooks),
        policies: agentArtifacts.reduce<RuntimeArtifactPolicySnapshot | undefined>((acc, artifact) => {
          if (!artifact.policies) return acc;
          return {
            context: acc?.context ?? artifact.policies.context,
            tools: acc?.tools ?? artifact.policies.tools,
            handoff: acc?.handoff ?? artifact.policies.handoff,
          };
        }, undefined),
      };
    },
  };
}
