import { describe, expect, it } from 'vitest';
import {
  PromptRunContextEvidenceMaterialization,
  PromptRunContextEvidenceSourceProjection,
} from '../index.js';
import type { PromptRunRoutingKnowledgeContext } from '../index.js';

function routingKnowledge(): PromptRunRoutingKnowledgeContext {
  return {
    documents: [
      {
        id: 'plan-doc',
        kind: 'plan',
        sourcePath: 'docs/plan/refactor/hexagonal-inbound-port-domain-refactor-plan.md',
        title: 'Hexagonal refactor plan',
        tags: ['plan', 'governance'],
        policyHints: ['domain_rules_live_in_domain_objects'],
        excerpt: 'Application services should delegate decisions to domain objects and policies.',
      },
    ],
  };
}

describe('PromptRunContextEvidenceMaterialization', () => {
  it('materializes workspace and routing knowledge sources as prompt-run context refs', () => {
    const materialization = PromptRunContextEvidenceMaterialization.materialize({
      requirementKinds: ['plan', 'workspace_file'],
      sourcesByRequirement: {
        plan: [
          {
            kind: 'routing_knowledge',
            sourceRef: 'plan-doc',
            label: 'Refactor plan knowledge',
          },
        ],
        workspace_file: [
          {
            kind: 'workspace_file',
            path: 'apps/services/chat-gateway/domain/prompt-run/prompt-run-context-evidence-materialization.ts',
            label: 'Context evidence materialization',
          },
        ],
      },
      routingKnowledge: routingKnowledge(),
    });

    expect(materialization.refs).toEqual([
      expect.objectContaining({
        kind: 'mission_doc',
        id: 'routing-knowledge:plan-doc',
        label: 'Refactor plan knowledge',
      }),
      {
        kind: 'workspace_file',
        path: 'apps/services/chat-gateway/domain/prompt-run/prompt-run-context-evidence-materialization.ts',
        name: 'Context evidence materialization',
      },
    ]);
    expect(
      materialization.decisions.map(decision => [
        decision.requirementKind,
        decision.status,
        decision.contextRefKind,
      ]),
    ).toEqual([
      ['plan', 'loaded', 'mission_doc'],
      ['workspace_file', 'loaded', 'workspace_file'],
    ]);
  });

  it('keeps policy, budget, and duplicate decisions inside prompt-run domain objects', () => {
    const materialization = PromptRunContextEvidenceMaterialization.materialize({
      requirementKinds: ['plan'],
      sourcesByRequirement: {
        plan: [
          {
            kind: 'workspace_file',
            path: 'docs/plan/refactor/hexagonal-inbound-port-domain-refactor-plan.md',
            label: 'Plan file',
            policyStatus: 'needs_approval',
          },
          {
            kind: 'workspace_directory',
            path: 'apps/services/chat-gateway',
            label: 'Gateway workspace',
            budgetStatus: 'over_budget',
          },
          {
            kind: 'workspace_setting',
            sourceRef: 'domain-governance',
            label: 'Domain governance',
          },
        ],
      },
      existingRefs: [
        {
          kind: 'chat_message',
          id: 'context-evidence:plan:domain-governance',
          label: 'Domain governance',
          excerpt: 'domain-governance',
          content: 'domain-governance',
        },
      ],
    });

    expect(materialization.refs).toEqual([
      expect.objectContaining({
        kind: 'chat_message',
        id: 'context-evidence-compact:plan:apps-services-chat-gateway',
        label: 'Compacted evidence: Gateway workspace',
      }),
    ]);
    expect(
      materialization.decisions.map(decision => [decision.label, decision.status, decision.reason]),
    ).toEqual([
      ['Plan file', 'skipped', 'Source requires approval before it can be loaded.'],
      [
        'Gateway workspace',
        'loaded',
        'Source exceeded the context budget, so a compacted evidence summary was loaded.',
      ],
      ['Domain governance', 'skipped', 'An equivalent context reference is already attached.'],
    ]);
  });
});

describe('PromptRunContextEvidenceSourceProjection', () => {
  it('materializes attached-file evidence without application service branching', () => {
    const projection = PromptRunContextEvidenceSourceProjection.from({
      requirementKind: 'fixture',
      source: {
        kind: 'attached_file',
        path: 'resources/fixtures/context.json',
        label: 'Context fixture',
      },
      attachments: [
        {
          path: 'resources/fixtures/context.json',
          name: 'context.json',
          content: '{"ok":true}',
        },
      ],
    });

    expect(projection.blockedReason()).toBeUndefined();
    expect(projection.materializationStep()).toEqual({
      kind: 'materialized',
      reason: 'Source was loaded as runtime context evidence.',
      ref: {
        kind: 'workspace_file',
        path: 'resources/fixtures/context.json',
        name: 'context.json',
        content: '{"ok":true}',
      },
    });
    expect(projection.materialize()).toEqual({
      kind: 'workspace_file',
      path: 'resources/fixtures/context.json',
      name: 'context.json',
      content: '{"ok":true}',
    });
  });

  it('describes blocked and unavailable evidence source materialization as steps', () => {
    expect(
      PromptRunContextEvidenceSourceProjection.from({
        requirementKind: 'plan',
        source: {
          kind: 'workspace_file',
          label: 'Plan file',
          path: 'docs/plan.md',
          policyStatus: 'blocked',
        },
      }).materializationStep(),
    ).toEqual({
      kind: 'blocked',
      reason: 'Source is blocked by context evidence policy.',
    });

    expect(
      PromptRunContextEvidenceSourceProjection.from({
        requirementKind: 'plan',
        source: {
          kind: 'workspace_file',
          label: 'Plan file',
        },
      }).materializationStep(),
    ).toEqual({
      kind: 'unavailable',
      reason: 'source_not_convertible',
    });
  });
});
