#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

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

function digestForBytes(value) {
  return `sha256:${crypto.createHash('sha256').update(value, 'utf8').digest('hex')}`;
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

function normalizedText(value, name) {
  if (typeof value !== 'string') throw new Error(`${name} must be a string`);
  const normalized = value.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
  return normalized.endsWith('\n') ? normalized : `${normalized}\n`;
}

function loadContent(document, repositoryRoot) {
  const hasContent = Object.prototype.hasOwnProperty.call(document, 'content');
  const hasContentRef = Object.prototype.hasOwnProperty.call(document, 'contentRef');
  if (hasContent === hasContentRef) {
    throw new Error(`document ${document.path} must declare exactly one of content or contentRef`);
  }
  if (hasContent) return normalizedText(document.content, `document ${document.path} content`);
  const ref = normalizeRelative(document.contentRef, `document ${document.path} contentRef`);
  return normalizedText(
    fs.readFileSync(path.join(repositoryRoot, ref), 'utf8'),
    `document ${document.path} contentRef`,
  );
}

function sameSet(left, right) {
  return left.size === right.size && [...left].every(value => right.has(value));
}

function isRemoteSubresourceUrl(value) {
  if (typeof value !== 'string') return false;
  const normalized = value
    .trim()
    .replace(/[\t\n\r]/g, '')
    .replaceAll('\\', '/');
  return /^https?:/i.test(normalized) || normalized.startsWith('//');
}

function srcsetContainsRemoteUrl(value) {
  return String(value)
    .split(',')
    .some(candidate => isRemoteSubresourceUrl(candidate.trim().split(/\s+/, 1)[0]));
}

function normalizeCssForUrlInspection(value) {
  return String(value)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\\([0-9a-f]{1,6})(?:\r\n|[\t\n\f\r ])?/gi, (_match, codePoint) => {
      const value = Number.parseInt(codePoint, 16);
      return !value || value > 0x10ffff || (value >= 0xd800 && value <= 0xdfff)
        ? '\ufffd'
        : String.fromCodePoint(value);
    })
    .replace(/\\(?:\r\n|[\n\f\r])/g, '')
    .replace(/\\(.)/g, '$1');
}

function cssFunctionBodies(value, pattern) {
  const bodies = [];
  for (const match of value.matchAll(pattern)) {
    const bodyStart = match.index + match[0].length;
    let depth = 1;
    let quote = null;
    for (let index = bodyStart; index < value.length; index += 1) {
      const character = value[index];
      if (quote) {
        if (character === quote) quote = null;
        continue;
      }
      if (character === '"' || character === "'") {
        quote = character;
      } else if (character === '(') {
        depth += 1;
      } else if (character === ')') {
        depth -= 1;
        if (depth === 0) {
          bodies.push(value.slice(bodyStart, index));
          break;
        }
      }
    }
  }
  return bodies;
}

function cssContainsRemoteSubresource(value) {
  const css = normalizeCssForUrlInspection(value);
  for (const match of css.matchAll(
    /(?:^|[^\w-])url\s*\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi,
  )) {
    if (isRemoteSubresourceUrl(match[1] ?? match[2] ?? match[3])) return true;
  }
  for (const match of css.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi)) {
    if (isRemoteSubresourceUrl(match[1] ?? match[2])) return true;
  }
  for (const body of cssFunctionBodies(
    css,
    /(?:^|[^\w-])(?:-webkit-)?(?:image-set|image)\s*\(/gi,
  )) {
    for (const stringToken of body.matchAll(/"([^"]*)"|'([^']*)'/g)) {
      if (isRemoteSubresourceUrl(stringToken[1] ?? stringToken[2])) return true;
    }
  }
  return false;
}

