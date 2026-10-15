'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { checkManifest, computedDigest } = require('./check_runtime_artifact_bundle.cjs');
const {
  inspectPortableText,
  materializeRequest,
} = require('./materialize_runtime_artifact_bundle.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const REQUEST = path.join(PACKAGE, 'examples/materialization-request.example.json');

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function redigest(manifest) {
  manifest.integrity.manifestDigest = computedDigest(manifest);
  return manifest;
}

function withTemporaryRepository(callback) {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-artifact-bundle-'));
  try {
    const request = clone(loadJson(REQUEST));
    const sourceBlueprint = path.join(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/spec/dynamic-loop-composition/examples/dynamic-loop-blueprint.example.json',
    );
    const localBlueprint = path.join(
      temporaryRoot,
      'artifacts/agent-loop/spec/dynamic-loop-composition/examples/dynamic-loop-blueprint.example.json',
    );
    fs.mkdirSync(path.dirname(localBlueprint), { recursive: true });
    fs.copyFileSync(sourceBlueprint, localBlueprint);
    const sourceBinding = path.join(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/work/issue-worktree-orchestration/work-execution-binding/examples/work-execution-binding.example.json',
    );
    const localBinding = path.join(
      temporaryRoot,
      'artifacts/agent-loop/work/issue-worktree-orchestration/work-execution-binding/examples/work-execution-binding.example.json',
    );
    fs.mkdirSync(path.dirname(localBinding), { recursive: true });
    fs.copyFileSync(sourceBinding, localBinding);
    return callback(temporaryRoot, request);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

function remoteSubresourceProbeDocument({ meta = '', styles = '', body = '' } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">${meta}<title>Remote probe</title>${styles}</head><body><main><h1>Remote probe</h1><section id="evidence" data-section-purpose="evidence" aria-labelledby="evidence-heading"><h2 id="evidence-heading">Evidence</h2><p data-semantic-unit-ref="claim:probe" data-context-ref="context:probe">Probe content remains visible.</p>${body}</section></main></body></html>`;
}

function remoteSubresourceProbeRepresentation() {
  return {
    semanticUnitRefs: ['claim:probe'],
    contextRefs: ['context:probe'],
    htmlStructure: {
      kind: 'semantic-html-report/v1',
      language: 'en',
      documentTitle: 'Remote probe',
      bodyRegionOrder: ['main'],
      headOrderPolicy: 'metadata_title_styles',
      headingPolicy: 'single_h1_no_skipped_levels',
      elementPolicy: 'semantic-html-report-elements/v1',
      narrativePolicy: 'contextual_narrative_required',
      maxHeadingDepth: 2,
      sections: [
        {
          sectionId: 'evidence',
          purpose: 'evidence',
          tag: 'section',
          parentSectionId: null,
          headingLevel: 2,
          contentMode: 'narrative',
          semanticUnitRefs: ['claim:probe'],
          contextRefs: ['context:probe'],
        },
      ],
    },
  };
}

test('materializer rejects encoded and equivalent remote HTML subresources', () => {
  const cases = [
    {
      name: 'entity-encoded src',
      body: '<img src="&#x68;ttps://example.invalid/pixel.png" alt="probe">',
    },
    {
      name: 'entity-encoded CSS url',
      body: '<p style="background-image:url(&#x68;ttps://example.invalid/pixel.png)">Styled probe.</p>',
    },
    {
      name: 'CSS-escaped url',
      body: String.raw`<p style="background-image:u\72l(\68 ttps://example.invalid/pixel.png)">Styled probe.</p>`,
    },
    {
      name: 'CSS image-set',
      styles: '<style>main{background-image:image-set("https://example.invalid/a.png" 1x)}</style>',
    },
    {
      name: 'CSS image-set after local url candidate',
      styles:
        '<style>main{background-image:image-set(url("./a.png") 1x,"https://example.invalid/b.png" 2x)}</style>',
    },
    {
      name: 'CSS image-set URL containing a semicolon',
      styles:
        '<style>main{background-image:image-set("https://example.invalid/a;b.png" 1x)}</style>',
    },
    {
      name: 'entity-encoded refresh',
      meta: '<meta http-equiv="ref&#x72;esh" content="0;url=https://example.invalid/next">',
    },
    {
      name: 'entity-encoded srcset',
      body: '<picture><source srcset="&#x68;ttps://example.invalid/a.png 1x"><img src="./fallback.png" alt="probe"></picture>',
    },
    {
      name: 'SVG use',
      body: '<svg><use href="https://example.invalid/icons.svg#mark"></use></svg>',
    },
    {
      name: 'entity-encoded network path',
      body: '<img src="&#47;&#47;example.invalid/pixel.png" alt="probe">',
    },
    {
      name: 'URL-parser-normalized tab in scheme',
      body: '<img src="h&#x9;ttps://example.invalid/pixel.png" alt="probe">',
    },
  ];
  for (const { name, ...documentParts } of cases) {
    assert.throws(
      () =>
        inspectPortableText(
          remoteSubresourceProbeDocument(documentParts),
          'text/html',
          `$probe.${name}`,
          remoteSubresourceProbeRepresentation(),
        ),
      /remote (?:HTML|CSS) subresource|HTML refresh redirect/,
      name,
    );
  }
});

test('materializer accepts portable local HTML subresources and remote hyperlinks', () => {
  const value = remoteSubresourceProbeDocument({
    styles:
      '<style>main{background-image:url("./background.png")}section{background-image:image-set("./a.png" 1x,"./b.png" 2x)}</style>',
    body: '<picture><source srcset="./a.avif 1x, ./b.avif 2x"><img src="./fallback.png" alt="probe"></picture><p><a href="https://example.invalid/evidence">Remote evidence link</a> remains navigation, not a subresource.</p>',
  });
  assert.doesNotThrow(() =>
    inspectPortableText(
      value,
      'text/html',
      '$probe.local-subresources',
      remoteSubresourceProbeRepresentation(),
    ),
  );
});

test('example request materializes an accepted bundle', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = materializeRequest(request, output, temporaryRoot);
    assert.deepEqual(checkManifest(manifest), []);
    assert.equal(fs.existsSync(path.join(output, 'manifest.json')), true);
    assert.equal(manifest.artifacts.length, 6);
  });
});

