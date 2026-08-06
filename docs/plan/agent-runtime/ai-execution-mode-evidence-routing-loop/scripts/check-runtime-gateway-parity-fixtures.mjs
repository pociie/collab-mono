import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const loopRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = resolve(loopRoot, '../../../..');
const fixture = json('contracts/runtime-gateway-parity-fixtures-v1.json');
const routingCorpus = json('contracts/routing-acceptance-corpus-v1.json');
const modeCatalog = jsonFromRepository(
  'artifacts/loop-architecture/package/ai-execution-mode-catalog.json',
);
const capabilityCatalog = jsonFromRepository(
  'artifacts/loop-architecture/package/runtime-capability-catalog.json',
);

const paths = {
  runtimeMode:
    'apps/components/core-domain/agent-runtime/domain/execution-mode/harness-execution-mode.ts',
  runtimePolicy:
    'apps/components/core-domain/agent-runtime/domain/execution-mode/runtime-mode-policy.ts',
  runtimeTransition:
    'apps/components/core-domain/agent-runtime/domain/execution-mode/runtime-mode-transition.ts',
  conversationPurpose:
    'apps/components/core-domain/conversation/domain/input/conversation-purpose.ts',
  gatewayMode:
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/shadow-mode/prompt-run-shadow-mode-selector.ts',
  gatewayMaterial:
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/shadow-mode/prompt-run-shadow-runtime-material.ts',
  gatewayMismatch:
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/shadow-mode/prompt-run-shadow-mismatch-classifier.ts',
  structuredRoute:
    'apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/route/prompt-run-structured-route-prompt.ts',
};

const issues = [];
const actual = {
  catalogModes: modeCatalog.modes.map(mode => mode.id),
  runtimeModes: constStrings(paths.runtimeMode, 'HARNESS_EXECUTION_MODES'),
  gatewayModes: unionStrings(paths.gatewayMode, 'PromptRunShadowMode'),
  conversationPurposes: unionStrings(paths.conversationPurpose, 'ConversationPurpose'),
  catalogWorkPurposes: modeCatalog.workPurposes,
  catalogWorkstreams: fixture.sourceSnapshots.catalogWorkstreams,
  runtimeWorkstreams: constStrings(paths.runtimePolicy, 'RUNTIME_WORKSTREAM_CAPABILITIES'),
  gatewayWorkstreams: unionStrings(paths.gatewayMaterial, 'PromptRunShadowWorkstream'),
  catalogCapabilities: capabilityCatalog.capabilities.map(capability => capability.id),
  runtimeCapabilities: constStrings(paths.runtimePolicy, 'RUNTIME_CAPABILITY_IDS'),
  gatewayCapabilities: unionStrings(paths.gatewayMaterial, 'PromptRunShadowCapabilityId'),
  gatewayMismatchCategories: unionStrings(paths.gatewayMismatch, 'PromptRunShadowMismatchCategory'),
  structuredRouterFields: schemaRequiredFields(paths.structuredRoute),
};

for (const [key, expected] of Object.entries(fixture.sourceSnapshots)) {
  if (!same(expected, actual[key])) issues.push(`source snapshot drift: ${key}`);
}

const artifactTransitions = Object.fromEntries(
  modeCatalog.modes.map(mode => [mode.id, mode.transitionTargets]),
);
const runtimeTransitions = constStringArrayRecord(
  paths.runtimeTransition,
  'RUNTIME_MODE_TRANSITION_TARGETS',
);
if (!same(fixture.transitionTargets, artifactTransitions)) {
  issues.push('fixture transition targets differ from the artifact catalog');
}
if (!same(fixture.transitionTargets, runtimeTransitions)) {
  issues.push('runtime transition targets differ from the classified fixture');
}

const corpusWorkstreams = [
  ...new Set(
    routingCorpus.fixtures.flatMap(item =>
      item.expectedSlices.flatMap(slice => slice.workstreams ?? []),
    ),
  ),
].sort();
if (!same([...fixture.sourceSnapshots.catalogWorkstreams].sort(), corpusWorkstreams)) {
  issues.push('frozen workstream target differs from the routing acceptance corpus');
}

const observedDimensions = new Set(fixture.fixtures.map(item => item.dimension));
for (const dimension of fixture.requiredDimensions) {
  if (!observedDimensions.has(dimension)) issues.push(`missing parity dimension: ${dimension}`);
}

const fixtureIds = new Set();
for (const item of fixture.fixtures) {
  if (!item.id || fixtureIds.has(item.id))
    issues.push(`invalid or duplicate fixture id: ${item.id}`);
  fixtureIds.add(item.id);
  if (!item.classification || !item.owner || !item.resolutionPhase) {
    issues.push(`incomplete ownership/classification: ${item.id}`);
  }
  if (typeof item.activationBlock !== 'boolean') issues.push(`missing activationBlock: ${item.id}`);
}

const missingWorkstreams = fixture.sourceSnapshots.catalogWorkstreams.filter(
  value => !fixture.sourceSnapshots.runtimeWorkstreams.includes(value),
);
const workstreamFixture = fixture.fixtures.find(item => item.id === 'workstream-values');
if (!same(missingWorkstreams, workstreamFixture?.missingRuntimeValues)) {
  issues.push('workstream mismatch fixture does not classify every missing runtime value');
}

