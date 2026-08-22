'use strict';

function same(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function typeMatches(value, type) {
  if (type === 'null') return value === null;
  if (type === 'array') return Array.isArray(value);
  if (type === 'object')
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  if (type === 'integer') return Number.isInteger(value);
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value);
  return typeof value === type;
}

function resolve(root, ref) {
  if (!ref.startsWith('#/')) throw new Error(`unsupported schema ref ${ref}`);
  return ref
    .slice(2)
    .split('/')
    .reduce((value, raw) => value[raw.replace(/~1/g, '/').replace(/~0/g, '~')], root);
}

function validateJsonSchema(value, schema, root = schema, pointer = '$', errors = []) {
  if (schema.$ref)
    return validateJsonSchema(value, resolve(root, schema.$ref), root, pointer, errors);
  if (Object.prototype.hasOwnProperty.call(schema, 'const') && !same(value, schema.const))
    errors.push(`${pointer}: must equal ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.some(candidate => same(value, candidate)))
    errors.push(`${pointer}: must be an allowed value`);
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some(type => typeMatches(value, type))) {
      errors.push(`${pointer}: must have type ${types.join('|')}`);
      return errors;
    }
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength)
      errors.push(`${pointer}: shorter than ${schema.minLength}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value))
      errors.push(`${pointer}: does not match ${schema.pattern}`);
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum)
      errors.push(`${pointer}: less than ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum)
      errors.push(`${pointer}: greater than ${schema.maximum}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems)
      errors.push(`${pointer}: fewer than ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems)
      errors.push(`${pointer}: more than ${schema.maxItems} items`);
    if (
      schema.uniqueItems &&
      new Set(value.map(item => JSON.stringify(item))).size !== value.length
    )
      errors.push(`${pointer}: items not unique`);
    if (schema.items)
      value.forEach((item, index) =>
        validateJsonSchema(item, schema.items, root, `${pointer}[${index}]`, errors),
      );
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required || [])
      if (!Object.prototype.hasOwnProperty.call(value, key))
        errors.push(`${pointer}.${key}: required`);
    if (schema.additionalProperties === false)
      for (const key of Object.keys(value))
        if (!Object.prototype.hasOwnProperty.call(schema.properties || {}, key))
          errors.push(`${pointer}.${key}: unexpected`);
    for (const [key, childSchema] of Object.entries(schema.properties || {}))
      if (Object.prototype.hasOwnProperty.call(value, key))
        validateJsonSchema(value[key], childSchema, root, `${pointer}.${key}`, errors);
  }
  return errors;
}

module.exports = { validateJsonSchema };
