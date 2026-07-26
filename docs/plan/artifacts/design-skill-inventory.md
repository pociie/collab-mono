# Design Skill Inventory

## Purpose

This document records the first inventory of legacy design skills under
`artifacts/skills/design/`.

It supports Slice 4 of
[Artifact Skill Loop Migration Plan](./artifact-skill-loop-migration-plan.md).
It is an execution inventory, not reusable governance.

## Inventory Boundary

Source root:

```text
artifacts/skills/design/
```

Registered design loop packages currently available:

- `resources/artifacts/agent-loop/design/design-editor/`
- `resources/artifacts/agent-loop/design/frontend-design-source/`
- `resources/artifacts/agent-loop/design/visual-parity-remediation/`

Design-editor runtime evidence remains outside reusable loop packages:

```text
.collab.artifact/tools/design-editor/
```

## Classification Summary

| Category                         | Count | Initial Target Policy                                                             |
| -------------------------------- | ----: | --------------------------------------------------------------------------------- |
| `artifact-builder-tooling`       |     3 | future artifact/tooling context; not retained as root artifact                    |
| `design-strategy-review`         |    17 | frontend-design-source candidate or design planning ref                           |
| `document-presentation`          |    18 | future document/presentation context; not retained as root artifact               |
| `figma-integration`              |     7 | future figma/design loop context; not retained as root artifact                   |
| `frontend-visual-implementation` |    19 | deferred; recreate only through a future design-loop conversion                   |
| `media-generation-provider`      |    23 | future media generation context; not retained as root artifact                    |
| `motion-video-audio`             |    20 | future motion/video context; not retained as root artifact                        |
| `template-example-archive`       |    25 | removed with root artifacts; recreate only through a future owned loop conversion |
| `unclassified-design-guidance`   |     8 | removed from current loop operation; review from external source if reintroduced  |

Converted reference count after Slice 5: 7.

## Classification Rules

- `figma-*` skills are grouped as `figma-integration`.
- Provider-specific image/video/media skills are grouped as
  `media-generation-provider`.
- GSAP, Remotion, video, audio, speech, and animation skills are grouped as
  `motion-video-audio`.
- PPT, deck, document, PDF, report, resume, and slide skills are grouped as
  `document-presentation`.
- Skills with `example.*`, `template`, `frame-*`, `card-*`, `poster`, `social-*`,
  `mockup`, or similar template signals are grouped as
  `template-example-archive`.
- Frontend UI, screenshot, visual implementation, Three.js, shader, and
  framework UI skills are grouped as `frontend-visual-implementation`.
- Brand, brief, review, copy, marketing, API/interface, ADR, and planning skills
  are grouped as `design-strategy-review`.
- The inventory is report-only. Do not promote a skill into a role profile
  without a distinct loop output contract.

## Detailed Inventory