function inspectRemoteHtmlSubresources(document, pointer) {
  const refresh = [...document.querySelectorAll('meta[http-equiv]')].find(
    meta => meta.getAttribute('http-equiv')?.trim().toLowerCase() === 'refresh',
  );
  if (refresh) throw new Error(`${pointer} contains an HTML refresh redirect`);

  const urlAttributes = new Map([
    ['background', null],
    ['manifest', new Set(['html'])],
    ['poster', null],
    ['src', null],
    ['data', new Set(['object'])],
    ['href', new Set(['image', 'link', 'use'])],
    ['xlink:href', new Set(['image', 'use'])],
  ]);
  for (const element of document.querySelectorAll('*')) {
    const tag = element.localName;
    if (element.hasAttribute('srcset') && srcsetContainsRemoteUrl(element.getAttribute('srcset'))) {
      throw new Error(`${pointer} contains a remote HTML subresource in ${tag}[srcset]`);
    }
    for (const [attribute, tags] of urlAttributes) {
      if (
        element.hasAttribute(attribute) &&
        (!tags || tags.has(tag)) &&
        isRemoteSubresourceUrl(element.getAttribute(attribute))
      ) {
        throw new Error(`${pointer} contains a remote HTML subresource in ${tag}[${attribute}]`);
      }
    }
    if (
      element.hasAttribute('style') &&
      cssContainsRemoteSubresource(element.getAttribute('style'))
    ) {
      throw new Error(`${pointer} contains a remote CSS subresource in ${tag}[style]`);
    }
  }
  if (
    [...document.querySelectorAll('style')].some(style =>
      cssContainsRemoteSubresource(style.textContent),
    )
  ) {
    throw new Error(`${pointer} contains a remote CSS subresource in style content`);
  }
}

