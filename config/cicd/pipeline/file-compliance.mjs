// @ts-check
import { z } from 'zod';
import { cicdIdSchema, cicdRepositoryPathSchema } from '../operation-manifest.mjs';

const requirementBase = {
  id: cicdIdSchema,
  path: cicdRepositoryPathSchema,
  required: z.boolean().default(true),
};

export const fileRequirementSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('file_exists'), ...requirementBase }).strict(),
  z.object({ kind: z.literal('file_not_exists'), ...requirementBase }).strict(),
  z.object({ kind: z.literal('directory_exists'), ...requirementBase }).strict(),
  z
    .object({
      kind: z.literal('file_contains'),
      ...requirementBase,
      text: z.string().min(1),
    })
    .strict(),
]);

export const fileComplianceSchema = z
  .object({
    schemaVersion: z.literal('collab-file-compliance/v1'),
    id: cicdIdSchema,
    requirements: z.array(fileRequirementSchema).min(1),
  })
  .strict()
  .superRefine((compliance, context) => {
    const requirementIds = compliance.requirements.map(requirement => requirement.id);
    if (new Set(requirementIds).size !== requirementIds.length) {
      context.addIssue({
        code: 'custom',
        path: ['requirements'],
        message: 'file requirement ids must be unique',
      });
    }
  });

/** @typedef {Readonly<z.infer<typeof fileRequirementSchema>>} FileRequirement */
/**
 * @typedef {Readonly<{
 *   schemaVersion: 'collab-file-compliance/v1',
 *   id: string,
 *   requirements: readonly FileRequirement[],
 * }>} FileCompliance
 */
/**
 * @typedef {Readonly<{
 *   id: string,
 *   kind: FileRequirement['kind'],
 *   path: string,
 *   satisfied: boolean,
 *   reason?: string,
 * }>} RequirementResult
 */
/**
 * @typedef {Readonly<{
 *   pathKind: (path: string) => 'file' | 'directory' | 'missing',
 *   readText: (path: string) => string,
 * }>} FileComplianceEnvironment
 */

/**
 * Keep literal definitions TypeScript-checkable and runtime validated at the
 * configuration boundary.
 *
 * @param {FileCompliance} definition
 * @returns {Readonly<FileCompliance>}
 */
export function defineFileCompliance(definition) {
  const parsed = fileComplianceSchema.parse(definition);
  return Object.freeze({
    ...parsed,
    requirements: Object.freeze(
      parsed.requirements.map(requirement => Object.freeze({ ...requirement })),
    ),
  });
}

/**
 * Add context-dependent requirements without mutating a loaded declaration.
 *
 * @param {FileCompliance} compliance
 * @param {readonly FileRequirement[]} requirements
 */
export function withFileRequirements(compliance, requirements) {
  return defineFileCompliance({
    ...compliance,
    requirements: [...compliance.requirements, ...requirements],
  });
}

/**
 * Evaluate without owning filesystem I/O. Production injects a Node adapter;
 * tests can inject a deterministic repository view.
 *
 * @param {FileCompliance} compliance
 * @param {FileComplianceEnvironment} environment
 * @returns {readonly RequirementResult[]}
 */
export function evaluateFileCompliance(compliance, environment) {
  return Object.freeze(
    compliance.requirements.map(requirement => evaluateFileRequirement(requirement, environment)),
  );
}

/**
 * @param {FileRequirement} requirement
 * @param {FileComplianceEnvironment} environment
 * @returns {RequirementResult}
 */
export function evaluateFileRequirement(requirement, environment) {
  const pathKind = environment.pathKind(requirement.path);
  const condition =
    requirement.kind === 'file_exists'
      ? pathKind === 'file'
      : requirement.kind === 'file_not_exists'
        ? pathKind === 'missing'
        : requirement.kind === 'directory_exists'
          ? pathKind === 'directory'
          : pathKind === 'file' &&
            environment.readText(requirement.path).includes(requirement.text);
  const satisfied = !requirement.required || condition;

  return Object.freeze({
    id: requirement.id,
    kind: requirement.kind,
    path: requirement.path,
    satisfied,
    ...(!satisfied ? { reason: requirementFailure(requirement) } : {}),
  });
}

/** @param {FileRequirement} requirement */
function requirementFailure(requirement) {
  if (requirement.kind === 'file_exists') return `Required file is missing: ${requirement.path}`;
  if (requirement.kind === 'file_not_exists') {
    return `Forbidden file exists: ${requirement.path}`;
  }
  if (requirement.kind === 'directory_exists') {
    return `Required directory is missing: ${requirement.path}`;
  }
  return `Required text is missing from ${requirement.path}: ${requirement.text}`;
}
