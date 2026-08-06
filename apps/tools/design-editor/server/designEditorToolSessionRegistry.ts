import { createHash, randomBytes } from 'node:crypto';
import type {
  DesignEditorImageLaunchPolicy,
  DesignEditorTextLaunchPolicy,
} from '@collab/app-tool-runtime';
import {
  createPersistentSafeDesignEditorToolCaller,
  type SafeDesignEditorToolCaller,
} from './mcpBridgeServer';
import { createDesignEditorImageLaunchEnvironment } from './designEditorImageLaunchEnvironment';

export type RedeemedDesignEditorToolLaunchLease = {
  userId: string;
  origin: string;
  toolId: 'design-editor';
  surfaceId?: string;
  tenant: {
    teamId: string;
    projectId: string;
  };
  scope: {
    appId: string;
    runId?: string;
  };
  settingsRevision: string;
  textExecution?: DesignEditorTextLaunchPolicy;
  imagePolicy?: DesignEditorImageLaunchPolicy;
  credential?: {
    connectionRef: string;
    providerId: 'openai';
    secret: string;
    revision: string;
  };
  expiresAt: string;
  sessionExpiresAt: string;
};

type SessionRecord = {
  id: string;
  binding: string;
  userId: string;
  origin: string;
  surfaceId?: string;
  teamId: string;
  projectId: string;
  appId: string;
  runId?: string;
  settingsRevision: string;
  textExecution?: DesignEditorTextLaunchPolicy;
  configHash: string;
  credentialRevision?: string;
  expiresAt: string;
  abortController: AbortController;
  expiryTimer: ReturnType<typeof setTimeout>;
  caller: SafeDesignEditorToolCaller;
  activeCalls: Set<Promise<unknown>>;
  revoking: boolean;
};

export type AuthenticatedDesignEditorToolSession = Readonly<{
  sessionId: string;
  binding: string;
  userId: string;
  origin: string;
  surfaceId?: string;
  teamId: string;
  projectId: string;
  scope: {
    appId: string;
    runId?: string;
    workspaceRoot: string;
  };
  settingsRevision: string;
  textExecution?: DesignEditorTextLaunchPolicy;
  expiresAt: string;
  signal: AbortSignal;
}>;

export class InvalidDesignEditorToolSessionError extends Error {
  constructor() {
    super('Design Editor tool session is missing or expired.');
    this.name = 'InvalidDesignEditorToolSessionError';
  }
}

export class InvalidDesignEditorToolScopeError extends Error {
  constructor(message = 'Design Editor tool session scope does not allow this request.') {
    super(message);
    this.name = 'InvalidDesignEditorToolScopeError';
  }
}

const SAFE_SCOPE_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;

export class DesignEditorToolSessionRegistry {
  private readonly sessions = new Map<string, SessionRecord>();

  constructor(private readonly repoRoot: string) {}

