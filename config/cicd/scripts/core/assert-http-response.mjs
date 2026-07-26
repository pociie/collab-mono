#!/usr/bin/env node
import http from 'node:http';
import https from 'node:https';
import { parseOptions } from '../local-smoke/local-service-common.mjs';

function requestText(url, timeoutMs) {
  return new Promise(resolve => {
    const client = url.startsWith('https:') ? https : http;
    const request = client.request(url, { method: 'GET', timeout: timeoutMs }, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        body += chunk;
      });
      response.once('end', () => {
        resolve({ ok: true, status: response.statusCode ?? 0, body });
      });
    });

    request.once('timeout', () => {
      request.destroy(new Error(`timeout after ${timeoutMs}ms`));
    });
    request.once('error', error => {
      resolve({ ok: false, error: error.message });
    });
    request.end();
  });
}

function parseExpectedJsonValue(value) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  const numberValue = Number(value);
  if (Number.isFinite(numberValue) && String(numberValue) === value) return numberValue;
  return value;
}

const options = parseOptions(process.argv.slice(2));
const name = options.name || 'http-response';
const url = options.url;
const expectStatus = Number(options.expect_status ?? 200);
const expectText = options.expect_text;
const expectJsonField = options.expect_json_field;
const expectJsonValue = options.expect_json_value;
const timeoutMs = Number(options.timeout_ms ?? 5000);

if (!url) {
  console.error('[assert-http-response] --url is required');
  process.exit(1);
}

const result = await requestText(url, timeoutMs);
const evidence = {
  ok: false,
  name,
  url,
  status: result.status ?? null,
};

if (!result.ok) {
  console.error(JSON.stringify({ ...evidence, error: result.error ?? 'request failed' }));
  process.exit(1);
}

if (result.status !== expectStatus) {
  console.error(
    JSON.stringify({
      ...evidence,
      error: `expected status ${expectStatus}, received ${result.status}`,
    }),
  );
  process.exit(1);
}

if (expectText && !result.body.includes(expectText)) {
  console.error(
    JSON.stringify({
      ...evidence,
      error: `response did not include expected text: ${expectText}`,
    }),
  );
  process.exit(1);
}

if (expectJsonField) {
  let parsed;
  try {
    parsed = JSON.parse(result.body);
  } catch (error) {
    console.error(
      JSON.stringify({
        ...evidence,
        error: `response was not JSON: ${error instanceof Error ? error.message : String(error)}`,
      }),
    );
    process.exit(1);
  }

  const expectedValue = parseExpectedJsonValue(expectJsonValue ?? 'true');
  if (parsed?.[expectJsonField] !== expectedValue) {
    console.error(
      JSON.stringify({
        ...evidence,
        error: `expected JSON field ${expectJsonField}=${JSON.stringify(expectedValue)}`,
        actual: parsed?.[expectJsonField],
      }),
    );
    process.exit(1);
  }
}

console.log(
  JSON.stringify({
    ok: true,
    name,
    url,
    status: result.status,
    assertion: expectJsonField ? `json:${expectJsonField}` : expectText ? 'text' : 'status',
  }),
);
