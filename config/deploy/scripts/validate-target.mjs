#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const REQUIRED_ROOT_FIELDS = [
  'id',
  'environment',
  'host',
  'runner',
  'effectClass',
  'promotionAuthority',
  'runnerTrustBoundary',
  'deployMethod',
  'workspaceRoot',
  'artifactSource',
  'owner',
  'secretSourcePolicy',
  'conflictPolicy',
  'logsDir',
  'pidFile',
  'services',
  'profiles',
  'rollback',
];

const REQUIRED_SERVICE_FIELDS = ['id', 'command', 'port', 'healthUrl'];
const SENSITIVE_NAME_PATTERN = /(?:TOKEN|SECRET|PASSWORD|API_KEY)$/;
const rootPackage = readJsonFile(path.resolve(process.cwd(), 'package.json'));
const workspacePackages = loadWorkspacePackages(rootPackage.workspaces ?? []);

function fail(message) {
  console.error(`[validate-target] ${message}`);
  process.exit(1);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function parseArgs(argv) {
  const [targetPath] = argv;
  if (!targetPath) {
    fail('Usage: node config/deploy/scripts/validate-target.mjs <target-json>');
  }
  return { targetPath };
}

function isString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isCommand(value) {
  return Array.isArray(value) && value.length > 0 && value.every(isString);
}

function isCommandList(value) {
  return Array.isArray(value) && value.every(isCommand);
}

function isHealthProtocol(value) {
  return value === undefined || value === 'http' || value === 'grpc';
}

const { targetPath } = parseArgs(process.argv.slice(2));
const absoluteTargetPath = path.resolve(process.cwd(), targetPath);

assert(existsSync(absoluteTargetPath), `Target file does not exist: ${targetPath}`);

const target = JSON.parse(await readFile(absoluteTargetPath, 'utf8'));

for (const field of REQUIRED_ROOT_FIELDS) {
  assert(Object.hasOwn(target, field), `Missing required root field: ${field}`);
}

assert(
  target.deployMethod === 'local-process',
  'Only local-process deployMethod is supported for local smoke.',
);
assert(
  target.effectClass === 'non-production-local-deployment',
  'Local smoke targets must be classified as non-production-local-deployment.',
);
assert(
  target.promotionAuthority === false,
  'Local smoke targets must not claim production promotion authority.',
);
assert(
  target.runnerTrustBoundary === 'dedicated-woodpecker-agent',
  'Local smoke effects must run through the dedicated Woodpecker agent trust boundary.',
);
assert(isString(target.runner), 'runner must be a non-empty string.');
assert(isString(target.artifactSource), 'artifactSource must be a non-empty string.');
assert(isString(target.owner), 'owner must be a non-empty string.');
assert(target.conflictPolicy === 'stop-then-restart', 'conflictPolicy must be stop-then-restart.');
assert(
  target.secretSourcePolicy &&
    typeof target.secretSourcePolicy === 'object' &&
    !Array.isArray(target.secretSourcePolicy),
  'secretSourcePolicy must be an object.',
);
for (const field of ['committedEnv', 'localSecrets', 'ciSecrets', 'vercelSecretsManifest']) {
  assert(
    isString(target.secretSourcePolicy[field]),
    `secretSourcePolicy.${field} must be a non-empty string.`,
  );
}
assert(
  target.secretSourcePolicy.committedEnv === 'non-secret-defaults-only',
  'secretSourcePolicy.committedEnv must be non-secret-defaults-only.',
);
assert(
  existsSync(path.resolve(process.cwd(), target.secretSourcePolicy.vercelSecretsManifest)),
  `secretSourcePolicy.vercelSecretsManifest does not exist: ${target.secretSourcePolicy.vercelSecretsManifest}`,
);
assert(
  Array.isArray(target.services) && target.services.length > 0,
  'services must be a non-empty array.',
);
assert(
  target.profiles && typeof target.profiles === 'object' && !Array.isArray(target.profiles),
  'profiles must be an object.',
);
assert(
  target.rollback && isCommand(target.rollback.command),
  'rollback.command must be a non-empty string array.',
);
if (target.envFile !== undefined) {
  assert(isString(target.envFile), 'envFile must be a non-empty string when provided.');
  const envFilePath = path.resolve(process.cwd(), target.envFile);
  assert(existsSync(envFilePath), `envFile does not exist: ${target.envFile}`);
  const sensitiveKeys = envKeys(envFilePath).filter(key => SENSITIVE_NAME_PATTERN.test(key));
  assert(
    sensitiveKeys.length === 0,
    `envFile must not declare secret-like keys: ${sensitiveKeys.join(', ')}`,
  );
}

assert(
  isGitIgnoredPath(target.secretSourcePolicy.localSecrets),
  `secretSourcePolicy.localSecrets must be ignored by git: ${target.secretSourcePolicy.localSecrets}`,
);

const serviceIds = new Set();
const servicePorts = new Map();
for (const service of target.services) {
  for (const field of REQUIRED_SERVICE_FIELDS) {
    assert(
      Object.hasOwn(service, field),
      `Service ${service.id ?? '<unknown>'} missing required field: ${field}`,
    );
  }
  assert(isString(service.id), 'service.id must be a non-empty string.');
  assert(!serviceIds.has(service.id), `Duplicate service id: ${service.id}`);
  serviceIds.add(service.id);
  assert(
    isCommand(service.command),
    `Service ${service.id} command must be a non-empty string array.`,
  );
  assert(
    Number.isInteger(service.port) && service.port > 0,
    `Service ${service.id} port must be a positive integer.`,
  );
  if (service.requiredPorts !== undefined) {
    assert(
      Array.isArray(service.requiredPorts) &&
        service.requiredPorts.length > 0 &&
        service.requiredPorts.every(port => Number.isInteger(port) && port > 0),
      `Service ${service.id} requiredPorts must be a non-empty positive integer array when provided.`,
    );
    assert(
      service.requiredPorts.includes(service.port),
      `Service ${service.id} requiredPorts must include primary port ${service.port}.`,
    );
  }
  assert(
    !servicePorts.has(service.port),
    `Service ${service.id} uses duplicate port ${service.port}; already used by ${servicePorts.get(service.port)}.`,
  );
  servicePorts.set(service.port, service.id);
  for (const requiredPort of service.requiredPorts ?? []) {
    const owner = servicePorts.get(requiredPort);
    assert(
      !owner || owner === service.id,
      `Service ${service.id} requiredPorts includes duplicate port ${requiredPort}; already used by ${owner}.`,
    );
    servicePorts.set(requiredPort, service.id);
  }
  assert(
    isString(service.healthUrl),
    `Service ${service.id} healthUrl must be a non-empty string.`,
  );
  if (service.portEnv !== undefined) {
    assert(
      typeof service.portEnv === 'string' && /^[A-Z][A-Z0-9_]*$/.test(service.portEnv),
      `Service ${service.id} portEnv must be an uppercase environment variable name when provided.`,
    );
  }
  assert(
    isHealthProtocol(service.healthProtocol),
    `Service ${service.id} healthProtocol must be "http" or "grpc" when provided.`,
  );
  const healthProtocol =
    service.healthProtocol ?? (service.healthUrl.startsWith('grpc://') ? 'grpc' : 'http');
  if (healthProtocol === 'grpc') {
    assert(
      service.healthUrl.startsWith('grpc://') || isString(service.grpcAddress),
      `Service ${service.id} grpc health checks must declare grpcAddress or a grpc:// healthUrl.`,
    );
  } else {
    assert(
      service.healthUrl.startsWith('http://') || service.healthUrl.startsWith('https://'),
      `Service ${service.id} http healthUrl must start with http:// or https://.`,
    );
  }
  if (service.expectedStatus !== undefined) {
    assert(
      Number.isInteger(service.expectedStatus) &&
        service.expectedStatus >= 100 &&
        service.expectedStatus <= 599,
      `Service ${service.id} expectedStatus must be an HTTP status code.`,
    );
  }
}

for (const [profileName, profileServices] of Object.entries(target.profiles)) {
  assert(isString(profileName), 'profile names must be non-empty strings.');
  assert(Array.isArray(profileServices), `Profile ${profileName} must list services as an array.`);
  for (const serviceId of profileServices) {
    assert(
      serviceIds.has(serviceId),
      `Profile ${profileName} references unknown service: ${serviceId}`,
    );
  }
}

if (target.restartGroups !== undefined) {
  assert(Array.isArray(target.restartGroups), 'restartGroups must be an array when provided.');
  const restartGroupIds = new Set();
  for (const group of target.restartGroups) {
    assert(
      group && typeof group === 'object' && !Array.isArray(group),
      'restartGroups entries must be objects.',
    );
    assert(isString(group.id), 'restartGroups entries must declare a non-empty id.');
    assert(!restartGroupIds.has(group.id), `Duplicate restart group id: ${group.id}`);
    restartGroupIds.add(group.id);
    assert(
      Array.isArray(group.services) && group.services.length > 1,
      `Restart group ${group.id} must contain at least two services.`,
    );
    for (const serviceId of group.services) {
      assert(
        serviceIds.has(serviceId),
        `Restart group ${group.id} references unknown service: ${serviceId}`,
      );
    }
  }
}

if (target.profileEnvFiles !== undefined) {
  assert(
    target.profileEnvFiles &&
      typeof target.profileEnvFiles === 'object' &&
      !Array.isArray(target.profileEnvFiles),
    'profileEnvFiles must be an object when provided.',
  );
  for (const [profileName, envFile] of Object.entries(target.profileEnvFiles)) {
    assert(
      Object.hasOwn(target.profiles, profileName),
      `profileEnvFiles references unknown profile: ${profileName}`,
    );
    assert(isString(envFile), `profileEnvFiles.${profileName} must be a non-empty string.`);
    assert(
      existsSync(path.resolve(process.cwd(), envFile)),
      `profileEnvFiles.${profileName} does not exist: ${envFile}`,
    );
  }
}

if (target.profileSmokeCommands !== undefined) {
  assert(
    target.profileSmokeCommands &&
      typeof target.profileSmokeCommands === 'object' &&
      !Array.isArray(target.profileSmokeCommands),
    'profileSmokeCommands must be an object when provided.',
  );

  for (const [profileName, commands] of Object.entries(target.profileSmokeCommands)) {
    assert(
      Object.hasOwn(target.profiles, profileName),
      `profileSmokeCommands references unknown profile: ${profileName}`,
    );
    assert(
      isCommandList(commands),
      `profileSmokeCommands.${profileName} must be an array of commands.`,
    );
    for (const command of commands) {
      validateSmokeCommand(profileName, command);
    }
  }
}

for (const [profileName, profileServices] of Object.entries(target.profiles)) {
  const smokeCommands = target.profileSmokeCommands?.[profileName] ?? [];
  assert(
    profileServices.length > 0 || smokeCommands.length > 0,
    `Profile ${profileName} must declare services or smoke commands.`,
  );
}

console.log(`[validate-target] ok: ${target.id}`);

function envKeys(envFilePath) {
  return readFileSync(envFilePath, 'utf8')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#') && line.includes('='))
    .map(line => line.slice(0, line.indexOf('=')).trim())
    .filter(Boolean);
}

function isGitIgnoredPath(filePath) {
  const gitignorePath = path.resolve(process.cwd(), '.gitignore');
  if (!existsSync(gitignorePath)) return false;
  const normalized = filePath.replace(/^\.\//, '');
  return readFileSync(gitignorePath, 'utf8')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
    .some(line => line.replace(/^\.\//, '') === normalized);
}

function validateSmokeCommand(profileName, command) {
  const [executable, ...args] = command;
  if (executable === 'node') {
    const scriptPath = args[0];
    if (scriptPath?.endsWith('.mjs') || scriptPath?.endsWith('.js')) {
      assert(
        existsSync(path.resolve(process.cwd(), scriptPath)),
        `profileSmokeCommands.${profileName} references missing node script: ${scriptPath}`,
      );
    }
    return;
  }

  if (executable === 'npm') {
    const scriptName = npmRunScriptName(args);
    const workspaceName = npmWorkspaceName(args);
    if (!scriptName) return;

    if (workspaceName) {
      const workspacePackage = workspacePackages.get(workspaceName);
      assert(
        workspacePackage,
        `profileSmokeCommands.${profileName} references unknown npm workspace: ${workspaceName}`,
      );
      assert(
        workspacePackage.scripts?.[scriptName],
        `profileSmokeCommands.${profileName} references missing script ${scriptName} in ${workspaceName}`,
      );
      return;
    }

    assert(
      rootPackage.scripts?.[scriptName],
      `profileSmokeCommands.${profileName} references missing root npm script: ${scriptName}`,
    );
    return;
  }

  if (executable === 'make') {
    const targetName = args[0];
    assert(
      makeTargetExists(targetName),
      `profileSmokeCommands.${profileName} references missing Make target: ${targetName}`,
    );
  }
}

function npmRunScriptName(args) {
  const runIndex = args.indexOf('run');
  return runIndex >= 0 ? args[runIndex + 1] : null;
}

function npmWorkspaceName(args) {
  const workspaceIndex = args.findIndex(arg => arg === '--workspace' || arg === '-w');
  return workspaceIndex >= 0 ? args[workspaceIndex + 1] : null;
}

function loadWorkspacePackages(workspaces) {
  const packages = new Map();
  for (const workspacePath of workspaces) {
    if (workspacePath.includes('*')) continue;
    const packagePath = path.resolve(process.cwd(), workspacePath, 'package.json');
    if (!existsSync(packagePath)) continue;
    const pkg = readJsonFile(packagePath);
    if (pkg.name) packages.set(pkg.name, pkg);
  }
  return packages;
}

function readJsonFile(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function makeTargetExists(targetName) {
  if (!targetName) return false;
  const makefilePath = path.resolve(process.cwd(), 'Makefile');
  if (!existsSync(makefilePath)) return false;
  return new RegExp(`^${escapeRegExp(targetName)}\\s*:`, 'm').test(
    readFileSync(makefilePath, 'utf8'),
  );
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
