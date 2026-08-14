import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { createToolSettingsSnapshot, type ToolSettingsSnapshot } from '@collab/app-tool-runtime';
import { GENERATED_TOOL_MANIFEST_BUNDLE } from '@collab/app-tool-runtime/generated';
import type { RuntimeContext } from '../context/runtime-context.js';
import { summarizeError, toolError, toolResult } from './tool-result.js';

type ToolManifest = {
  id: string;
  label: string;
  service: string;
  settings?: SettingsFormManifest;
  requiredInterfaces?: string[];
  optionalInterfaces?: string[];
};

type SurfaceManifest = {
  id: string;
  appId: string;
  label: string;
  service: string;
  settings?: SettingsFormManifest;
  providedInterfaces?: string[];
};

type SettingsFormManifest = {
  sections?: Array<{
    fields?: Array<{
      mapsTo?: string;
      defaultValue?: string | number | boolean | null;
    }>;
  }>;
};

type BindingManifest = {
  bindings: Array<{
    id: string;
    toolId: string;
    surfaceId: string;
    enabled: boolean;
    launchOverrides?: {
      toolBaseUrl?: string | null;
      surfaceUrl?: string | null;
    };
  }>;
};

const toolIdentitySchema = {
  workspaceRoot: z.string().optional(),
  toolId: z.string().default('design-editor'),
  surfaceId: z.string().optional().default('agent-runtime-observer'),
};

const launchSchema = z
  .object({
    toolBaseUrl: z.string().nullable().optional(),
    previewUrl: z.string().nullable().optional(),
    workspaceRoot: z.string().nullable().optional(),
    runId: z.string().nullable().optional(),
    diagnostics: z.boolean().nullable().optional(),
  })
  .partial();

const designEditorSchema = z
  .object({
    selectedNodeId: z.string().nullable().optional(),
    selectedTargetId: z.string().nullable().optional(),
    selectedSelector: z.string().nullable().optional(),
    viewportId: z.string().nullable().optional(),
    interactionMode: z.enum(['select', 'use-product']).nullable().optional(),
  })
  .partial();

