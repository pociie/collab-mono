import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { isAbsolute, relative, resolve } from 'node:path';
import type { Connect } from 'vite';
import {
  InvalidDesignEditorToolScopeError,
  InvalidDesignEditorToolSessionError,
  type DesignEditorToolSessionRegistry,
} from './designEditorToolSessionRegistry';
import { requireAuthenticatedToolSession } from './authenticatedToolSession';

// Keep this delivery ceiling aligned with the provider, materializer, and critic
// ceilings. A generated artifact must never become unreadable only after the
// provider has been charged and the concept set has been persisted.
export const MAX_DESIGN_IMAGE_ASSET_BYTES = 25 * 1024 * 1024;
const SAFE_RUN_ID = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/u;
const SAFE_CONCEPT_ID = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,191}$/u;
const SAFE_HASH = /^sha256:[a-f0-9]{64}$/u;

interface ConceptArtifact {
  appId?: string;
  runId?: string;
  sets?: Array<{
    imageConcepts?: Array<{
      id?: string;
      artifactRef?: string;
      contentHash?: string;
      mimeType?: string;
    }>;
  }>;
}

export function createDesignAssetBridgeMiddleware(input: {
  repoRoot: string;
  sessionRegistry?: DesignEditorToolSessionRegistry;
}): Connect.NextHandleFunction {
  return async (req: IncomingMessage, res: ServerResponse, _next) => {
    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, summary: 'Only GET is supported for design assets.' });
      return;
    }
    try {
      const sessionId = input.sessionRegistry
        ? requireAuthenticatedToolSession(req, input.sessionRegistry, { allowQueryBinding: true })
        : undefined;
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const runId = url.searchParams.get('runId') ?? '';
      const conceptId = url.searchParams.get('conceptId') ?? '';
      const requestedHash = url.searchParams.get('hash') ?? '';
      if (
        !SAFE_RUN_ID.test(runId) ||
        !SAFE_CONCEPT_ID.test(conceptId) ||
        !SAFE_HASH.test(requestedHash)
      ) {
        sendJson(res, 400, { ok: false, summary: 'Invalid design asset identity.' });
        return;
      }
      const sessionScope =
        input.sessionRegistry && sessionId
          ? input.sessionRegistry.resolveScope(sessionId, { runId }, { allowRunBinding: false })
          : undefined;
      const runRoot = resolve(input.repoRoot, 'resources/artifacts/design-editor/runs', runId);
      const artifactPath = resolve(runRoot, 'design-concept-sets.json');
      assertContained(resolve(input.repoRoot, 'resources/artifacts/design-editor/runs'), runRoot);
      const artifact = JSON.parse(await readFile(artifactPath, 'utf8')) as ConceptArtifact;
      if (
        sessionScope &&
        (artifact.appId !== sessionScope.appId || artifact.runId !== sessionScope.runId)
      ) {
        throw new InvalidDesignEditorToolScopeError(
          'Design image artifact is outside the authenticated app/run scope.',
        );
      }
      const concept = artifact.sets
        ?.flatMap(set => set.imageConcepts ?? [])
        .find(
          candidate =>
            candidate.id === conceptId &&
            candidate.contentHash === requestedHash &&
            typeof candidate.artifactRef === 'string',
        );
      if (!concept?.artifactRef || !concept.mimeType) {
        sendJson(res, 404, { ok: false, summary: 'Design image concept was not found.' });
        return;
      }
      if (!['image/png', 'image/webp', 'image/jpeg'].includes(concept.mimeType)) {
        throw new Error('Design image concept has an unsupported MIME type.');
      }
      const assetPath = resolve(runRoot, concept.artifactRef);
      assertContained(runRoot, assetPath);
      const [realRunRoot, realAssetPath] = await Promise.all([
        realpath(runRoot),
        realpath(assetPath),
      ]);
      assertContained(realRunRoot, realAssetPath);
      const assetStat = await stat(realAssetPath);
      if (
        !assetStat.isFile() ||
        assetStat.size < 1 ||
        assetStat.size > MAX_DESIGN_IMAGE_ASSET_BYTES
      ) {
        throw new Error('Design image concept failed the bounded file-size check.');
      }
      const bytes = await readFile(realAssetPath);
      const actualHash = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
      if (actualHash !== requestedHash) {
        throw new Error('Design image concept content hash does not match its artifact.');
      }
      assertImageSignature(bytes, concept.mimeType);
      res.statusCode = 200;
      res.setHeader('Content-Type', concept.mimeType);
      res.setHeader('Content-Length', String(bytes.byteLength));
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.end(bytes);
    } catch (error) {
      sendJson(
        res,
        error instanceof InvalidDesignEditorToolSessionError
          ? 401
          : error instanceof InvalidDesignEditorToolScopeError
            ? 403
            : 404,
        {
          ok: false,
          summary: error instanceof Error ? error.message : String(error),
        },
      );
    }
  };
}

function assertContained(root: string, candidate: string): void {
  const relativePath = relative(root, candidate);
  if (
    !relativePath ||
    relativePath === '.' ||
    (!relativePath.startsWith('..') && !isAbsolute(relativePath))
  ) {
    return;
  }
  throw new Error('Design asset path escapes its run artifact root.');
}

function assertImageSignature(bytes: Uint8Array, mimeType: string): void {
  const png =
    bytes.length >= 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const webp =
    bytes.length >= 12 &&
    Buffer.from(bytes.subarray(0, 4)).toString('ascii') === 'RIFF' &&
    Buffer.from(bytes.subarray(8, 12)).toString('ascii') === 'WEBP';
  if (
    (mimeType === 'image/png' && png) ||
    (mimeType === 'image/jpeg' && jpeg) ||
    (mimeType === 'image/webp' && webp)
  ) {
    return;
  }
  throw new Error('Design image concept signature does not match its MIME type.');
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload, null, 2));
}
