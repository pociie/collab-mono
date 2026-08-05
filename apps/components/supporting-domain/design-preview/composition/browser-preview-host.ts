import type { PreviewSelectionTarget } from '../domain/preview-protocol/index.js';
import {
  createPreviewLayoutContextKey,
  type PreviewDropZone,
} from '../domain/preview-placement/index.js';
import {
  DEFAULT_PREVIEW_SUPPORTED_KINDS,
  PREVIEW_COMPONENT_RECIPE_APPLY_SUPPORTED_KIND,
  PREVIEW_COMPONENT_RECIPE_REPORT_SUPPORTED_KIND,
  PREVIEW_COMPONENT_RECIPE_RESET_SUPPORTED_KIND,
  PREVIEW_PLACEMENT_SUPPORTED_KIND,
  PREVIEW_RUNTIME_BASELINE_SUPPORTED_KINDS,
  type InstalledPreviewHost,
  type PreviewHostState,
} from '../domain/preview-host/index.js';
import { handlePreviewRequest } from '../application/use-cases/handle-preview-request/handle-preview-request.js';
import {
  createPreviewDocumentSizeEvent,
  createPreviewHoverEvent,
  createPreviewReadyEvent,
  createPreviewSelectionEvent,
} from '../application/use-cases/create-preview-host-event/create-preview-host-event.js';
import { createBrowserEventPublisher } from '../adapters/outbound/browser-event-publisher/browser-event-publisher.js';
import { createBrowserOriginPolicy } from '../adapters/outbound/browser-origin-policy/browser-origin-policy.js';
import { installPostMessagePreviewHost } from '../adapters/inbound/post-message-host/post-message-host.js';
import {
  createDomTargetRegistry,
  type DomPreviewSelectionCandidate,
  type DomPreviewTarget,
} from '../adapters/outbound/dom-target-registry/dom-target-registry.js';
import { createDomMeasurementPort } from '../adapters/outbound/dom-measurement/dom-measurement.js';
import { createDomOperationApplier } from '../adapters/outbound/dom-operation-applier/dom-operation-applier.js';
import { createPreviewRuntimeBaselinePort } from '../adapters/outbound/runtime-baseline/runtime-baseline.js';
import { createDomDropZoneHitTestPort } from '../adapters/outbound/dom-drop-zone-hit-test/dom-drop-zone-hit-test.js';
import {
  isPreviewExecutableVariantRendererPort,
  isPreviewBaselineAwareVariantRendererPort,
  type PreviewVariantRendererPort,
} from '../application/ports/outbound/preview-variant-renderer-port.js';

export type BrowserPreviewHostOptions = {
  appId: string;
  allowedOrigins: string[];
  targets?: DomPreviewTarget[];
  dropZones?: PreviewDropZone[];
  variantRenderer?: PreviewVariantRendererPort;
  selectors?: {
    component?: string;
    slot?: string;
  };
  labelForElement?(element: Element): string | undefined;
  nodeIdForElement?(element: Element): string | undefined;
  resolveSelector?(nodeId?: string, selector?: string, propertyId?: string): string | undefined;
  targetKindForElement?(element: Element): PreviewSelectionTarget['targetKind'] | undefined;
};

const HOVER_OVERLAY_ATTRIBUTE = 'data-design-preview-hover-overlay';

