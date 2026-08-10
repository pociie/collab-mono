#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const packageRoot = path.resolve(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(packageRoot, 'schemas', name), 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const metadataSchema = read('reasoning-evidence-metadata.schema.json');
const envelopeSchema = read('sensitive-content-envelope.schema.json');
const auditSchema = read('reasoning-evidence-audit-event.schema.json');
const validateMetadata = ajv.compile(metadataSchema);
const validateEnvelope = ajv.compile(envelopeSchema);
const validateAudit = ajv.compile(auditSchema);
const refPattern = '^[a-z][a-z0-9-]{1,15}:v[1-9][0-9]?:[a-z][a-z0-9-]{1,31}:[0-9a-f]{32}$';
const fakeRef = (kind, serial = 1) => `fake:v1:${kind}:${serial.toString(16).padStart(32, '0')}`;

const exactContentKinds = [
  'free_form_reason',
  'natural_language_rationale',
  'provider_reasoning_summary',
  'provider_exposed_reasoning_trace',
  'raw_prompt',
  'model_decision_narrative',
  'lifecycle_narrative',
];
const exactAvailability = [
  'captured',
  'redacted',
  'not_exposed_by_provider',
  'withheld_by_provider',
  'capture_not_supported',
  'unavailable',
];
const exactClassifications = ['public', 'workspace_internal', 'restricted', 'secret_prohibited'];
if (JSON.stringify(metadataSchema.$defs.contentKind.enum) !== JSON.stringify(exactContentKinds)) {
  throw new Error('contentKind vocabulary drifted');
}
if (JSON.stringify(metadataSchema.$defs.availability.enum) !== JSON.stringify(exactAvailability)) {
  throw new Error('availability vocabulary drifted');
}
if (
  JSON.stringify(metadataSchema.properties.classification.enum) !==
  JSON.stringify(exactClassifications)
) {
  throw new Error('classification vocabulary drifted');
}
for (const schema of [metadataSchema, envelopeSchema, auditSchema]) {
  if (schema.$defs.ref.pattern !== refPattern) {
    throw new Error('machine-opaque ref grammar drifted across schemas');
  }
}

const metadata = {
  evidenceId: fakeRef('evidence'),
  tenantRef: fakeRef('tenant'),
  workspaceRef: fakeRef('workspace'),
  sessionId: fakeRef('session'),
  contentKind: 'free_form_reason',
  producerType: 'human',
  sourceSystemRef: fakeRef('source-system'),
  sourceEventRef: fakeRef('source-event'),
  availability: 'captured',
  classification: 'restricted',
  mediaType: 'text/plain',
  byteLength: 16,
  contentRef: fakeRef('content'),
  keyedContentDigest: '0'.repeat(64),
  digestAlgorithm: 'HMAC-SHA-256',
  digestKeyRef: fakeRef('digest-key'),
  accessPolicyRef: fakeRef('access-policy'),
  retentionPolicyRef: fakeRef('retention-policy'),
  processingBasisRef: fakeRef('processing-basis'),
  createdByPrincipalRef: fakeRef('principal'),
  capturedAt: '2099-01-01T00:00:00Z',
  correlationRef: fakeRef('correlation'),
  schemaVersion: 1,
  policyVersion: fakeRef('policy-version'),
  deletionState: 'not_requested',
  legalHoldState: 'not_held',
};

if (!validateMetadata(metadata)) {
  throw new Error(`valid fake metadata rejected: ${JSON.stringify(validateMetadata.errors)}`);
}

const plaintextRef = 'FAKE_ONLY plaintext-shaped evidence reference';
const malformedRef = 'fake:v1:content:not-opaque';
const invalidMetadataRefs = {
  ...clone(metadata),
  evidenceId: plaintextRef,
  contentRef: malformedRef,
  accessPolicyRef: plaintextRef,
  correlationRef: malformedRef,
};
if (validateMetadata(invalidMetadataRefs)) {
  throw new Error('metadata accepted plaintext-shaped or malformed refs');
}
const metadataRefErrors = JSON.stringify(validateMetadata.errors);
if (metadataRefErrors.includes(plaintextRef) || metadataRefErrors.includes(malformedRef)) {
  throw new Error('metadata validation errors echoed rejected refs');
}

const hiddenKind = clone(metadata);
hiddenKind.contentKind = 'hidden_reasoning';
if (validateMetadata(hiddenKind)) {
  throw new Error('hidden reasoning content kind was accepted');
}

const hiddenAvailabilityWithContent = clone(metadata);
hiddenAvailabilityWithContent.availability = 'not_exposed_by_provider';
if (validateMetadata(hiddenAvailabilityWithContent)) {
  throw new Error('hidden availability accepted content metadata');
}

