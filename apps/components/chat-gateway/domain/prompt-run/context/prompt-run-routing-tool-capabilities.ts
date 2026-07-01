import type {
  PromptRunRoutingArtifactBundle,
  PromptRunRoutingTeamSettings,
  PromptRunToolCapabilityDescriptor,
} from './prompt-run-routing-context-types.js';

export function toolCapabilitiesFor(
  teamSettings: PromptRunRoutingTeamSettings,
  artifactBundle: PromptRunRoutingArtifactBundle | undefined,
): readonly PromptRunToolCapabilityDescriptor[] {
  const toolIds = new Set<string>();
  for (const auth of teamSettings.modelAuth) {
    toolIds.add(`model.${auth.providerId}`);
    if (auth.toolPolicy?.webSearch === 'allowed') toolIds.add('web.search');
    if (auth.toolPolicy?.workspaceEdit === 'allowed') toolIds.add('workspace.edit');
    if (auth.toolPolicy?.workspaceEdit === 'proposalOnly') toolIds.add('workspace.edit.proposal');
    if (auth.toolPolicy?.shellCommand && auth.toolPolicy.shellCommand !== 'disabled') toolIds.add('local.shell');
  }
  for (const mcp of artifactBundle?.mcpServers ?? []) {
    for (const tool of mcp.capabilitySnapshot?.tools ?? []) toolIds.add(`mcp.${mcp.name}.${tool}`);
  }
  return [...toolIds].sort().map(id => ({
    id,
    status: id.includes('workspace.edit') ? 'requires_approval' : 'available',
    source: id.startsWith('mcp.') ? 'runtime_artifact' : 'team_settings',
  }));
}