  register(lease: RedeemedDesignEditorToolLaunchLease): {
    sessionId: string;
    binding: string;
    expiresAt: string;
    configHash: string;
  } {
    this.pruneExpired();
    if (lease.toolId !== 'design-editor' || Date.parse(lease.expiresAt) <= Date.now()) {
      throw new Error('Design Editor provisioning lease is expired or invalid.');
    }
    if (Date.parse(lease.sessionExpiresAt) <= Date.now()) {
      throw new Error('Design Editor tool session is already expired.');
    }
    if (
      !SAFE_SCOPE_ID.test(lease.scope.appId) ||
      (lease.scope.runId !== undefined && !SAFE_SCOPE_ID.test(lease.scope.runId)) ||
      !SAFE_SCOPE_ID.test(lease.tenant.teamId) ||
      !SAFE_SCOPE_ID.test(lease.tenant.projectId)
    ) {
      throw new Error('Design Editor tool session scope is invalid.');
    }
    if (Boolean(lease.imagePolicy) !== Boolean(lease.credential)) {
      throw new Error('Design Editor image policy and credential must be provisioned together.');
    }
    const launch =
      lease.imagePolicy && lease.credential
        ? createDesignEditorImageLaunchEnvironment({
            policy: lease.imagePolicy,
            credential: {
              providerId: lease.credential.providerId,
              secret: lease.credential.secret,
            },
          })
        : undefined;
    const launchEnvironment = {
      ...(launch?.environment ?? {}),
      ...(lease.textExecution
        ? {
            COLLAB_DESIGN_EDITOR_AI_PROVIDER: lease.textExecution.providerId,
            COLLAB_DESIGN_EDITOR_AI_MODEL: lease.textExecution.modelId,
          }
        : {}),
    };
    const configHash = sessionConfigHash(lease, launch?.diagnostics.configHash);
    const sessionId = randomBytes(32).toString('base64url');
    const binding = randomBytes(18).toString('base64url');
    const abortController = new AbortController();
    const expiryDelay = Math.max(1, Date.parse(lease.sessionExpiresAt) - Date.now());
    const expiryTimer = setTimeout(() => {
      void this.revoke(sessionId);
    }, expiryDelay);
    expiryTimer.unref?.();
    this.sessions.set(sessionId, {
      id: sessionId,
      binding,
      userId: lease.userId,
      origin: lease.origin,
      ...(lease.surfaceId ? { surfaceId: lease.surfaceId } : {}),
      teamId: lease.tenant.teamId,
      projectId: lease.tenant.projectId,
      appId: lease.scope.appId,
      ...(lease.scope.runId ? { runId: lease.scope.runId } : {}),
      settingsRevision: lease.settingsRevision,
      ...(lease.textExecution ? { textExecution: lease.textExecution } : {}),
      configHash,
      ...(lease.credential?.revision ? { credentialRevision: lease.credential.revision } : {}),
      expiresAt: lease.sessionExpiresAt,
      abortController,
      expiryTimer,
      caller: createPersistentSafeDesignEditorToolCaller(this.repoRoot, {
        launchEnvironment,
        sessionIdentity: {
          userId: lease.userId,
          teamId: lease.tenant.teamId,
          projectId: lease.tenant.projectId,
        },
      }),
      activeCalls: new Set(),
      revoking: false,
    });
    return {
      sessionId,
      binding,
      expiresAt: lease.sessionExpiresAt,
      configHash,
    };
  }

  async call(sessionId: string, tool: string, toolArguments: Record<string, unknown>) {
    this.pruneExpired();
    const session = this.sessions.get(sessionId);
    if (!session) throw new InvalidDesignEditorToolSessionError();
    if (session.revoking && tool !== 'designEditor.finalizeDesignConversationTurn') {
      throw new InvalidDesignEditorToolSessionError();
    }
    const scopedArguments = this.scopedToolArguments(sessionId, tool, toolArguments);
    const pending = session.caller(tool, scopedArguments);
    session.activeCalls.add(pending);
    try {
      return await pending;
    } finally {
      session.activeCalls.delete(pending);
    }
  }

  resolveScope(
    sessionId: string,
    requested: { appId?: string; runId?: string } = {},
    options: { allowRunBinding?: boolean } = {},
  ): { appId: string; runId?: string; workspaceRoot: string } {
    this.pruneExpired();
    const session = this.sessions.get(sessionId);
    if (!session) throw new InvalidDesignEditorToolSessionError();
    const requestedAppId = requested.appId?.trim();
    const requestedRunId = requested.runId?.trim();
    if (requestedAppId && requestedAppId !== session.appId) {
      throw new InvalidDesignEditorToolScopeError('Design Editor app scope mismatch.');
    }
    if (requestedRunId && !SAFE_SCOPE_ID.test(requestedRunId)) {
      throw new InvalidDesignEditorToolScopeError('Design Editor run scope is invalid.');
    }
    if (session.runId && requestedRunId && requestedRunId !== session.runId) {
      throw new InvalidDesignEditorToolScopeError('Design Editor run scope mismatch.');
    }
    if (!session.runId && requestedRunId) {
      if (!options.allowRunBinding) {
        throw new InvalidDesignEditorToolScopeError(
          'Design Editor run scope has not been bound by this session.',
        );
      }
      session.runId = requestedRunId;
    }
    return {
      appId: session.appId,
      ...(session.runId ? { runId: session.runId } : {}),
      workspaceRoot: this.repoRoot,
    };
  }

