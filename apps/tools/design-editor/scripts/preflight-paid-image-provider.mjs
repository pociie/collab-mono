import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PAID_IMAGE_PREFLIGHT_SCHEMA_VERSION = 'tools-design-editor-paid-image-preflight/v1';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');

export function evaluatePaidImagePreflight({ connections, policy }) {
  const openAiConnection = Array.isArray(connections)
    ? connections.find(connection => connection?.providerId === 'openai')
    : undefined;
  const capabilities = stringList(openAiConnection?.capabilities);
  const availableModels = stringList(openAiConnection?.availableModels);
  const checks = {
    openAiConnectionPresent: Boolean(openAiConnection),
    opaqueConnectionRefPresent: isNonEmptyString(openAiConnection?.connectionRef),
    credentialReady: openAiConnection?.credentialStatus === 'ready',
    imageGenerateCapability: capabilities.includes('image.generate'),
    modelExplicit: isNonEmptyString(policy.modelId),
    modelAccessConfirmed:
      isNonEmptyString(policy.modelId) &&
      availableModels.length > 0 &&
      availableModels.includes(policy.modelId),
    generatorUnitCostPositive: isPositiveSafeInteger(policy.generatorUnitCostMinor),
    generatorQuotaIsTwelve: policy.generatorQuota === 12,
    maxCostCoversReservation:
      isPositiveSafeInteger(policy.maxCostMinor) &&
      isPositiveSafeInteger(policy.generatorUnitCostMinor) &&
      isPositiveSafeInteger(policy.generatorQuota) &&
      policy.maxCostMinor >= policy.generatorUnitCostMinor * policy.generatorQuota,
    timeoutIsFirstSmokeValue: policy.timeoutMs === 180_000,
    criticDisabled: policy.criticEnabled === false,
    quoteRevisionPresent: isNonEmptyString(policy.quoteRevision),
  };
  const ready = Object.values(checks).every(Boolean);

  return {
    status: ready ? 'ready' : 'needs-configuration',
    providerCallCount: 0,
    checks,
    connection: {
      providerId: 'openai',
      present: Boolean(openAiConnection),
      hasOpaqueConnectionRef: isNonEmptyString(openAiConnection?.connectionRef),
      credentialStatus: safeCredentialStatus(openAiConnection?.credentialStatus),
      capabilities,
      selectedModel: safeOptionalString(openAiConnection?.selectedModel),
      availableModels,
    },
    proposedPolicy: {
      schemaVersion: 'design-editor/image-launch-policy/v1',
      providerId: 'openai',
      modelId: policy.modelId,
      generatorUnitCostMinor: policy.generatorUnitCostMinor,
      generatorQuota: policy.generatorQuota,
      maxCostMinor: policy.maxCostMinor,
      timeoutMs: policy.timeoutMs,
      criticEnabled: policy.criticEnabled,
      quoteRevision: policy.quoteRevision,
    },
    nextActions: ready
      ? [
          'React에서 저장된 동일 policy revision으로 새 Design Editor 세션을 발급합니다.',
          'Design Editor diagnostics ready를 확인한 뒤 실제 생성 action을 한 번 실행합니다.',
        ]
      : nextActionsFor(checks),
  };
}

