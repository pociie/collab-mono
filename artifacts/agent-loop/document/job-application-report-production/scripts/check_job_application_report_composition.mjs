#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const normalize = value =>
  String(value || '')
    .normalize('NFKC')
    .replace(/\s+/gu, ' ')
    .trim();
const round3 = value => Math.round((value + Number.EPSILON) * 1000) / 1000;
const closeEnough = (left, right) => Math.abs(Number(left) - Number(right)) <= 0.011;

function duplicateValues(values) {
  const seen = new Set();
  const duplicates = new Set();
  for (const value of values.map(normalize).filter(Boolean)) {
    if (seen.has(value)) duplicates.add(value);
    else seen.add(value);
  }
  return [...duplicates];
}

function materiallyRepeats(left, right) {
  const first = normalize(left);
  const second = normalize(right);
  if (!first || !second) return false;
  if (first === second) return true;
  const shorter = first.length <= second.length ? first : second;
  const longer = shorter === first ? second : first;
  return shorter.length >= 10 && longer.includes(shorter) && shorter.length / longer.length >= 0.72;
}

function pageSequenceIsContiguous(indexes) {
  if (!indexes.length) return false;
  const sorted = [...indexes].sort((a, b) => a - b);
  return sorted.at(-1) - sorted[0] + 1 === sorted.length;
}