export function installDesignPreviewHost(options: BrowserPreviewHostOptions): InstalledPreviewHost {
  const state: PreviewHostState = { interactionMode: 'select' };
  const originPolicy = createBrowserOriginPolicy(options.allowedOrigins);
  const eventPublisher = createBrowserEventPublisher();
  const targetRegistry = createDomTargetRegistry({
    targets: options.targets,
    componentSelector: options.selectors?.component,
    slotSelector: options.selectors?.slot,
    hoverOverlayAttribute: HOVER_OVERLAY_ATTRIBUTE,
    labelForElement: options.labelForElement,
    nodeIdForElement: options.nodeIdForElement,
    resolveSelector: options.resolveSelector,
    targetKindForElement: options.targetKindForElement,
  });
  const measurement = createDomMeasurementPort(targetRegistry);
  const operation = createDomOperationApplier(targetRegistry);
  const executableRenderer =
    options.variantRenderer && isPreviewExecutableVariantRendererPort(options.variantRenderer)
      ? options.variantRenderer
      : undefined;
  const baselineRenderer =
    options.variantRenderer && isPreviewBaselineAwareVariantRendererPort(options.variantRenderer)
      ? options.variantRenderer
      : undefined;
  const runtimeBaseline =
    !executableRenderer || baselineRenderer
      ? createPreviewRuntimeBaselinePort({
          appId: options.appId,
          operation,
          ...(baselineRenderer ? { renderer: baselineRenderer } : {}),
        })
      : undefined;
  let layoutContextRevision = 0;
  const placementLayoutContextKey = () =>
    createPreviewLayoutContextKey({
      documentSize: measurement.documentSize(),
      zones: (options.dropZones ?? []).map(zone => {
        const element = document.querySelector(zone.selector);
        const rect = element?.getBoundingClientRect();
        return {
          id: zone.id,
          rect: rect
            ? {
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              }
            : null,
        };
      }),
    });
  let lastPlacementLayoutContextKey = placementLayoutContextKey();
  const hitTest = options.dropZones?.length
    ? createDomDropZoneHitTestPort({
        dropZones: options.dropZones,
        layoutContextRevision: () => layoutContextRevision,
      })
    : undefined;
  const supportedKinds = [
    ...DEFAULT_PREVIEW_SUPPORTED_KINDS,
    ...(hitTest ? [PREVIEW_PLACEMENT_SUPPORTED_KIND] : []),
    ...(options.variantRenderer ? [PREVIEW_COMPONENT_RECIPE_REPORT_SUPPORTED_KIND] : []),
    ...(options.variantRenderer && isPreviewExecutableVariantRendererPort(options.variantRenderer)
      ? [
          PREVIEW_COMPONENT_RECIPE_APPLY_SUPPORTED_KIND,
          PREVIEW_COMPONENT_RECIPE_RESET_SUPPORTED_KIND,
        ]
      : []),
    ...(runtimeBaseline ? [...PREVIEW_RUNTIME_BASELINE_SUPPORTED_KINDS] : []),
  ];

  let lastHoverKey: string | null = null;
  let hoverFrame = 0;
  let documentSizeFrame = 0;
  let lastDocumentSizeKey = '';

  const postHoverTarget = (candidate: DomPreviewSelectionCandidate | null) => {
    eventPublisher.publish(
      createPreviewHoverEvent({
        appId: options.appId,
        target: candidate?.target ?? null,
        measurement: candidate
          ? measurement.measureElement(candidate.target, candidate.element)
          : undefined,
      }),
    );
  };

  const clearHoverTarget = () => {
    if (lastHoverKey === null) return;
    lastHoverKey = null;
    if (hoverFrame) {
      window.cancelAnimationFrame(hoverFrame);
      hoverFrame = 0;
    }
    hideInspectorOverlay();
    postHoverTarget(null);
  };

  const postDocumentSize = () => {
    const documentSize = measurement.documentSize();
    const nextKey = `${documentSize.width}:${documentSize.height}`;
    if (nextKey === lastDocumentSizeKey) return;
    lastDocumentSizeKey = nextKey;
    eventPublisher.publish(
      createPreviewDocumentSizeEvent({
        appId: options.appId,
        documentSize,
      }),
    );
  };

  const scheduleDocumentSize = () => {
    if (documentSizeFrame) return;
    documentSizeFrame = window.requestAnimationFrame(() => {
      documentSizeFrame = 0;
      postDocumentSize();
    });
  };

  const postMessageHost = installPostMessagePreviewHost({
    originPolicy,
    handleRequest({ request, origin, source }) {
      const response = handlePreviewRequest(
        request,
        {
          targetRegistry,
          measurement,
          operation,
          hitTest,
          variantRenderer: options.variantRenderer,
          runtimeBaseline,
        },
        {
          appId: options.appId,
          state,
          supportedKinds,
        },
      );
      if (request.kind === 'set-interaction-mode' && state.interactionMode === 'use-product') {
        clearHoverTarget();
      }
      source?.postMessage(response, { targetOrigin: origin });
    },
  });

  const selectionListener = (event: MouseEvent) => {
    if (state.interactionMode !== 'select') return;
    const candidate = targetRegistry.candidateFromEvent(event);
    if (!candidate) return;
    event.preventDefault();
    event.stopPropagation();
    eventPublisher.publish(
      createPreviewSelectionEvent({
        appId: options.appId,
        target: candidate.target,
      }),
    );
  };

  const hoverListener = (event: PointerEvent) => {
    if (state.interactionMode !== 'select') return;
    const candidate = targetRegistry.candidateFromEvent(event);
    const target = candidate?.target ?? null;
    const nextHoverKey = target
      ? `${target.nodeId ?? ''}:${target.instanceSelector ?? target.selector}`
      : null;
    if (nextHoverKey === lastHoverKey) return;
    lastHoverKey = nextHoverKey;
    if (hoverFrame) window.cancelAnimationFrame(hoverFrame);
    hoverFrame = window.requestAnimationFrame(() => {
      hoverFrame = 0;
      if (candidate) {
        showInspectorOverlay(candidate.element, candidate.target);
      } else {
        hideInspectorOverlay();
      }
      postHoverTarget(candidate ?? null);
    });
  };

  window.addEventListener('click', selectionListener, true);
  window.addEventListener('pointermove', hoverListener, true);
  document.addEventListener('mouseleave', clearHoverTarget, true);
  window.addEventListener('load', scheduleDocumentSize);

  const markLayoutChanged = () => {
    const nextLayoutContextKey = placementLayoutContextKey();
    if (nextLayoutContextKey === lastPlacementLayoutContextKey) {
      scheduleDocumentSize();
      return;
    }
    lastPlacementLayoutContextKey = nextLayoutContextKey;
    layoutContextRevision += 1;
    scheduleDocumentSize();
  };
  const resizeObserver =
    typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(markLayoutChanged);
  resizeObserver?.observe(document.documentElement);
  if (document.body) resizeObserver?.observe(document.body);
  const mutationObserver = new MutationObserver(records => {
    if (records.some(record => !isInspectorOverlayMutation(record))) {
      markLayoutChanged();
    }
  });
  mutationObserver.observe(document.documentElement, {
    attributes: true,
    childList: true,
    subtree: true,
  });

  eventPublisher.publish(
    createPreviewReadyEvent({
      appId: options.appId,
      editableNodeIds: targetRegistry.editableNodeIds(),
      documentSize: measurement.documentSize(),
    }),
  );
  scheduleDocumentSize();

  return {
    appId: options.appId,
    dispose() {
      postMessageHost.dispose();
      window.removeEventListener('click', selectionListener, true);
      window.removeEventListener('pointermove', hoverListener, true);
      document.removeEventListener('mouseleave', clearHoverTarget, true);
      window.removeEventListener('load', scheduleDocumentSize);
      if (hoverFrame) window.cancelAnimationFrame(hoverFrame);
      if (documentSizeFrame) window.cancelAnimationFrame(documentSizeFrame);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      removeInspectorOverlay();
      operation.reset();
    },
  };
}