function inspectSemanticHtml(value, representation, pointer) {
  const narrativeRequiredPurposes = new Set([
    'purpose_scope',
    'summary',
    'context',
    'analysis',
    'decision',
    'limitations_unknowns',
  ]);
  const structure = representation?.htmlStructure;
  if (!structure || structure.kind !== 'semantic-html-report/v1') {
    throw new Error(`${pointer} requires semantic-html-report/v1 htmlStructure metadata`);
  }
  if (!/^\s*<!doctype\s+html\s*>/i.test(value)) {
    throw new Error(`${pointer} must begin with an HTML doctype`);
  }
  const document = new JSDOM(value).window.document;
  if (
    structure.elementPolicy !== 'semantic-html-report-elements/v1' ||
    structure.narrativePolicy !== 'contextual_narrative_required'
  ) {
    throw new Error(`${pointer} must bind the semantic element and contextual narrative policies`);
  }
  if (!document.doctype || document.doctype.name.toLowerCase() !== 'html') {
    throw new Error(`${pointer} must contain one HTML doctype`);
  }
  inspectRemoteHtmlSubresources(document, pointer);
  if (
    typeof structure.language !== 'string' ||
    document.documentElement.lang.toLowerCase() !== structure.language.toLowerCase()
  ) {
    throw new Error(`${pointer} html lang must match htmlStructure.language`);
  }

  const headChildren = [...document.head.children];
  const titleIndex = headChildren.findIndex(element => element.tagName === 'TITLE');
  if (
    structure.headOrderPolicy !== 'metadata_title_styles' ||
    headChildren[0]?.tagName !== 'META' ||
    headChildren[0]?.getAttribute('charset')?.toLowerCase() !== 'utf-8' ||
    titleIndex < 1 ||
    headChildren.filter(element => element.tagName === 'TITLE').length !== 1 ||
    headChildren.slice(0, titleIndex).some(element => element.tagName !== 'META') ||
    headChildren.slice(titleIndex + 1).some(element => element.tagName !== 'STYLE')
  ) {
    throw new Error(`${pointer} head must order UTF-8 metadata, title, then inline styles`);
  }
  if (
    typeof structure.documentTitle !== 'string' ||
    document.title.trim() !== structure.documentTitle.trim()
  ) {
    throw new Error(`${pointer} title must match htmlStructure.documentTitle`);
  }

  const regionByTag = new Map([
    ['HEADER', 'header'],
    ['NAV', 'navigation'],
    ['MAIN', 'main'],
    ['ASIDE', 'complementary'],
    ['FOOTER', 'contentinfo'],
  ]);
  const bodyChildren = [...document.body.children];
  const bodyRegionOrder = bodyChildren.map(element => regionByTag.get(element.tagName));
  if (bodyRegionOrder.some(region => !region)) {
    throw new Error(`${pointer} body content must use declared top-level landmark elements`);
  }
  if (
    !Array.isArray(structure.bodyRegionOrder) ||
    bodyRegionOrder.join('\n') !== structure.bodyRegionOrder.join('\n')
  ) {
    throw new Error(`${pointer} body landmark order must match htmlStructure.bodyRegionOrder`);
  }
  const canonicalRegions = ['header', 'navigation', 'main', 'complementary', 'contentinfo'];
  const canonicalPositions = structure.bodyRegionOrder.map(region =>
    canonicalRegions.indexOf(region),
  );
  if (
    canonicalPositions.includes(-1) ||
    canonicalPositions.some(
      (position, index) => index > 0 && position <= canonicalPositions[index - 1],
    )
  ) {
    throw new Error(
      `${pointer} body landmarks must follow header, navigation, main, complementary, contentinfo order`,
    );
  }
  for (const landmark of bodyChildren.filter(element =>
    ['NAV', 'ASIDE'].includes(element.tagName),
  )) {
    const labelledBy = landmark.getAttribute('aria-labelledby');
    if (
      !landmark.getAttribute('aria-label') &&
      (!labelledBy || !document.getElementById(labelledBy))
    ) {
      throw new Error(`${pointer} navigation and complementary landmarks must be labelled`);
    }
  }

  const mains = bodyChildren.filter(element => element.tagName === 'MAIN');
  if (mains.length !== 1) throw new Error(`${pointer} must contain exactly one top-level main`);
  const main = mains[0];
  const admittedElements = new Set([
    'a',
    'abbr',
    'address',
    'article',
    'aside',
    'audio',
    'b',
    'bdi',
    'bdo',
    'blockquote',
    'body',
    'br',
    'caption',
    'cite',
    'code',
    'col',
    'colgroup',
    'data',
    'dd',
    'del',
    'details',
    'dfn',
    'div',
    'dl',
    'dt',
    'em',
    'figcaption',
    'figure',
    'footer',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'head',
    'header',
    'hr',
    'html',
    'i',
    'img',
    'ins',
    'kbd',
    'li',
    'main',
    'mark',
    'meta',
    'meter',
    'nav',
    'ol',
    'p',
    'picture',
    'pre',
    'progress',
    'q',
    'rp',
    'rt',
    'ruby',
    's',
    'samp',
    'section',
    'small',
    'source',
    'span',
    'strong',
    'style',
    'sub',
    'summary',
    'sup',
    'table',
    'tbody',
    'td',
    'tfoot',
    'th',
    'thead',
    'time',
    'title',
    'tr',
    'track',
    'u',
    'ul',
    'var',
    'video',
    'wbr',
  ]);
  const notAdmitted = [...document.querySelectorAll('*')].find(
    element => !admittedElements.has(element.localName),
  );
  if (notAdmitted) {
    throw new Error(
      `${pointer} contains element ${notAdmitted.localName} not admitted by the semantic HTML profile`,
    );
  }
  if (document.body.querySelector('meta, style, title')) {
    throw new Error(`${pointer} document metadata and styles must remain inside head`);
  }
  const h1s = [...main.querySelectorAll('h1')];
  if (
    structure.headingPolicy !== 'single_h1_no_skipped_levels' ||
    h1s.length !== 1 ||
    main.firstElementChild !== h1s[0]
  ) {
    throw new Error(`${pointer} main must begin with the document's single h1`);
  }
  if (
    !Number.isInteger(structure.maxHeadingDepth) ||
    structure.maxHeadingDepth < 2 ||
    structure.maxHeadingDepth > 6
  ) {
    throw new Error(`${pointer} maxHeadingDepth must be an integer from 2 through 6`);
  }

  const sections = structure.sections;
  if (!Array.isArray(sections) || sections.length === 0) {
    throw new Error(`${pointer} htmlStructure.sections must be non-empty`);
  }
  const declaredById = new Map();
  for (const section of sections) {
    if (!section?.sectionId || declaredById.has(section.sectionId)) {
      throw new Error(`${pointer} section ids must be unique and non-empty`);
    }
    if (section.parentSectionId !== null && !declaredById.has(section.parentSectionId)) {
      throw new Error(`${pointer} section parents must precede children in preorder`);
    }
    declaredById.set(section.sectionId, section);
  }
  const actualSections = [...main.querySelectorAll('section, article')];
  const allDocumentSections = [...document.body.querySelectorAll('section, article')];
  if (
    actualSections.length !== sections.length ||
    allDocumentSections.length !== actualSections.length ||
    actualSections.some((element, index) => element.id !== sections[index].sectionId)
  ) {
    throw new Error(`${pointer} declared sections must match main DOM preorder exactly`);
  }

  const renderedUnits = new Set();
  const renderedContexts = new Set();
  for (const [index, section] of sections.entries()) {
    const element = actualSections[index];
    if (
      element.tagName.toLowerCase() !== section.tag ||
      element.getAttribute('data-section-purpose') !== section.purpose
    ) {
      throw new Error(`${pointer} section tag and purpose must match htmlStructure.sections`);
    }
    const ancestor = element.parentElement?.closest('section, article');
    const actualParentId = ancestor && main.contains(ancestor) ? ancestor.id : null;
    if (actualParentId !== section.parentSectionId) {
      throw new Error(`${pointer} section parent must match parentSectionId`);
    }
    const parentLevel = section.parentSectionId
      ? declaredById.get(section.parentSectionId)?.headingLevel
      : 1;
    if (
      !Number.isInteger(section.headingLevel) ||
      section.headingLevel !== parentLevel + 1 ||
      section.headingLevel > structure.maxHeadingDepth
    ) {
      throw new Error(`${pointer} section headings must follow declared depth without skips`);
    }
    const leading = element.firstElementChild;
    const heading = leading?.tagName === 'HEADER' ? leading.firstElementChild : leading;
    const expectedHeading = `H${section.headingLevel}`;
    if (
      heading?.tagName !== expectedHeading ||
      !heading.id ||
      element.getAttribute('aria-labelledby') !== heading.id
    ) {
      throw new Error(`${pointer} each section must lead with its labelled ${expectedHeading}`);
    }
    const actualUnits = new Set(
      [...element.querySelectorAll('[data-semantic-unit-ref]')]
        .filter(node => node.closest('section, article') === element)
        .map(node => node.getAttribute('data-semantic-unit-ref')),
    );
    const declaredUnits = new Set(section.semanticUnitRefs || []);
    if (!actualUnits.size || actualUnits.has('') || !sameSet(actualUnits, declaredUnits)) {
      throw new Error(`${pointer} section semantic units must match their DOM placement`);
    }
    if (
      [...element.querySelectorAll('[data-semantic-unit-ref]')]
        .filter(node => node.closest('section, article') === element)
        .some(node => !node.textContent.trim())
    ) {
      throw new Error(`${pointer} semantic unit bindings require visible content`);
    }
    for (const unit of actualUnits) renderedUnits.add(unit);
    const actualContexts = new Set(
      [...element.querySelectorAll('[data-context-ref]')]
        .filter(node => node.closest('section, article') === element)
        .map(node => node.getAttribute('data-context-ref')),
    );
    const declaredContexts = new Set(section.contextRefs || []);
    if (
      !actualContexts.size ||
      actualContexts.has('') ||
      !sameSet(actualContexts, declaredContexts)
    ) {
      throw new Error(`${pointer} section context refs must match their DOM placement`);
    }
    if (
      [...element.querySelectorAll('[data-context-ref]')]
        .filter(node => node.closest('section, article') === element)
        .some(node => !node.textContent.trim())
    ) {
      throw new Error(`${pointer} context bindings require visible explanation`);
    }
    for (const contextRef of actualContexts) renderedContexts.add(contextRef);

    const scopedParagraphs = [...element.querySelectorAll('p')].filter(
      node => node.closest('section, article') === element,
    );
    const scopedStructures = [
      ...element.querySelectorAll('dl, ol, ul, table, figure, pre, blockquote, details'),
    ].filter(node => node.closest('section, article') === element);
    if (
      !['narrative', 'structured_evidence', 'mixed'].includes(section.contentMode) ||
      (section.contentMode === 'narrative' && !scopedParagraphs.length) ||
      (section.contentMode === 'structured_evidence' && !scopedStructures.length) ||
      (section.contentMode === 'mixed' && (!scopedParagraphs.length || !scopedStructures.length))
    ) {
      throw new Error(`${pointer} section content must satisfy its declared contentMode`);
    }
    if (
      narrativeRequiredPurposes.has(section.purpose) &&
      !['narrative', 'mixed'].includes(section.contentMode)
    ) {
      throw new Error(`${pointer} synthesis-critical section purposes require narrative content`);
    }
    if (scopedParagraphs.some(paragraph => !paragraph.textContent.trim())) {
      throw new Error(`${pointer} narrative paragraphs must contain visible explanation`);
    }
  }
  const unscopedUnit = [
    ...document.querySelectorAll('[data-semantic-unit-ref], [data-context-ref]'),
  ].find(node => {
    const owner = node.closest('section, article');
    return !owner || !declaredById.has(owner.id);
  });
  if (unscopedUnit) {
    throw new Error(`${pointer} semantic units must belong to a declared section`);
  }
  if (!sameSet(renderedUnits, new Set(representation.semanticUnitRefs || []))) {
    throw new Error(
      `${pointer} rendered semantic units must equal representation.semanticUnitRefs`,
    );
  }
  if (!sameSet(renderedContexts, new Set(representation.contextRefs || []))) {
    throw new Error(`${pointer} rendered context refs must equal representation.contextRefs`);
  }

  for (const table of main.querySelectorAll('table')) {
    if (
      !table.querySelector(':scope > caption')?.textContent.trim() ||
      ![...table.querySelectorAll('th')].some(header => header.textContent.trim())
    ) {
      throw new Error(`${pointer} tables require a caption and header cells`);
    }
  }
  for (const figure of main.querySelectorAll('figure')) {
    const directChildren = [...figure.children];
    const captionIndex = directChildren.findIndex(element => element.tagName === 'FIGCAPTION');
    if (captionIndex < 0 || ![0, directChildren.length - 1].includes(captionIndex)) {
      throw new Error(`${pointer} figures require a direct first or last figcaption`);
    }
  }
  for (const details of main.querySelectorAll('details')) {
    if (
      details.firstElementChild?.tagName !== 'SUMMARY' ||
      !details.firstElementChild.textContent.trim()
    ) {
      throw new Error(`${pointer} details must begin with summary`);
    }
  }
  for (const descriptions of main.querySelectorAll('dl')) {
    if (!descriptions.querySelector('dt') || !descriptions.querySelector('dd')) {
      throw new Error(`${pointer} description lists require dt and dd content`);
    }
  }
  for (const time of main.querySelectorAll('time')) {
    if (!time.getAttribute('datetime')) {
      throw new Error(`${pointer} time elements require datetime`);
    }
  }
  for (const quotation of main.querySelectorAll('blockquote')) {
    if (!quotation.querySelector('cite')?.textContent.trim()) {
      throw new Error(`${pointer} block quotations require visible cite content`);
    }
  }
  for (const abbreviation of main.querySelectorAll('abbr')) {
    if (!abbreviation.getAttribute('title')) {
      throw new Error(`${pointer} abbreviations require title expansion`);
    }
  }
  for (const datum of main.querySelectorAll('data')) {
    if (!datum.hasAttribute('value')) {
      throw new Error(`${pointer} data elements require a machine-readable value`);
    }
  }
  for (const image of main.querySelectorAll('img')) {
    if (!image.getAttribute('src') || !image.getAttribute('alt')?.trim()) {
      throw new Error(`${pointer} images require a portable source and non-empty alternative text`);
    }
  }
  for (const picture of main.querySelectorAll('picture')) {
    if (!picture.querySelector(':scope > img')) {
      throw new Error(`${pointer} picture elements require a direct img fallback`);
    }
  }
  for (const source of main.querySelectorAll('source')) {
    if (
      !['PICTURE', 'AUDIO', 'VIDEO'].includes(source.parentElement?.tagName) ||
      (!source.getAttribute('src') && !source.getAttribute('srcset'))
    ) {
      throw new Error(
        `${pointer} source elements require a picture, audio, or video parent and source value`,
      );
    }
  }
  for (const media of main.querySelectorAll('audio, video')) {
    const descriptionId = media.getAttribute('aria-describedby');
    const description = descriptionId && document.getElementById(descriptionId);
    if (
      !media.hasAttribute('controls') ||
      !description?.textContent.trim() ||
      (!media.getAttribute('src') && !media.querySelector(':scope > source'))
    ) {
      throw new Error(`${pointer} media requires controls, source, and a visible description`);
    }
    if (media.tagName === 'AUDIO' && !media.getAttribute('data-transcript-ref')) {
      throw new Error(`${pointer} audio requires a transcript reference`);
    }
    if (
      media.tagName === 'VIDEO' &&
      ![...media.querySelectorAll(':scope > track')].some(track =>
        ['captions', 'descriptions'].includes(track.getAttribute('kind')),
      )
    ) {
      throw new Error(`${pointer} video requires a caption or description track`);
    }
  }
  for (const track of main.querySelectorAll('track')) {
    if (
      !['AUDIO', 'VIDEO'].includes(track.parentElement?.tagName) ||
      !track.getAttribute('src') ||
      !track.getAttribute('kind')
    ) {
      throw new Error(`${pointer} tracks require media parent, source, and kind`);
    }
  }
  for (const meter of main.querySelectorAll('meter')) {
    if (
      !meter.hasAttribute('value') ||
      !meter.hasAttribute('min') ||
      !meter.hasAttribute('max') ||
      !meter.textContent.trim()
    ) {
      throw new Error(`${pointer} meters require range, value, and visible interpretation`);
    }
  }
  for (const progress of main.querySelectorAll('progress')) {
    if (
      !progress.hasAttribute('value') ||
      !progress.hasAttribute('max') ||
      !progress.textContent.trim()
    ) {
      throw new Error(`${pointer} progress requires value, maximum, and visible status`);
    }
  }
}