| Historical Source Identifier                                      | Category                         | Likely Target                                                                     | Status              |
| ----------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------- | ------------------- |
| `artifacts/skills/design/8-bit-orbit-video-template/`             | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/ad-creative/`                            | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/after-hours-editorial-template/`         | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/agent-browser/`                          | `artifact-builder-tooling`       | future artifact/tooling context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/ai-music-album/`                         | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/algorithmic-art/`                        | `unclassified-design-guidance`   | removed from current loop operation; review from external source if reintroduced  | needs-review        |
| `artifacts/skills/design/api-and-interface-design/`               | `design-strategy-review`         | frontend-design-source reference for stable interface and contract thinking       | converted-reference |
| `artifacts/skills/design/apple-hig/`                              | `unclassified-design-guidance`   | removed from current loop operation; review from external source if reintroduced  | needs-review        |
| `artifacts/skills/design/article-magazine/`                       | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/artifacts-builder/`                      | `artifact-builder-tooling`       | future artifact/tooling context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/brainstorming/`                          | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/brand-guidelines/`                       | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/canvas-design/`                          | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/card-twitter/`                           | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/card-xiaohongshu/`                       | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/color-expert/`                           | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/competitive-ads-extractor/`              | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/copywriting/`                            | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/creative-director/`                      | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/d3-visualization/`                       | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/data-report/`                            | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/deck-guizang-editorial/`                 | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/deck-open-slide-canvas/`                 | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/deck-swiss-international/`               | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/design-brief/`                           | `design-strategy-review`         | frontend-design-source reference for design brief dimension resolution            | converted-reference |
| `artifacts/skills/design/design-consultation/`                    | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/design-md/`                              | `unclassified-design-guidance`   | removed from current loop operation; review from external source if reintroduced  | needs-review        |
| `artifacts/skills/design/design-review/`                          | `design-strategy-review`         | visual-parity-remediation reference for before/after visual audit framing         | converted-reference |
| `artifacts/skills/design/digits-fintech-swiss-template/`          | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/doc/`                                    | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/doc-kami-parchment/`                     | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/documentation-and-adrs/`                 | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/docx/`                                   | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/domain-name-brainstormer/`               | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/editorial-burgundy-principles-template/` | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/enhance-prompt/`                         | `unclassified-design-guidance`   | removed from current loop operation; review from external source if reintroduced  | needs-review        |
| `artifacts/skills/design/fal-3d/`                                 | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-generate/`                           | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-image-edit/`                         | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-kling-o3/`                           | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-lip-sync/`                           | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-realtime/`                           | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-restore/`                            | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-train/`                              | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-tryon/`                              | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-upscale/`                            | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-video-edit/`                         | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/fal-vision/`                             | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/faq-page/`                               | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/field-notes-editorial-template/`         | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/figma-code-connect-components/`          | `figma-integration`              | future figma/design loop context; not retained as root artifact                   | deferred-inventory  |
| `artifacts/skills/design/figma-create-design-system-rules/`       | `figma-integration`              | future figma/design loop context; not retained as root artifact                   | deferred-inventory  |
| `artifacts/skills/design/figma-create-new-file/`                  | `figma-integration`              | future figma/design loop context; not retained as root artifact                   | deferred-inventory  |
| `artifacts/skills/design/figma-generate-design/`                  | `figma-integration`              | future figma/design loop context; not retained as root artifact                   | deferred-inventory  |
| `artifacts/skills/design/figma-generate-library/`                 | `figma-integration`              | future figma/design loop context; not retained as root artifact                   | deferred-inventory  |
| `artifacts/skills/design/figma-implement-design/`                 | `figma-integration`              | future figma/design loop context; not retained as root artifact                   | deferred-inventory  |
| `artifacts/skills/design/figma-use/`                              | `figma-integration`              | future figma/design loop context; not retained as root artifact                   | deferred-inventory  |
| `artifacts/skills/design/flutter-animating-apps/`                 | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/frame-data-chart-nyt/`                   | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/frame-flowchart-sticky/`                 | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/frame-glitch-title/`                     | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/frame-light-leak-cinema/`                | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/frame-liquid-bg-hero/`                   | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/frame-logo-outro/`                       | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/frame-macos-notification/`               | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/frontend-design/`                        | `frontend-visual-implementation` | frontend-design-source reference for production UI expectations                   | converted-reference |
| `artifacts/skills/design/frontend-dev/`                           | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/frontend-skill/`                         | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/frontend-slides/`                        | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/frontend-ui-engineering/`                | `frontend-visual-implementation` | frontend-design-source reference for component architecture and UI quality        | converted-reference |
| `artifacts/skills/design/full-page-screenshot/`                   | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/gif-sticker-maker/`                      | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/gsap-core/`                              | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/gsap-frameworks/`                        | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/gsap-performance/`                       | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/gsap-plugins/`                           | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/gsap-react/`                             | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/gsap-scrolltrigger/`                     | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/gsap-timeline/`                          | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/gsap-utils/`                             | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/hand-drawn-diagrams/`                    | `unclassified-design-guidance`   | removed from current loop operation; review from external source if reintroduced  | needs-review        |
| `artifacts/skills/design/hatch-pet/`                              | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/html-ppt-retro-quarterly-review/`        | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/image-enhancer/`                         | `unclassified-design-guidance`   | removed from current loop operation; review from external source if reintroduced  | needs-review        |
| `artifacts/skills/design/imagegen/`                               | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/imagen/`                                 | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/login-flow/`                             | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/marketing-psychology/`                   | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/minimax-docx/`                           | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/minimax-pdf/`                            | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/mockup-device-3d/`                       | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/nanobanana-ppt/`                         | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/paywall-upgrade-cro/`                    | `unclassified-design-guidance`   | removed from current loop operation; review from external source if reintroduced  | needs-review        |
| `artifacts/skills/design/pdf/`                                    | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/pixelbin-media/`                         | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/plan-design-review/`                     | `design-strategy-review`         | visual-parity-remediation reference for design-dimension scoring                  | converted-reference |
| `artifacts/skills/design/platform-design/`                        | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/poster-hero/`                            | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/ppt-keynote/`                            | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/pptx/`                                   | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/pptx-generator/`                         | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/pptx-html-fidelity-audit/`               | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/release-notes-one-pager/`                | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/remotion/`                               | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/replicate/`                              | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/research-decision-room/`                 | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/resume-modern/`                          | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/screenshot/`                             | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/screenshots-marketing/`                  | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/shadcn-ui/`                              | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/shader-dev/`                             | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/slack-gif-creator/`                      | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/slides/`                                 | `document-presentation`          | future document/presentation context; not retained as root artifact               | deferred-inventory  |
| `artifacts/skills/design/social-reddit-card/`                     | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/social-spotify-card/`                    | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/social-x-post-card/`                     | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/sora/`                                   | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/speech/`                                 | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/stitch-loop/`                            | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/swiftui-design/`                         | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/swiss-creative-mode-template/`           | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/swiss-user-research-video-template/`     | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/taste-skill/`                            | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/theme-factory/`                          | `design-strategy-review`         | deferred; recreate only through a future frontend-design-source conversion        | deferred-inventory  |
| `artifacts/skills/design/threejs/`                                | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/ui-skills/`                              | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/ui-ux-pro-max/`                          | `frontend-visual-implementation` | deferred; recreate only through a future design-loop conversion                   | deferred-inventory  |
| `artifacts/skills/design/venice-audio-music/`                     | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/venice-audio-speech/`                    | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/venice-image-edit/`                      | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/venice-image-generate/`                  | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/venice-video/`                           | `media-generation-provider`      | future media generation context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/vfx-text-cursor/`                        | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/video-downloader/`                       | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/video-hyperframes/`                      | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |
| `artifacts/skills/design/web-artifacts-builder/`                  | `artifact-builder-tooling`       | future artifact/tooling context; not retained as root artifact                    | deferred-inventory  |
| `artifacts/skills/design/web-design-guidelines/`                  | `frontend-visual-implementation` | frontend-design-source reference for product UI standards                         | converted-reference |
| `artifacts/skills/design/weread-year-in-review-video-template/`   | `template-example-archive`       | removed with root artifacts; recreate only through a future owned loop conversion | deferred-inventory  |
| `artifacts/skills/design/wpds/`                                   | `unclassified-design-guidance`   | removed from current loop operation; review from external source if reintroduced  | needs-review        |
| `artifacts/skills/design/youtube-clipper/`                        | `motion-video-audio`             | future motion/video context; not retained as root artifact                        | deferred-inventory  |

## Next Design Slice Candidates

- Review the 8 `unclassified-design-guidance` entries manually.
- Continue from the converted-reference set when frontend design-source or
  visual parity runs need more detailed local references.
- Treat `template-example-archive` entries as removed with root artifacts; recreate only from a future owned design conversion.
- Defer provider-heavy media generation skills until a media generation context
  defines tool boundaries and output contracts.
