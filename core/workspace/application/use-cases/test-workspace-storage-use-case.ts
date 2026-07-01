import type {
  TestWorkspaceStorage,
  TestWorkspaceStorageInput,
  WorkspaceStorageTestDiagnostic,
  WorkspaceStorageTestResult,
} from '../ports/inbound/workspace-storage.js';

export interface WorkspaceStorageTestSnapshot {
  readonly documentCount: number;
}

export interface WorkspaceObsidianStorageTestAdapter {
  ping(): Promise<{
    authenticated: boolean;
    versions?: { obsidian?: string };
    manifest?: { version?: string };
  }>;
  needsInitialization(): Promise<boolean>;
  initializeVaultStructure(areaIds: string[]): Promise<void>;
  listKindFolders(): Promise<string[]>;
  loadSnapshot(): Promise<WorkspaceStorageTestSnapshot>;
}

export interface WorkspaceNotionStorageTestAdapter {
  findOrCreateDatabase(): Promise<{ id: string; isNew: boolean }>;
  ensureSchema(workAreaOptions?: string[]): Promise<{
    missingPropertyNames: string[];
  }>;
  loadSnapshot(): Promise<WorkspaceStorageTestSnapshot>;
}

export interface TestWorkspaceStorageDependencies {
  createObsidianAdapter(input: TestWorkspaceStorageInput): WorkspaceObsidianStorageTestAdapter;
  createNotionAdapter(input: TestWorkspaceStorageInput & {
    notionDocumentsDbId?: string;
  }): WorkspaceNotionStorageTestAdapter;
  readConfiguredNotionDocumentsDbId(): string;
  persistDiscoveredNotionDocumentsDbId(id: string): Promise<void>;
}

export function createTestWorkspaceStorageUseCase(
  dependencies: TestWorkspaceStorageDependencies,
): TestWorkspaceStorage {
  return {
    async conduct(input): Promise<WorkspaceStorageTestResult> {
      try {
        if (input.adapter === 'obsidian') {
          return testObsidianStorage(input, dependencies);
        }
        return testNotionStorage(input, dependencies);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          ok: false,
          adapter: input.adapter,
          diagnostics: [{
            code: 'workspace.storage_test_failed',
            severity: 'error',
            message,
            target: 'workspace',
          }],
        };
      }
    },
  };
}

async function testObsidianStorage(
  input: TestWorkspaceStorageInput,
  dependencies: TestWorkspaceStorageDependencies,
): Promise<WorkspaceStorageTestResult> {
  const areaIds = input.areaIds ?? [];
  const obsidian = dependencies.createObsidianAdapter(input);
  const diagnostics: WorkspaceStorageTestDiagnostic[] = [];
  const discovered: Record<string, string> = {};

  const pingResult = await obsidian.ping();
  if (!pingResult.authenticated) {
    throw new Error('Obsidian API 인증에 실패했습니다. API Key를 확인하세요.');
  }
  const obsidianVersion = pingResult.versions?.obsidian ?? pingResult.manifest?.version;
  if (obsidianVersion) discovered['obsidianVersion'] = obsidianVersion;

  const needsInit = await obsidian.needsInitialization();
  if (needsInit && areaIds.length > 0) {
    await obsidian.initializeVaultStructure(areaIds);
  } else if (needsInit) {
    diagnostics.push({
      code: 'workspace.obsidian_needs_initialization',
      severity: 'warning',
      message: 'Obsidian Vault 초기 구조가 아직 준비되지 않았습니다.',
      target: 'workspace',
    });
  }

  const kindFolders = await obsidian.listKindFolders();
  if (kindFolders.length > 0) {
    discovered['obsidianKindFolders'] = kindFolders.join(',');
  }

  const snapshot = await obsidian.loadSnapshot();
  return {
    ok: true,
    adapter: 'obsidian',
    itemCount: snapshot.documentCount,
    discovered: Object.keys(discovered).length > 0 ? discovered : undefined,
    diagnostics,
  };
}

async function testNotionStorage(
  input: TestWorkspaceStorageInput,
  dependencies: TestWorkspaceStorageDependencies,
): Promise<WorkspaceStorageTestResult> {
  const configuredDbId = dependencies.readConfiguredNotionDocumentsDbId();
  const dbId = input.notionDocumentsDbId ?? configuredDbId;
  const areaIds = input.areaIds ?? [];
  const notionAdapter = dependencies.createNotionAdapter({
    ...input,
    notionDocumentsDbId: dbId,
  });

  const { id: resolvedDbId, isNew } = await notionAdapter.findOrCreateDatabase();
  const diagnostics: WorkspaceStorageTestDiagnostic[] = [];
  const discovered: Record<string, string> = {};
  if (resolvedDbId !== dbId) discovered['documentsDbId'] = resolvedDbId;
  if (isNew) {
    diagnostics.push({
      code: 'workspace.notion_documents_db_created',
      severity: 'info',
      message: '새 Collab Documents 데이터베이스를 생성했습니다.',
      target: 'workspace',
    });
  }

  if (resolvedDbId && !configuredDbId) {
    await dependencies.persistDiscoveredNotionDocumentsDbId(resolvedDbId);
  }

  const schema = await notionAdapter.ensureSchema(areaIds);
  for (const property of schema.missingPropertyNames) {
    diagnostics.push({
      code: 'workspace.notion_schema_missing_property',
      severity: 'warning',
      message: `Notion 문서 DB에 ${property} 필드가 없습니다.`,
      target: property,
    });
  }

  const snapshot = await notionAdapter.loadSnapshot();
  return {
    ok: true,
    adapter: 'notion',
    itemCount: snapshot.documentCount,
    discovered: Object.keys(discovered).length > 0 ? discovered : undefined,
    diagnostics,
  };
}
