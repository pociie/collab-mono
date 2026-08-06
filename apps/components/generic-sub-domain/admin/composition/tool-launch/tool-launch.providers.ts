import type { Provider } from '@nestjs/common';
import { DesignEditorToolLaunch } from '../../application/use-cases/tool-launch/design-editor-tool-launch.js';
import { InMemoryToolLaunchLeaseRepository } from '../../adapters/outbound/tool-launch/in-memory-tool-launch-lease.repository.js';
import { PersonalSettingsModelCredentialResolver } from '../../adapters/outbound/tool-launch/personal-settings-model-credential.resolver.js';
import { DesignEditorSessionRevoker } from '../../adapters/outbound/tool-launch/design-editor-session-revoker.js';
import { PersonalSettingsModelConnectionCatalogResolver } from '../../adapters/outbound/tool-launch/personal-settings-model-connection-catalog.resolver.js';

export const DESIGN_EDITOR_TOOL_LAUNCH = Symbol('DESIGN_EDITOR_TOOL_LAUNCH');

function designEditorToolUrl() {
  return process.env.COLLAB_DESIGN_EDITOR_URL?.trim() || 'http://127.0.0.1:5180';
}

function allowedWebOrigins(): string[] {
  const configured = process.env.COLLAB_WEB_URL?.trim();
  return [
    ...new Set([configured || 'http://localhost:5173', configured || 'http://127.0.0.1:5173']),
  ];
}

export const TOOL_LAUNCH_PROVIDERS: Provider[] = [
  InMemoryToolLaunchLeaseRepository,
  PersonalSettingsModelCredentialResolver,
  PersonalSettingsModelConnectionCatalogResolver,
  DesignEditorSessionRevoker,
  {
    provide: DESIGN_EDITOR_TOOL_LAUNCH,
    inject: [
      PersonalSettingsModelCredentialResolver,
      PersonalSettingsModelConnectionCatalogResolver,
      InMemoryToolLaunchLeaseRepository,
    ],
    useFactory: (
      credentials: PersonalSettingsModelCredentialResolver,
      modelConnections: PersonalSettingsModelConnectionCatalogResolver,
      leases: InMemoryToolLaunchLeaseRepository,
    ) => {
      const toolUrl = designEditorToolUrl();
      return new DesignEditorToolLaunch(credentials, modelConnections, leases, {
        toolUrl,
        provisionEndpoint: `${toolUrl}/api/tool-session/provision`,
        allowedWebOrigins: allowedWebOrigins(),
        ttlMs: 60_000,
        sessionTtlMs: 4 * 60 * 60 * 1_000,
      });
    },
  },
];
