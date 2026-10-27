import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaRoot = path.resolve(here, '..', 'schemas');
const cache = new Map();

function loadSchema(schemaPath) {
  const absolute = path.resolve(schemaPath);
  if (!cache.has(absolute)) cache.set(absolute, JSON.parse(fs.readFileSync(absolute, 'utf8')));
  return cache.get(absolute);
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map(key => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function pointer(document, fragment) {
  if (!fragment || fragment === '#') return document;
  if (!fragment.startsWith('#/')) throw new Error(`unsupported JSON pointer: ${fragment}`);
  return fragment
    .slice(2)
    .split('/')
    .map(part => part.replaceAll('~1', '/').replaceAll('~0', '~'))
    .reduce((value, key) => value?.[key], document);
}

function typeMatches(value, expected) {
  if (expected === 'null') return value === null;
  if (expected === 'array') return Array.isArray(value);
  if (expected === 'object')
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  if (expected === 'integer') return Number.isInteger(value);
  if (expected === 'number') return typeof value === 'number' && Number.isFinite(value);
  return typeof value === expected;
}

function validFormat(value, format) {
  if (format === 'date-time') return Number.isFinite(Date.parse(value)) && /T/.test(value);
  if (format === 'uri') {
    try {
      const parsed = new URL(value);
      return Boolean(parsed.protocol && parsed.hostname);
    } catch {
      return false;
    }
  }
  return true;
}

function visit(value, schema, context, instancePath, findings, depth = 0) {
  if (!schema || depth > 80) {
    findings.push(`schema:${instancePath}:resolution`);
    return;
  }
  if (schema.$ref) {
    const [filePart, rawFragment] = schema.$ref.split('#');
    const targetPath = filePart ? path.resolve(path.dirname(context.path), filePart) : context.path;
    const targetDocument = filePart ? loadSchema(targetPath) : context.document;
    const target = pointer(targetDocument, rawFragment === undefined ? '' : `#${rawFragment}`);
    visit(
      value,
      target,
      { path: targetPath, document: targetDocument },
      instancePath,
      findings,
      depth + 1,
    );
    return;
  }

  const expectedTypes = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : [];
  if (expectedTypes.length && !expectedTypes.some(type => typeMatches(value, type))) {
    findings.push(`schema:${instancePath}:type`);
    return;
  }
  if ('const' in schema && canonical(value) !== canonical(schema.const))
    findings.push(`schema:${instancePath}:const`);
  if (schema.enum && !schema.enum.some(item => canonical(item) === canonical(value)))
    findings.push(`schema:${instancePath}:enum`);

  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength)
      findings.push(`schema:${instancePath}:minLength`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value))
      findings.push(`schema:${instancePath}:pattern`);
    if (schema.format && !validFormat(value, schema.format))
      findings.push(`schema:${instancePath}:format`);
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (schema.minimum !== undefined && value < schema.minimum)
      findings.push(`schema:${instancePath}:minimum`);
    if (schema.exclusiveMinimum !== undefined && value <= schema.exclusiveMinimum)
      findings.push(`schema:${instancePath}:exclusiveMinimum`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems)
      findings.push(`schema:${instancePath}:minItems`);
    if (schema.uniqueItems && new Set(value.map(canonical)).size !== value.length)
      findings.push(`schema:${instancePath}:uniqueItems`);
    if (schema.items)
      value.forEach((item, index) =>
        visit(item, schema.items, context, `${instancePath}/${index}`, findings, depth + 1),
      );
  }
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) findings.push(`schema:${instancePath}/${key}:required`);
    }
    const properties = schema.properties ?? {};
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(properties, key))
          findings.push(`schema:${instancePath}/${key}:additional`);
      }
    }
    for (const [key, childSchema] of Object.entries(properties)) {
      if (Object.hasOwn(value, key))
        visit(value[key], childSchema, context, `${instancePath}/${key}`, findings, depth + 1);
    }
  }
}

export function validateSchema(record, schemaFilename) {
  const schemaPath = path.resolve(schemaRoot, schemaFilename);
  const document = loadSchema(schemaPath);
  const findings = [];
  visit(record, document, { path: schemaPath, document }, '$', findings);
  return [...new Set(findings)].sort();
}
