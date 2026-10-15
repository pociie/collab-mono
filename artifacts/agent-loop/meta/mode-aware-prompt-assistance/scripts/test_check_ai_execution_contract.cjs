#!/usr/bin/env node

const assert = require('node:assert/strict');

// This meta-loop test validates compatibility across native artifact owners.

const {
  checkRepository,
  loadCatalogs,
  validateCatalogs,
} = require('./check_ai_execution_contract.cjs');

const repositoryResult = checkRepository();
assert.deepEqual(repositoryResult.issues, []);
assert.equal(repositoryResult.summary.modes, 6);
assert.equal(repositoryResult.summary.operationProfiles, 6);
assert.equal(repositoryResult.summary.routingDimensions, 29);
assert.equal(repositoryResult.summary.routingPurposeProfiles, 12);
assert.equal(repositoryResult.summary.routingModeProfiles, 6);
assert.equal(repositoryResult.summary.routingArchitectureProfiles, 6);
assert.equal(repositoryResult.summary.routingDecisionIndicators, 11);
assert.equal(repositoryResult.summary.commandCapabilityFamilies, 11);
assert.equal(repositoryResult.summary.capabilities, 16);
assert.equal(repositoryResult.summary.evidenceTiers, 5);
assert.equal(repositoryResult.summary.modelQualityClasses, 3);
assert.equal(repositoryResult.summary.reasoningEfforts, 6);
assert.equal(repositoryResult.summary.providerModels, 3);

const invalidCatalogs = structuredClone(loadCatalogs());
invalidCatalogs.modes.modes[0].candidateCapabilities.push('unknown_capability');
invalidCatalogs.evidence.tiers[0].requiredKinds.push('unknown_evidence');
invalidCatalogs.modelPolicy.authorityEffect = 'grant';
invalidCatalogs.openaiModels.aliases['broken-alias'] = 'unknown-model';
invalidCatalogs.openaiModels.models[0].qualityClass = 'unknown-quality';
invalidCatalogs.openaiModels.models[0].pricing.standard.short.input = -1;
invalidCatalogs.modes.operationCatalogRef = 'artifacts/loop-architecture/package/missing.json';
invalidCatalogs.modes.transitionContractRef = 'artifacts/loop-architecture/package/missing.md';
invalidCatalogs.operations.transitionContractRef = 'artifacts/loop-architecture/package/missing.md';
invalidCatalogs.operations.modeProfiles[0].commandCapabilityFamilyIds.push('unknown_family');
invalidCatalogs.operations.modeProfiles[0].precedence = 1;
invalidCatalogs.operations.requiredNonCommunicationContextKinds[0] = 'owner_source_refs';
invalidCatalogs.operations.externalToolResolution.profileOwnerRoot = 'artifacts/knowledge/tools';
invalidCatalogs.operations.commandCapabilityFamilies[0].toolProfileRefs = [
  'knowledge:tool:codex-cli',
];
invalidCatalogs.operations.modeProfiles[1].entryHookRefs.push(
  'artifacts/loop-architecture/hooks/missing.md',
);
invalidCatalogs.operations.modeProfiles[1].contextPolicy = 'selected_session_context';
invalidCatalogs.operations.modeProfiles[2].conditionalPatterns.push('unknown_pattern');
invalidCatalogs.operations.modeProfiles[3].authorityEffect = 'grant';
invalidCatalogs.operations.modeProfiles[4].commands = ['git status'];
invalidCatalogs.operations.modeProfiles[5].selection.conditionalRequirements[0].requires = [];
invalidCatalogs.operations.routingPolicyRef = 'artifacts/loop-architecture/package/missing.json';
invalidCatalogs.operations.transitionPolicy.revisionFenceRequired = false;
invalidCatalogs.routing.authorityEffect = 'grant';
invalidCatalogs.routing.routingDimensions.find(
  dimension => dimension.id === 'work_purpose',
).values = [];
invalidCatalogs.routing.workPurposeProfiles[0].eligibleModeIds.push('unknown_mode');
invalidCatalogs.routing.modeRoutingProfiles[0].escalationTargets.push('orchestration');
invalidCatalogs.routing.architectureRoutingProfiles[0].compatibleModeIds = ['communication'];
invalidCatalogs.routing.architectureRoutingProfiles[1].minimumActivationEvidence = [];
invalidCatalogs.routing.decisionIndicators[0].perspective = 'authority';
invalidCatalogs.routing.decisionIndicators[1].id = 'route_score';
invalidCatalogs.routing.decisionPolicy.modeBeforeArchitecture = false;
invalidCatalogs.routing.decisionPolicy.nonCompensatoryBlockers = [];
invalidCatalogs.routing.commands = ['route automatically'];

const invalidResult = validateCatalogs(invalidCatalogs);
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown capability')));
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown evidence kind')));
assert.ok(invalidResult.issues.some(issue => issue.includes('authorityEffect must be none')));
assert.ok(invalidResult.issues.some(issue => issue.includes('references unknown model')));
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown quality class')));
assert.ok(invalidResult.issues.some(issue => issue.includes('invalid standard/short/input rate')));
assert.ok(invalidResult.issues.some(issue => issue.includes('operationCatalogRef')));
assert.ok(invalidResult.issues.some(issue => issue.includes('transitionContractRef')));
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown command family')));
assert.ok(invalidResult.issues.some(issue => issue.includes('incorrect fixed precedence')));
assert.ok(invalidResult.issues.some(issue => issue.includes('minimum non-communication context')));
assert.ok(invalidResult.issues.some(issue => issue.includes('defer external provider discovery')));
assert.ok(
  invalidResult.issues.some(issue => issue.includes('must not embed provider toolProfileRefs')),
);
assert.ok(invalidResult.issues.some(issue => issue.includes('unresolved hook')));
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown pattern')));
assert.ok(invalidResult.issues.some(issue => issue.includes('must not grant authority')));
assert.ok(
  invalidResult.issues.some(issue => issue.includes('embeds exact command field commands')),
);
assert.ok(invalidResult.issues.some(issue => issue.includes('incorrect conditional requirements')));
assert.ok(invalidResult.issues.some(issue => issue.includes('incorrect context or plan policy')));
assert.ok(invalidResult.issues.some(issue => issue.includes('routingPolicyRef')));
assert.ok(invalidResult.issues.some(issue => issue.includes('revision fencing')));
assert.ok(
  invalidResult.issues.some(issue => issue.includes('routing policy catalog authorityEffect')),
);
assert.ok(invalidResult.issues.some(issue => issue.includes('work_purpose requires values')));
assert.ok(invalidResult.issues.some(issue => issue.includes('references unknown mode')));
assert.ok(invalidResult.issues.some(issue => issue.includes('is not a mode transition')));
assert.ok(invalidResult.issues.some(issue => issue.includes('incorrect mode compatibility')));
assert.ok(invalidResult.issues.some(issue => issue.includes('requires minimumActivationEvidence')));
assert.ok(invalidResult.issues.some(issue => issue.includes('unknown perspective')));
assert.ok(invalidResult.issues.some(issue => issue.includes('canonical decision indicators')));
assert.ok(invalidResult.issues.some(issue => issue.includes('modeBeforeArchitecture=true')));
assert.ok(invalidResult.issues.some(issue => issue.includes('requires nonCompensatoryBlockers')));
assert.ok(
  invalidResult.issues.some(issue => issue.includes('canonical non-compensatory blockers')),
);
assert.ok(
  invalidResult.issues.some(issue => issue.includes('embeds exact command field commands')),
);

process.stdout.write('AI execution contract checker tests passed.\n');
