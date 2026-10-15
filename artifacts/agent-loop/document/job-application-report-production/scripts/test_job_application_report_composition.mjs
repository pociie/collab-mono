#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkJobApplicationReportComposition } from './check_job_application_report_composition.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = ref => JSON.parse(fs.readFileSync(path.join(owner, ref), 'utf8'));
const profile = load('profiles/five-set-pdf-report.profile.json');
const result = load('examples/job-application-report-result.example.json');
const request = load('examples/job-application-report-request.example.json');

function candidatePage(candidate) {
  const dimensions = candidate.dimensions
    .map(
      (dimension, index) => `
    <tr data-dimension-id="${dimension.id}">
      <th data-dimension-label>평가 관점 ${index + 1}</th>
      <td data-dimension-score data-score-value="${dimension.weighted_score}">${dimension.weighted_score}</td>
      <td data-dimension-comment>${dimension.comment}</td>
    </tr>`,
    )
    .join('');
  const answers = candidate.answers
    .map(answer => {
      const question = request.questions.find(item => item.id === answer.question_id);
      return `<article class="essay-block">
        <h3>${question.id}</h3>
        <p class="essay-prompt">${question.prompt}</p>
        <div class="essay-text">${answer.text}</div>
      </article>`;
    })
    .join('');
  const expertRows = ['기업과 직무', '경험 근거', '면접 준비']
    .map(
      (label, index) =>
        `<div class="expert-row"><h3>${label}</h3><p>${candidate.id}의 ${label} 관점에서 답안의 선택과 근거를 확인하고 다음 준비 행동을 구체화합니다 ${index + 1}.</p></div>`,
    )
    .join('');
  return `<section class="page" data-page-role="candidate-start" data-candidate-id="${candidate.id}">
    <div class="page-body">
      <header class="candidate-primary-header">
        <p class="eyebrow">답안 ${candidate.id.at(-1).toUpperCase()}</p>
        <h2 data-candidate-title>지원자의 판단을 서비스 책임으로 연결하는 ${candidate.id}</h2>
        <p data-candidate-strategy>${candidate.strategy}</p>
        <p data-candidate-total-score data-score-value="${candidate.total_score}">${candidate.total_score} / 100</p>
      </header>
      <table class="data-table axis-table score-profile"><tbody>${dimensions}</tbody></table>
      ${answers}
      <div class="expert-ledger">${expertRows}</div>
    </div><footer class="page-footer"><span>지원 준비 보고서</span><span>${candidate.id}</span></footer>
  </section>`;
}