test('materializer preserves linked Markdown and HTML expression views', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const producer = request.bundle.executionTrace.assignments[0];
    const markdownPath = 'outputs/author/analysis.md';
    const htmlPath = 'outputs/author/analysis.html';
    const common = {
      role: 'output',
      producerKind: 'assignment',
      producerRef: producer.assignmentRef,
      sensitivity: 'sanitized_public_metadata',
      retention: 'retain_with_checkpoint',
    };
    request.documents.push(
      {
        ...common,
        path: markdownPath,
        mediaType: 'text/markdown',
        content:
          '# Finding\n\nThe evidence supports the bounded conclusion. [Source](https://example.invalid/source).',
        representation: {
          semanticArtifactId: 'analysis:finding',
          representationRole: 'authored_explanation',
          sourceArtifactPaths: [],
          semanticUnitRefs: ['claim:finding-1'],
          omittedSemanticUnitRefs: [],
          consumerRefs: ['consumer:reviewer'],
          fidelity: 'source_primary',
          explanationCriteria: ['evidence_or_reasons', 'audience_meaning', 'knowledge_limits'],
          authorityEffect: 'none',
        },
      },
      {
        ...common,
        path: htmlPath,
        mediaType: 'text/html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Finding</title>
  </head>
  <body>
    <main>
      <h1>Finding</h1>
      <section id="analysis" data-section-purpose="analysis" aria-labelledby="analysis-heading">
        <h2 id="analysis-heading">Analysis</h2>
        <p data-semantic-unit-ref="claim:finding-1" data-context-ref="context:task-and-domain">
          The admitted task constraint changes how the domain evidence supports this bounded
          conclusion at <time datetime="2026-09-22">the observed checkpoint</time>; the
          <abbr title="application programming interface">API</abbr>
          identifier <data value="finding-1">Finding 1</data> remains traceable.
        </p>
        <details>
          <summary>Supporting comparison</summary>
          <table>
            <caption>Evidence and interpretation remain distinct</caption>
            <thead><tr><th scope="col">Evidence</th><th scope="col">Interpretation</th></tr></thead>
            <tbody><tr><td>Observed constraint</td><td>Bounded conclusion</td></tr></tbody>
          </table>
          <blockquote>Admitted source wording. <cite>Source work</cite></blockquote>
        </details>
      </section>
    </main>
  </body>
</html>`,
        representation: {
          semanticArtifactId: 'analysis:finding',
          representationRole: 'interactive_explanation',
          sourceArtifactPaths: [markdownPath],
          semanticUnitRefs: ['claim:finding-1'],
          contextRefs: ['context:task-and-domain'],
          omittedSemanticUnitRefs: [],
          consumerRefs: ['consumer:reviewer'],
          fidelity: 'lossless_declared',
          explanationCriteria: [
            'evidence_or_reasons',
            'audience_meaning',
            'observable_process_fidelity',
          ],
          htmlStructure: {
            kind: 'semantic-html-report/v1',
            language: 'en',
            documentTitle: 'Finding',
            bodyRegionOrder: ['main'],
            headOrderPolicy: 'metadata_title_styles',
            headingPolicy: 'single_h1_no_skipped_levels',
            elementPolicy: 'semantic-html-report-elements/v1',
            narrativePolicy: 'contextual_narrative_required',
            maxHeadingDepth: 2,
            sections: [
              {
                sectionId: 'analysis',
                purpose: 'analysis',
                tag: 'section',
                parentSectionId: null,
                headingLevel: 2,
                contentMode: 'mixed',
                semanticUnitRefs: ['claim:finding-1'],
                contextRefs: ['context:task-and-domain'],
              },
            ],
          },
          authorityEffect: 'none',
        },
      },
    );
    producer.artifactPaths.push(markdownPath, htmlPath);
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = materializeRequest(request, output, temporaryRoot);
    assert.deepEqual(checkManifest(manifest), []);
    assert.equal(fs.readFileSync(path.join(output, markdownPath), 'utf8').endsWith('\n'), true);
    assert.equal(
      manifest.artifacts.find(artifact => artifact.path === htmlPath).digestScope,
      'serialized_bytes',
    );
  });
});

test('materializer rejects HTML whose declared depth skips a heading level', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const producer = request.bundle.executionTrace.assignments[0];
    const htmlPath = 'outputs/author/depth-gap.html';
    request.documents.push({
      path: htmlPath,
      role: 'output',
      mediaType: 'text/html',
      content: `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>Depth gap</title></head>
  <body>
    <main>
      <h1>Depth gap</h1>
      <section id="evidence" data-section-purpose="evidence" aria-labelledby="evidence-heading">
        <h3 id="evidence-heading">Evidence</h3>
        <p data-semantic-unit-ref="claim:depth-gap" data-context-ref="context:depth-gap">
          Evidence item in its task context.
        </p>
      </section>
    </main>
  </body>
</html>`,
      producerKind: 'assignment',
      producerRef: producer.assignmentRef,
      sensitivity: 'sanitized_public_metadata',
      retention: 'ephemeral',
      representation: {
        semanticArtifactId: 'analysis:depth-gap',
        representationRole: 'interactive_explanation',
        sourceArtifactPaths: [],
        semanticUnitRefs: ['claim:depth-gap'],
        contextRefs: ['context:depth-gap'],
        omittedSemanticUnitRefs: [],
        consumerRefs: ['consumer:reviewer'],
        fidelity: 'source_primary',
        explanationCriteria: ['audience_meaning'],
        htmlStructure: {
          kind: 'semantic-html-report/v1',
          language: 'en',
          documentTitle: 'Depth gap',
          bodyRegionOrder: ['main'],
          headOrderPolicy: 'metadata_title_styles',
          headingPolicy: 'single_h1_no_skipped_levels',
          elementPolicy: 'semantic-html-report-elements/v1',
          narrativePolicy: 'contextual_narrative_required',
          maxHeadingDepth: 3,
          sections: [
            {
              sectionId: 'evidence',
              purpose: 'evidence',
              tag: 'section',
              parentSectionId: null,
              headingLevel: 3,
              contentMode: 'narrative',
              semanticUnitRefs: ['claim:depth-gap'],
              contextRefs: ['context:depth-gap'],
            },
          ],
        },
        authorityEffect: 'none',
      },
    });
    producer.artifactPaths.push(htmlPath);
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /section headings must follow declared depth without skips/,
    );
  });
});

test('materializer rejects property-only structure for a synthesis-critical section', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const producer = request.bundle.executionTrace.assignments[0];
    const htmlPath = 'outputs/author/property-only.html';
    request.documents.push({
      path: htmlPath,
      role: 'output',
      mediaType: 'text/html',
      content: `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>Property-only analysis</title></head>
  <body><main><h1>Property-only analysis</h1>
    <section id="analysis" data-section-purpose="analysis" aria-labelledby="analysis-heading">
      <h2 id="analysis-heading">Analysis</h2>
      <dl data-semantic-unit-ref="claim:property" data-context-ref="context:property">
        <dt>Finding</dt><dd>Supported</dd>
      </dl>
    </section>
  </main></body>
</html>`,
      producerKind: 'assignment',
      producerRef: producer.assignmentRef,
      sensitivity: 'sanitized_public_metadata',
      retention: 'ephemeral',
      representation: {
        semanticArtifactId: 'analysis:property-only',
        representationRole: 'interactive_explanation',
        sourceArtifactPaths: [],
        semanticUnitRefs: ['claim:property'],
        contextRefs: ['context:property'],
        omittedSemanticUnitRefs: [],
        consumerRefs: ['consumer:reviewer'],
        fidelity: 'source_primary',
        explanationCriteria: ['audience_meaning'],
        htmlStructure: {
          kind: 'semantic-html-report/v1',
          language: 'en',
          documentTitle: 'Property-only analysis',
          bodyRegionOrder: ['main'],
          headOrderPolicy: 'metadata_title_styles',
          headingPolicy: 'single_h1_no_skipped_levels',
          elementPolicy: 'semantic-html-report-elements/v1',
          narrativePolicy: 'contextual_narrative_required',
          maxHeadingDepth: 2,
          sections: [
            {
              sectionId: 'analysis',
              purpose: 'analysis',
              tag: 'section',
              parentSectionId: null,
              headingLevel: 2,
              contentMode: 'structured_evidence',
              semanticUnitRefs: ['claim:property'],
              contextRefs: ['context:property'],
            },
          ],
        },
        authorityEffect: 'none',
      },
    });
    producer.artifactPaths.push(htmlPath);
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /synthesis-critical section purposes require narrative content/,
    );
  });
});

test('materializer rejects elements outside the inert semantic report profile', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const producer = request.bundle.executionTrace.assignments[0];
    const htmlPath = 'outputs/author/custom-element.html';
    request.documents.push({
      path: htmlPath,
      role: 'output',
      mediaType: 'text/html',
      content: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Custom</title></head><body><main><h1>Custom</h1><section id="evidence" data-section-purpose="evidence" aria-labelledby="evidence-heading"><h2 id="evidence-heading">Evidence</h2><agent-card data-semantic-unit-ref="claim:custom" data-context-ref="context:custom">Hidden component semantics</agent-card></section></main></body></html>`,
      producerKind: 'assignment',
      producerRef: producer.assignmentRef,
      sensitivity: 'sanitized_public_metadata',
      retention: 'ephemeral',
      representation: {
        semanticArtifactId: 'analysis:custom',
        representationRole: 'interactive_explanation',
        sourceArtifactPaths: [],
        semanticUnitRefs: ['claim:custom'],
        contextRefs: ['context:custom'],
        omittedSemanticUnitRefs: [],
        consumerRefs: ['consumer:reviewer'],
        fidelity: 'source_primary',
        explanationCriteria: ['audience_meaning'],
        htmlStructure: {
          kind: 'semantic-html-report/v1',
          language: 'en',
          documentTitle: 'Custom',
          bodyRegionOrder: ['main'],
          headOrderPolicy: 'metadata_title_styles',
          headingPolicy: 'single_h1_no_skipped_levels',
          elementPolicy: 'semantic-html-report-elements/v1',
          narrativePolicy: 'contextual_narrative_required',
          maxHeadingDepth: 2,
          sections: [
            {
              sectionId: 'evidence',
              purpose: 'evidence',
              tag: 'section',
              parentSectionId: null,
              headingLevel: 2,
              contentMode: 'structured_evidence',
              semanticUnitRefs: ['claim:custom'],
              contextRefs: ['context:custom'],
            },
          ],
        },
        authorityEffect: 'none',
      },
    });
    producer.artifactPaths.push(htmlPath);
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /element agent-card not admitted/,
    );
  });
});

