const cicdScriptRoot = 'config/cicd/scripts';
const deployScriptRoot = 'config/deploy/scripts';

const cicdFamilyScript = (family, fileName) => `${cicdScriptRoot}/${family}/${fileName}`;
const cicdReportScript = fileName => `${cicdScriptRoot}/reports/${fileName}`;
const deployScript = fileName => `${deployScriptRoot}/${fileName}`;

export const cicdScripts = {
  deploy: {
    validateTarget: deployScript('validate-target.mjs'),
  },
  core: {
    runCommand: cicdFamilyScript('core', 'run-command.mjs'),
    runQuality: cicdFamilyScript('core', 'run-quality.mjs'),
    runTypecheck: cicdFamilyScript('core', 'run-typecheck.mjs'),
    runTest: cicdFamilyScript('core', 'run-test.mjs'),
    runBuild: cicdFamilyScript('core', 'run-build.mjs'),
    runCoverage: cicdFamilyScript('core', 'run-coverage.mjs'),
    assertHttpResponse: cicdFamilyScript('core', 'assert-http-response.mjs'),
    waitOnHttp: cicdFamilyScript('core', 'wait-on-http.mjs'),
    waitOnGrpc: cicdFamilyScript('core', 'wait-on-grpc.mjs'),
  },
  localSmoke: {
    checkLocalPrerequisites: cicdFamilyScript('local-smoke', 'check-local-prerequisites.mjs'),
    auditMainLocalSmokeReadiness: cicdFamilyScript(
      'local-smoke',
      'audit-main-local-smoke-readiness.mjs',
    ),
    cleanupLocalSmokePortConflicts: cicdFamilyScript(
      'local-smoke',
      'cleanup-local-smoke-port-conflicts.mjs',
    ),
    runMainLocalSmoke: cicdFamilyScript('local-smoke', 'run-main-local-smoke.mjs'),
    runDaprSmoke: cicdFamilyScript('local-smoke', 'run-dapr-smoke.mjs'),
    runSmokeCommand: cicdFamilyScript('local-smoke', 'run-smoke-command.mjs'),
    startLocalServices: cicdFamilyScript('local-smoke', 'start-local-services.mjs'),
    stopLocalServices: cicdFamilyScript('local-smoke', 'stop-local-services.mjs'),
    localServiceCommon: cicdFamilyScript('local-smoke', 'local-service-common.mjs'),
  },
  localDeploy: {
    deployLocalRuntime: deployScript('deploy-local-runtime.mjs'),
    validateLocalDeployReport: deployScript('validate-local-deploy-report.mjs'),
  },
  woodpecker: {
    validateBranchFlowPolicy: cicdFamilyScript('woodpecker', 'validate-branch-flow-policy.mjs'),
    validateWorkflows: cicdFamilyScript('woodpecker', 'validate-woodpecker-workflows.mjs'),
    validateRequiredChecks: cicdFamilyScript(
      'woodpecker',
      'validate-woodpecker-required-checks.mjs',
    ),
    validateEnv: cicdFamilyScript('woodpecker', 'validate-woodpecker-env.mjs'),
    manageDocker: cicdFamilyScript('woodpecker', 'manage-woodpecker-docker.mjs'),
    runLocalAgent: cicdFamilyScript('woodpecker', 'run-woodpecker-local-agent.mjs'),
    stopLocalAgent: cicdFamilyScript('woodpecker', 'stop-woodpecker-local-agent.mjs'),
    startPublicTunnel: cicdFamilyScript('woodpecker', 'start-woodpecker-public-tunnel.mjs'),
    stopPublicTunnel: cicdFamilyScript('woodpecker', 'stop-woodpecker-public-tunnel.mjs'),
    describeGithubOauth: cicdFamilyScript('woodpecker', 'describe-woodpecker-github-oauth.mjs'),
    generateAgentSecret: cicdFamilyScript('woodpecker', 'generate-woodpecker-agent-secret.mjs'),
    verifyRepository: cicdFamilyScript('woodpecker', 'verify-woodpecker-repository.mjs'),
    verifyGithubStatus: cicdFamilyScript('woodpecker', 'verify-github-woodpecker-status.mjs'),
  },
  woodpeckerSecrets: {
    common: cicdFamilyScript('woodpecker-secrets', 'woodpecker-secret-common.mjs'),
    triggerVercelSecretSync: cicdFamilyScript(
      'woodpecker-secrets',
      'trigger-vercel-woodpecker-secret-sync.mjs',
    ),
    validateRepositorySecrets: cicdFamilyScript(
      'woodpecker-secrets',
      'validate-woodpecker-repository-secrets.mjs',
    ),
  },
  vercel: {
    cliCommon: cicdFamilyScript('vercel', 'vercel-cli-common.mjs'),
    validateEnvManifest: cicdFamilyScript('vercel', 'validate-vercel-env-manifest.mjs'),
    auditEnv: cicdFamilyScript('vercel', 'audit-vercel-env.mjs'),
    runWithEnv: cicdFamilyScript('vercel', 'run-with-vercel-env.mjs'),
    updateWoodpeckerGatewayOrigin: cicdFamilyScript(
      'vercel',
      'update-woodpecker-gateway-origin.mjs',
    ),
    validateWoodpeckerGateway: cicdFamilyScript('vercel', 'validate-woodpecker-gateway.mjs'),
    ensureWoodpeckerGatewayOrigin: cicdFamilyScript(
      'vercel',
      'ensure-woodpecker-gateway-origin.mjs',
    ),
  },
  remoteCache: {
    auditTurborepoCi: cicdFamilyScript('remote-cache', 'audit-turborepo-ci.mjs'),
    verifyTurborepoRemoteCache: cicdFamilyScript(
      'remote-cache',
      'verify-turborepo-remote-cache.mjs',
    ),
  },
  reports: {
    auditTestCoverageReadiness: cicdReportScript('audit-test-coverage-readiness.mjs'),
    validatePluginRuntimeContract: cicdReportScript('validate-plugin-runtime-contract.mjs'),
  },
  securityEvidence: {
    validateGithubScorecardToken: cicdFamilyScript(
      'security-evidence',
      'validate-github-scorecard-token.mjs',
    ),
  },
  reportValidation: {
    validateMainLocalSmokeReport: cicdFamilyScript(
      'report-validation',
      'validate-main-local-smoke-report.mjs',
    ),
  },
};