function inspectPortableText(value, mediaType, pointer, representation = null) {
  if (value.includes('\0')) throw new Error(`${pointer} contains a NUL byte`);
  if (/file:\/\//i.test(value) || /(?:^|[\s("'=])\/(?:Users|home|tmp|var|etc)\//m.test(value)) {
    throw new Error(`${pointer} contains an absolute local path`);
  }
  const prohibitedActiveMarkup = [
    /<\s*(?:script|iframe|object|embed|form|base|link)\b/i,
    /\son[a-z]+\s*=/i,
    /(?:javascript|data\s*:\s*text\/html)\s*:/i,
  ];
  if (prohibitedActiveMarkup.some(pattern => pattern.test(value))) {
    throw new Error(`${pointer} contains active markup or an executable URL`);
  }
  if (mediaType === 'text/markdown' && /!\[[^\]]*\]\(\s*<?https?:\/\//i.test(value)) {
    throw new Error(`${pointer} contains a remote Markdown image`);
  }
  if (mediaType === 'text/html') inspectSemanticHtml(value, representation, pointer);
}

function mediaTypeFor(relativePath) {
  if (relativePath.endsWith('.json')) return 'application/json';
  if (relativePath.endsWith('.md')) return 'text/markdown';
  if (relativePath.endsWith('.html')) return 'text/html';
  return null;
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
    const inferredMediaType = mediaTypeFor(relativePath);
    if (!inferredMediaType) {
      throw new Error(`document must be JSON, Markdown, or HTML: ${relativePath}`);
    }
    if (document.mediaType && document.mediaType !== inferredMediaType) {
      throw new Error(`document mediaType does not match its path: ${relativePath}`);
    }
    if (seen.has(relativePath)) throw new Error(`duplicate document path: ${relativePath}`);
    seen.add(relativePath);
    const isJson = inferredMediaType === 'application/json';
    if (!isJson && document.role !== 'output') {
      throw new Error(`non-JSON document must have output role: ${relativePath}`);
    }
    if (!isJson && (!document.representation || typeof document.representation !== 'object')) {
      throw new Error(`non-JSON document requires representation metadata: ${relativePath}`);
    }
    if (isJson && (Object.hasOwn(document, 'content') || Object.hasOwn(document, 'contentRef'))) {
      throw new Error(`JSON document must use payload or payloadRef: ${relativePath}`);
    }
    if (!isJson && (Object.hasOwn(document, 'payload') || Object.hasOwn(document, 'payloadRef'))) {
      throw new Error(`text document must use content or contentRef: ${relativePath}`);
    }
    const payload = isJson ? loadPayload(document, repositoryRoot) : null;
    const serialized = isJson
      ? `${JSON.stringify(payload, null, 2)}\n`
      : loadContent(document, repositoryRoot);
    if (isJson) inspectSanitized(payload, `document:${relativePath}`);
    else {
      inspectPortableText(
        serialized,
        inferredMediaType,
        `document:${relativePath}`,
        document.representation,
      );
    }
    return {
      relativePath,
      payload,
      serialized,
      artifact: {
        path: relativePath,
        role: document.role,
        digest: isJson ? digestFor(payload) : digestForBytes(serialized),
        mediaType: inferredMediaType,
        digestScope: isJson ? 'canonical_json' : 'serialized_bytes',
        ...(document.representation ? { representation: document.representation } : {}),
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
      fs.writeFileSync(target, item.serialized, 'utf8');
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

module.exports = {
  digestFor,
  digestForBytes,
  inspectPortableText,
  inspectSemanticHtml,
  inspectSanitized,
  materializeRequest,
};
