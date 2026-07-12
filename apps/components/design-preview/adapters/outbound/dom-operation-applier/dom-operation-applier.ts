import type { PreviewOperationPort } from '../../../application/ports/outbound/preview-operation-port.js';
import type { PreviewTargetRegistryPort } from '../../../application/ports/outbound/preview-target-registry-port.js';
import type { PreviewOperation } from '../../../domain/preview-protocol/index.js';

type AppliedStyleValue = {
  element: HTMLElement | SVGElement;
  property: string;
  previousValue: string;
};

type AppliedAttributeValue = {
  element: Element;
  attribute: string;
  previousValue: string | null;
};

type AppliedClassValue = {
  element: Element;
  className: string;
  previouslyPresent: boolean;
};

type AppliedTextValue = {
  element: Element;
  previousValue: string | null;
};

type AppliedOperation = {
  id: string;
  styles: AppliedStyleValue[];
  attributes: AppliedAttributeValue[];
  classes: AppliedClassValue[];
  texts: AppliedTextValue[];
};

export function createDomOperationApplier(targetRegistry: PreviewTargetRegistryPort): PreviewOperationPort {
  const appliedOperations = new Map<string, AppliedOperation>();

  return {
    apply(operation) {
      resetPreviewOperations(appliedOperations, [operation.id]);
      const selector = targetRegistry.resolveSelector(operation.nodeId, operation.selector, operation.property);
      if (!selector) return { matchCount: 0 };

      const elements = Array.from(document.querySelectorAll(selector));
      const applied: AppliedOperation = {
        id: operation.id,
        styles: [],
        attributes: [],
        classes: [],
        texts: [],
      };

      for (const element of elements) {
        if (operation.kind === 'css-variable' || operation.kind === 'inline-style') {
          applyStyleOperation(element, operation, applied);
        } else if (operation.kind === 'attribute-toggle') {
          applyAttributeOperation(element, operation, applied);
        } else if (operation.kind === 'class-toggle') {
          applyClassOperation(element, operation, applied);
        } else if (operation.kind === 'text-content') {
          applyTextContentOperation(element, operation, applied);
        }
      }

      appliedOperations.set(operation.id, applied);
      return { matchCount: elements.length };
    },
    reset(operationIds) {
      return { resetCount: resetPreviewOperations(appliedOperations, operationIds) };
    },
  };
}

function resetPreviewOperations(appliedOperations: Map<string, AppliedOperation>, operationIds?: string[]): number {
  const ids = operationIds ?? Array.from(appliedOperations.keys());
  let resetCount = 0;

  for (const id of ids) {
    const applied = appliedOperations.get(id);
    if (!applied) continue;

    for (const style of applied.styles) {
      style.element.style.setProperty(style.property, style.previousValue);
    }
    for (const attribute of applied.attributes) {
      if (attribute.previousValue === null) {
        attribute.element.removeAttribute(attribute.attribute);
      } else {
        attribute.element.setAttribute(attribute.attribute, attribute.previousValue);
      }
    }
    for (const classChange of applied.classes) {
      classChange.element.classList.toggle(classChange.className, classChange.previouslyPresent);
    }
    for (const textChange of applied.texts) {
      textChange.element.textContent = textChange.previousValue;
    }

    appliedOperations.delete(id);
    resetCount += 1;
  }

  return resetCount;
}

function applyStyleOperation(element: Element, operation: PreviewOperation, applied: AppliedOperation) {
  if (!(element instanceof HTMLElement || element instanceof SVGElement)) return;
  if (!operation.property || operation.value === undefined) return;
  const property = cssStylePropertyName(operation.property);
  const previousValue = element.style.getPropertyValue(property);
  applied.styles.push({ element, property, previousValue });
  element.style.setProperty(property, operation.value);
}

function cssStylePropertyName(property: string) {
  return property.replace(/[A-Z]/g, match => `-${match.toLowerCase()}`);
}

function applyAttributeOperation(element: Element, operation: PreviewOperation, applied: AppliedOperation) {
  if (!operation.property) return;
  const previousValue = element.getAttribute(operation.property);
  applied.attributes.push({ element, attribute: operation.property, previousValue });
  if (operation.enabled ?? true) {
    element.setAttribute(operation.property, operation.value ?? 'true');
  } else {
    element.removeAttribute(operation.property);
  }
}

function applyClassOperation(element: Element, operation: PreviewOperation, applied: AppliedOperation) {
  const className = operation.value ?? operation.property;
  if (!className) return;
  const previouslyPresent = element.classList.contains(className);
  applied.classes.push({ element, className, previouslyPresent });
  element.classList.toggle(className, operation.enabled ?? true);
}

function applyTextContentOperation(element: Element, operation: PreviewOperation, applied: AppliedOperation) {
  if (operation.value === undefined) return;
  const previousValue = element.textContent;
  applied.texts.push({ element, previousValue });
  element.textContent = operation.value;
}
