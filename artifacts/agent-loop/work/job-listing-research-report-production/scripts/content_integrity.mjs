import crypto from 'node:crypto';
import fs from 'node:fs';

export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export function sha256Bytes(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function digestJson(value) {
  return sha256Bytes(Buffer.from(canonicalJson(value), 'utf8'));
}

export function digestFile(filePath) {
  return sha256Bytes(fs.readFileSync(filePath));
}

export function datasetPayload(bundle) {
  return {
    frozenAt: bundle.dataset?.frozenAt,
    includedListingIds: bundle.dataset?.includedListingIds,
    uncertainListingIds: bundle.dataset?.uncertainListingIds,
    listings: bundle.listings,
  };
}

export function computeDatasetDigest(bundle) {
  return digestJson(datasetPayload(bundle));
}

export function computeValidationSubjectDigest(bundle) {
  return digestJson({
    actualPdfAudit: bundle.validation?.actualPdfAudit,
    limitations: bundle.validation?.limitations,
    referenceResults: bundle.validation?.referenceResults,
  });
}