export async function checkJobApplicationReportComposition({ profile, request, result, htmlPath }) {
  const config = profile.composition_validation;
  const issues = [];
  if (!config)
    return {
      status: 'fail',
      issues: ['composition:profile-config-missing'],
      pages: [],
      candidates: [],
      visuals: [],
    };

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1240, height: 1754 },
    deviceScaleFactor: 1,
  });
  try {
    await page.goto(pathToFileURL(path.resolve(htmlPath)).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts?.ready);

    const observed = await page.evaluate(
      input => {
        const attr = (element, name) => element?.getAttribute(name) || '';
        const text = element => (element?.innerText || '').replace(/\s+/gu, ' ').trim();
        const visibleChildren = body =>
          [...body.children].filter(element => {
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return (
              style.display !== 'none' &&
              style.visibility !== 'hidden' &&
              rect.height > 0 &&
              rect.width > 0
            );
          });

        const pages = [...document.querySelectorAll(input.pageSelector)].map(
          (pageElement, index) => {
            const body = pageElement.querySelector(input.pageBodySelector);
            const bodyRect = body?.getBoundingClientRect();
            const children = body ? visibleChildren(body) : [];
            const contentBottom =
              bodyRect && children.length
                ? Math.max(...children.map(element => element.getBoundingClientRect().bottom))
                : bodyRect?.top || 0;
            const occupiedHeightRatio = bodyRect?.height
              ? Math.max(0, Math.min(1, (contentBottom - bodyRect.top) / bodyRect.height))
              : 0;
            const headings = [...pageElement.querySelectorAll('h1,h2,h3')]
              .map(text)
              .filter(Boolean);
            const candidateId = attr(pageElement, input.candidate.idAttribute);
            const titleNodes = [...pageElement.querySelectorAll(input.candidate.titleSelector)];
            const strategyNodes = [
              ...pageElement.querySelectorAll(input.candidate.strategySelector),
            ];
            const totalNodes = [
              ...pageElement.querySelectorAll(input.candidate.totalScoreSelector),
            ];
            const dimensionRows = [
              ...pageElement.querySelectorAll(input.candidate.dimensionRowSelector),
            ].map(row => {
              const scoreNode = row.querySelector(input.candidate.dimensionScoreSelector);
              return {
                id: attr(row, input.candidate.dimensionIdAttribute),
                label: text(row.querySelector(input.candidate.dimensionLabelSelector)),
                scoreText: text(scoreNode),
                scoreValue: Number(
                  attr(scoreNode, input.candidate.scoreValueAttribute) ||
                    text(scoreNode).replace(/[^0-9.-]/gu, ''),
                ),
                comment: text(row.querySelector(input.candidate.dimensionCommentSelector)),
              };
            });
            const answerBlocks = [
              ...pageElement.querySelectorAll(input.candidate.answerBlockSelector),
            ].map(block => ({
              prompt: text(block.querySelector(input.candidate.answerPromptSelector)),
              answer: text(block.querySelector(input.candidate.answerTextSelector)),
            }));
            const expertRows = [
              ...pageElement.querySelectorAll(input.candidate.expertReviewRowSelector),
            ].map(row => ({
              title: text(row.querySelector(input.candidate.expertReviewTitleSelector)),
              body: text(row.querySelector(input.candidate.expertReviewBodySelector)),
            }));
            return {
              index: index + 1,
              role: attr(pageElement, input.pageRoleAttribute),
              bodyCount: pageElement.querySelectorAll(input.pageBodySelector).length,
              footerCount: pageElement.querySelectorAll('.page-footer').length,
              occupiedHeightRatio,
              headings,
              candidateId,
              sectionHeadCount: pageElement.querySelectorAll('.section-head').length,
              titleCount: titleNodes.length,
              title: text(titleNodes[0]),
              strategyCount: strategyNodes.length,
              strategy: text(strategyNodes[0]),
              totalCount: totalNodes.length,
              totalScore: Number(
                attr(totalNodes[0], input.candidate.scoreValueAttribute) ||
                  text(totalNodes[0]).replace(/[^0-9.-]/gu, ''),
              ),
              dimensions: dimensionRows,
              answers: answerBlocks,
              expertReviews: expertRows,
              calloutCount: pageElement.querySelectorAll(input.candidate.candidateCalloutSelector)
                .length,
            };
          },
        );

        const visuals = [...document.querySelectorAll(input.visual.figureSelector)].map(figure => {
          const image = figure.querySelector('img');
          const caption = figure.querySelector('figcaption');
          const pageElement = figure.closest(input.pageSelector);
          const body = figure.closest(input.pageBodySelector);
          const imageRect = image?.getBoundingClientRect();
          const bodyRect = body?.getBoundingClientRect();
          const textEquivalentId = attr(figure, input.visual.textEquivalentRefAttribute).replace(
            /^#/,
            '',
          );
          const textEquivalent = textEquivalentId
            ? document.getElementById(textEquivalentId)
            : null;
          return {
            artifactId: attr(figure, input.visual.artifactIdAttribute),
            purpose: attr(figure, input.visual.purposeAttribute),
            relationship: attr(figure, input.visual.relationshipAttribute),
            textEquivalentId,
            textEquivalent: text(textEquivalent),
            pageIndex: pageElement
              ? [...document.querySelectorAll(input.pageSelector)].indexOf(pageElement) + 1
              : null,
            imageCount: figure.querySelectorAll('img').length,
            alt: attr(image, 'alt'),
            caption: text(caption),
            widthRatio: imageRect && bodyRect?.width ? imageRect.width / bodyRect.width : 0,
            heightRatio: imageRect && bodyRect?.height ? imageRect.height / bodyRect.height : 0,
          };
        });

        const coverElement = document.querySelector(
          `${input.pageSelector}[${input.pageRoleAttribute}="cover"]`,
        );
        const coverBody = coverElement?.querySelector(input.pageBodySelector);
        const coverRemainder = coverBody?.cloneNode(true);
        for (const selector of [
          input.cover.titleSelector,
          input.cover.purposeSelector,
          input.cover.metadataItemSelector,
        ])
          for (const node of coverRemainder?.querySelectorAll(selector) || []) node.remove();
        const sourceLinks = [...document.querySelectorAll(input.sourceLinks.selector)].map(
          link => ({
            href: link.href,
            text: text(link),
            sourceId: attr(link, input.sourceLinks.sourceIdAttribute),
          }),
        );
        const untypedHttpLinkCount = [...document.querySelectorAll('a[href]')].filter(link =>
          /^https?:\/\//u.test(link.href) && !link.matches(input.sourceLinks.selector),
        ).length;
        const rawUrlMatches = [...new Set((document.body.innerText.match(/https?:\/\/\S+/gu) || []))];

        return {
          stylesheetHrefs: [...document.querySelectorAll('link[rel~="stylesheet"]')].map(
            element => element.href,
          ),
          profileStylesheetHrefs: [
            ...document.querySelectorAll(`link[${input.profileStylesheetMarker}]`),
          ].map(element => element.href),
          styleElementCount: document.querySelectorAll('style').length,
          inlineStyleAttributeCount: document.querySelectorAll('[style]').length,
          pages,
          visuals,
          cover: {
            titleCount: coverElement?.querySelectorAll(input.cover.titleSelector).length || 0,
            title: text(coverElement?.querySelector(input.cover.titleSelector)),
            purposeCount: coverElement?.querySelectorAll(input.cover.purposeSelector).length || 0,
            purpose: text(coverElement?.querySelector(input.cover.purposeSelector)),
            visibleCodepoints: Array.from(text(coverBody)).length,
            metadataItemCount:
              coverElement?.querySelectorAll(input.cover.metadataItemSelector).length || 0,
            figureCount: coverElement?.querySelectorAll('figure').length || 0,
            unclassifiedText: text(coverRemainder),
          },
          sourceLinks,
          untypedHttpLinkCount,
          rawUrlMatches,
        };
      },
      {
        profileStylesheetMarker: config.profile_stylesheet_marker,
        pageSelector: config.page_selector,
        pageRoleAttribute: config.page_role_attribute,
        pageBodySelector: config.page_body_selector,
        cover: {
          titleSelector: config.cover.title_selector,
          purposeSelector: config.cover.purpose_selector,
          metadataItemSelector: config.cover.metadata_item_selector,
        },
        sourceLinks: {
          selector: config.source_links.selector,
          sourceIdAttribute: config.source_links.source_id_attribute,
        },
        candidate: {
          idAttribute: config.candidate.id_attribute,
          titleSelector: config.candidate.title_selector,
          strategySelector: config.candidate.strategy_selector,
          totalScoreSelector: config.candidate.total_score_selector,
          dimensionRowSelector: config.candidate.dimension_row_selector,
          dimensionIdAttribute: config.candidate.dimension_id_attribute,
          dimensionLabelSelector: config.candidate.dimension_label_selector,
          dimensionScoreSelector: config.candidate.dimension_score_selector,
          scoreValueAttribute: config.candidate.score_value_attribute,
          dimensionCommentSelector: config.candidate.dimension_comment_selector,
          answerBlockSelector: config.candidate.answer_block_selector,
          answerPromptSelector: config.candidate.answer_prompt_selector,
          answerTextSelector: config.candidate.answer_text_selector,
          expertReviewRowSelector: config.candidate.expert_review_row_selector,
          expertReviewTitleSelector: config.candidate.expert_review_title_selector,
          expertReviewBodySelector: config.candidate.expert_review_body_selector,
          candidateCalloutSelector: config.candidate.candidate_callout_selector,
        },
        visual: {
          figureSelector: config.visual.figure_selector,
          artifactIdAttribute: config.visual.artifact_id_attribute,
          purposeAttribute: config.visual.purpose_attribute,
          relationshipAttribute: config.visual.relationship_attribute,
          textEquivalentRefAttribute: config.visual.text_equivalent_ref_attribute,
        },
      },
    );

    const expectedStylesheet = pathToFileURL(
      path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), profile.editorial_quality.template_css_ref),
    ).href;
    if (observed.stylesheetHrefs.length !== config.maximum_stylesheet_links)
      issues.push(`composition:stylesheet-count:${observed.stylesheetHrefs.length}`);
    if (
      observed.profileStylesheetHrefs.length !== 1 ||
      observed.profileStylesheetHrefs[0] !== expectedStylesheet ||
      observed.stylesheetHrefs[0] !== expectedStylesheet
    )
      issues.push(
        `composition:profile-stylesheet-binding:${observed.profileStylesheetHrefs.length}`,
      );
    if (observed.styleElementCount > 0)
      issues.push(`composition:inline-style-element:${observed.styleElementCount}`);
    if (observed.inlineStyleAttributeCount > 0)
      issues.push(`composition:inline-style-attribute:${observed.inlineStyleAttributeCount}`);

    const roleThresholds = config.page_role_minimum_occupied_height_ratio;
    if (!observed.pages.length) issues.push('composition:page:missing');
    for (const pageItem of observed.pages) {
      if (!(pageItem.role in roleThresholds))
        issues.push(`composition:page:role:${pageItem.index}:${pageItem.role || 'missing'}`);
      if (pageItem.bodyCount !== 1)
        issues.push(`composition:page:body-count:${pageItem.index}:${pageItem.bodyCount}`);
      if (pageItem.footerCount !== 1)
        issues.push(`composition:page:footer-count:${pageItem.index}:${pageItem.footerCount}`);
      const threshold = roleThresholds[pageItem.role];
      if (threshold != null && pageItem.occupiedHeightRatio + 0.001 < threshold)
        issues.push(
          `composition:page:density:${pageItem.index}:${round3(pageItem.occupiedHeightRatio)}:${threshold}`,
        );
      for (const heading of duplicateValues(pageItem.headings))
        issues.push(`composition:page:duplicate-heading:${pageItem.index}:${heading}`);
    }
    const coverPages = observed.pages.filter(item => item.role === 'cover');
    if (coverPages.length !== 1) issues.push(`composition:cover:count:${coverPages.length}`);
    if (observed.cover.titleCount !== 1)
      issues.push(`composition:cover:title-count:${observed.cover.titleCount}`);
    if (observed.cover.purposeCount !== 1)
      issues.push(`composition:cover:purpose-count:${observed.cover.purposeCount}`);
    if (!observed.cover.title) issues.push('composition:cover:title-empty');
    if (!observed.cover.purpose) issues.push('composition:cover:purpose-empty');
    if (materiallyRepeats(observed.cover.title, observed.cover.purpose))
      issues.push('composition:cover:title-purpose-repetition');
    if (observed.cover.visibleCodepoints > config.cover.maximum_visible_codepoints)
      issues.push(
        `composition:cover:text-volume:${observed.cover.visibleCodepoints}:${config.cover.maximum_visible_codepoints}`,
      );
    if (observed.cover.metadataItemCount > config.cover.maximum_metadata_items)
      issues.push(
        `composition:cover:metadata-count:${observed.cover.metadataItemCount}:${config.cover.maximum_metadata_items}`,
      );
    if (observed.cover.figureCount > config.cover.maximum_figure_count)
      issues.push(
        `composition:cover:figure-count:${observed.cover.figureCount}:${config.cover.maximum_figure_count}`,
      );
    if (observed.cover.unclassifiedText)
      issues.push('composition:cover:unclassified-copy');

    if (
      config.source_links.visible_raw_url_policy === 'disallow' &&
      observed.rawUrlMatches.length
    )
      issues.push(`composition:source-link:visible-raw-url:${observed.rawUrlMatches.length}`);
    if (observed.untypedHttpLinkCount)
      issues.push(`composition:source-link:untyped:${observed.untypedHttpLinkCount}`);
    for (const [index, link] of observed.sourceLinks.entries()) {
      if (!/^https?:\/\//u.test(link.href))
        issues.push(`composition:source-link:href:${index + 1}`);
      if (
        Array.from(link.text).length < config.source_links.minimum_descriptive_text_codepoints ||
        /^https?:\/\//u.test(link.text)
      )
        issues.push(`composition:source-link:descriptive-text:${index + 1}`);
    }
    const sourceById = new Map((request?.sources || []).map(source => [source.id, source]));
    const visibleSourceIds = new Set(
      result.report?.publication_validation?.visible_sources?.source_ids || [],
    );
    const linkedSourceIds = new Set();
    for (const [index, link] of observed.sourceLinks.entries()) {
      if (!link.sourceId) {
        issues.push(`composition:source-link:source-id:${index + 1}`);
        continue;
      }
      linkedSourceIds.add(link.sourceId);
      const source = sourceById.get(link.sourceId);
      if (!source) issues.push(`composition:source-link:unknown-source:${link.sourceId}`);
      else {
        if (!visibleSourceIds.has(link.sourceId))
          issues.push(`composition:source-link:not-visible:${link.sourceId}`);
        let expectedHref = '';
        try {
          expectedHref = new URL(source.locator).href;
        } catch {
          issues.push(`composition:source-link:non-url-source:${link.sourceId}`);
        }
        if (expectedHref && link.href !== expectedHref)
          issues.push(`composition:source-link:href-drift:${link.sourceId}`);
      }
    }
    for (const sourceId of visibleSourceIds)
      if (!linkedSourceIds.has(sourceId))
        issues.push(`composition:source-link:visible-source-missing:${sourceId}`);

    const expectedCandidates = new Map(
      result.candidates.map(candidate => [candidate.id, candidate]),
    );
    const observedCandidateIds = new Set(
      observed.pages.map(item => item.candidateId).filter(Boolean),
    );
    for (const candidateId of expectedCandidates.keys())
      if (!observedCandidateIds.has(candidateId))
        issues.push(`composition:candidate:missing:${candidateId}`);
    for (const candidateId of observedCandidateIds)
      if (!expectedCandidates.has(candidateId))
        issues.push(`composition:candidate:unknown:${candidateId}`);

    const primaryOrder = [];
    const reviewBodiesByCandidate = new Map();
    for (const [candidateId, candidate] of expectedCandidates) {
      const candidatePages = observed.pages.filter(item => item.candidateId === candidateId);
      const primaryPages = candidatePages.filter(
        item => item.role === config.candidate.primary_page_role,
      );
      const continuationPages = candidatePages.filter(
        item => item.role === config.candidate.continuation_page_role,
      );
      if (!pageSequenceIsContiguous(candidatePages.map(item => item.index)))
        issues.push(`composition:candidate:noncontiguous-pages:${candidateId}`);
      if (primaryPages.length !== 1) {
        issues.push(
          `composition:candidate:primary-page-count:${candidateId}:${primaryPages.length}`,
        );
        continue;
      }
      primaryOrder.push(candidateId);
      const primary = primaryPages[0];
      if (primary.sectionHeadCount > 0)
        issues.push(`composition:candidate:competing-section-header:${candidateId}`);
      if (primary.titleCount !== 1)
        issues.push(`composition:candidate:title-count:${candidateId}:${primary.titleCount}`);
      if (primary.strategyCount !== 1)
        issues.push(`composition:candidate:strategy-count:${candidateId}:${primary.strategyCount}`);
      if (primary.totalCount !== 1)
        issues.push(`composition:candidate:total-count:${candidateId}:${primary.totalCount}`);
      if (materiallyRepeats(primary.title, primary.strategy))
        issues.push(`composition:candidate:title-strategy-repetition:${candidateId}`);
      if (Array.from(primary.title).length < config.candidate.minimum_title_codepoints)
        issues.push(`composition:candidate:title-too-short:${candidateId}`);
      for (const pattern of config.candidate.generic_title_patterns) {
        try {
          if (new RegExp(pattern, 'iu').test(primary.title))
            issues.push(`composition:candidate:generic-title:${candidateId}`);
        } catch {
          issues.push(`composition:profile:invalid-generic-title-pattern:${pattern}`);
        }
      }
      if (normalize(primary.strategy) !== normalize(candidate.strategy))
        issues.push(`composition:candidate:strategy-drift:${candidateId}`);
      if (
        !Number.isFinite(primary.totalScore) ||
        !closeEnough(primary.totalScore, candidate.total_score)
      )
        issues.push(
          `composition:candidate:total-score:${candidateId}:${primary.totalScore}:${candidate.total_score}`,
        );

      const observedDimensions = new Map();
      for (const dimension of primary.dimensions) {
        if (!dimension.id) issues.push(`composition:candidate:dimension-id-missing:${candidateId}`);
        else if (observedDimensions.has(dimension.id))
          issues.push(`composition:candidate:dimension-duplicate:${candidateId}:${dimension.id}`);
        else observedDimensions.set(dimension.id, dimension);
      }
      for (const dimension of candidate.dimensions) {
        const visible = observedDimensions.get(dimension.id);
        if (!visible) {
          issues.push(`composition:candidate:dimension-missing:${candidateId}:${dimension.id}`);
          continue;
        }
        if (!visible.label || normalize(visible.label) === normalize(dimension.id))
          issues.push(
            `composition:candidate:dimension-public-label:${candidateId}:${dimension.id}`,
          );
        if (
          !Number.isFinite(visible.scoreValue) ||
          !closeEnough(visible.scoreValue, dimension.weighted_score)
        )
          issues.push(
            `composition:candidate:dimension-score:${candidateId}:${dimension.id}:${visible.scoreValue}:${dimension.weighted_score}`,
          );
        if (!visible.comment)
          issues.push(`composition:candidate:dimension-comment:${candidateId}:${dimension.id}`);
        else if (normalize(visible.comment) !== normalize(dimension.comment))
          issues.push(`composition:candidate:dimension-comment-drift:${candidateId}:${dimension.id}`);
      }
      for (const dimensionId of observedDimensions.keys())
        if (!candidate.dimensions.some(item => item.id === dimensionId))
          issues.push(`composition:candidate:dimension-unknown:${candidateId}:${dimensionId}`);

      for (const continuation of continuationPages) {
        if (
          continuation.titleCount ||
          continuation.strategyCount ||
          continuation.totalCount ||
          continuation.dimensions.length
        )
          issues.push(
            `composition:candidate:continuation-repeats-primary-header:${candidateId}:${continuation.index}`,
          );
        if (continuation.sectionHeadCount > 0)
          issues.push(
            `composition:candidate:continuation-competing-section-header:${candidateId}:${continuation.index}`,
          );
      }

      const candidateAnswers = candidatePages.flatMap(item => item.answers);
      const requestQuestions = new Map(
        (request.questions || []).map(question => [normalize(question.prompt), question]),
      );
      const observedQuestionIds = [];
      for (const [index, visibleAnswer] of candidateAnswers.entries()) {
        const question = requestQuestions.get(normalize(visibleAnswer.prompt));
        if (!question) {
          issues.push(`composition:candidate:answer-unknown-prompt:${candidateId}:${index + 1}`);
          continue;
        }
        observedQuestionIds.push(question.id);
        const expectedAnswer = candidate.answers.find(answer => answer.question_id === question.id);
        if (!expectedAnswer)
          issues.push(`composition:candidate:answer-unknown-question:${candidateId}:${question.id}`);
        else if (normalize(visibleAnswer.answer) !== normalize(expectedAnswer.text))
          issues.push(`composition:candidate:answer-text-drift:${candidateId}:${question.id}`);
      }
      for (const questionId of duplicateValues(observedQuestionIds))
        issues.push(`composition:candidate:answer-duplicate:${candidateId}:${questionId}`);
      for (const answer of candidate.answers)
        if (!observedQuestionIds.includes(answer.question_id))
          issues.push(`composition:candidate:answer-missing:${candidateId}:${answer.question_id}`);

      const expertReviews = candidatePages.flatMap(item => item.expertReviews);
      if (expertReviews.length < config.candidate.minimum_expert_review_rows)
        issues.push(
          `composition:candidate:expert-review-count:${candidateId}:${expertReviews.length}:${config.candidate.minimum_expert_review_rows}`,
        );
      for (const [index, review] of expertReviews.entries()) {
        if (!review.title)
          issues.push(`composition:candidate:expert-review-title:${candidateId}:${index + 1}`);
        if (
          Array.from(review.body).length <
          config.candidate.minimum_expert_review_body_codepoints
        )
          issues.push(`composition:candidate:expert-review-body:${candidateId}:${index + 1}`);
      }
      reviewBodiesByCandidate.set(
        candidateId,
        expertReviews.map(item => normalize(item.body)).filter(Boolean),
      );

      const calloutCount = candidatePages.reduce((sum, item) => sum + item.calloutCount, 0);
      if (calloutCount > config.candidate.maximum_candidate_callouts)
        issues.push(
          `composition:candidate:callout-count:${candidateId}:${calloutCount}:${config.candidate.maximum_candidate_callouts}`,
        );
    }
    if (JSON.stringify(primaryOrder) !== JSON.stringify([...expectedCandidates.keys()]))
      issues.push('composition:candidate:order-drift');

    if (config.candidate.duplicate_review_body_policy === 'disallow_across_candidates') {
      const seenReviewBodies = new Map();
      for (const [candidateId, bodies] of reviewBodiesByCandidate) {
        for (const body of bodies) {
          const previousCandidate = seenReviewBodies.get(body);
          if (previousCandidate && previousCandidate !== candidateId)
            issues.push(
              `composition:candidate:expert-review-repetition:${previousCandidate}:${candidateId}`,
            );
          else seenReviewBodies.set(body, candidateId);
        }
      }
    }

    const rasterArtifacts = new Map(
      (result.report?.artifacts || [])
        .filter(item => item.role === 'raster_asset')
        .map(item => [item.id, item]),
    );
    for (const visualId of duplicateValues(observed.visuals.map(item => item.artifactId)))
      issues.push(`composition:visual:duplicate:${visualId}`);
    for (const visual of observed.visuals) {
      if (!rasterArtifacts.has(visual.artifactId))
        issues.push(`composition:visual:unknown-artifact:${visual.artifactId || 'missing'}`);
      if (!visual.purpose)
        issues.push(`composition:visual:purpose:${visual.artifactId || 'missing'}`);
      if (!config.visual.allowed_relationships.includes(visual.relationship))
        issues.push(
          `composition:visual:relationship:${visual.artifactId || 'missing'}:${visual.relationship || 'missing'}`,
        );
      if (visual.imageCount !== 1)
        issues.push(
          `composition:visual:image-count:${visual.artifactId || 'missing'}:${visual.imageCount}`,
        );
      if (!visual.alt) issues.push(`composition:visual:alt:${visual.artifactId || 'missing'}`);
      if (!visual.caption)
        issues.push(`composition:visual:caption:${visual.artifactId || 'missing'}`);
      if (!visual.textEquivalentId || !visual.textEquivalent)
        issues.push(`composition:visual:text-equivalent:${visual.artifactId || 'missing'}`);
      if (visual.widthRatio + 0.001 < config.visual.minimum_width_ratio)
        issues.push(
          `composition:visual:width:${visual.artifactId || 'missing'}:${round3(visual.widthRatio)}`,
        );
      if (visual.heightRatio - 0.001 > config.visual.maximum_height_ratio)
        issues.push(
          `composition:visual:height:${visual.artifactId || 'missing'}:${round3(visual.heightRatio)}`,
        );
      if (!visual.pageIndex)
        issues.push(`composition:visual:detached:${visual.artifactId || 'missing'}`);
    }
    for (const rasterId of rasterArtifacts.keys())
      if (!observed.visuals.some(item => item.artifactId === rasterId))
        issues.push(`composition:visual:artifact-not-placed:${rasterId}`);

    return {
      kind: 'job-application-report-composition-receipt/v1',
      status: issues.length ? 'fail' : 'pass',
      authority_effect: 'none',
      html: path.resolve(htmlPath),
      issues,
      pages: observed.pages.map(item => ({
        page: item.index,
        role: item.role,
        candidate_id: item.candidateId || null,
        occupied_height_ratio: round3(item.occupiedHeightRatio),
      })),
      candidates: [...expectedCandidates.keys()].map(candidateId => ({
        candidate_id: candidateId,
        page_numbers: observed.pages
          .filter(item => item.candidateId === candidateId)
          .map(item => item.index),
      })),
      visuals: observed.visuals.map(item => ({
        artifact_id: item.artifactId,
        page: item.pageIndex,
        width_ratio: round3(item.widthRatio),
        height_ratio: round3(item.heightRatio),
      })),
    };
  } finally {
    await browser.close();
  }
}

function usage() {
  console.error(
    'usage: check_job_application_report_composition.mjs --profile <profile.json> --request <request.json> --result <result.json> --html <report.html> [--receipt <receipt.json>]',
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const arg = name => {
    const index = args.indexOf(name);
    return index >= 0 && args[index + 1] ? path.resolve(args[index + 1]) : null;
  };
  const profilePath = arg('--profile');
  const requestPath = arg('--request');
  const resultPath = arg('--result');
  const htmlPath = arg('--html');
  const receiptPath = arg('--receipt');
  if (!profilePath || !requestPath || !resultPath || !htmlPath) {
    usage();
    process.exitCode = 2;
  } else {
    const receipt = await checkJobApplicationReportComposition({
      profile: load(profilePath),
      request: load(requestPath),
      result: load(resultPath),
      htmlPath,
    });
    const output = JSON.stringify(receipt, null, 2) + '\n';
    if (receiptPath) {
      fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
      fs.writeFileSync(receiptPath, output, 'utf8');
    }
    process.stdout.write(output);
    if (receipt.status !== 'pass') process.exitCode = 1;
  }
}