export const cicdManifests = {
  vercelEnv: 'config/vercel/env.manifest.json',
  vercelEnvSchema: 'config/vercel/env.manifest.schema.json',
  woodpeckerRequiredChecks: 'config/cicd/woodpecker/required-checks.json',
  woodpeckerRequiredChecksSchema: 'config/cicd/woodpecker/required-checks.schema.json',
  woodpeckerDockerCompose: 'config/cicd/woodpecker/docker-compose.yml',
  woodpeckerEnvExample: 'config/cicd/woodpecker/woodpecker.env.example',
  woodpeckerRepositorySecrets: 'config/cicd/secrets/woodpecker.repository-secrets.manifest.json',
  cicdDevelopEnv: 'config/cicd/env/develop.env',
  cicdDaprSmokeEnv: 'config/cicd/env/dapr-smoke.env',
  localDeployTarget: 'config/deploy/targets/macbook-local.json',
};

export const cicdLocalPaths = {
  woodpeckerEnv: 'config/cicd/woodpecker/woodpecker.env',
};

export const cicdGeneratedReports = {
  mainLocalSmoke: '.tmp/ci-local-smoke/reports/main-local-smoke.json',
  mainLocalDeploy: '.tmp/ci-local-smoke/reports/main-local-deploy.json',
};

export function deployTargetPath(targetId = 'macbook-local') {
  return `config/deploy/targets/${targetId}.json`;
}

export function collectCicdScriptPaths() {
  return collectStringLeaves(cicdScripts);
}

export function collectCicdManifestPaths() {
  return collectStringLeaves(cicdManifests);
}

export function collectCicdContractPaths() {
  return [...collectCicdScriptPaths(), ...collectCicdManifestPaths()];
}

export function collectOptionalCicdLocalPaths() {
  return collectStringLeaves(cicdLocalPaths);
}

function collectStringLeaves(value) {
  if (typeof value === 'string') return [value];
  if (!value || typeof value !== 'object') return [];
  return Object.values(value).flatMap(collectStringLeaves);
}