const routerFixture = fixture.fixtures.find(item => item.id === 'structured-router-authority');
for (const field of [
  'actionAuthority',
  'selectedAgentIds',
  'recommendedModelTier',
  'workflowTopology',
]) {
  if (!routerFixture?.unsafeFields?.includes(field)) {
    issues.push(`structured router authority fixture misses ${field}`);
  }
}

const blocking = fixture.fixtures.filter(item => item.activationBlock);
const transitionPairs = actual.catalogModes.flatMap(priorMode =>
  actual.catalogModes.map(requestedMode => ({
    priorMode,
    requestedMode,
    classification: fixture.transitionTargets[priorMode]?.includes(requestedMode)
      ? 'catalog_allowed'
      : 'catalog_blocked',
  })),
);
for (const mode of actual.catalogModes) {
  const pairs = transitionPairs.filter(pair => pair.priorMode === mode);
  if (!pairs.some(pair => pair.classification === 'catalog_allowed')) {
    issues.push(`missing allowed transition coverage from ${mode}`);
  }
  if (!pairs.some(pair => pair.classification === 'catalog_blocked')) {
    issues.push(`missing blocked transition coverage from ${mode}`);
  }
}
const report = {
  fixtureVersion: fixture.fixtureVersion,
  status: issues.length === 0 ? 'classified_with_blockers' : 'invalid',
  fixtureCount: fixture.fixtures.length,
  dimensions: [...observedDimensions].sort(),
  blockingFixtureIds: blocking.map(item => item.id),
  alignedModeValues:
    same(actual.catalogModes, actual.runtimeModes) &&
    same(actual.catalogModes, actual.gatewayModes),
  alignedCapabilityValues:
    same(actual.catalogCapabilities, actual.runtimeCapabilities) &&
    same(actual.catalogCapabilities, actual.gatewayCapabilities),
  alignedTransitionTargets: same(artifactTransitions, runtimeTransitions),
  transitionPairCoverage: {
    total: transitionPairs.length,
    allowed: transitionPairs.filter(pair => pair.classification === 'catalog_allowed').length,
    blocked: transitionPairs.filter(pair => pair.classification === 'catalog_blocked').length,
    allPairsClassified: transitionPairs.length === actual.catalogModes.length ** 2,
  },
  issues,
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
process.exitCode = issues.length === 0 ? 0 : 1;

function json(relativePath) {
  return JSON.parse(readFileSync(resolve(loopRoot, relativePath), 'utf8'));
}

function jsonFromRepository(relativePath) {
  return JSON.parse(readFileSync(resolve(repositoryRoot, relativePath), 'utf8'));
}

function source(relativePath) {
  const absolutePath = resolve(repositoryRoot, relativePath);
  return ts.createSourceFile(
    absolutePath,
    readFileSync(absolutePath, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
}

function constStrings(relativePath, name) {
  return expressionValue(variable(relativePath, name));
}

function constStringArrayRecord(relativePath, name) {
  return expressionValue(variable(relativePath, name));
}

function variable(relativePath, name) {
  const file = source(relativePath);
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === name) {
        if (!declaration.initializer) throw new Error(`${name} has no initializer`);
        return declaration.initializer;
      }
    }
  }
  throw new Error(`missing variable ${name} in ${relativePath}`);
}

function unionStrings(relativePath, name) {
  const file = source(relativePath);
  const alias = file.statements.find(
    statement => ts.isTypeAliasDeclaration(statement) && statement.name.text === name,
  );
  if (!alias || !ts.isTypeAliasDeclaration(alias)) {
    throw new Error(`missing type alias ${name} in ${relativePath}`);
  }
  const nodes = ts.isUnionTypeNode(alias.type) ? alias.type.types : [alias.type];
  return nodes.map(node => {
    if (!ts.isLiteralTypeNode(node) || !ts.isStringLiteral(node.literal)) {
      throw new Error(`${name} must be a string-literal union`);
    }
    return node.literal.text;
  });
}

function schemaRequiredFields(relativePath) {
  const file = source(relativePath);
  let required;
  const visit = node => {
    if (
      ts.isPropertyAssignment(node) &&
      propertyName(node.name) === 'required' &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      required = expressionValue(node.initializer);
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  if (!required) throw new Error(`missing structured route required fields in ${relativePath}`);
  return required;
}

function expressionValue(node) {
  if (
    ts.isAsExpression(node) ||
    ts.isTypeAssertionExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isParenthesizedExpression(node)
  ) {
    return expressionValue(node.expression);
  }
  if (ts.isCallExpression(node)) {
    if (node.arguments.length !== 1) throw new Error('unsupported call expression');
    return expressionValue(node.arguments[0]);
  }
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(expressionValue);
  if (ts.isObjectLiteralExpression(node)) {
    return Object.fromEntries(
      node.properties.map(property => {
        if (!ts.isPropertyAssignment(property)) throw new Error('unsupported object property');
        return [propertyName(property.name), expressionValue(property.initializer)];
      }),
    );
  }
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  throw new Error(`unsupported source expression: ${ts.SyntaxKind[node.kind]}`);
}

function propertyName(node) {
  if (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) {
    return node.text;
  }
  throw new Error('unsupported property name');
}

function same(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}