test('materializer rejects an untyped non-JSON document', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    request.documents.push({
      path: 'outputs/author/untyped.md',
      role: 'output',
      content: '# Missing representation metadata',
      producerKind: 'assignment',
      producerRef: request.bundle.executionTrace.assignments[0].assignmentRef,
      sensitivity: 'sanitized_public_metadata',
      retention: 'ephemeral',
    });
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /requires representation metadata/,
    );
  });
});

test('materializer rejects active HTML', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    request.documents.push({
      path: 'outputs/author/active.html',
      role: 'output',
      content: '<main><script>alert(1)</script></main>',
      producerKind: 'assignment',
      producerRef: request.bundle.executionTrace.assignments[0].assignmentRef,
      sensitivity: 'sanitized_public_metadata',
      retention: 'ephemeral',
      representation: {
        semanticArtifactId: 'analysis:active',
        representationRole: 'authored_explanation',
        sourceArtifactPaths: [],
        semanticUnitRefs: ['claim:active'],
        omittedSemanticUnitRefs: [],
        consumerRefs: ['consumer:reviewer'],
        fidelity: 'source_primary',
        explanationCriteria: ['knowledge_limits'],
        authorityEffect: 'none',
      },
    });
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /active markup or an executable URL/,
    );
  });
});

test('materializer rejects active markup and remote images in Markdown', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const base = {
      role: 'output',
      producerKind: 'assignment',
      producerRef: request.bundle.executionTrace.assignments[0].assignmentRef,
      sensitivity: 'sanitized_public_metadata',
      retention: 'ephemeral',
      representation: {
        semanticArtifactId: 'analysis:unsafe-markdown',
        representationRole: 'authored_explanation',
        sourceArtifactPaths: [],
        semanticUnitRefs: ['claim:unsafe-markdown'],
        omittedSemanticUnitRefs: [],
        consumerRefs: ['consumer:reviewer'],
        fidelity: 'source_primary',
        explanationCriteria: ['knowledge_limits'],
        authorityEffect: 'none',
      },
    };
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    request.documents.push({
      ...base,
      path: 'outputs/author/active.md',
      content: '# Finding\n\n<script>alert(1)</script>',
    });
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /active markup or an executable URL/,
    );
    request.documents.pop();
    request.documents.push({
      ...base,
      path: 'outputs/author/remote-image.md',
      content: '# Finding\n\n![tracking pixel](https://example.invalid/pixel.png)',
    });
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /remote Markdown image/,
    );
  });
});

