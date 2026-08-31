import { ciPipeline, validatePipelineDefinition } from './definition.mjs';

export function renderWoodpeckerPipeline(pipeline = ciPipeline) {
  const definitionFailures = validatePipelineDefinition(pipeline);
  if (definitionFailures.length > 0) {
    throw new Error(`Invalid CI pipeline definition:\n- ${definitionFailures.join('\n- ')}`);
  }

  const woodpeckerProfiles = Object.values(pipeline.profiles).filter(
    profile => profile.woodpeckerWhen.length > 0,
  );
  const workflowConditions = woodpeckerProfiles.flatMap(profile => profile.woodpeckerWhen);

  const lines = [
    ...renderWhen(workflowConditions),
    '',
    'clone:',
    '  git:',
    '    image: woodpeckerci/plugin-git',
    '    settings:',
    '      ref: ${CI_COMMIT_REF}',
    '      partial: false',
    '      depth: 64',
    '      lfs: false',
    '      merge-pull-request: true',
    '      git-user-name: woodpecker-ci',
    '      git-user-email: woodpecker-ci@localhost',
    '',
    'labels:',
    '  backend: docker',
    '',
    'steps:',
    '  - name: install',
    `    image: ${pipeline.nodeImage}`,
    '    depends_on: []',
    '    commands:',
    '      - node --version',
    '      - npm --version',
    '      - if [ "$${CI_PIPELINE_EVENT}" != "pull_request" ]; then git reset --hard "$${CI_COMMIT_SHA}"; fi',
    '      - npm ci',
    '      - node config/cicd/scripts/pipeline/prepare-pipeline.mjs',
  ];

  for (const task of pipeline.tasks) {
    lines.push(
      '',
      `  - name: ${task.id}`,
      `    image: ${pipeline.nodeImage}`,
      '    depends_on:',
      ...task.dependsOn.map(dependency => `      - ${dependency}`),
      '    failure: ignore',
      '    environment:',
      '      TURBO_TOKEN:',
      '        from_secret: turbo_token',
      '      TURBO_TEAM:',
      '        from_secret: turbo_team',
    );
    if (task.githubToken) {
      lines.push(
        '      GITHUB_AUTH_TOKEN:',
        '        from_secret: github_token',
        "      GOVERNANCE_REQUIRE_POLICY_CLI: '1'",
        "      GOVERNANCE_OPENSSF_RUN_CONTEXT: 'woodpecker'",
      );
    }
    lines.push(
      '    commands:',
      `      - node config/cicd/scripts/pipeline/run-task.mjs ${task.id}`,
    );
    const taskConditions = woodpeckerProfiles
      .filter(profile => task.profiles.includes(profile.id))
      .flatMap(profile => profile.woodpeckerWhen);
    if (taskConditions.length !== workflowConditions.length) {
      lines.push(...renderWhen(taskConditions, '    '));
    }
  }

  lines.push(
    '',
    `  - name: ${pipeline.finalStep.id}`,
    `    image: ${pipeline.nodeImage}`,
    '    depends_on:',
    ...pipeline.tasks.flatMap(task => {
      const isConditional = !woodpeckerProfiles.every(profile =>
        task.profiles.includes(profile.id),
      );
      return isConditional
        ? [`      - name: ${task.id}`, '        optional: true']
        : [`      - ${task.id}`];
    }),
    '    commands:',
    `      - ${pipeline.finalStep.command.join(' ')}`,
  );

  return `${lines.join('\n')}\n`;
}

function renderWhen(conditions, indent = '') {
  const lines = [`${indent}when:`];
  for (const condition of conditions) {
    lines.push(`${indent}  - event: ${condition.event}`);
    if (condition.branch) lines.push(`${indent}    branch: ${condition.branch}`);
  }
  return lines;
}
