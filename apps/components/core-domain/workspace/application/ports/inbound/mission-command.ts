import { z } from 'zod';
import { defineInboundContract } from './inbound-contract.js';

// ── Domain schemas (mirrors domain/mission.ts) ───────────────────────────────

const MissionArtifactSchema = z.object({
  id: z.string(),
  kind: z.enum(['image', 'link', 'code']),
  label: z.string().optional(),
  ref: z.string().optional(),
});

const MissionGoalSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string().optional(),
  status: z.string().optional(),
  owner: z.string().optional(),
  dod: z.string().optional(),
  workflowId: z.string().optional(),
  artifacts: z.array(MissionArtifactSchema),
});

const MissionSourceSchema = z.object({
  documentId: z.string(),
  documentTitle: z.string().optional(),
  icon: z.string().optional(),
  anchorId: z.string().optional(),
  headingPath: z.array(z.string()),
  excerpt: z.string().optional(),
});

const MissionSchema = z.object({
  mode: z.enum(['draft', 'saved']),
  id: z.string().optional(),
  title: z.string(),
  status: z.enum(['discuss', 'progress', 'deployed', 'paused', 'closed']),
  phase: z.enum(['before_deploy', 'deploying', 'deployed', 'done']),
  owner: z.string().optional(),
  due: z.string().optional(),
  team: z.string().optional(),
  source: MissionSourceSchema,
  goals: z.array(MissionGoalSchema),
  collaborators: z.array(z.string()),
  reviewers: z.array(z.string()),
  previous: z.array(z.string()),
  next: z.array(z.string()),
});

// ── Patch schemas ────────────────────────────────────────────────────────────

export const MissionPatchSchema = z.object({
  title: z.string().optional(),
  status: z.enum(['discuss', 'progress', 'deployed', 'paused', 'closed']).optional(),
  owner: z.string().optional(),
  due: z.string().optional(),
  team: z.string().optional(),
  collaborators: z.array(z.string()).optional(),
  reviewers: z.array(z.string()).optional(),
});

export const MissionGoalPatchSchema = z.object({
  title: z.string().optional(),
  category: z.string().optional(),
  status: z.string().optional(),
  owner: z.string().optional(),
  dod: z.string().optional(),
});

// ── Command schemas ──────────────────────────────────────────────────────────

export const MissionDocumentCommand = z.discriminatedUnion('type', [
  z.object({ type: z.literal('extract_mission'), anchorId: z.string() }),
  z.object({ type: z.literal('open_mission'),    missionId: z.string() }),
  z.object({ type: z.literal('open_previous'),   missionId: z.string() }),
  z.object({ type: z.literal('open_next'),        missionId: z.string() }),
]);

export const MissionDocumentCommandContract = defineInboundContract({
  id: 'workspace.mission-document',
  version: 1,
  input: MissionDocumentCommand,
});

export const MissionCommand = z.discriminatedUnion('type', [
  z.object({ type: z.literal('close_mission') }),
  z.object({ type: z.literal('deploy_mission'),  draft: MissionSchema }),
  z.object({ type: z.literal('update_mission'),  missionId: z.string(), patch: MissionPatchSchema }),
  z.object({ type: z.literal('add_goal'),         missionId: z.string().optional() }),
  z.object({ type: z.literal('update_goal'),      goalId: z.string(), patch: MissionGoalPatchSchema }),
  z.object({ type: z.literal('remove_goal'),      goalId: z.string() }),
  z.object({ type: z.literal('add_artifact'),     goalId: z.string(), artifact: MissionArtifactSchema }),
  z.object({ type: z.literal('remove_artifact'), goalId: z.string(), artifactId: z.string() }),
]);

export const MissionCommandContract = defineInboundContract({
  id: 'workspace.mission',
  version: 1,
  input: MissionCommand,
});

// ── Inferred types ───────────────────────────────────────────────────────────

export type MissionPatch          = z.infer<typeof MissionPatchSchema>;
export type MissionGoalPatch      = z.infer<typeof MissionGoalPatchSchema>;
export type MissionDocumentCommand = z.infer<typeof MissionDocumentCommand>;
export type MissionCommand         = z.infer<typeof MissionCommand>;
