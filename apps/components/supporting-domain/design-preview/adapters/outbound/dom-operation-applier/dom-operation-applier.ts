import type {
  PreviewBaselineAwareOperationPort,
  PreviewOperationBaselineReceipt,
} from '../../../application/ports/outbound/preview-operation-port.js';
import type { PreviewTargetRegistryPort } from '../../../application/ports/outbound/preview-target-registry-port.js';
import type { PreviewOperation } from '../../../domain/preview-protocol/index.js';
import { previewCanonicalFingerprint } from '../../../domain/preview-baseline/index.js';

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
  operation: PreviewOperation;
  styles: AppliedStyleValue[];
  attributes: AppliedAttributeValue[];
  classes: AppliedClassValue[];
  texts: AppliedTextValue[];
};

type CapturedOperation = {
  applied: AppliedOperation;
  current: {
    styles: string[];
    attributes: Array<string | null>;
    classes: boolean[];
    texts: Array<string | null>;
  };
};

type OperationBaseline = {
  receipt: PreviewOperationBaselineReceipt;
  operations: CapturedOperation[];
};

export function createDomOperationApplier(
  targetRegistry: PreviewTargetRegistryPort,
): PreviewBaselineAwareOperationPort {
  const appliedOperations = new Map<string, AppliedOperation>();
  const baselines = new Map<string, OperationBaseline>();
  let baselineSequence = 0;

  return {
    apply(operation) {
      resetPreviewOperations(appliedOperations, [operation.id]);
      const selector = targetRegistry.resolveSelector(operation.nodeId, operation.selector, operation.property);
      if (!selector) return { matchCount: 0 };

      const elements = Array.from(document.querySelectorAll(selector));
      const applied: AppliedOperation = {
        id: operation.id,
        operation: { ...operation },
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
    captureBaseline() {
      const operations = [...appliedOperations.values()].map(captureAppliedOperation);
      const stateHash = operationBaselineHash(operations);
      const baselineId = `dom-operation-baseline-${++baselineSequence}`;
      const receipt: PreviewOperationBaselineReceipt = {
        baselineId,
        stateHash,
        operationIds: operations.map(item => item.applied.id),
      };
      baselines.set(baselineId, { receipt, operations });
      return cloneOperationBaselineReceipt(receipt);
    },
    restoreBaseline(receipt) {
      const baseline = baselines.get(receipt.baselineId);
      if (!baseline || !sameOperationBaselineReceipt(baseline.receipt, receipt)) return false;
      if (!baseline.operations.every(operationElementsConnected)) return false;
      resetPreviewOperations(appliedOperations);
      for (const captured of baseline.operations) {
        restoreCapturedOperation(captured);
        appliedOperations.set(captured.applied.id, cloneAppliedOperation(captured.applied));
      }
      return (
        operationBaselineHash([...appliedOperations.values()].map(captureAppliedOperation)) ===
        receipt.stateHash
      );
    },
    releaseBaseline(baselineId) {
      return baselines.delete(baselineId);
    },
  };
}

function captureAppliedOperation(applied: AppliedOperation): CapturedOperation {
  return {
    applied: cloneAppliedOperation(applied),
    current: {
      styles: applied.styles.map(style => style.element.style.getPropertyValue(style.property)),
      attributes: applied.attributes.map(attribute =>
        attribute.element.getAttribute(attribute.attribute),
      ),
      classes: applied.classes.map(classChange =>
        classChange.element.classList.contains(classChange.className),
      ),
      texts: applied.texts.map(textChange => textChange.element.textContent),
    },
  };
}

function cloneAppliedOperation(applied: AppliedOperation): AppliedOperation {
  return {
    id: applied.id,
    operation: { ...applied.operation },
    styles: applied.styles.map(value => ({ ...value })),
    attributes: applied.attributes.map(value => ({ ...value })),
    classes: applied.classes.map(value => ({ ...value })),
    texts: applied.texts.map(value => ({ ...value })),
  };
}

function restoreCapturedOperation(captured: CapturedOperation) {
  captured.applied.styles.forEach((style, index) => {
    style.element.style.setProperty(style.property, captured.current.styles[index] ?? '');
  });
  captured.applied.attributes.forEach((attribute, index) => {
    const value = captured.current.attributes[index];
    if (value === null || value === undefined) attribute.element.removeAttribute(attribute.attribute);
    else attribute.element.setAttribute(attribute.attribute, value);
  });
  captured.applied.classes.forEach((classChange, index) => {
    classChange.element.classList.toggle(classChange.className, captured.current.classes[index]);
  });
  captured.applied.texts.forEach((textChange, index) => {
    textChange.element.textContent = captured.current.texts[index] ?? null;
  });
}

function operationElementsConnected(captured: CapturedOperation): boolean {
  return [
    ...captured.applied.styles.map(value => value.element),
    ...captured.applied.attributes.map(value => value.element),
    ...captured.applied.classes.map(value => value.element),
    ...captured.applied.texts.map(value => value.element),
  ].every(element => element.isConnected);
}

function operationBaselineHash(operations: CapturedOperation[]) {
  return previewCanonicalFingerprint(
    operations.map(captured => ({
      id: captured.applied.id,
      operation: omitUndefinedOperationFields(captured.applied.operation),
      styles: captured.applied.styles.map((style, index) => ({
        index,
        tag: style.element.tagName.toLowerCase(),
        property: style.property,
        previousValue: style.previousValue,
        currentValue: captured.current.styles[index] ?? '',
      })),
      attributes: captured.applied.attributes.map((attribute, index) => ({
        index,
        tag: attribute.element.tagName.toLowerCase(),
        attribute: attribute.attribute,
        previousValue: attribute.previousValue,
        currentValue: captured.current.attributes[index] ?? null,
      })),
      classes: captured.applied.classes.map((classChange, index) => ({
        index,
        tag: classChange.element.tagName.toLowerCase(),
        className: classChange.className,
        previouslyPresent: classChange.previouslyPresent,
        currentlyPresent: captured.current.classes[index] ?? false,
      })),
      texts: captured.applied.texts.map((textChange, index) => ({
        index,
        tag: textChange.element.tagName.toLowerCase(),
        previousValue: textChange.previousValue,
        currentValue: captured.current.texts[index] ?? null,
      })),
    })),
  );
}

function omitUndefinedOperationFields(operation: PreviewOperation): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(operation).filter(([, value]) => value !== undefined),
  );
}

function cloneOperationBaselineReceipt(
  receipt: PreviewOperationBaselineReceipt,
): PreviewOperationBaselineReceipt {
  return { ...receipt, operationIds: [...receipt.operationIds] };
}

function sameOperationBaselineReceipt(
  left: PreviewOperationBaselineReceipt,
  right: PreviewOperationBaselineReceipt,
): boolean {
  return (
    left.baselineId === right.baselineId &&
    left.stateHash === right.stateHash &&
    left.operationIds.length === right.operationIds.length &&
    left.operationIds.every((id, index) => id === right.operationIds[index])
  );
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
