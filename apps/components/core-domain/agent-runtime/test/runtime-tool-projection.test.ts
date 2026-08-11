import { describe, expect, it } from 'vitest';
import {
  RuntimeProjectedStatus,
  RuntimeToolProjectionAssemblyMaterialSource,
  type RuntimeToolProjectionAssembly,
  type RuntimeToolProjectionEnvironmentInputAssembly,
  RuntimeToolProjectionProjector,
  RuntimeToolProjectionManifest,
  projectRuntimeTools,
  runtimeMcpProjectionFor,
  runtimeToolProjectionInstructions,
} from '../application/runtime-tool-projection.js';
import {
  createContextAssemblyPlan,
} from '../composition/context-assembly.js';
import {
  RuntimeCapabilityProjectionMaterial,
  RuntimeMcpProjectionCatalog,
  RuntimeToolProjectionEnvironmentMaterial,
} from '../domain/tooling/index.js';

describe('runtime tool projection', () => {
  it('expresses projected status as a value object', () => {
    expect(RuntimeProjectedStatus.fromDecision('loaded').isEnabled()).toBe(true);
    expect(RuntimeProjectedStatus.fromDecision('requires_approval').requiresApproval()).toBe(true);
    expect(RuntimeProjectedStatus.fromDecision('blocked_by_policy').isBlocked()).toBe(true);
  });

  it('projects agent skills and approved MCP tools for SDK and CLI surfaces', () => {
    const plan = createContextAssemblyPlan({
      id: 'assembly-1',
      requestRefId: 'request-1',
      route: 'model_response',
      content: '작업을 진행해줘',
      workspacePath: '/workspace/project',
      workAreaIds: ['frontend'],
      boundFlowIds: ['flow-main'],
      primaryFlowId: 'flow-main',
      toolPolicy: {
        webSearch: 'allowed',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'allowed',
      },
      agentSource: 'compiled-artifact',
      agent: {
        id: 'agent-frontend',
        name: 'Frontend Agent',
        tier: 'personal',
        scope: ['frontend'],
        skillRefs: [{
          name: 'design-review',
          descriptorPath: 'artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md',
          loadMode: 'descriptor',
        }],
        mcpRefs: [{
          name: 'figma',
          serverName: 'figma',
          transport: 'stdio',
          command: 'figma-mcp',
          capabilitySnapshot: {
            tools: ['get_design_context', 'get_screenshot'],
            resources: [],
            prompts: [],
            descriptorHash: 'hash-current',
            approvedDescriptorHash: 'hash-current',
          },
        }],
      },
    });

    const projection = projectRuntimeTools({
      surface: 'openai_agents_sdk',
      assemblyPlan: plan,
      toolPolicy: plan.policy.toolPolicy,
    });

    expect(projection.skills).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'design-review', status: 'enabled' }),
    ]));
    expect(runtimeMcpProjectionFor(projection, 'figma')).toMatchObject({
      status: 'enabled',
      allowedTools: ['get_design_context', 'get_screenshot'],
    });
    expect(JSON.parse(projection.environment.COLLAB_RUNTIME_MCPS)).toHaveLength(1);
    expect(runtimeToolProjectionInstructions(projection)).toContain('figma: enabled');

    const manifest = RuntimeToolProjectionManifest.fromSnapshot(projection);
    expect(manifest.mcpFor('figma')?.toSnapshot()).toMatchObject({
      serverName: 'figma',
      status: 'enabled',
    });
    expect(manifest.environment().COLLAB_RUNTIME_TOOL_PROJECTION_ID).toBe('assembly-1');
  });

  it('keeps absent runtime tool projections behind an empty manifest', () => {
    const manifest = RuntimeToolProjectionManifest.fromOptional(undefined);

    expect(runtimeToolProjectionInstructions(undefined)).toBe('');
    expect(runtimeToolProjectionInstructions(undefined)).toBe(manifest.instructions());
    expect(runtimeMcpProjectionFor(undefined, 'figma')).toBeUndefined();
    expect(manifest.mcpFor('figma')).toBeUndefined();
    expect(manifest.environment()).toEqual({});
    expect(manifest.toSnapshot()).toMatchObject({
      kind: 'runtime-tool-projection',
      planId: '__runtime_tool_projection_absent__',
      environment: {},
    });
  });

  it('projects runtime tools through injected material and environment collaborators', () => {
    const plan = createContextAssemblyPlan({
      id: 'assembly-projector-collaborator',
      requestRefId: 'request-projector-collaborator',
      route: 'model_response',
      content: '작업을 진행해줘',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const received: string[] = [];
    const projector = new RuntimeToolProjectionProjector(
      {
        material(input) {
          received.push(`material:${input.assemblyPlan.id}:${input.surface}`);
          return RuntimeCapabilityProjectionMaterial.fromSnapshot({
            planId: `projection-${input.assemblyPlan.id}`,
            agentId: 'agent-from-material',
            skills: [],
            mcps: [],
            nativeTools: [],
            requiredApprovals: ['approval.from.material'],
          });
        },
      },
      {
        environment(input) {
          received.push(`environment:${input.material.planId()}`);
          return {
            COLLAB_RUNTIME_TOOL_PROJECTION_ID: input.material.planId(),
            COLLAB_RUNTIME_REQUIRED_APPROVALS: JSON.stringify(input.material.requiredApprovals()),
          };
        },
      },
    );

    const projection = projector.project({
      surface: 'workflow_ai_client',
      assemblyPlan: plan,
      toolPolicy: plan.policy.toolPolicy,
    });

    expect(projection).toMatchObject({
      kind: 'runtime-tool-projection',
      surface: 'workflow_ai_client',
      planId: 'projection-assembly-projector-collaborator',
      agentId: 'agent-from-material',
      requiredApprovals: ['approval.from.material'],
      environment: {
        COLLAB_RUNTIME_TOOL_PROJECTION_ID: 'projection-assembly-projector-collaborator',
        COLLAB_RUNTIME_REQUIRED_APPROVALS: '["approval.from.material"]',
      },
    });
    expect(received).toEqual([
      'material:assembly-projector-collaborator:workflow_ai_client',
      'environment:projection-assembly-projector-collaborator',
    ]);
  });

  it('projects runtime tool environment through an injected environment input assembler', () => {
    const plan = createContextAssemblyPlan({
      id: 'assembly-environment-input',
      requestRefId: 'request-environment-input',
      route: 'model_response',
      content: '작업을 진행해줘',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const received: unknown[] = [];
    const material = RuntimeCapabilityProjectionMaterial.fromSnapshot({
      planId: 'projection-environment-input',
      agentId: 'agent-environment-input',
      skills: [],
      mcps: [],
      nativeTools: [],
      requiredApprovals: ['approval.environment'],
    });
    const environmentInputAssembler: RuntimeToolProjectionEnvironmentInputAssembly = {
      assemble(input) {
        received.push({ assemble: input.projectionInput.assemblyPlan.id });
        return {
          plan: input.projectionInput.assemblyPlan,
          material: input.material,
          manifest: {
            id: 'manifest-from-environment-input',
          } as never,
          runtimeSandbox: input.projectionInput.runtimeSandbox,
        };
      },
    };
    const projector = new RuntimeToolProjectionProjector(
      {
        material() {
          return material;
        },
      },
      {
        environment(input) {
          received.push({ environment: input.manifest?.id });
          return {
            COLLAB_RUNTIME_TOOL_PROJECTION_ID: input.material.planId(),
            COLLAB_RUNTIME_MANIFEST_ID: input.manifest?.id ?? '',
          };
        },
      },
      environmentInputAssembler,
    );

    const projection = projector.project({
      surface: 'workflow_ai_client',
      assemblyPlan: plan,
      toolPolicy: plan.policy.toolPolicy,
    });

    expect(received).toEqual([
      { assemble: 'assembly-environment-input' },
      { environment: 'manifest-from-environment-input' },
    ]);
    expect(projection.environment).toEqual({
      COLLAB_RUNTIME_TOOL_PROJECTION_ID: 'projection-environment-input',
      COLLAB_RUNTIME_MANIFEST_ID: 'manifest-from-environment-input',
    });
  });

  it('assembles runtime tool projection through an injected projection assembler', () => {
    const plan = createContextAssemblyPlan({
      id: 'assembly-projection-assembler',
      requestRefId: 'request-projection-assembler',
      route: 'model_response',
      content: '작업을 진행해줘',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const received: unknown[] = [];
    const material = RuntimeCapabilityProjectionMaterial.fromSnapshot({
      planId: 'projection-assembler-material',
      agentId: 'agent-projection-assembler',
      skills: [],
      mcps: [],
      nativeTools: [],
      requiredApprovals: ['approval.projection'],
    });
    const projectionAssembler: RuntimeToolProjectionAssembly = {
      assemble(input) {
        received.push({ assemble: input });
        return {
          kind: 'runtime-tool-projection',
          surface: input.source.surface,
          planId: `assembled-${input.material.planId()}`,
          agentId: input.material.agentId(),
          skills: input.material.skills(),
          mcps: input.material.mcps(),
          nativeTools: input.material.nativeTools(),
          requiredApprovals: input.material.requiredApprovals(),
          environment: {
            ...input.environment,
            COLLAB_RUNTIME_ASSEMBLED_BY: 'projection-assembler',
          },
        };
      },
    };
    const projector = new RuntimeToolProjectionProjector(
      { material: () => material },
      {
        environment: input => ({
          COLLAB_RUNTIME_TOOL_PROJECTION_ID: input.material.planId(),
        }),
      },
      {
        assemble(input) {
          return {
            plan: input.projectionInput.assemblyPlan,
            material: input.material,
          };
        },
      },
      projectionAssembler,
    );

    const projection = projector.project({
      surface: 'workflow_ai_client',
      assemblyPlan: plan,
      toolPolicy: plan.policy.toolPolicy,
    });

    expect(received).toEqual([expect.objectContaining({
      assemble: expect.objectContaining({
        source: expect.objectContaining({ surface: 'workflow_ai_client' }),
        material,
        environment: {
          COLLAB_RUNTIME_TOOL_PROJECTION_ID: 'projection-assembler-material',
        },
      }),
    })]);
    expect(projection).toMatchObject({
      planId: 'assembled-projection-assembler-material',
      environment: {
        COLLAB_RUNTIME_TOOL_PROJECTION_ID: 'projection-assembler-material',
        COLLAB_RUNTIME_ASSEMBLED_BY: 'projection-assembler',
      },
    });
  });

  it('uses injected handoff approval projection when building runtime capability material', () => {
    const plan = createContextAssemblyPlan({
      id: 'assembly-handoff-approval-projector',
      requestRefId: 'request-handoff-approval-projector',
      route: 'model_response',
      content: 'handoff 자료를 확인해줘',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const materialSource = new RuntimeToolProjectionAssemblyMaterialSource({
      project(input) {
        expect(input.plan.id).toBe('assembly-handoff-approval-projector');
        return {
          requiresApproval: () => true,
        };
      },
    });

    const material = materialSource.material({
      surface: 'workflow_ai_client',
      assemblyPlan: plan,
      toolPolicy: plan.policy.toolPolicy,
    });

    expect(material.requiredApprovals()).toEqual(['handoff']);
  });

  it('keeps descriptor-drifted MCP tools behind approval', () => {
    const plan = createContextAssemblyPlan({
      id: 'assembly-approval',
      requestRefId: 'request-2',
      route: 'workspace_edit_plan',
      content: '파일을 수정해줘',
      workspacePath: '/workspace/project',
      workAreaIds: ['backend'],
      boundFlowIds: ['flow-main'],
      primaryFlowId: 'flow-main',
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'allowed',
      },
      agent: {
        id: 'agent-backend',
        scope: ['backend'],
        mcpRefs: [{
          name: 'filesystem-descriptor',
          serverName: 'filesystem-tools',
          transport: 'stdio',
          command: 'filesystem-mcp',
          capabilitySnapshot: {
            tools: ['read_file', 'write_file'],
            resources: [],
            prompts: [],
            requiresConsent: true,
            descriptorHash: 'hash-new',
            approvedDescriptorHash: 'hash-old',
          },
        }],
      },
    });

    const projection = projectRuntimeTools({
      surface: 'strands_agents_sdk',
      assemblyPlan: plan,
      toolPolicy: plan.policy.toolPolicy,
    });
    const mcp = runtimeMcpProjectionFor(projection, 'filesystem-tools');

    expect(mcp).toMatchObject({
      status: 'requires_approval',
      allowedTools: [],
      blockedTools: ['read_file', 'write_file'],
      requiresApproval: true,
      approvalDescriptor: {
        descriptorHash: 'hash-new',
        approvedDescriptorHash: 'hash-old',
      },
    });
    expect(projection.requiredApprovals).toEqual(expect.arrayContaining([
      'workspace.edit',
      'mcp:filesystem-tools',
    ]));
  });

  it('expresses runtime projection environment as domain material', () => {
    const environment = RuntimeToolProjectionEnvironmentMaterial.from({
      projectionId: 'projection-1',
      skills: [{ name: 'review', status: 'enabled' }],
      mcps: [{
        name: 'figma',
        serverName: 'figma',
        status: 'enabled',
        requiresApproval: false,
      }],
      nativeTools: [{
        capability: 'terminal',
        name: 'terminal',
        status: 'blocked',
        reason: 'disabled',
      }],
      requiredApprovals: ['workspace.edit'],
    }).environment();

    expect(environment.COLLAB_RUNTIME_TOOL_PROJECTION_ID).toBe('projection-1');
    expect(environment.COLLAB_RUNTIME_AGENT_ID).toBe('');
    expect(environment.COLLAB_RUNTIME_MANIFEST_ID).toBe('');
    expect(JSON.parse(environment.COLLAB_RUNTIME_SKILLS)).toEqual([
      { name: 'review', status: 'enabled' },
    ]);
    expect(JSON.parse(environment.COLLAB_RUNTIME_MCPS)).toEqual([
      {
        name: 'figma',
        serverName: 'figma',
        status: 'enabled',
        requiresApproval: false,
      },
    ]);
    expect(JSON.parse(environment.COLLAB_RUNTIME_NATIVE_TOOLS)).toEqual([
      {
        capability: 'terminal',
        name: 'terminal',
        status: 'blocked',
        reason: 'disabled',
      },
    ]);
    expect(JSON.parse(environment.COLLAB_RUNTIME_REQUIRED_APPROVALS)).toEqual(['workspace.edit']);
  });

  it('finds MCP projections through a tooling catalog', () => {
    const source = [{
      name: 'Figma MCP',
      serverName: 'figma',
      status: 'enabled' as const,
      requiresApproval: false,
      allowedTools: ['get_design_context'],
    }];
    const catalog = RuntimeMcpProjectionCatalog.from(source);
    (source[0]!.allowedTools as string[]).push('mutated');

    expect(catalog.find('figma')).toMatchObject({
      serverName: 'figma',
      allowedTools: ['get_design_context'],
    });
    expect(catalog.find('Figma MCP')).toMatchObject({
      serverName: 'figma',
    });

    const firstRead = catalog.find('figma');
    (firstRead!.allowedTools as string[]).push('read-mutated');

    expect(catalog.find('figma')?.allowedTools).toEqual(['get_design_context']);
    expect(catalog.find('unknown')).toBeUndefined();
  });
});