test('settled bundle rejects active terminal resources', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = clone(materializeRequest(request, output, temporaryRoot));
    manifest.lifecycle.terminalResources.activeCount = 1;
    redigest(manifest);
    assert.ok(
      checkManifest(manifest).some(finding => finding.id === 'settled_bundle_has_active_resources'),
    );
  });
});

test('dynamic component cannot point at reusable source', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = clone(materializeRequest(request, output, temporaryRoot));
    manifest.composition.loopEntries[0].ref = 'artifacts/agent-loop/example/loop.yaml';
    redigest(manifest);
    assert.ok(
      checkManifest(manifest).some(finding => finding.id === 'dynamic_component_artifact_missing'),
    );
  });
});

test('materializer rejects prohibited sensitive keys', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const selection = request.documents.find(document => document.role === 'composition_selection');
    selection.payload.rawPrompt = 'do not retain';
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /prohibited in a sanitized artifact/,
    );
  });
});

test('artifact rejects a producer missing from the execution trace', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = clone(materializeRequest(request, output, temporaryRoot));
    manifest.artifacts[0].producerRef = 'assignment:untracked';
    redigest(manifest);
    assert.ok(
      checkManifest(manifest).some(finding => finding.id === 'artifact_producer_trace_mismatch'),
    );
  });
});