function validHtml() {
  const rasterIds = result.report.artifacts
    .filter(item => item.role === 'raster_asset')
    .map(item => item.id);
  const figures = rasterIds
    .map(
      (id, index) => `
    <figure data-report-visual data-artifact-id="${id}" data-visual-purpose="관계 ${index + 1} 설명" data-visual-relationship="explain" data-text-equivalent-ref="visual-text-${index}">
      <img alt="관계 ${index + 1} 요약" width="800" height="120" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+Xw0fWQAAAABJRU5ErkJggg==">
      <figcaption>본문의 판단 관계를 한눈에 비교합니다.</figcaption>
    </figure><p id="visual-text-${index}">그림이 설명하는 관계를 검색 가능한 문장으로 다시 제공합니다.</p>`,
    )
    .join('');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
    <link rel="stylesheet" data-report-profile-style href="${pathToFileURL(path.join(owner, profile.editorial_quality.template_css_ref)).href}">
    </head><body><main>
    <section class="page" data-page-role="cover"><div class="page-body"><h1 data-report-title>지원 준비 보고서</h1><p data-report-purpose>기업과 직무를 이해하고 답안을 비교하기 위한 보고서입니다.</p><p data-cover-metadata><span>2026-09-15</span></p></div><footer class="page-footer"><span>지원 준비 보고서</span><span>1</span></footer></section>
    <section class="page" data-page-role="analysis"><div class="page-body"><h2>기업과 직무의 연결</h2>${figures}<p><a data-source-link data-source-id="source-posting" href="https://example.com/recruit/ai-service-engineer">공식 채용공고</a></p></div><footer class="page-footer"><span>지원 준비 보고서</span><span>2</span></footer></section>
    ${result.candidates.map(candidatePage).join('')}
    </main></body></html>`;
}

function testProfile() {
  const value = structuredClone(profile);
  for (const role of Object.keys(
    value.composition_validation.page_role_minimum_occupied_height_ratio,
  ))
    value.composition_validation.page_role_minimum_occupied_height_ratio[role] = 0;
  return value;
}

async function withHtml(html, run) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'job-report-composition-'));
  const htmlPath = path.join(directory, 'report.html');
  fs.writeFileSync(htmlPath, html, 'utf8');
  try {
    return await run(htmlPath);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

test('a profile-styled report exposes candidate score profiles and integrated visuals', async () => {
  await withHtml(validHtml(), async htmlPath => {
    const receipt = await checkJobApplicationReportComposition({
      profile: testProfile(),
      request,
      result,
      htmlPath,
    });
    assert.deepEqual(receipt.issues, []);
    assert.equal(receipt.status, 'pass');
  });
});

test('inline design drift, repeated candidate framing, and omitted score axes are rejected', async () => {
  let html = validHtml().replace('<main>', '<main style="color:red">');
  html = html.replace(
    `<p data-candidate-strategy>${result.candidates[0].strategy}</p>`,
    '<p data-candidate-strategy>지원자의 판단을 서비스 책임으로 연결하는 candidate-a</p>',
  );
  html = html.replace(/<tr data-dimension-id="[^"]+">[\s\S]*?<\/tr>/u, '');
  await withHtml(html, async htmlPath => {
    const receipt = await checkJobApplicationReportComposition({
      profile: testProfile(),
      request,
      result,
      htmlPath,
    });
    assert(receipt.issues.includes('composition:inline-style-attribute:1'));
    assert(receipt.issues.includes('composition:candidate:title-strategy-repetition:candidate-a'));
    assert(
      receipt.issues.some(issue =>
        issue.startsWith('composition:candidate:dimension-missing:candidate-a:'),
      ),
    );
  });
});

test('generic candidate titles and missing expert review rows are rejected', async () => {
  let html = validHtml().replace(
    '지원자의 판단을 서비스 책임으로 연결하는 candidate-a',
    '후보 1',
  );
  html = html.replace(
    /<div class="expert-row"><h3>[^<]+<\/h3><p>candidate-a[^<]+<\/p><\/div>/gu,
    '',
  );
  await withHtml(html, async htmlPath => {
    const receipt = await checkJobApplicationReportComposition({
      profile: testProfile(),
      request,
      result,
      htmlPath,
    });
    assert(receipt.issues.includes('composition:candidate:generic-title:candidate-a'));
    assert(
      receipt.issues.includes('composition:candidate:expert-review-count:candidate-a:0:3'),
    );
  });
});

test('candidate review copy cannot be repeated as a generic fill block', async () => {
  const shared = '모든 후보에 같은 검토 문장을 반복하여 분량을 채우면 후보별 판단 근거가 사라집니다.';
  let html = validHtml();
  html = html.replace(
    /candidate-a의 기업과 직무 관점에서 답안의 선택과 근거를 확인하고 다음 준비 행동을 구체화합니다 1\./u,
    shared,
  );
  html = html.replace(
    /candidate-b의 기업과 직무 관점에서 답안의 선택과 근거를 확인하고 다음 준비 행동을 구체화합니다 1\./u,
    shared,
  );
  await withHtml(html, async htmlPath => {
    const receipt = await checkJobApplicationReportComposition({
      profile: testProfile(),
      request,
      result,
      htmlPath,
    });
    assert(
      receipt.issues.includes(
        'composition:candidate:expert-review-repetition:candidate-a:candidate-b',
      ),
    );
  });
});

test('extra stylesheets, cover figures, and visible raw URLs are rejected', async () => {
  let html = validHtml().replace(
    '</head>',
    '<link rel="stylesheet" href="runtime.css"></head>',
  );
  html = html.replace(
    '<p data-cover-metadata><span>2026-09-15</span></p>',
    '<p data-cover-metadata><span>2026-09-15</span></p><figure><img alt="장식" src="data:image/png;base64,iVBORw0KGgo="></figure><p>https://example.com/posting</p>',
  );
  await withHtml(html, async htmlPath => {
    const receipt = await checkJobApplicationReportComposition({
      profile: testProfile(),
      request,
      result,
      htmlPath,
    });
    assert(receipt.issues.includes('composition:stylesheet-count:2'));
    assert(receipt.issues.includes('composition:cover:figure-count:1:0'));
    assert(receipt.issues.includes('composition:source-link:visible-raw-url:1'));
  });
});

test('a same-named stylesheet from another path and an untyped external link are rejected', async () => {
  const expectedName = path.basename(profile.editorial_quality.template_css_ref);
  let html = validHtml().replace(
    pathToFileURL(path.join(owner, profile.editorial_quality.template_css_ref)).href,
    pathToFileURL(path.join(os.tmpdir(), expectedName)).href,
  );
  html = html.replace(
    '</main>',
    '<p><a href="https://example.com/untyped">관련 자료</a></p></main>',
  );
  await withHtml(html, async htmlPath => {
    const receipt = await checkJobApplicationReportComposition({
      profile: testProfile(),
      request,
      result,
      htmlPath,
    });
    assert(receipt.issues.includes('composition:profile-stylesheet-binding:1'));
    assert(receipt.issues.includes('composition:source-link:untyped:1'));
  });
});

test('a typed source link must retain its declared source identifier and canonical locator', async () => {
  let html = validHtml().replace(
    'data-source-id="source-posting" href="https://example.com/recruit/ai-service-engineer"',
    'data-source-id="source-company" href="https://example.com/another-page"',
  );
  await withHtml(html, async htmlPath => {
    const receipt = await checkJobApplicationReportComposition({
      profile: testProfile(),
      request,
      result,
      htmlPath,
    });
    assert(receipt.issues.includes('composition:source-link:not-visible:source-company'));
    assert(receipt.issues.includes('composition:source-link:href-drift:source-company'));
    assert(receipt.issues.includes('composition:source-link:visible-source-missing:source-posting'));
  });
});
