// @ts-check
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseDocument } from 'yaml';
import { z } from 'zod';

export const cicdIdSchema = z.string().regex(/^[a-z][a-z0-9-]*$/);
export const cicdCommandSchema = z.array(z.string().min(1)).min(1);
export const cicdEntrySchema = z.object({ command: cicdCommandSchema }).strict();
export const cicdRepositoryPathSchema = z
  .string()
  .min(1)
  .refine(value => !value.startsWith('/'), 'path must be repository-relative')
  .refine(value => !value.includes('\\'), 'path must use POSIX separators')
  .refine(
    value => !value.split('/').some(segment => segment === '.' || segment === '..'),
    'path must not contain traversal segments',
  );
export const cicdNamedPathsSchema = z.record(
  z.string().regex(/^[a-z][A-Za-z0-9]*$/),
  cicdRepositoryPathSchema,
);

/**
 * Build the common operation envelope while each bounded concern injects only
 * its resource and action contracts. Action names live in YAML and are not
 * repeated as fields in a Zod object.
 *
 * @template {z.ZodType} Resources
 * @template {z.ZodType} Action
 * @param {{
 *   schemaVersion: string,
 *   id: string,
 *   resources: Resources,
 *   action: Action,
 * }} contract
 */
export function createCicdOperationSchema(contract) {
  return z
    .object({
      schemaVersion: z.literal(contract.schemaVersion),
      id: z.literal(contract.id),
      entry: cicdEntrySchema,
      resources: contract.resources,
      outputs: cicdNamedPathsSchema,
      actions: z
        .record(cicdIdSchema, contract.action)
        .refine(actions => Object.keys(actions).length > 0, 'at least one action is required'),
    })
    .strict();
}

/**
 * Read one concern-owned YAML document and validate it with that concern's
 * schema. This adapter performs filesystem I/O; parsing and validation remain
 * reusable and deterministic below it.
 *
 * @template T
 * @param {URL} manifestUrl
 * @param {z.ZodType<T>} schema
 * @param {string} label
 * @returns {DeepReadonly<T>}
 */
export function loadCicdYamlContract(manifestUrl, schema, label) {
  return parseCicdYamlContract(readFileSync(fileURLToPath(manifestUrl), 'utf8'), schema, label);
}

/**
 * @template T
 * @param {string} source
 * @param {z.ZodType<T>} schema
 * @param {string} label
 * @returns {DeepReadonly<T>}
 */
export function parseCicdYamlContract(source, schema, label) {
  const document = parseDocument(source, {
    strict: true,
    uniqueKeys: true,
    version: '1.2',
  });
  if (document.errors.length > 0) {
    throw new Error(
      `${label} is not valid YAML:\n${document.errors.map(error => error.message).join('\n')}`,
    );
  }

  const validation = schema.safeParse(document.toJS({ maxAliasCount: 0 }));
  if (!validation.success) {
    throw new Error(`${label} does not match its contract:\n${z.prettifyError(validation.error)}`);
  }
  return toDeepReadonly(validation.data);
}

/**
 * @template T
 * @typedef {T extends (...args: any[]) => any
 *   ? T
 *   : T extends readonly (infer Item)[]
 *   ? readonly DeepReadonly<Item>[]
 *   : T extends object
 *     ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
 *     : T} DeepReadonly
 */

/** @template T @param {T} value @returns {DeepReadonly<T>} */
function toDeepReadonly(value) {
  if (Array.isArray(value)) {
    return /** @type {DeepReadonly<T>} */ (Object.freeze(value.map(toDeepReadonly)));
  }
  if (value && typeof value === 'object') {
    return /** @type {DeepReadonly<T>} */ (
      Object.freeze(
        Object.fromEntries(
          Object.entries(value).map(([key, nestedValue]) => [key, toDeepReadonly(nestedValue)]),
        ),
      )
    );
  }
  return /** @type {DeepReadonly<T>} */ (value);
}
