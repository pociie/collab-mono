import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createArtifactManifestPromotionIntakeReport,
  parseArtifactManifestPromotionIntakeArgs,
} from './artifact-manifest-promotion-intake.js';

describe('artifact manifest promotion intake', () => {
  it('asks for a behavior target when selected artifact material is present in CLI evidence', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'artifact-promotion-intake-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    const outputPath = join(tempDir, 'promotion-intake.json');
    await writeFile(cliEvidencePath, JSON.stringify(cliEvidence({
      artifactPolicySummary: {
        source: 'compiled-artifact',
        contextPolicyKeys: ['workspace'],
        toolPolicyKeys: ['shell'],
        handoffPolicyKeys: ['review'],
      },
      artifactAssetSummary: {
        skillPackageRefCount: 1,
        skillDescriptorPathCount: 1,
        assistantHookTriggerCount: 1,
        assistantHookPathCount: 1,
        mcpCapabilitySnapshotCount: 1,
      },
    })), 'utf8');

    const report = await createArtifactManifestPromotionIntakeReport({
      cliEvidencePath,
      material: 'artifact_policies',
      outputPath,
    });

    expect(report.observation).toMatchObject({
      material: 'artifact_policies',
      observed: true,
      evidence: {
        source: 'compiled-artifact',
        contextPolicyKeys: ['workspace'],
        toolPolicyKeys: ['shell'],
        handoffPolicyKeys: ['review'],
      },
    });
    expect(report.grantSourceObservation).toMatchObject({
      observed: true,
      selectedAgentBoundaryObserved: true,
      evidence: {
        requiredApprovalCount: 1,
        selectedAgentBoundaryObserved: true,
        selectedSkillCount: 0,
        skillLoadCount: 1,
        skillPackageRefCount: 1,
        toolGrantPolicyDecision: 'not_selected',
      },
    });
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'artifact_component_promotion',
      promotionDecision: 'ask_user_for_decision',
      decisionClassification: 'behavior_target_decision_required',
      selectedArchitecturePattern: 'generator_validator',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'artifact_policies behavior target selection',
      typescriptHandoffTarget: 'agent-runtime',
      runtimeImpact: 'report_only',
      publicSurfaceImpact: 'none',
      nextPacket: 'targeted question for artifact component promotion behavior target',
    });
    expect(report.promotionIntakeDraft.perspectiveFindings).toEqual([
      expect.stringContaining('artifact_resource_reviewer observed artifact_policies'),
      expect.stringContaining('material=artifact_policies'),
      expect.stringContaining('runtime_policy_reviewer requires'),
      expect.stringContaining('module_owner_reviewer requires consumer-chain proof'),
      expect.stringContaining('selected-agent capability/grant path'),
      expect.stringContaining('runtime grant source evidence signal'),
      expect.stringContaining('test_scope_reviewer requires'),
      expect.stringContaining('synthesis_reviewer asks'),
    ]);
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'artifact material evidence signal: material=artifact_policies; observed=true; decisionClassification=behavior_target_decision_required; evidence=contextPolicyKeys:workspace,handoffPolicyKeys:review,source:compiled-artifact,toolPolicyKeys:shell',
    );
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'Inspect whether the selected material survives the full TypeScript consumer chain before extending runtime behavior.',
    );
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'Dynamic workflow/capability continuity is implemented; if the target is planning, identify the planning-decision behavior needed beyond preserving artifact refs.',
    );
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'If the target is tool grant policy, bind the question to the selected-agent capability/grant path where agent skillRefs become runtime skillLoads and skill grant sources.',
    );
    expect(report.promotionIntakeDraft.evidenceSearchPlan).toContain(
      'runtime grant source evidence signal: observed=true; selectedAgentBoundaryObserved=true; evidence=requiredApprovalCount:1,selectedAgentBoundaryObserved:true,selectedSkillCount:0,skillLoadCount:1,skillPackageRefCount:1,toolGrantPolicyDecision:not_selected',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not reopen artifact ref continuity; require planning-decision evidence before changing behavior beyond continuity.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not load hooks, grant tools, or change driver behavior without owner policy, selected-agent capability/grant path, and acceptance scenario.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not treat runtimeGrantSourceSummary as grant approval; it only preserves selected-agent capability/grant boundary evidence.',
    );
    expect(report.promotionIntakeDraft.validationCommands[0]).toContain('--material artifact_policies');
    const saved = JSON.parse(await readFile(outputPath, 'utf8')) as typeof report.promotionIntakeDraft;
    expect(saved).toMatchObject({
      selectedCandidate: 'artifact_component_promotion',
      promotionDecision: 'ask_user_for_decision',
      decisionClassification: 'behavior_target_decision_required',
    });
  });

  it('rejects or defers artifact promotion when selected material is absent', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'artifact-promotion-intake-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    await writeFile(cliEvidencePath, JSON.stringify(cliEvidence({
      artifactAssetSummary: {
        skillPackageRefCount: 0,
        skillDescriptorPathCount: 0,
        assistantHookTriggerCount: 0,
        assistantHookPathCount: 0,
        mcpCapabilitySnapshotCount: 0,
      },
    })), 'utf8');

    const report = await createArtifactManifestPromotionIntakeReport({
      cliEvidencePath,
      material: 'skill_packages',
    });

    expect(report.observation).toMatchObject({
      material: 'skill_packages',
      observed: false,
      missingReason: 'skill_packages_not_observed',
    });
    expect(report.promotionIntakeDraft).toMatchObject({
      selectedCandidate: 'artifact_component_promotion',
      promotionDecision: 'reject_or_defer',
      decisionClassification: 'material_absent',
      ownerModule: 'harness-plan-workflow',
      changedArtifact: 'skill_packages evidence selection',
      typescriptHandoffTarget: 'not_applicable_support_only',
      runtimeImpact: 'none',
      nextPacket: 'reject or defer artifact promotion until named material evidence appears',
    });
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not promote skill_packages behavior without named material evidence.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'Do not treat static artifact inventory or manifest diagnostics as consumer-chain proof.',
    );
    expect(report.promotionIntakeDraft.rejectedEvidence).toContain(
      'artifact material evidence signal: material=skill_packages; observed=false; decisionClassification=material_absent; evidence=assistantHookPathCount:0,assistantHookTriggerCount:0,count:0,mcpCapabilitySnapshotCount:0,skillPackageRefCount:0; missingReason=skill_packages_not_observed',
    );
  });

  it('maps assistant hook and MCP material counts from artifact asset summaries', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'artifact-promotion-intake-'));
    const cliEvidencePath = join(tempDir, 'cli-evidence.json');
    await writeFile(cliEvidencePath, JSON.stringify(cliEvidence({
      artifactAssetSummary: {
        assistantHookSourceCounts: { 'compiled-artifact': 2 },
        assistantHookTriggerCount: 0,
        assistantHookPathCount: 0,
        mcpCapabilitySnapshotCount: 3,
      },
    })), 'utf8');

    const assistantHookReport = await createArtifactManifestPromotionIntakeReport({
      cliEvidencePath,
      material: 'assistant_hooks',
    });
    const mcpReport = await createArtifactManifestPromotionIntakeReport({
      cliEvidencePath,
      material: 'mcp_capability_snapshots',
    });

    expect(assistantHookReport.observation).toMatchObject({
      material: 'assistant_hooks',
      observed: true,
      evidence: { count: 2 },
    });
    expect(mcpReport.observation).toMatchObject({
      material: 'mcp_capability_snapshots',
      observed: true,
      evidence: { count: 3 },
    });
  });

  it('rejects unknown material arguments', () => {
    expect(() => parseArtifactManifestPromotionIntakeArgs([
      '--cli-evidence',
      'cli.json',
      '--material',
      'everything',
    ])).toThrow('--material must be one of');
  });
});

function cliEvidence(runtimeManifestSummary: Record<string, unknown>): Record<string, unknown> {
  return {
    runId: 'run-artifact',
    scenarioId: 'artifact-material-review',
    status: 'captured_by_chat_gateway_cli',
    capturedEvidence: {
      runtimeManifestSummary,
      runtimeGrantSourceSummary: {
        observed: true,
        selectedAgentBoundaryObserved: true,
        skillLoadCount: 1,
        skillPackageRefCount: 1,
        selectedSkillCount: 0,
        requiredApprovalCount: 1,
        toolGrantPolicyDecision: 'not_selected',
      },
    },
  };
}
