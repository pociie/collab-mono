import type { PreviewTargetRegistryPort } from '../../../application/ports/outbound/preview-target-registry-port.js';
import type { PreviewSelectionTarget } from '../../../domain/preview-protocol/index.js';

export type DomPreviewTarget = {
  nodeId: string;
  selector: string;
  label?: string;
};

export type DomTargetRegistryOptions = {
  targets?: DomPreviewTarget[];
  componentSelector?: string;
  slotSelector?: string;
  instanceAttribute?: string;
  hoverOverlayAttribute?: string;
  labelForElement?(element: Element): string | undefined;
  nodeIdForElement?(element: Element): string | undefined;
  resolveSelector?(nodeId?: string, selector?: string, propertyId?: string): string | undefined;
  targetKindForElement?(element: Element): PreviewSelectionTarget['targetKind'] | undefined;
};

export type DomPreviewSelectionCandidate = {
  target: PreviewSelectionTarget;
  element: HTMLElement | SVGElement;
};

const DEFAULT_INSTANCE_ATTRIBUTE = 'data-design-preview-instance';
const DEFAULT_HOVER_OVERLAY_ATTRIBUTE = 'data-design-preview-hover-overlay';
let previewInstanceCounter = 0;

export function createDomTargetRegistry(
  options: DomTargetRegistryOptions = {},
): PreviewTargetRegistryPort & {
  candidateFromEvent(event: Event): DomPreviewSelectionCandidate | null;
  candidateFromElement(value: EventTarget | null): DomPreviewSelectionCandidate | null;
} {
  const componentSelector = options.componentSelector ?? '[data-component]';
  const slotSelector = options.slotSelector ?? '[data-slot]';
  const instanceAttribute = options.instanceAttribute ?? DEFAULT_INSTANCE_ATTRIBUTE;
  const hoverOverlayAttribute = options.hoverOverlayAttribute ?? DEFAULT_HOVER_OVERLAY_ATTRIBUTE;
  const explicitTargets = options.targets ?? [];

  function editableNodeIds() {
    if (explicitTargets.length > 0) return explicitTargets.map(target => target.nodeId);
    return Array.from(document.querySelectorAll(componentSelector))
      .map(element => nodeIdForComponentElement(element))
      .filter((value): value is string => Boolean(value));
  }

  function resolveSelector(nodeId?: string, selector?: string, propertyId?: string) {
    const customSelector = options.resolveSelector?.(nodeId, selector, propertyId);
    if (customSelector) return customSelector;
    if (selector) return selector;
    if (!nodeId) return componentSelector;
    return (
      explicitTargets.find(target => target.nodeId === nodeId)?.selector ??
      `[data-component='${cssString(nodeId)}']`
    );
  }

  function candidateFromEvent(event: Event) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    for (const item of path) {
      if (item instanceof Element) {
        const candidate = candidateFromElement(item);
        if (candidate) return candidate;
      }
    }
    return candidateFromElement(event.target);
  }

  function candidateFromElement(value: EventTarget | null): DomPreviewSelectionCandidate | null {
    if (!(value instanceof Element)) return null;
    if (value.closest(`[${hoverOverlayAttribute}]`)) return null;

    const markerElement = value.closest<HTMLElement | SVGElement>(
      `${slotSelector}, ${componentSelector}`,
    );
    const semanticElement = closestSemanticElement(value);
    const leafSemanticElement =
      semanticElement &&
      markerElement &&
      semanticElement !== markerElement &&
      markerElement.contains(semanticElement)
        ? semanticElement
        : null;
    const element = leafSemanticElement ?? markerElement ?? semanticElement;
    if (!element) return null;

    const root = editableRootForElement(element);
    const parentSelector = root?.selector;
    const instanceSelector = instanceSelectorForElement(element, instanceAttribute);
    const editable = Boolean(root);
    const selectionPath = selectionPathForElement(element);
    const slotName = element.getAttribute('data-slot');
    const componentName = element.getAttribute('data-component');

    if (slotName) {
      return {
        target: {
          selector: `[data-slot='${cssString(slotName)}']`,
          instanceSelector,
          label: options.labelForElement?.(element) ?? humanize(slotName),
          source: 'data-slot',
          editable,
          selectionPath,
          nodeId: root?.nodeId ?? options.nodeIdForElement?.(element),
          targetKind: options.targetKindForElement?.(element) ?? targetKindForSlot(slotName),
          parentSelector,
        },
        element,
      };
    }

    if (componentName) {
      const selector = `[data-component='${cssString(componentName)}']`;
      return {
        target: {
          selector,
          instanceSelector,
          label: options.labelForElement?.(element) ?? humanize(componentName),
          source: 'data-component',
          editable,
          selectionPath,
          nodeId: root?.nodeId ?? options.nodeIdForElement?.(element),
          targetKind:
            options.targetKindForElement?.(element) ??
            targetKindForComponent(element, root?.selector),
          parentSelector,
        },
        element,
      };
    }

    if (!editable && !element.closest(componentSelector)) return null;
    return {
      target: {
        selector: instanceSelector ?? semanticSelectorForElement(element),
        instanceSelector,
        label: options.labelForElement?.(element) ?? semanticLabelForElement(element),
        source: 'semantic',
        editable,
        selectionPath,
        nodeId: root?.nodeId ?? options.nodeIdForElement?.(element),
        targetKind:
          options.targetKindForElement?.(element) ?? targetKindForSemanticElement(element),
        parentSelector,
      },
      element,
    };
  }

  function editableRootForElement(element: Element) {
    const explicit = explicitTargets.find(target => Boolean(element.closest(target.selector)));
    if (explicit) return explicit;
    if (explicitTargets.length > 0) return undefined;
    const root = element.closest(componentSelector);
    const nodeId = root ? nodeIdForComponentElement(root) : undefined;
    return root && nodeId
      ? { nodeId, selector: `[data-component='${cssString(nodeId)}']` }
      : undefined;
  }

  return {
    editableNodeIds,
    resolveSelector,
    candidateFromEvent,
    candidateFromElement,
  };
}