function isInspectorOverlayMutation(record: MutationRecord) {
  const target = record.target;
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(`[${HOVER_OVERLAY_ATTRIBUTE}]`));
}

function showInspectorOverlay(element: Element, target: PreviewSelectionTarget) {
  const overlay = ensureInspectorOverlay();
  const label = overlay.querySelector<HTMLElement>('[data-design-preview-hover-label]');
  const rect = element.getBoundingClientRect();
  const tone = inspectorToneForTarget(target);

  overlay.style.display = rect.width > 0 && rect.height > 0 ? 'block' : 'none';
  overlay.style.top = `${Math.round(rect.top)}px`;
  overlay.style.left = `${Math.round(rect.left)}px`;
  overlay.style.width = `${Math.round(rect.width)}px`;
  overlay.style.height = `${Math.round(rect.height)}px`;
  overlay.style.borderColor = tone.border;
  overlay.style.background = tone.background;
  overlay.style.boxShadow = `0 0 0 1px rgba(255, 255, 255, 0.86), 0 0 0 3px ${tone.shadow}`;

  if (label) {
    label.textContent = `${target.editable === false ? 'preview only' : (target.targetKind ?? 'part')} · ${target.label}`;
    label.style.borderColor = tone.labelBorder;
    label.style.background = tone.labelBackground;
    label.style.color = tone.labelText;
  }
}

