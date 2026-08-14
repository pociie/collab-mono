#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const { checkManifest, computedDigest } = require('./check_runtime_artifact_bundle.cjs');

const PROHIBITED_KEYS = [
  /raw.*prompt/i,
  /transcript/i,
  /private.*reason/i,
  /chain.*thought/i,
  /credential/i,
  /secret/i,
  /auth.*token/i,
  /terminal.*handle/i,
  /worker.*id/i,
  /session.*id/i,
];

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function digestFor(value) {
  const encoded = JSON.stringify(canonicalize(value));
  return `sha256:${crypto.createHash('sha256').update(encoded).digest('hex')}`;
}

function normalizeRelative(value, name) {
  if (typeof value !== 'string' || !value || path.isAbsolute(value)) {
    throw new Error(`${name} must be a non-empty repository-relative path`);
  }
  const normalized = value.replaceAll('\\', '/').replace(/^\.\//, '');
  if (normalized.split('/').includes('..')) throw new Error(`${name} must not escape its root`);
  return normalized;
}

function inspectSanitized(value, pointer = '$') {
  if (typeof value === 'string') {
    if (value.startsWith('/') || value.startsWith('file://')) {
      throw new Error(`${pointer} contains an absolute local path`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => inspectSanitized(item, `${pointer}[${index}]`));
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, item] of Object.entries(value)) {
    if (PROHIBITED_KEYS.some(pattern => pattern.test(key)) && item !== false) {
      throw new Error(`${pointer}.${key} is prohibited in a sanitized artifact`);
    }
    inspectSanitized(item, `${pointer}.${key}`);
  }
}

function loadPayload(document, repositoryRoot) {
  const hasPayload = Object.prototype.hasOwnProperty.call(document, 'payload');
  const hasPayloadRef = Object.prototype.hasOwnProperty.call(document, 'payloadRef');
  if (hasPayload === hasPayloadRef) {
    throw new Error(`document ${document.path} must declare exactly one of payload or payloadRef`);
  }
  if (hasPayload) return document.payload;
  const ref = normalizeRelative(document.payloadRef, `document ${document.path} payloadRef`);
  return JSON.parse(fs.readFileSync(path.join(repositoryRoot, ref), 'utf8'));
}

function materializeRequest(request, outputRoot, repositoryRoot = process.cwd()) {
  if (
    request?.kind !== 'runtime-artifact-materialization-request/v1' ||
    request?.schemaVersion !== 1
  ) {
    throw new Error('unsupported materialization request');
  }
  const relativeOutput = normalizeRelative(
    path.relative(repositoryRoot, outputRoot),
    'output root',
  );
  const declaredRoot = normalizeRelative(
    request.bundle?.boundary?.generatedArtifactRoot,
    'bundle.boundary.generatedArtifactRoot',
  );
  if (relativeOutput !== declaredRoot) {
    throw new Error(`output root ${relativeOutput} does not match declared root ${declaredRoot}`);
  }
  if (!declaredRoot.startsWith('.collab/artifacts/')) {
    throw new Error('generated artifact root must be under .collab/artifacts');
  }
  if (fs.existsSync(outputRoot)) throw new Error(`output root already exists: ${relativeOutput}`);

  const documents = Array.isArray(request.documents) ? request.documents : [];
  if (documents.length === 0) throw new Error('documents must be a non-empty array');
  const seen = new Set();
  const prepared = documents.map(document => {
    const relativePath = normalizeRelative(document.path, 'document.path');
    if (!relativePath.endsWith('.json')) throw new Error(`document must be JSON: ${relativePath}`);
    if (seen.has(relativePath)) throw new Error(`duplicate document path: ${relativePath}`);
    seen.add(relativePath);
    const payload = loadPayload(document, repositoryRoot);
    inspectSanitized(payload, `document:${relativePath}`);
    return {
      relativePath,
      payload,
      artifact: {
        path: relativePath,
        role: document.role,
        digest: digestFor(payload),
        producerKind: document.producerKind,
        producerRef: document.producerRef,
        sensitivity: document.sensitivity,
        retention: document.retention,
      },
    };
  });
  const artifactsByPath = new Map(prepared.map(item => [item.relativePath, item.artifact]));

  function materializeComponent(component, componentKind) {
    if (component.origin === 'dynamic_blueprint') {
      const artifactPath = normalizeRelative(
        component.artifactPath,
        `${componentKind}.artifactPath`,
      );
      const artifact = artifactsByPath.get(artifactPath);
      const expectedRole = componentKind === 'loop' ? 'loop_blueprint' : 'agent_blueprint';
      if (!artifact || artifact.role !== expectedRole) {
        throw new Error(
          `${componentKind} ${component.id} must reference a ${expectedRole} document`,
        );
      }
      return {
        id: component.id,
        origin: component.origin,
        ref: `${declaredRoot}/${artifactPath}`,
        digest: artifact.digest,
        status: component.status,
      };
    }
    if (!component.sourceRef || !component.sourceDigest) {
      throw new Error(`${componentKind} ${component.id} requires sourceRef and sourceDigest`);
    }
    return {
      id: component.id,
      origin: component.origin,
      ref: component.sourceRef,
      digest: component.sourceDigest,
      status: component.status,
    };
  }

  const bundle = request.bundle;
  const manifest = {
    kind: 'runtime-artifact-bundle/v1',
    schemaVersion: 1,
    bundleId: bundle.bundleId,
    workId: bundle.workId,
    runId: bundle.runId,
    createdAt: bundle.createdAt,
    authorityEffect: 'none',
    sourceSnapshot: bundle.sourceSnapshot,
    boundary: bundle.boundary,
    composition: {
      loopEntries: (bundle.composition?.loopEntries || []).map(component =>
        materializeComponent(component, 'loop'),
      ),
      agentEntries: (bundle.composition?.agentEntries || []).map(component =>
        materializeComponent(component, 'agent'),
      ),
    },
    executionTrace: bundle.executionTrace,
    artifacts: prepared.map(item => item.artifact),
    lifecycle: bundle.lifecycle,
    reuseReview: bundle.reuseReview,
    integrity: { algorithm: 'sha256', manifestDigest: '' },
  };
  manifest.integrity.manifestDigest = computedDigest(manifest);
  inspectSanitized(manifest, 'manifest');
  const findings = checkManifest(manifest);
  if (findings.length) throw new Error(`manifest rejected: ${JSON.stringify(findings)}`);

  const parent = path.dirname(outputRoot);
  fs.mkdirSync(parent, { recursive: true });
  const staging = `${outputRoot}.partial-${process.pid}`;
  if (fs.existsSync(staging)) throw new Error(`staging root already exists: ${staging}`);
  fs.mkdirSync(staging);
  try {
    for (const item of prepared) {
      const target = path.join(staging, item.relativePath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, `${JSON.stringify(item.payload, null, 2)}\n`, 'utf8');
    }
    fs.writeFileSync(
      path.join(staging, 'manifest.json'),
      `${JSON.stringify(manifest, null, 2)}\n`,
      'utf8',
    );
    fs.renameSync(staging, outputRoot);
  } catch (error) {
    fs.rmSync(staging, { recursive: true, force: true });
    throw error;
  }
  return manifest;
}

function valueFor(args, flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

function main(argv) {
  const input = valueFor(argv, '--input');
  const outputRootArg = valueFor(argv, '--output-root');
  if (!input || !outputRootArg) {
    process.stderr.write(
      'usage: materialize_runtime_artifact_bundle.cjs --input <request.json> --output-root <bundle-root>\n',
    );
    return 2;
  }
  const repositoryRoot = process.cwd();
  const request = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8'));
  const outputRoot = path.resolve(outputRootArg);
  const manifest = materializeRequest(request, outputRoot, repositoryRoot);
  process.stdout.write(
    `${JSON.stringify(
      {
        status: 'materialized',
        manifest: path.join(outputRootArg, 'manifest.json'),
        manifestDigest: manifest.integrity.manifestDigest,
        artifactCount: manifest.artifacts.length,
      },
      null,
      2,
    )}\n`,
  );
  return 0;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { digestFor, inspectSanitized, materializeRequest };
