import type { PreviewMeasurementPort } from '../../../application/ports/outbound/preview-measurement-port.js';
import type { PreviewTargetRegistryPort } from '../../../application/ports/outbound/preview-target-registry-port.js';
import type {
  PreviewDocumentSize,
  PreviewLayoutContext,
  PreviewMeasurement,
  PreviewRect,
  PreviewSelectionTarget,
} from '../../../domain/preview-protocol/index.js';

export function createDomMeasurementPort(targetRegistry: PreviewTargetRegistryPort): PreviewMeasurementPort & {
  measureElement(target: PreviewSelectionTarget, element: Element): PreviewMeasurement;
} {
  return {
    measureTarget(input) {
      const resolvedSelector = targetRegistry.resolveSelector(input.nodeId, input.selector);
      const safeSelector = resolvedSelector ?? input.selector ?? '[data-component]';
      const elements = Array.from(document.querySelectorAll(safeSelector));
      const element = elements[0];
      if (input.scrollIntoView !== false) {
        element?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'auto' });
      }

      return {
        nodeId: input.nodeId,
        selector: safeSelector,
        rect: element ? rectFromDomRect(element.getBoundingClientRect()) : null,
        matchCount: elements.length,
        layoutContext: element ? layoutContextForElement(element, safeSelector) : undefined,
      };
    },
    measureElement(target, element) {
      return {
        nodeId: target.nodeId,
        selector: target.instanceSelector ?? target.selector,
        rect: rectFromDomRect(element.getBoundingClientRect()),
        matchCount: 1,
        layoutContext: layoutContextForElement(element, target.instanceSelector ?? target.selector),
      };
    },
    documentSize,
  };
}

function layoutContextForElement(element: Element, selector: string): PreviewLayoutContext | undefined {
  if (!(element instanceof HTMLElement || element instanceof SVGElement)) return undefined;
  const targetStyle = window.getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const parentElement = element.parentElement;
  const parentStyle = parentElement ? window.getComputedStyle(parentElement) : null;

  return {
    selector,
    target: {
      display: targetStyle.display,
      position: targetStyle.position,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      transform: targetStyle.transform === 'none' ? undefined : targetStyle.transform,
    },
    parent: {
      selector: parentElement ? selectorForElement(parentElement) : undefined,
      display: parentStyle?.display ?? 'none',
      position: parentStyle?.position ?? 'static',
      flexDirection: parentStyle?.flexDirection,
      gridTemplateColumns: parentStyle?.gridTemplateColumns,
      gridTemplateRows: parentStyle?.gridTemplateRows,
      gap: parentStyle?.gap,
      alignItems: parentStyle?.alignItems,
      justifyContent: parentStyle?.justifyContent,
    },
    siblings: parentElement
      ? Array.from(parentElement.children).slice(0, 24).map(sibling => {
        const siblingRect = sibling.getBoundingClientRect();
        return {
          selector: selectorForElement(sibling),
          rect: {
            x: Math.round(siblingRect.left),
            y: Math.round(siblingRect.top),
            width: Math.round(siblingRect.width),
            height: Math.round(siblingRect.height),
          },
        };
      })
      : [],
  };
}

function selectorForElement(element: Element) {
  const component = element.getAttribute('data-component');
  if (component) return `[data-component='${escapeSelectorValue(component)}']`;
  const slot = element.getAttribute('data-slot');
  if (slot) return `[data-slot='${escapeSelectorValue(slot)}']`;
  if (element.id) return `#${CSS.escape(element.id)}`;
  const parent = element.parentElement;
  if (!parent) return element.tagName.toLowerCase();
  const siblings = Array.from(parent.children).filter(sibling => sibling.tagName === element.tagName);
  const index = siblings.indexOf(element) + 1;
  return `${element.tagName.toLowerCase()}:nth-of-type(${Math.max(index, 1)})`;
}

function escapeSelectorValue(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function rectFromDomRect(rect: DOMRect): PreviewRect {
  return {
    top: Math.round(rect.top),
    left: Math.round(rect.left),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    right: Math.round(rect.right),
    bottom: Math.round(rect.bottom),
  };
}

function documentSize(): PreviewDocumentSize {
  const body = document.body;
  const root = document.documentElement;
  return {
    width: Math.ceil(Math.max(
      root.scrollWidth,
      root.offsetWidth,
      root.clientWidth,
      body?.scrollWidth ?? 0,
      body?.offsetWidth ?? 0,
      window.innerWidth,
    )),
    height: Math.ceil(Math.max(
      root.scrollHeight,
      root.offsetHeight,
      root.clientHeight,
      body?.scrollHeight ?? 0,
      body?.offsetHeight ?? 0,
      window.innerHeight,
    )),
  };
}