function hideInspectorOverlay() {
  const overlay = document.querySelector<HTMLElement>(`[${HOVER_OVERLAY_ATTRIBUTE}]`);
  if (overlay) overlay.style.display = 'none';
}

function removeInspectorOverlay() {
  document.querySelector<HTMLElement>(`[${HOVER_OVERLAY_ATTRIBUTE}]`)?.remove();
}

function ensureInspectorOverlay() {
  const existing = document.querySelector<HTMLElement>(`[${HOVER_OVERLAY_ATTRIBUTE}]`);
  if (existing) return existing;

  const overlay = document.createElement('div');
  overlay.setAttribute(HOVER_OVERLAY_ATTRIBUTE, 'true');
  overlay.setAttribute('aria-hidden', 'true');
  Object.assign(overlay.style, {
    position: 'fixed',
    display: 'none',
    zIndex: '2147483647',
    pointerEvents: 'none',
    boxSizing: 'border-box',
    border: '2px dashed rgba(37, 99, 235, 0.9)',
    borderRadius: '4px',
    transition: 'top 80ms ease, left 80ms ease, width 80ms ease, height 80ms ease',
  });

  const label = document.createElement('span');
  label.setAttribute('data-design-preview-hover-label', 'true');
  Object.assign(label.style, {
    position: 'absolute',
    top: '-26px',
    left: '-2px',
    maxWidth: '320px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    border: '1px solid rgba(37, 99, 235, 0.28)',
    borderRadius: '5px',
    padding: '3px 7px',
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: '11px',
    fontWeight: '800',
    lineHeight: '1.2',
    background: '#eff6ff',
    color: '#1d4ed8',
  });

  overlay.append(label);
  document.body.append(overlay);
  return overlay;
}

function inspectorToneForTarget(target: PreviewSelectionTarget) {
  if (target.editable === false) {
    return {
      border: 'rgba(71, 85, 105, 0.9)',
      background: 'rgba(71, 85, 105, 0.08)',
      shadow: 'rgba(71, 85, 105, 0.14)',
      labelBorder: 'rgba(71, 85, 105, 0.3)',
      labelBackground: '#f8fafc',
      labelText: '#334155',
    };
  }
  switch (target.targetKind) {
    case 'layout':
    case 'container':
      return {
        border: 'rgba(37, 99, 235, 0.92)',
        background: 'rgba(37, 99, 235, 0.08)',
        shadow: 'rgba(37, 99, 235, 0.16)',
        labelBorder: 'rgba(37, 99, 235, 0.34)',
        labelBackground: '#eff6ff',
        labelText: '#1d4ed8',
      };
    case 'component':
    case 'state':
      return {
        border: 'rgba(13, 148, 136, 0.95)',
        background: 'rgba(13, 148, 136, 0.09)',
        shadow: 'rgba(13, 148, 136, 0.16)',
        labelBorder: 'rgba(13, 148, 136, 0.34)',
        labelBackground: '#ecfdf8',
        labelText: '#0f766e',
      };
    case 'cell':
    case 'row':
      return {
        border: 'rgba(245, 158, 11, 0.95)',
        background: 'rgba(245, 158, 11, 0.10)',
        shadow: 'rgba(245, 158, 11, 0.18)',
        labelBorder: 'rgba(245, 158, 11, 0.36)',
        labelBackground: '#fffbeb',
        labelText: '#92400e',
      };
    case 'text':
    case 'icon':
    case 'slot':
      return {
        border: 'rgba(124, 58, 237, 0.9)',
        background: 'rgba(124, 58, 237, 0.08)',
        shadow: 'rgba(124, 58, 237, 0.16)',
        labelBorder: 'rgba(124, 58, 237, 0.32)',
        labelBackground: '#f5f3ff',
        labelText: '#6d28d9',
      };
    default:
      return {
        border: 'rgba(71, 85, 105, 0.9)',
        background: 'rgba(71, 85, 105, 0.08)',
        shadow: 'rgba(71, 85, 105, 0.14)',
        labelBorder: 'rgba(71, 85, 105, 0.3)',
        labelBackground: '#f8fafc',
        labelText: '#334155',
      };
  }
}
