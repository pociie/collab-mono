import { createHash } from 'node:crypto';

const HASH_PATTERN = /^sha256:[a-f0-9]{64}$/;

export function validateComponentRecipeSourceProjection(value, pointer, candidateId, sink) {
  if (value?.operationKind !== 'component-recipe') return false;

  const pin = value.componentRecipeApprovalPin;
  const mapping = value.componentRecipeSourceMapping;
  requireObject(pin, `${pointer}.componentRecipeApprovalPin`, sink);
  requireObject(mapping, `${pointer}.componentRecipeSourceMapping`, sink);
  if (!pin || typeof pin !== 'object' || Array.isArray(pin)) return true;
  if (!mapping || typeof mapping !== 'object' || Array.isArray(mapping)) return true;

  requireEqual(
    pin.schemaVersion,
    'design-editor/component-recipe-approval-pin/v1',
    `${pointer}.componentRecipeApprovalPin.schemaVersion`,
    sink,
  );
  requireEqual(
    pin.candidateId,
    candidateId,
    `${pointer}.componentRecipeApprovalPin.candidateId`,
    sink,
  );
  requireHash(
    pin.candidateIdentityHash,
    `${pointer}.componentRecipeApprovalPin.candidateIdentityHash`,
    sink,
  );
  requireHash(pin.writeScopeHash, `${pointer}.componentRecipeApprovalPin.writeScopeHash`, sink);
  requireHash(pin.recipeHash, `${pointer}.componentRecipeApprovalPin.recipeHash`, sink);
  requireHash(pin.manifestHash, `${pointer}.componentRecipeApprovalPin.manifestHash`, sink);
  requireString(
    pin.sourceMappingRevision,
    `${pointer}.componentRecipeApprovalPin.sourceMappingRevision`,
    sink,
  );

  requireEqual(
    mapping.schemaVersion,
    'design-editor/component-recipe-source-mapping/v1',
    `${pointer}.componentRecipeSourceMapping.schemaVersion`,
    sink,
  );
  requireString(mapping.mapperId, `${pointer}.componentRecipeSourceMapping.mapperId`, sink);
  requireString(
    mapping.sourceMappingRevision,
    `${pointer}.componentRecipeSourceMapping.sourceMappingRevision`,
    sink,
  );
  requireHash(
    mapping.operationHash,
    `${pointer}.componentRecipeSourceMapping.operationHash`,
    sink,
  );
  requireString(
    mapping.sourceAdapter,
    `${pointer}.componentRecipeSourceMapping.sourceAdapter`,
    sink,
  );
  requireString(mapping.targetFile, `${pointer}.componentRecipeSourceMapping.targetFile`, sink);
  requireStringArray(
    mapping.writeScopes,
    `${pointer}.componentRecipeSourceMapping.writeScopes`,
    sink,
  );
  requireObject(mapping.operation, `${pointer}.componentRecipeSourceMapping.operation`, sink);

  if (value.value !== pin.candidateIdentityHash) {
    sink.push(
      errorAt(
        `${pointer}.value`,
        'Component recipe candidate value must equal its pinned candidate identity hash.',
      ),
    );
  }
  if (pin.sourceMappingRevision !== mapping.sourceMappingRevision) {
    sink.push(
      errorAt(
        `${pointer}.componentRecipeApprovalPin.sourceMappingRevision`,
        'Component recipe approval pin and source mapping revision must match.',
      ),
    );
  }
  if (value.sourceAdapter !== mapping.sourceAdapter) {
    sink.push(
      errorAt(
        `${pointer}.sourceAdapter`,
        'Component recipe source adapter must match the app-owned mapping.',
      ),
    );
  }
  if (value.targetFile !== mapping.targetFile) {
    sink.push(
      errorAt(
        `${pointer}.targetFile`,
        'Component recipe target file must match the app-owned mapping.',
      ),
    );
  }

  if (Array.isArray(mapping.writeScopes)) {
    const sortedScopes = [...new Set(mapping.writeScopes)].sort();
    if (
      sortedScopes.length !== mapping.writeScopes.length ||
      !mapping.writeScopes.every((scope, index) => scope === sortedScopes[index])
    ) {
      sink.push(
        errorAt(
          `${pointer}.componentRecipeSourceMapping.writeScopes`,
          'Component recipe write scopes must be sorted and unique.',
        ),
      );
    }
    if (!mapping.writeScopes.includes(mapping.targetFile)) {
      sink.push(
        errorAt(
          `${pointer}.componentRecipeSourceMapping.writeScopes`,
          'Component recipe write scopes must contain the mapped target file.',
        ),
      );
    }
    if (HASH_PATTERN.test(pin.writeScopeHash ?? '')) {
      requireEqual(
        pin.writeScopeHash,
        canonicalHash(sortedScopes),
        `${pointer}.componentRecipeApprovalPin.writeScopeHash`,
        sink,
      );
    }
  }

  const operation = mapping.operation;
  if (operation && typeof operation === 'object' && !Array.isArray(operation)) {
    requireEqual(
      operation.kind,
      'set-registered-component-recipe-default',
      `${pointer}.componentRecipeSourceMapping.operation.kind`,
      sink,
    );
    requireEqual(
      operation.adapterId,
      mapping.sourceAdapter,
      `${pointer}.componentRecipeSourceMapping.operation.adapterId`,
      sink,
    );
    requireEqual(
      operation.targetFile,
      mapping.targetFile,
      `${pointer}.componentRecipeSourceMapping.operation.targetFile`,
      sink,
    );
    requireEqual(
      operation.recipeId,
      value.property,
      `${pointer}.componentRecipeSourceMapping.operation.recipeId`,
      sink,
    );
    requireObject(
      operation.compiledProps,
      `${pointer}.componentRecipeSourceMapping.operation.compiledProps`,
      sink,
    );
    validateCompiledProps(
      operation.compiledProps,
      `${pointer}.componentRecipeSourceMapping.operation.compiledProps`,
      sink,
    );
    if (HASH_PATTERN.test(mapping.operationHash ?? '')) {
      requireEqual(
        mapping.operationHash,
        canonicalHash(operation),
        `${pointer}.componentRecipeSourceMapping.operationHash`,
        sink,
      );
    }
  }
  return true;
}