test('assignment rejects a branch that does not match its worktree', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = clone(materializeRequest(request, output, temporaryRoot));
    manifest.executionTrace.assignments[0].branchRef = 'refs/heads/unrelated';
    redigest(manifest);
    assert.ok(
      checkManifest(manifest).some(finding => finding.id === 'assignment_worktree_branch_mismatch'),
    );
  });
});

test('checker rejects a representation source cycle', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const producer = request.bundle.executionTrace.assignments[0];
    const paths = ['outputs/author/a.md', 'outputs/author/b.md'];
    for (const [index, artifactPath] of paths.entries()) {
      request.documents.push({
        path: artifactPath,
        role: 'output',
        content: `# View ${index + 1}`,
        producerKind: 'assignment',
        producerRef: producer.assignmentRef,
        sensitivity: 'sanitized_public_metadata',
        retention: 'ephemeral',
        representation: {
          semanticArtifactId: 'analysis:cycle',
          representationRole: 'derived_narrative',
          sourceArtifactPaths: [paths[1 - index]],
          semanticUnitRefs: ['claim:cycle'],
          omittedSemanticUnitRefs: [],
          consumerRefs: ['consumer:reviewer'],
          fidelity: 'lossless_declared',
          explanationCriteria: ['observable_process_fidelity'],
          authorityEffect: 'none',
        },
      });
      producer.artifactPaths.push(artifactPath);
    }
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /expression_source_cycle/,
    );
  });
});