export function publicPreflightReport({ adminOrigin, userId, connections, policy, generatedAt }) {
  const evaluation = evaluatePaidImagePreflight({ connections, policy });
  return {
    schemaVersion: PAID_IMAGE_PREFLIGHT_SCHEMA_VERSION,
    generatedAt,
    adminOrigin,
    userId,
    ...evaluation,
    secretMaterialIncluded: false,
    notes: [
      'This is a read-only redacted readiness check and performs zero image provider calls.',
      'The opaque connection reference and API credential are intentionally omitted from this report.',
      'Policy values are launch inputs owned by React tool settings, not root project environment defaults.',
    ],
  };
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  const adminApi = normalizeHttpOrigin(args['admin-api'] ?? 'http://127.0.0.1:3103');
  const userId = requiredText(args['user-id'] ?? 'local.design', 'user-id');
  const runId = requiredText(
    args['run-id'] ?? `paid-image-preflight-${new Date().toISOString().slice(0, 10)}`,
    'run-id',
  );
  const policy = {
    modelId: requiredText(args.model ?? 'gpt-image-2', 'model'),
    generatorUnitCostMinor: positiveInteger(args['generator-unit-cost-minor'] ?? '15'),
    generatorQuota: positiveInteger(args['generator-quota'] ?? '12'),
    maxCostMinor: positiveInteger(args['max-cost-minor'] ?? '180'),
    timeoutMs: positiveInteger(args['timeout-ms'] ?? '180000'),
    criticEnabled: false,
    quoteRevision: requiredText(
      args['quote-revision'] ?? 'openai-2026-08-05-gpt-image-2-medium-landscape-retry3',
      'quote-revision',
    ),
  };
  const response = await fetch(
    `${adminApi}/team/personal-agent-settings?userId=${encodeURIComponent(userId)}`,
    {
      headers: { cookie: `collab_user_id=${encodeURIComponent(userId)}` },
      signal: AbortSignal.timeout(30_000),
    },
  );
  const payload = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new Error(`Admin readiness projection failed with HTTP ${response.status}.`);
  }

  const report = publicPreflightReport({
    adminOrigin: new URL(adminApi).origin,
    userId,
    connections: payload?.modelAuth,
    policy,
    generatedAt: new Date().toISOString(),
  });
  const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
  const reportPath = path.join(runDir, 'paid-image-provider-preflight.json');
  await mkdir(runDir, { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    JSON.stringify(
      {
        reportPath: path.relative(repoRoot, reportPath),
        status: report.status,
        failedChecks: Object.entries(report.checks)
          .filter(([, passed]) => !passed)
          .map(([check]) => check),
        providerCallCount: report.providerCallCount,
      },
      null,
      2,
    ),
  );
  if (args['require-ready'] === 'true' && report.status !== 'ready') process.exitCode = 2;
}

function nextActionsFor(checks) {
  const actions = [];
  if (
    !checks.openAiConnectionPresent ||
    !checks.opaqueConnectionRefPresent ||
    !checks.credentialReady ||
    !checks.imageGenerateCapability
  ) {
    actions.push(
      'React Design Editor의 AI 이미지 실행 설정에서 OpenAI Images HTTP credential과 모델을 write-only로 검증·저장합니다.',
    );
  }
  if (!checks.modelExplicit || !checks.modelAccessConfirmed) {
    actions.push('Admin access probe가 확인한 Images-capable 모델을 선택합니다.');
  }
  if (
    !checks.generatorUnitCostPositive ||
    !checks.generatorQuotaIsTwelve ||
    !checks.maxCostCoversReservation ||
    !checks.timeoutIsFirstSmokeValue ||
    !checks.criticDisabled ||
    !checks.quoteRevisionPresent
  ) {
    actions.push(
      'React tool policy에서 operator quote, quota 12, 충분한 max cost, timeout 180000, critic off를 저장합니다.',
    );
  }
  return actions;
}

function parseArguments(values) {
  return Object.fromEntries(
    values.map(value => {
      if (!value.startsWith('--')) throw new Error(`Unsupported positional argument: ${value}`);
      const separator = value.indexOf('=');
      if (separator < 0) return [value.slice(2), 'true'];
      return [value.slice(2, separator), value.slice(separator + 1)];
    }),
  );
}

function normalizeHttpOrigin(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('admin-api must use HTTP(S).');
  url.pathname = '';
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/u, '');
}

function positiveInteger(value) {
  const parsed = Number(value);
  if (!isPositiveSafeInteger(parsed)) throw new Error(`Expected a positive integer: ${value}`);
  return parsed;
}

function requiredText(value, label) {
  if (!isNonEmptyString(value)) throw new Error(`${label} must be a non-empty string.`);
  return value.trim();
}

function stringList(value) {
  return Array.isArray(value)
    ? [...new Set(value.filter(isNonEmptyString).map(item => item.trim()))]
    : [];
}

function safeCredentialStatus(value) {
  return ['ready', 'missing', 'revoked', 'invalid'].includes(value) ? value : 'missing';
}

function safeOptionalString(value) {
  return isNonEmptyString(value) ? value.trim() : undefined;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