export function registerDesignToolingTools(server: McpServer, ctx: RuntimeContext) {
  server.registerTool(
    'designTooling.list',
    {
      title: 'List design tools',
      description:
        'Lists package-owned tools and surfaces with workspace-local bindings and settings.',
      inputSchema: { workspaceRoot: z.string().optional() },
    },
    async input => {
      try {
        const store = await readArtifactStore(ctx, input.workspaceRoot);
        const bindings = await store.readBindings();
        const settings = await store.readAllSettings(bindings);
        return toolResult({
          ok: true,
          summary: `도구 ${store.tools.length}개와 surface ${store.surfaces.length}개를 조회했습니다.`,
          data: {
            artifactRoot: store.artifactRoot,
            tools: store.tools,
            surfaces: store.surfaces,
            bindings,
            settings,
          },
          nextActions: [
            'designTooling.install',
            'designTooling.configure',
            'designTooling.disable',
            'designTooling.remove',
          ],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designTooling.install',
    {
      title: 'Install design tool',
      description:
        'Installs a design tool for a surface by writing workspace-local binding and settings state.',
      inputSchema: toolIdentitySchema,
    },
    async input => {
      try {
        const store = await readArtifactStore(ctx, input.workspaceRoot);
        const { tool, surface } = store.resolve(input.toolId, input.surfaceId);
        const settings =
          (await store.readSettings(tool.id, surface.id)) ??
          createSnapshotWithDefaults(tool, surface);
        await store.saveBinding({
          id: bindingId(tool.id, surface.id),
          toolId: tool.id,
          surfaceId: surface.id,
          enabled: true,
          launchOverrides: {
            toolBaseUrl: settings.launch.toolBaseUrl,
            surfaceUrl: settings.launch.previewUrl,
          },
        });
        await store.saveSettings(settings);
        return toolResult({
          ok: true,
          summary: `${tool.label} 도구를 ${surface.label}에 설치했습니다.`,
          data: { bindingId: bindingId(tool.id, surface.id), settings },
          nextActions: ['designTooling.configure', 'designTooling.list'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designTooling.configure',
    {
      title: 'Configure design tool',
      description:
        'Updates the shared ToolSettingsSnapshot for a design tool and surface. Use this from chat prompts to set launch URLs and design-editor defaults.',
      inputSchema: {
        ...toolIdentitySchema,
        launch: launchSchema.optional(),
        designEditor: designEditorSchema.optional(),
      },
    },
    async input => {
      try {
        const store = await readArtifactStore(ctx, input.workspaceRoot);
        const { tool, surface } = store.resolve(input.toolId, input.surfaceId);
        const current =
          (await store.readSettings(tool.id, surface.id)) ??
          createSnapshotWithDefaults(tool, surface);
        const settings: ToolSettingsSnapshot = {
          ...current,
          updatedAt: new Date().toISOString(),
          launch: { ...current.launch, ...input.launch },
          designEditor: { ...current.designEditor, ...input.designEditor },
        };
        await store.saveSettings(settings);
        await store.saveBinding({
          id: bindingId(tool.id, surface.id),
          toolId: tool.id,
          surfaceId: surface.id,
          enabled: true,
          launchOverrides: {
            toolBaseUrl: settings.launch.toolBaseUrl,
            surfaceUrl: settings.launch.previewUrl,
          },
        });
        return toolResult({
          ok: true,
          summary: `${tool.label} 도구 설정을 ${surface.label}에 저장했습니다.`,
          data: { settings },
          nextActions: ['designTooling.list'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designTooling.disable',
    {
      title: 'Disable design tool',
      description: 'Disables a design tool binding while keeping its stored settings.',
      inputSchema: toolIdentitySchema,
    },
    async input => {
      try {
        const store = await readArtifactStore(ctx, input.workspaceRoot);
        const { tool, surface } = store.resolve(input.toolId, input.surfaceId);
        await store.setBindingEnabled(tool.id, surface.id, false);
        return toolResult({
          ok: true,
          summary: `${tool.label} 도구를 ${surface.label}에서 비활성화했습니다.`,
          data: { toolId: tool.id, surfaceId: surface.id },
          nextActions: ['designTooling.install', 'designTooling.remove'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'designTooling.remove',
    {
      title: 'Remove design tool',
      description: 'Removes a design tool binding and deletes its stored settings.',
      inputSchema: toolIdentitySchema,
    },
    async input => {
      try {
        const store = await readArtifactStore(ctx, input.workspaceRoot);
        const { tool, surface } = store.resolve(input.toolId, input.surfaceId);
        await store.remove(tool.id, surface.id);
        return toolResult({
          ok: true,
          summary: `${tool.label} 도구를 ${surface.label}에서 제거했습니다.`,
          data: { toolId: tool.id, surfaceId: surface.id },
          nextActions: ['designTooling.install', 'designTooling.list'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );
}

async function readArtifactStore(ctx: RuntimeContext, requestedRoot?: string) {
  const workspaceRoot = requestedRoot ?? ctx.env.workspaceRoots[0] ?? process.cwd();
  const stateRoot = path.join(workspaceRoot, '.collab/memory/tool-runtime');
  const tools = GENERATED_TOOL_MANIFEST_BUNDLE.tools as ToolManifest[];
  const surfaces = GENERATED_TOOL_MANIFEST_BUNDLE.surfaces as SurfaceManifest[];
  const bindingsPath = path.join(stateRoot, 'bindings.json');
  const settingsDir = path.join(stateRoot, 'settings');

  return {
    artifactRoot: stateRoot,
    tools,
    surfaces,
    resolve(toolId: string, surfaceId?: string) {
      const tool = tools.find(candidate => candidate.id === toolId);
      if (!tool) throw new Error(`Unknown toolId: ${toolId}`);
      const surface = surfaces.find(candidate => candidate.id === surfaceId);
      if (!surface) throw new Error(`Unknown surfaceId: ${surfaceId}`);
      return { tool, surface };
    },
    async readBindings() {
      return readJson<BindingManifest>(bindingsPath).catch(() => ({ bindings: [] }));
    },
    async saveBinding(binding: BindingManifest['bindings'][number]) {
      const current = await this.readBindings();
      await mkdir(path.dirname(bindingsPath), { recursive: true });
      await writeFile(
        bindingsPath,
        JSON.stringify(
          {
            bindings: [...current.bindings.filter(item => item.id !== binding.id), binding],
          },
          null,
          2,
        ),
        'utf8',
      );
    },
    async setBindingEnabled(toolId: string, surfaceId: string, enabled: boolean) {
      const current = await this.readBindings();
      const next = current.bindings.map(binding =>
        binding.toolId === toolId && binding.surfaceId === surfaceId
          ? { ...binding, enabled }
          : binding,
      );
      await mkdir(path.dirname(bindingsPath), { recursive: true });
      await writeFile(bindingsPath, JSON.stringify({ bindings: next }, null, 2), 'utf8');
    },
    async remove(toolId: string, surfaceId: string) {
      const current = await this.readBindings();
      await mkdir(path.dirname(bindingsPath), { recursive: true });
      await writeFile(
        bindingsPath,
        JSON.stringify(
          {
            bindings: current.bindings.filter(
              binding => binding.toolId !== toolId || binding.surfaceId !== surfaceId,
            ),
          },
          null,
          2,
        ),
        'utf8',
      );
      await unlink(settingsPath(settingsDir, toolId, surfaceId)).catch(() => undefined);
    },
    async readSettings(toolId: string, surfaceId: string) {
      return readJson<ToolSettingsSnapshot>(settingsPath(settingsDir, toolId, surfaceId)).catch(
        () => null,
      );
    },
    async readAllSettings(bindings: BindingManifest) {
      return Promise.all(
        bindings.bindings.map(async binding => ({
          bindingId: binding.id,
          settings: await this.readSettings(binding.toolId, binding.surfaceId),
        })),
      );
    },
    async saveSettings(settings: ToolSettingsSnapshot) {
      if (!settings.surfaceId) throw new Error('surfaceId is required to save tool settings.');
      await mkdir(settingsDir, { recursive: true });
      await writeFile(
        settingsPath(settingsDir, settings.toolId, settings.surfaceId),
        JSON.stringify(settings, null, 2),
        'utf8',
      );
    },
  };
}

function createSnapshotWithDefaults(
  tool: ToolManifest,
  surface: SurfaceManifest,
): ToolSettingsSnapshot {
  let snapshot = createToolSettingsSnapshot({
    toolId: tool.id,
    surfaceId: surface.id,
    appId: surface.appId,
  });
  for (const field of [...settingsFields(tool.settings), ...settingsFields(surface.settings)]) {
    if (field.defaultValue === undefined || !field.mapsTo) continue;
    snapshot = applyDefault(snapshot, field.mapsTo, field.defaultValue);
  }
  return snapshot;
}

function settingsFields(settings: SettingsFormManifest | undefined) {
  return settings?.sections?.flatMap(section => section.fields ?? []) ?? [];
}

function applyDefault(
  snapshot: ToolSettingsSnapshot,
  mapsTo: string,
  value: string | number | boolean | null,
) {
  const next: ToolSettingsSnapshot = {
    ...snapshot,
    launch: { ...snapshot.launch },
    designEditor: { ...snapshot.designEditor },
  };
  if (mapsTo === 'launch.toolBaseUrl')
    next.launch.toolBaseUrl = value == null ? null : String(value);
  if (mapsTo === 'launch.previewUrl') next.launch.previewUrl = value == null ? null : String(value);
  if (mapsTo === 'launch.workspaceRoot')
    next.launch.workspaceRoot = value == null ? null : String(value);
  if (mapsTo === 'launch.runId') next.launch.runId = value == null ? null : String(value);
  if (mapsTo === 'launch.diagnostics') next.launch.diagnostics = Boolean(value);
  const designEditor = next.designEditor ?? {};
  next.designEditor = designEditor;
  if (mapsTo === 'designEditor.viewportId')
    designEditor.viewportId = value == null ? null : String(value);
  if (mapsTo === 'designEditor.interactionMode') {
    designEditor.interactionMode = value === 'use-product' ? 'use-product' : 'select';
  }
  return next;
}

async function readJson<T>(filePath: string): Promise<T> {
  return JSON.parse(await readFile(filePath, 'utf8')) as T;
}

function bindingId(toolId: string, surfaceId: string) {
  return `${toolId}--${surfaceId}`;
}

function settingsPath(settingsDir: string, toolId: string, surfaceId: string) {
  return path.join(settingsDir, `${bindingId(toolId, surfaceId)}.json`);
}