test('checker rejects an undisclosed semantic-unit loss', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const producer = request.bundle.executionTrace.assignments[0];
    request.documents.push(
      {
        path: 'outputs/author/source.md',
        role: 'output',
        content: '# Source\n\nTwo claims.',
        producerKind: 'assignment',
        producerRef: producer.assignmentRef,
        sensitivity: 'sanitized_public_metadata',
        retention: 'ephemeral',
        representation: {
          semanticArtifactId: 'analysis:loss',
          representationRole: 'authored_explanation',
          sourceArtifactPaths: [],
          semanticUnitRefs: ['claim:one', 'claim:two'],
          omittedSemanticUnitRefs: [],
          consumerRefs: ['consumer:reviewer'],
          fidelity: 'source_primary',
          explanationCriteria: ['evidence_or_reasons'],
          authorityEffect: 'none',
        },
      },
      {
        path: 'outputs/author/summary.md',
        role: 'output',
        content: '# Summary\n\nOne claim.',
        producerKind: 'assignment',
        producerRef: producer.assignmentRef,
        sensitivity: 'sanitized_public_metadata',
        retention: 'ephemeral',
        representation: {
          semanticArtifactId: 'analysis:loss',
          representationRole: 'derived_narrative',
          sourceArtifactPaths: ['outputs/author/source.md'],
          semanticUnitRefs: ['claim:one'],
          omittedSemanticUnitRefs: [],
          consumerRefs: ['consumer:reviewer'],
          fidelity: 'lossy_disclosed',
          explanationCriteria: ['knowledge_limits'],
          authorityEffect: 'none',
        },
      },
    );
    producer.artifactPaths.push('outputs/author/source.md', 'outputs/author/summary.md');
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /lossy_expression_omission_undisclosed/,
    );
  });
});
