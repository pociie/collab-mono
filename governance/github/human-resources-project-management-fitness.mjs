#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];
const registryPath = resolve(projectRoot, 'config/github/team-responsibility-registry.json');

if (!existsSync(registryPath)) {
  fail('missing config/github/team-responsibility-registry.json');
  finish();
}

const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
const expectedTeams = [
  'domain-agent-runtime',
  'domain-conversation',
  'domain-team-collaboration',
  'domain-workspace',
  'domain-evidence',
  'platform-extensions',
  'product-experience',
  'platform-engineering',
];
const requiredTeamHeadings = [
  '## Owned Outcome',
  '## Bootstrap People Responsibility',
  '## Current Source-Backed Knowledge',
  '## Vocabulary And Invariant Cues',
  '## Collaboration Intake And Refresh',
];

assert(
  registry.schemaVersion === 'github-team-responsibility-registry/v1',
  'unexpected team responsibility registry schemaVersion',
);
assert(registry.target?.organization === 'pociie', 'target organization must remain explicit');
assert(
  registry.target?.repository === 'pociie/collab-mono',
  'target repository must remain explicit',
);
assert(
  registry.target?.bootstrapGitHubLogin === 'judangs',
  'bootstrap login must use the verified organization member judangs',
);
assert(
  registry.target?.displayName === 'judang',
  'the requested display name judang must remain distinct from the GitHub login',
);

const teams = Array.isArray(registry.teams) ? registry.teams : [];
const teamSlugs = teams.map(team => team.slug);
assert(
  teams.length === expectedTeams.length,
  'exactly eight durable responsibility teams are required',
);
assert(teamSlugs.length === new Set(teamSlugs).size, 'team slugs must be unique');
assert(
  sameSet(teamSlugs, expectedTeams),
  `team slugs must match the accepted responsibility cells: ${expectedTeams.join(', ')}`,
);
assert(
  new Set(teams.map(team => team.projectValue)).size === teams.length,
  'Project Domain Team values must be unique',
);

for (const team of teams) {
  assert(
    team.bootstrapMaintainer === 'judangs',
    `${team.slug} bootstrap maintainer must be judangs`,
  );
  assert(team.domainSteward === 'judangs', `${team.slug} Domain Steward must be judangs`);
  assert(
    ['write', 'maintain'].includes(team.repositoryRole),
    `${team.slug} repositoryRole must be write or maintain`,
  );
  assert(
    Array.isArray(team.sourceResponsibilities) && team.sourceResponsibilities.length > 0,
    `${team.slug} must declare source responsibilities`,
  );
  for (const source of team.sourceResponsibilities ?? []) {
    assert(exists(source), `${team.slug} source responsibility does not exist: ${source}`);
  }
  assert(
    exists(team.knowledgeHome),
    `${team.slug} knowledge home does not exist: ${team.knowledgeHome}`,
  );
  if (exists(team.knowledgeHome)) {
    const content = read(team.knowledgeHome);
    for (const heading of requiredTeamHeadings) {
      assert(content.includes(heading), `${team.slug} knowledge home is missing ${heading}`);
    }
  }
}