function nodeIdForComponentElement(element: Element) {
  return (
    element.getAttribute('data-preview-node-id') ??
    element.getAttribute('data-design-preview-node-id') ??
    element.getAttribute('data-component') ??
    undefined
  );
}

function instanceSelectorForElement(element: Element, instanceAttribute: string) {
  if (!(element instanceof HTMLElement) && !(element instanceof SVGElement)) return undefined;
  const existing = element.getAttribute(instanceAttribute);
  const value =
    existing || `target-${Date.now().toString(36)}-${(previewInstanceCounter += 1).toString(36)}`;
  if (!existing) element.setAttribute(instanceAttribute, value);
  return `[${instanceAttribute}='${cssString(value)}']`;
}

function selectionPathForElement(
  element: Element,
): NonNullable<PreviewSelectionTarget['selectionPath']> {
  const path: NonNullable<PreviewSelectionTarget['selectionPath']> = [];
  const seen = new Set<string>();
  let current: Element | null = element;
  while (current && current !== document.body && current !== document.documentElement) {
    const slotName = current.getAttribute('data-slot');
    const componentName = current.getAttribute('data-component');
    if (slotName || componentName) {
      const selector = slotName
        ? `[data-slot='${cssString(slotName)}']`
        : `[data-component='${cssString(componentName ?? '')}']`;
      if (!seen.has(selector)) {
        seen.add(selector);
        path.push({
          selector,
          label: humanize(slotName ?? componentName ?? current.tagName.toLowerCase()),
          source: slotName ? 'data-slot' : 'data-component',
          targetKind: slotName ? targetKindForSlot(slotName) : targetKindForComponent(current),
        });
      }
    }
    current = current.parentElement;
  }
  return path;
}

function targetKindForComponent(
  element: Element,
  rootSelector?: string,
): NonNullable<PreviewSelectionTarget['targetKind']> {
  const componentName = element.getAttribute('data-component') ?? '';
  if (element.getAttribute('data-selected') === 'true') return 'state';
  if (rootSelector && element.matches(rootSelector)) return 'component';
  if (componentName.includes('row')) return 'row';
  if (componentName.includes('cell')) return 'cell';
  if (
    componentName.includes('layout') ||
    componentName.includes('grid') ||
    componentName.includes('viewport')
  )
    return 'layout';
  if (
    componentName.includes('filter') ||
    componentName.includes('body') ||
    componentName.includes('panel')
  )
    return 'container';
  return 'part';
}

function targetKindForSlot(slotName: string): NonNullable<PreviewSelectionTarget['targetKind']> {
  if (
    slotName.includes('text') ||
    slotName.includes('title') ||
    slotName.includes('label') ||
    slotName.includes('primary') ||
    slotName.includes('secondary')
  )
    return 'text';
  if (slotName.includes('icon')) return 'icon';
  if (slotName.includes('cell') || slotName.includes('metric') || slotName.includes('action'))
    return 'cell';
  return 'slot';
}

function closestSemanticElement(element: Element): HTMLElement | SVGElement | null {
  return element.closest<HTMLElement | SVGElement>(
    [
      'button',
      'a[href]',
      'input',
      'select',
      'textarea',
      '[role]',
      'h1',
      'h2',
      'h3',
      'img',
      'picture',
      'p',
      'span',
      'strong',
      'em',
      'li',
      'th',
      'td',
      'tr',
      'svg',
      'path',
      'circle',
      'text',
      'section',
      'article',
      'header',
      'footer',
      'nav',
      'main',
      'aside',
    ].join(', '),
  );
}

function semanticSelectorForElement(element: Element) {
  const tagName = element.tagName.toLowerCase();
  const role = element.getAttribute('role');
  const ariaLabel = element.getAttribute('aria-label');
  if (role) return `${tagName}[role='${cssString(role)}']`;
  if (ariaLabel) return `${tagName}[aria-label='${cssString(ariaLabel)}']`;
  return tagName;
}

function semanticLabelForElement(element: Element) {
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) return humanize(ariaLabel);
  const tagName = element.tagName.toLowerCase();
  const text = element.textContent?.trim().replace(/\s+/g, ' ');
  if ((tagName === 'button' || tagName === 'a') && text) {
    return text.length > 36 ? `${text.slice(0, 33)}...` : text;
  }
  const explicitLabel = element.getAttribute('title') ?? element.getAttribute('role');
  if (explicitLabel) return humanize(explicitLabel);
  if (text) return text.length > 36 ? `${text.slice(0, 33)}...` : text;
  return humanize(element.tagName.toLowerCase());
}

function targetKindForSemanticElement(
  element: Element,
): NonNullable<PreviewSelectionTarget['targetKind']> {
  const tagName = element.tagName.toLowerCase();
  const role = element.getAttribute('role') ?? '';
  if (tagName === 'img' || tagName === 'picture') return 'image';
  if (tagName === 'tr' || role === 'row') return 'row';
  if (tagName === 'td' || tagName === 'th' || role === 'cell' || role === 'gridcell') return 'cell';
  if (tagName === 'svg' || tagName === 'path' || tagName === 'circle') return 'icon';
  if (tagName === 'text' || tagName === 'p' || tagName === 'strong' || tagName === 'span')
    return 'text';
  if (tagName === 'section' || tagName === 'article' || tagName === 'main' || tagName === 'aside')
    return 'container';
  return 'part';
}

function cssString(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function humanize(value: string) {
  return value.replace(/[-_]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}
