import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { renderEditorialRasterAssets } from './render_editorial_raster_assets.mjs';

test('the editorial visual helper emits a real PNG runtime asset', async () => {
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'job-application-editorial-raster-'));
  try {
    const rendered = await renderEditorialRasterAssets({
      outputDir,
      assets: [{
        id: 'test-role-flow',
        filename: 'test-role-flow.png',
        eyebrow: 'ROLE FLOW',
        title: 'Reader-facing relationship',
        summary: 'A compact visual that explains a relationship without replacing report text.',
        items: [
          { label: '01', title: 'Observe', body: 'Find the user problem.' },
          { label: '02', title: 'Decide', body: 'Explain the service choice.' },
        ],
      }],
    });
    assert.equal(rendered.length, 1);
    assert(rendered[0].width > 0);
    assert(rendered[0].height > 0);
    const buffer = fs.readFileSync(rendered[0].path);
    assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  } finally {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
});