const prohibitedClassification = clone(metadata);
prohibitedClassification.classification = 'secret_prohibited';
if (validateMetadata(prohibitedClassification)) {
  throw new Error('secret_prohibited accepted captured content');
}

const missingPolicy = clone(metadata);
delete missingPolicy.accessPolicyRef;
if (validateMetadata(missingPolicy)) {
  throw new Error('metadata without access policy ref was accepted');
}

const providerSummary = {
  ...clone(metadata),
  contentKind: 'provider_reasoning_summary',
  producerType: 'provider',
  providerRef: fakeRef('provider'),
  providerExposureRef: fakeRef('provider-exposure'),
};
if (!validateMetadata(providerSummary)) {
  throw new Error(`provider summary rejected: ${JSON.stringify(validateMetadata.errors)}`);
}

const unattestedTrace = { ...providerSummary, contentKind: 'provider_exposed_reasoning_trace' };
delete unattestedTrace.providerExposureRef;
if (validateMetadata(unattestedTrace)) {
  throw new Error('unattested provider trace was accepted');
}

const bound = Object.fromEntries(
  ['tenantRef', 'workspaceRef', 'sessionId', 'evidenceId', 'contentKind', 'policyVersion'].map(
    field => [field, metadata[field]],
  ),
);
const envelope = {
  schemaVersion: 1,
  envelopeId: fakeRef('envelope'),
  ...bound,
  accessPolicyRef: metadata.accessPolicyRef,
  retentionPolicyRef: metadata.retentionPolicyRef,
  processingBasisRef: metadata.processingBasisRef,
  encryptionAlgorithm: 'AES-256-GCM',
  encryptionKeyRef: fakeRef('encryption-key'),
  encryptionKeyVersionRef: fakeRef('key-version'),
  wrappedDataKey: 'RkFLRV9PTkxZ',
  ciphertext: 'RkFLRV9PTkxZX0NJUEhFUlRFWFQ=',
  nonce: 'RkFLRV9OT05DRQ==',
  authenticationTag: 'RkFLRV9UQUc=',
  aad: bound,
  createdAt: '2099-01-01T00:00:00Z',
};
if (!validateEnvelope(envelope)) {
  throw new Error(`valid fake envelope rejected: ${JSON.stringify(validateEnvelope.errors)}`);
}

const invalidEnvelopeRefs = {
  ...clone(envelope),
  tenantRef: plaintextRef,
  encryptionKeyRef: malformedRef,
};
if (validateEnvelope(invalidEnvelopeRefs)) {
  throw new Error('envelope accepted plaintext-shaped subject or malformed key ref');
}
const envelopeRefErrors = JSON.stringify(validateEnvelope.errors);
if (envelopeRefErrors.includes(plaintextRef) || envelopeRefErrors.includes(malformedRef)) {
  throw new Error('envelope validation errors echoed rejected refs');
}

const missingKeyVersion = clone(envelope);
delete missingKeyVersion.encryptionKeyVersionRef;
if (validateEnvelope(missingKeyVersion)) {
  throw new Error('envelope without key version ref was accepted');
}

const leakedPlaintext = { ...clone(envelope), plaintext: 'FAKE_ONLY_MUST_NOT_PERSIST' };
if (validateEnvelope(leakedPlaintext)) {
  throw new Error('envelope schema accepted plaintext');
}

const audit = {
  schemaVersion: 1,
  auditEventId: fakeRef('audit-event'),
  evidenceRef: metadata.evidenceId,
  tenantRef: metadata.tenantRef,
  workspaceRef: metadata.workspaceRef,
  sessionId: metadata.sessionId,
  eventType: 'content_decrypt',
  principalRef: fakeRef('principal', 2),
  purposeCode: 'review',
  policyVersion: metadata.policyVersion,
  decisionCode: 'denied',
  reasonCode: 'access_denied',
  retryable: false,
  correlationRef: metadata.correlationRef,
  occurredAt: '2099-01-01T00:01:00Z',
};
if (!validateAudit(audit)) {
  throw new Error(`valid fake audit event rejected: ${JSON.stringify(validateAudit.errors)}`);
}

const invalidAuditRefs = {
  ...clone(audit),
  evidenceRef: plaintextRef,
  correlationRef: malformedRef,
};
if (validateAudit(invalidAuditRefs)) {
  throw new Error('audit accepted plaintext-shaped or malformed refs');
}
const auditRefErrors = JSON.stringify(validateAudit.errors);
if (auditRefErrors.includes(plaintextRef) || auditRefErrors.includes(malformedRef)) {
  throw new Error('audit validation errors echoed rejected refs');
}

const echoingAudit = { ...clone(audit), payload: 'FAKE_ONLY_MUST_NOT_ECHO' };
if (validateAudit(echoingAudit)) {
  throw new Error('audit schema accepted payload content');
}

console.log('reasoning evidence schema tests: OK');