assert(
  teams.find(team => team.slug === 'platform-engineering')?.repositoryRole === 'maintain',
  'platform-engineering must remain the Integration Owner cell with maintain access',
);
assert(
  registry.bootstrapRoleCandidates?.reviewPartner === null &&
    registry.bootstrapRoleCandidates?.reviewPartnerState ===
      'vacant-independent-review-unavailable',
  'independent Review Partner vacancy must remain explicit during bootstrap',
);
assert(
  registry.knowledgeInferencePolicy?.fixedProviderConsumerMatrix === false,
  'fixed provider-consumer matrices are prohibited',
);
assert(
  registry.knowledgeInferencePolicy?.selectSmallestCurrentContext === true,
  'knowledge inference must select the smallest current context',
);
assert(
  registry.knowledgeInferencePolicy?.humanConfirmationRequired === true,
  'AI mediation proposals require human confirmation',
);
assert(
  registry.knowledgeInferencePolicy?.noAutomaticEffects === true,
  'knowledge inference must not authorize automatic effects',
);
assert(
  registry.assignmentAdmissionPolicy?.automaticRoutingOnlyWhenExplicit === true &&
    registry.assignmentAdmissionPolicy?.explicitCommandAliases?.includes('/task-assignment') &&
    registry.assignmentAdmissionPolicy?.explicitCommandAliases?.includes('$task-assignment'),
  'automatic routing must require an exact explicit task-assignment alias',
);
assert(
  registry.assignmentAdmissionPolicy?.requesterOwnedDefault === true &&
    registry.assignmentAdmissionPolicy?.reviewPartnerMustBeIndependent === true,
  'ordinary work must remain requester-owned without weakening review independence',
);
assert(
  registry.assignmentAdmissionPolicy?.automaticGitHubIssueCreation === false &&
    registry.assignmentAdmissionPolicy?.automaticOrcaDispatch === false &&
    registry.assignmentAdmissionPolicy?.webhookExecution === false,
  'task admission must keep Issue creation, Orca dispatch, and webhook execution disabled',
);

const requiredDocuments = [
  'AGENTS.md',
  'docs/human-resources/README.md',
  'docs/human-resources/team-responsibility-registry.md',
  'docs/project-management/README.md',
  'docs/project-management/work-routing-and-role-assignment.md',
  'docs/project-management/task-assignment-and-local-execution.md',
  'docs/project-management/capacity-and-scheduling.md',
  'docs/project-management/team-knowledge-mediation.md',
  'docs/project-management/metrics-and-reconciliation.md',
  'docs/reference/operations/domain-team-work-category-operation.md',
  'docs/reference/operations/github-ui/README.md',
  'docs/reference/operations/github-ui/surface-map.md',
  'artifacts/knowledge/operations/team-knowledge-mediated-collaboration.md',
  'docs/project-management/examples/team-knowledge-mediation.example.json',
  'artifacts/agent-loop/work/issue-worktree-orchestration/team-work-admission/contract.md',
  'artifacts/agent-loop/work/issue-worktree-orchestration/team-work-admission/scripts/team_work_admission.py',
  'artifacts/agents/agent-operation/skill/task-assignment/SKILL.md',
  'artifacts/agents/agent-operation/skill/task-assignment/agents/openai.yaml',
  '.github/ISSUE_TEMPLATE/role-capacity-gap.yml',
];
for (const document of requiredDocuments) assert(exists(document), `missing contract: ${document}`);
assert(
  !exists('.agents'),
  'tracked .agents discovery copies are retired; canonical agent source belongs under artifacts/agents',
);

const agentRouting = read('AGENTS.md');
assert(
  agentRouting.includes('`docs/human-resources/**`') &&
    agentRouting.includes('`docs/project-management/**`'),
  'AGENTS.md must route human resources and project management separately',
);
assert(
  agentRouting.includes('/task-assignment') &&
    agentRouting.includes('$task-assignment') &&
    agentRouting.includes('requester'),
  'AGENTS.md must preserve the explicit-command and requester-owned boundary',
);

const projectUi = JSON.parse(read('config/github/project-ui.json'));
assert(
  projectUi.project?.readme.includes('docs/human-resources/README.md') &&
    projectUi.project?.readme.includes('docs/project-management/README.md'),
  'GitHub Project README desired state must link the HR and project-management UI counterparts',
);

const githubUiGuide = read('docs/reference/operations/github-ui/README.md');
const githubSurfaceMap = read('docs/reference/operations/github-ui/surface-map.md');
for (const content of [githubUiGuide, githubSurfaceMap]) {
  assert(
    content.includes('human-resources') && content.includes('project-management'),
    'GitHub UI guide and surface map must link both document counterparts',
  );
}
assert(
  projectUi.project?.readme.includes('no fixed team-pair matrix'),
  'GitHub Project README must expose the dynamic knowledge-mediation boundary',
);

