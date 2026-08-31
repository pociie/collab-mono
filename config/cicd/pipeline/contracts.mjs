// @ts-check
import { readFileSync } from 'node:fs';
import { z } from 'zod';

export const profileIdSchema = z.enum(['pr', 'promotion', 'local']);
export const decisionKindSchema = z.enum([
  'merge_admission',
  'promotion_admission',
  'verification',
]);
export const executionModeSchema = z.enum(['affected', 'full']);
export const sha256Schema = z.string().regex(/^[a-f0-9]{64}$/);
export const evidenceSubjectSchema = z
  .object({
    gitSha: z.string().regex(/^[a-f0-9]{6,64}$/),
    repository: z.string().min(1).nullable(),
    branch: z.string().min(1).nullable(),
  })
  .strict();
export const evidenceFreshnessSchema = z
  .object({
    observedAt: z.iso.datetime(),
    validUntil: z.iso.datetime(),
  })
  .strict();

export const turboAffectedQuerySchema = z.object({
  data: z.object({
    affectedPackages: z.object({
      items: z.array(z.object({ name: z.string().min(1) })),
    }),
  }),
});

export const taskEvidenceSchema = z
  .object({
    schemaVersion: z.literal('collab-ci-task-evidence/v2'),
    subject: evidenceSubjectSchema,
    producer: z
      .object({
        id: z.literal('collab-ci-task-runner'),
        version: z.string().min(1),
      })
      .strict(),
    contract: z
      .object({
        pipelineId: z.string().min(1),
        pipelineSchemaVersion: z.literal('collab-ci-pipeline/v1'),
        pipelineRunId: z.string().min(1),
        profileId: profileIdSchema,
        decisionKind: decisionKindSchema,
        taskId: z.string().min(1),
        required: z.boolean(),
        revisionDigest: sha256Schema,
        profileRequirements: z
          .object({ openSsfEvidenceMaxAgeSeconds: z.number().int().positive().nullable() })
          .strict(),
      })
      .strict(),
    input: z
      .object({
        digest: sha256Schema,
        command: z.array(z.string()).min(1),
        declaredExecutionMode: executionModeSchema,
        resolvedExecutionMode: executionModeSchema,
        affectedContext: z.unknown().nullable(),
      })
      .strict(),
    result: z
      .object({
        status: z.enum(['passed', 'failed', 'missing']),
        exitCode: z.number().int().nullable(),
        error: z.string().nullable(),
        signal: z.string().nullable(),
      })
      .strict(),
    freshness: evidenceFreshnessSchema,
    limitations: z.array(z.string()),
    timing: z
      .object({
        startedAt: z.iso.datetime(),
        finishedAt: z.iso.datetime(),
        durationMs: z.number().nonnegative(),
      })
      .strict(),
  })
  .strict();

export const normalizedExternalEvidenceSchema = z
  .object({
    schemaVersion: z.literal('collab-ci-external-evidence/v1'),
    id: z.string().min(1),
    subject: evidenceSubjectSchema,
    producer: z.object({ id: z.string().min(1), version: z.string().min(1) }).strict(),
    contract: z.object({ revisionDigest: sha256Schema }).strict(),
    input: z.object({ digest: sha256Schema }).strict(),
    result: z
      .object({
        status: z.enum(['passed', 'failed', 'missing']),
        payload: z.record(z.string(), z.unknown()).nullable(),
      })
      .strict(),
    freshness: evidenceFreshnessSchema,
    limitations: z.array(z.string()),
  })
  .strict();

export const admissionInputSchema = z
  .object({
    schemaVersion: z.literal('collab-ci-admission-input/v2'),
    subject: evidenceSubjectSchema,
    decision: z
      .object({
        kind: decisionKindSchema,
        policyPath: z.enum([
          'data.collab.cicd.merge_admission',
          'data.collab.cicd.promotion_admission',
          'data.collab.cicd.verification_decision',
        ]),
        evaluatedAt: z.iso.datetime(),
      })
      .strict(),
    contract: z
      .object({
        schemaVersion: z.literal('collab-ci-pipeline/v1'),
        revisionDigest: sha256Schema,
        pipelineId: z.string().min(1),
        requiredEvidenceIds: z.array(z.string().min(1)).min(1),
        pipelineRunId: z.string().min(1),
        profileId: profileIdSchema,
        declaredExecutionMode: executionModeSchema,
        openSsfEvidenceMaxAgeSeconds: z.number().int().positive().nullable(),
      })
      .strict(),
    evidence: z
      .object({
        tasks: z.record(z.string(), taskEvidenceSchema.nullable()),
        governance: normalizedExternalEvidenceSchema.nullable(),
        openSsf: normalizedExternalEvidenceSchema.nullable(),
      })
      .strict(),
  })
  .strict();

export const governancePolicyReportSchema = z
  .object({
    tool: z.string().min(1),
    subject: evidenceSubjectSchema,
    ok: z.boolean(),
    cliVersion: z.string().min(1).nullable(),
    checkedAt: z.iso.datetime(),
    policyDecision: z.record(z.string(), z.unknown()),
  })
  .passthrough();

export const opaDecisionSchema = z
  .object({
    allow: z.boolean(),
    denials: z.array(z.string()),
  })
  .passthrough();

export const opaEvaluationSchema = z.object({
  result: z
    .array(
      z.object({
        expressions: z.array(z.object({ value: opaDecisionSchema })).min(1),
      }),
    )
    .min(1),
});

/**
 * @template T
 * @typedef {{ readonly ok: true, readonly value: T } | { readonly ok: false, readonly error: string }} ParseResult
 */

/**
 * Parse JSON and validate its runtime contract without leaking `any` to callers.
 *
 * @template T
 * @param {string} text
 * @param {z.ZodType<T>} schema
 * @param {string} label
 * @returns {ParseResult<T>}
 */
export function parseJsonContract(text, schema, label) {
  /** @type {unknown} */
  let value;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return { ok: false, error: `${label} is not valid JSON: ${errorMessage(error)}` };
  }

  return validateContract(value, schema, label);
}

/**
 * Validate an in-memory value at a runtime boundary.
 *
 * @template T
 * @param {unknown} value
 * @param {z.ZodType<T>} schema
 * @param {string} label
 * @returns {ParseResult<T>}
 */
export function validateContract(value, schema, label) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      error: `${label} does not match its contract: ${z.prettifyError(parsed.error)}`,
    };
  }
  return { ok: true, value: parsed.data };
}

/**
 * Read and validate a JSON contract without allowing missing or malformed files
 * to escape as exceptions or untyped values.
 *
 * @template T
 * @param {string} path
 * @param {z.ZodType<T>} schema
 * @param {string} label
 * @returns {ParseResult<T>}
 */
export function parseJsonContractFile(path, schema, label) {
  try {
    return parseJsonContract(readFileSync(path, 'utf8'), schema, label);
  } catch (error) {
    return { ok: false, error: `${label} could not be read: ${errorMessage(error)}` };
  }
}

/** @param {unknown} error */
export function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