function validateCompiledProps(value, pointer, sink) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  if (Object.keys(value).length === 0) {
    sink.push(errorAt(pointer, 'Component recipe compiled props must not be empty.'));
  }
  for (const [key, child] of Object.entries(value)) {
    if (
      !['string', 'number', 'boolean'].includes(typeof child) ||
      (typeof child === 'number' && !Number.isFinite(child))
    ) {
      sink.push(errorAt(`${pointer}.${key}`, 'Expected a finite JSON primitive.'));
    }
  }
}

function canonicalHash(value) {
  return `sha256:${createHash('sha256').update(JSON.stringify(sortJson(value))).digest('hex')}`;
}

function sortJson(value) {
  if (Array.isArray(value)) return value.map(sortJson);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortJson(child)]),
  );
}

function requireObject(value, pointer, sink) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    sink.push(errorAt(pointer, 'Expected object.'));
  }
}

function requireString(value, pointer, sink) {
  if (typeof value !== 'string' || value.length === 0) {
    sink.push(errorAt(pointer, 'Expected non-empty string.'));
  }
}

function requireStringArray(value, pointer, sink) {
  if (!Array.isArray(value) || value.length === 0) {
    sink.push(errorAt(pointer, 'Expected a non-empty string array.'));
    return;
  }
  value.forEach((child, index) => requireString(child, `${pointer}[${index}]`, sink));
}

function requireHash(value, pointer, sink) {
  if (typeof value !== 'string' || !HASH_PATTERN.test(value)) {
    sink.push(errorAt(pointer, 'Expected canonical sha256 hash.'));
  }
}

function requireEqual(actual, expected, pointer, sink) {
  if (actual !== expected) {
    sink.push(
      errorAt(pointer, `Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`),
    );
  }
}

function errorAt(path, message) {
  return { path, message };
}