const mediation = read('docs/project-management/team-knowledge-mediation.md');
assert(
  mediation.includes('does not maintain a canonical fixed table'),
  'project management must explicitly reject a canonical fixed team-pair table',
);
assert(
  mediation.includes('Knowledge Context Contract'),
  'team mediation must compose through the Knowledge Context Contract',
);
assert(
  mediation.includes('The inference output is a proposal.'),
  'AI inference must remain a non-authoritative proposal',
);

const operatingModel = read('docs/architecture/domain-team-operating-model.md');
assert(
  operatingModel.includes('### Knowledge-mediated interaction discovery'),
  'domain-team operating model must route interactions through team knowledge',
);
assert(
  !operatingModel.includes('### Current interaction map'),
  'the fixed current interaction map must not return',
);

for (const form of ['task.yml', 'feature.yml', 'docs.yml', 'bug.yml']) {
  const path = `.github/ISSUE_TEMPLATE/${form}`;
  const content = read(path);
  const occurrences = content.match(/^\s+id: team-knowledge-context$/gm)?.length ?? 0;
  assert(occurrences === 1, `${path} must contain exactly one team-knowledge-context field`);
  assert(
    content.includes('Owners/human confirmation:'),
    `${path} must expose the human confirmation owner`,
  );
}
const taskForm = read('.github/ISSUE_TEMPLATE/task.yml');
assert(
  taskForm.includes('id: assignment-mode') &&
    taskForm.includes('id: admission') &&
    taskForm.includes('/task-assignment'),
  'task Issue form must expose assignment mode and local admission evidence',
);

const pullRequestTemplate = read('.github/pull_request_template.md');
assert(
  pullRequestTemplate.includes('## Team Knowledge And Mediation'),
  'pull request template must expose team knowledge and mediation',
);
assert(
  pullRequestTemplate.includes('Alternatives / unknowns / confidence:'),
  'pull request template must expose uncertainty and alternatives',
);

const canonicalSkill = read('artifacts/agents/agent-operation/skill/task-assignment/SKILL.md');
const skillMetadata = read(
  'artifacts/agents/agent-operation/skill/task-assignment/agents/openai.yaml',
);
assert(
  canonicalSkill.includes('/task-assignment') && canonicalSkill.includes('$task-assignment'),
  'canonical task-assignment skill must name both explicit aliases',
);
assert(
  skillMetadata.includes('allow_implicit_invocation: false'),
  'task-assignment skill must prohibit implicit invocation',
);
assert(
  canonicalSkill.includes('Do not listen for or act on GitHub webhooks') &&
    canonicalSkill.includes('Do not create a provider Issue'),
  'task-assignment skill must preserve webhook and provider-effect boundaries',
);

const capacityGapForm = read('.github/ISSUE_TEMPLATE/role-capacity-gap.yml');
assert(
  capacityGapForm.includes('webhook execution and automatic dispatch remain disabled'),
  'capacity gap Issue form must preserve manual local operation',
);

const example = JSON.parse(
  read('docs/project-management/examples/team-knowledge-mediation.example.json'),
);
assert(
  example.schemaVersion === 'team-knowledge-mediation/v1' &&
    example.recordState === 'non-executable-example',
  'mediation example must remain explicitly non-executable',
);
assert(
  example.authority?.automaticAssignment === false &&
    example.authority?.automaticProviderEffect === false &&
    example.authority?.automaticKnowledgePublication === false,
  'mediation example must not imply assignment, provider, or publication authority',
);

finish();

function exists(path) {
  return typeof path === 'string' && existsSync(resolve(projectRoot, path));
}

function read(path) {
  return exists(path) ? readFileSync(resolve(projectRoot, path), 'utf8') : '';
}

function sameSet(left, right) {
  return left.length === right.length && left.every(value => right.includes(value));
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function fail(message) {
  failures.push(message);
}

function finish() {
  if (failures.length) {
    console.error('Human resources/project management fitness failed.');
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  console.log(`[human-resources-project-management-fitness] ok (${registry.teams.length} teams)`);
}