  diagnostics(sessionId: string) {
    this.pruneExpired();
    const session = this.sessions.get(sessionId);
    if (!session) return undefined;
    return {
      settingsRevision: session.settingsRevision,
      configHash: session.configHash,
      expiresAt: session.expiresAt,
    };
  }

  context(sessionId: string): AuthenticatedDesignEditorToolSession {
    this.pruneExpired();
    const session = this.sessions.get(sessionId);
    if (!session) throw new InvalidDesignEditorToolSessionError();
    return {
      sessionId: session.id,
      binding: session.binding,
      userId: session.userId,
      origin: session.origin,
      ...(session.surfaceId ? { surfaceId: session.surfaceId } : {}),
      teamId: session.teamId,
      projectId: session.projectId,
      scope: {
        appId: session.appId,
        ...(session.runId ? { runId: session.runId } : {}),
        workspaceRoot: this.repoRoot,
      },
      settingsRevision: session.settingsRevision,
      ...(session.textExecution ? { textExecution: session.textExecution } : {}),
      expiresAt: session.expiresAt,
      signal: session.abortController.signal,
    };
  }

  async revoke(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    session.revoking = true;
    clearTimeout(session.expiryTimer);
    session.abortController.abort('Design Editor tool session was revoked.');
    await settleActiveCalls(session.activeCalls);
    this.sessions.delete(sessionId);
    await session.caller.dispose();
  }

  async revokeCredential(credentialRevision: string): Promise<number> {
    const matching = [...this.sessions.values()].filter(
      session => session.credentialRevision === credentialRevision,
    );
    await Promise.all(matching.map(session => this.revoke(session.id)));
    return matching.length;
  }

  async dispose(): Promise<void> {
    const sessions = [...this.sessions.values()];
    for (const session of sessions) {
      session.revoking = true;
      clearTimeout(session.expiryTimer);
      session.abortController.abort('Design Editor tool session registry was disposed.');
    }
    await Promise.all(
      sessions.map(async session => {
        await settleActiveCalls(session.activeCalls);
        await session.caller.dispose();
      }),
    );
    this.sessions.clear();
  }

  private pruneExpired() {
    const now = Date.now();
    for (const [sessionId, session] of this.sessions) {
      if (Date.parse(session.expiresAt) <= now) void this.revoke(sessionId);
    }
  }

  private scopedToolArguments(
    sessionId: string,
    tool: string,
    toolArguments: Record<string, unknown>,
  ): Record<string, unknown> {
    if (tool === 'designEditor.discoverApps') {
      return {
        ...toolArguments,
        workspaceRoot: this.repoRoot,
      };
    }
    const scope = this.resolveScope(
      sessionId,
      {
        appId: typeof toolArguments.appId === 'string' ? toolArguments.appId : undefined,
        runId: typeof toolArguments.runId === 'string' ? toolArguments.runId : undefined,
      },
      { allowRunBinding: true },
    );
    return {
      ...toolArguments,
      appId: scope.appId,
      ...(scope.runId ? { runId: scope.runId } : {}),
      workspaceRoot: scope.workspaceRoot,
    };
  }
}

async function settleActiveCalls(activeCalls: Set<Promise<unknown>>): Promise<void> {
  if (activeCalls.size === 0) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.allSettled([...activeCalls]),
    new Promise<void>(resolve => {
      timer = setTimeout(resolve, 2_500);
      timer.unref?.();
    }),
  ]);
  if (timer) clearTimeout(timer);
}

function sessionConfigHash(
  lease: RedeemedDesignEditorToolLaunchLease,
  imageConfigHash: string | undefined,
): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        schemaVersion: 'design-editor/tool-session-config/v1',
        userId: lease.userId,
        toolId: lease.toolId,
        surfaceId: lease.surfaceId,
        settingsRevision: lease.settingsRevision,
        scope: lease.scope,
        tenant: lease.tenant,
        textExecution: lease.textExecution,
        imageConfigHash,
        credentialRevision: lease.credential?.revision,
      }),
    )
    .digest('hex');
}
