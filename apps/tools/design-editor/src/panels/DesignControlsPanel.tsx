import { useEffect, useMemo, useRef, useState } from 'react';
import { SettingsAlignmentMatrix } from '../design-system/SettingsAlignmentMatrix';
import { SettingsAutoLayoutStack } from '../design-system/SettingsAutoLayoutStack';
import { SettingsColor } from '../design-system/SettingsColor';
import { SettingsEffectStack } from '../design-system/SettingsEffectStack';
import { SettingsFillStack } from '../design-system/SettingsFillStack';
import { SettingsGradient, type GradientValue } from '../design-system/SettingsGradient';
import { SettingsNumber } from '../design-system/SettingsNumber';
import { SettingsPanel } from '../design-system/SettingsPanel';
import { SettingsPair, type PairValue } from '../design-system/SettingsPair';
import { SettingsPositionSizeStack } from '../design-system/SettingsPositionSizeStack';
import { SettingsQuad, type QuadValue } from '../design-system/SettingsQuad';
import { SettingsRadius } from '../design-system/SettingsRadius';
import { SettingsSegmented } from '../design-system/SettingsSegmented';
import { SettingsSelect } from '../design-system/SettingsSelect';
import { SettingsShadow, type ShadowValue } from '../design-system/SettingsShadow';
import { SettingsStatePreviewStack } from '../design-system/SettingsStatePreviewStack';
import { SettingsStrokeStack } from '../design-system/SettingsStrokeStack';
import { SettingsTokenPicker } from '../design-system/SettingsTokenPicker';
import { SettingsToggle } from '../design-system/SettingsToggle';
import { SettingsTypographyStack } from '../design-system/SettingsTypographyStack';
import { SettingsVariablesStylesStack } from '../design-system/SettingsVariablesStylesStack';
import { SettingsVariantProperty } from '../design-system/SettingsVariantProperty';
import { publicComponentLabel, publicTargetLabel } from '../design-system/publicLabels';
import type { EditableElementTarget } from '../anatomy/anatomyTypes';
import {
  buildSelectionActionPreviewRequest,
  selectionActionsForTarget,
  type SelectionAction,
} from '../anatomy/selectionActionModel';
import type {
  SelectionNavigationState,
  SelectionNavigationTarget,
} from '../anatomy/selectionNavigationModel';
import type { VisibleControlGroup } from '../mcp/toolTypes';
import { CONTROL_PREVIEW_EVENT, type ControlPreviewRequest } from '../preview/previewMessages';
import { sectionLabel } from '../settings-model/figmaPropertySections';
import {
  buildDesignPropertyPreviewRequest,
  defaultDesignPropertyValues,
  designPropertiesForSelection,
  designSelectionFromTarget,
  groupDesignProperties,
  propertyValueDisplay,
  updateDesignPropertyValue,
  updateDesignPropertyValuesForChange,
} from '../settings-model/propertyRegistry';
import type {
  DesignProperty,
  DesignPropertyValue,
  DesignPropertyValues,
} from '../settings-model/designPropertyTypes';

export function DesignControlsPanel({
  group,
  navigation,
  onNavigateTarget,
  onPropertyValuesChange,
  propertyValues,
  selectedTarget,
  selectedTargetLabel,
}: {
  group: VisibleControlGroup | null;
  navigation?: SelectionNavigationState | null;
  onNavigateTarget?(targetId: string): void;
  onPropertyValuesChange?(values: DesignPropertyValues): void;
  propertyValues?: DesignPropertyValues;
  selectedTarget?: EditableElementTarget | null;
  selectedTargetLabel?: string;
}) {
  const targetLabel = publicTargetLabel({
    componentLabel: group ? publicComponentLabel(group.nodeId, group.label) : undefined,
    nodeId: group?.nodeId,
    targetLabel: selectedTargetLabel,
  });
  const selection = useMemo(
    () => designSelectionFromTarget(group, selectedTarget, targetLabel),
    [group, selectedTarget, targetLabel],
  );
  const properties = useMemo(() => designPropertiesForSelection(selection), [selection]);
  const defaultValues = useMemo(() => defaultDesignPropertyValues(properties), [properties]);
  const [values, setValues] = useState<DesignPropertyValues>(propertyValues ?? defaultValues);
  const valuesRef = useRef<DesignPropertyValues>(defaultValues);
  const propertyGroups = useMemo(() => groupDesignProperties(properties), [properties]);
  const selectionActions = useMemo(
    () => selectionActionsForTarget(selectedTarget),
    [selectedTarget],
  );

  useEffect(() => {
    const nextValues = propertyValues ?? defaultValues;
    valuesRef.current = nextValues;
    setValues(nextValues);
  }, [defaultValues, propertyValues]);

  const updatePropertyValue = (property: DesignProperty, nextValue: DesignPropertyValue) => {
    if (!selection) return;
    const nextValues = updateDesignPropertyValuesForChange(
      properties,
      valuesRef.current,
      property,
      nextValue,
    );
    valuesRef.current = nextValues;
    setValues(nextValues);
    onPropertyValuesChange?.(nextValues);
    dispatchControlPreview(buildDesignPropertyPreviewRequest(selection, properties, nextValues));
  };

  const resetValues = () => {
    if (!selection) return;
    valuesRef.current = defaultValues;
    setValues(defaultValues);
    onPropertyValuesChange?.(defaultValues);
    dispatchControlPreview(buildDesignPropertyPreviewRequest(selection, properties, defaultValues));
  };

  return (
    <SettingsPanel
      eyebrow="디자인 설정"
      title={selection ? selection.displayName : (selectedTargetLabel ?? '컴포넌트 선택')}
    >
      <div className="edit-mode-chip" aria-label="현재 디자인 편집 모드">
        <span>편집 모드</span>
        <strong>실시간 미리보기</strong>
      </div>
      {selection ? (
        <div className="selection-summary" aria-label="선택 요약">
          <span>
            {selection.editScope === 'approval-required' ? '소스 승인 필요' : '미리보기 전용'}
          </span>
          <strong>{selection.displayName}</strong>
        </div>
      ) : null}
      {navigation && onNavigateTarget ? (
        <SelectionNavigationBar navigation={navigation} onNavigateTarget={onNavigateTarget} />
      ) : null}
      {selectedTarget ? (
        <SelectionActionBar actions={selectionActions} selectedTarget={selectedTarget} />
      ) : null}
      {propertyGroups.length > 0 ? (
        <div className="style-control-stack">
          {propertyGroups.map(([section, sectionProperties]) => (
            <section key={section} className="style-control-group">
              <header>{sectionLabel(section)}</header>
              {sectionProperties.map(property =>
                section === 'position-size' ||
                section === 'auto-layout' ||
                section === 'typography' ||
                section === 'effects' ||
                section === 'fill' ||
                section === 'stroke' ||
                section === 'variables-styles' ||
                section === 'interaction-state' ? null : (
                  <DesignPropertyField
                    key={property.id}
                    property={property}
                    value={values[property.id] ?? property.defaultValue}
                    onChange={nextValue => updatePropertyValue(property, nextValue)}
                  />
                ),
              )}
              {section === 'effects' ? (
                <DesignEffectsFields
                  properties={sectionProperties}
                  values={values}
                  onPropertyChange={updatePropertyValue}
                />
              ) : null}
              {section === 'fill' ? (
                <DesignFillFields
                  properties={sectionProperties}
                  values={values}
                  onPropertyChange={updatePropertyValue}
                />
              ) : null}
              {section === 'stroke' ? (
                <DesignStrokeFields
                  properties={sectionProperties}
                  values={values}
                  onPropertyChange={updatePropertyValue}
                />
              ) : null}
              {section === 'variables-styles' ? (
                <DesignVariablesStylesFields
                  properties={sectionProperties}
                  values={values}
                  onPropertyChange={updatePropertyValue}
                />
              ) : null}
              {section === 'position-size' ? (
                <DesignPositionSizeFields
                  properties={sectionProperties}
                  values={values}
                  onPropertyChange={updatePropertyValue}
                />
              ) : null}
              {section === 'auto-layout' ? (
                <DesignAutoLayoutFields
                  properties={sectionProperties}
                  values={values}
                  onPropertyChange={updatePropertyValue}
                />
              ) : null}
              {section === 'typography' ? (
                <DesignTypographyFields
                  properties={sectionProperties}
                  values={values}
                  onPropertyChange={updatePropertyValue}
                />
              ) : null}
              {section === 'interaction-state' ? (
                <DesignInteractionStateFields
                  properties={sectionProperties}
                  values={values}
                  onPropertyChange={updatePropertyValue}
                />
              ) : null}
            </section>
          ))}
          <button className="panel-action-button" type="button" onClick={resetValues}>
            설정 초기화
          </button>
        </div>
      ) : (
        <p className="empty-state">이 선택 항목에는 아직 디자인 설정이 선언되지 않았습니다.</p>
      )}
    </SettingsPanel>
  );
}

const modulePriorityEffectIds = new Set([
  'module-effects-shadow',
  'module-effects-opacity',
  'module-effects-blend-mode',
  'module-effects-backdrop-blur',
]);

const modulePriorityFillIds = new Set([
  'module-fill-selected-row',
  'module-fill-opacity',
  'module-fill-visible',
]);

const modulePriorityPositionSizeIds = new Set([
  'module-position-min-width',
  'module-position-max-height',
  'module-position-size',
  'module-position-offset',
  'module-position-lock-ratio',
  'module-position-rotation',
  'module-position-layer-order',
]);

const modulePriorityInteractionStateIds = new Set(['module-state-preview']);

const modulePriorityAutoLayoutIds = new Set([
  'module-auto-layout-row-height',
  'module-auto-layout-cell-padding',
  'module-auto-layout-alignment',
]);

const modulePriorityTypographyIds = new Set([
  'module-typography-header-size',
  'module-typography-font-family',
  'module-typography-body-size',
  'module-typography-vertical-align',
  'module-typography-line-height',
  'module-typography-paragraph-spacing',
  'module-typography-letter-spacing',
  'module-typography-body-weight',
  'module-typography-text-align',
  'module-typography-text-case',
  'module-typography-decoration',
  'module-typography-truncation',
]);

const modulePriorityStrokeIds = new Set([
  'module-stroke-selected-color',
  'module-stroke-weight',
  'module-stroke-style',
  'module-stroke-side',
  'module-stroke-position',
  'module-stroke-join',
  'module-stroke-cap',
  'module-stroke-dash-gap',
]);

const modulePriorityVariableIds = new Set([
  'module-token-surface',
  'module-token-type-size',
  'module-token-effect-shadow',
  'module-token-cell-spacing',
]);

function DesignVariablesStylesFields({
  onPropertyChange,
  properties,
  values,
}: {
  onPropertyChange(property: DesignProperty, nextValue: DesignPropertyValue): void;
  properties: DesignProperty[];
  values: DesignPropertyValues;
}) {
  const surface = properties.find(property => property.id === 'module-token-surface');
  const type = properties.find(property => property.id === 'module-token-type-size');
  const effect = properties.find(property => property.id === 'module-token-effect-shadow');
  const layout = properties.find(property => property.id === 'module-token-cell-spacing');
  const surfaceValue = surface ? (values[surface.id] ?? surface.defaultValue) : null;
  const typeValue = type ? (values[type.id] ?? type.defaultValue) : null;
  const effectValue = effect ? (values[effect.id] ?? effect.defaultValue) : null;
  const layoutValue = layout ? (values[layout.id] ?? layout.defaultValue) : null;

  if (
    surface &&
    type &&
    effect &&
    layout &&
    surfaceValue?.type === 'select' &&
    typeValue?.type === 'select' &&
    effectValue?.type === 'select' &&
    layoutValue?.type === 'select'
  ) {
    const remaining = properties.filter(property => !modulePriorityVariableIds.has(property.id));
    return (
      <>
        <SettingsVariablesStylesStack
          effect={effectValue.value}
          effectOptions={effect.control.kind === 'token-picker' ? effect.control.options : []}
          layout={layoutValue.value}
          layoutOptions={layout.control.kind === 'token-picker' ? layout.control.options : []}
          surface={surfaceValue.value}
          surfaceOptions={surface.control.kind === 'token-picker' ? surface.control.options : []}
          type={typeValue.value}
          typeOptions={type.control.kind === 'token-picker' ? type.control.options : []}
          onEffectChange={next => onPropertyChange(effect, { ...effectValue, value: next })}
          onLayoutChange={next => onPropertyChange(layout, { ...layoutValue, value: next })}
          onSurfaceChange={next => onPropertyChange(surface, { ...surfaceValue, value: next })}
          onTypeChange={next => onPropertyChange(type, { ...typeValue, value: next })}
        />
        {remaining.map(property => (
          <DesignPropertyField
            key={property.id}
            property={property}
            value={values[property.id] ?? property.defaultValue}
            onChange={nextValue => onPropertyChange(property, nextValue)}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {properties.map(property => (
        <DesignPropertyField
          key={property.id}
          property={property}
          value={values[property.id] ?? property.defaultValue}
          onChange={nextValue => onPropertyChange(property, nextValue)}
        />
      ))}
    </>
  );
}

function DesignInteractionStateFields({
  onPropertyChange,
  properties,
  values,
}: {
  onPropertyChange(property: DesignProperty, nextValue: DesignPropertyValue): void;
  properties: DesignProperty[];
  values: DesignPropertyValues;
}) {
  const state = properties.find(property => property.id === 'module-state-preview');

  if (
    state &&
    state.control.kind === 'segmented' &&
    (values[state.id] ?? state.defaultValue).type === 'select' &&
    properties.every(property => modulePriorityInteractionStateIds.has(property.id))
  ) {
    const stateValue = values[state.id] ?? state.defaultValue;
    if (stateValue.type === 'select') {
      return (
        <SettingsStatePreviewStack
          options={state.control.options}
          value={stateValue.value}
          onChange={next => onPropertyChange(state, { ...stateValue, value: next })}
        />
      );
    }
  }

  return (
    <>
      {properties.map(property => (
        <DesignPropertyField
          key={property.id}
          property={property}
          value={values[property.id] ?? property.defaultValue}
          onChange={nextValue => onPropertyChange(property, nextValue)}
        />
      ))}
    </>
  );
}

function DesignStrokeFields({
  onPropertyChange,
  properties,
  values,
}: {
  onPropertyChange(property: DesignProperty, nextValue: DesignPropertyValue): void;
  properties: DesignProperty[];
  values: DesignPropertyValues;
}) {
  const color = properties.find(property => property.id === 'module-stroke-selected-color');
  const weight = properties.find(property => property.id === 'module-stroke-weight');
  const style = properties.find(property => property.id === 'module-stroke-style');
  const side = properties.find(property => property.id === 'module-stroke-side');
  const position = properties.find(property => property.id === 'module-stroke-position');
  const join = properties.find(property => property.id === 'module-stroke-join');
  const cap = properties.find(property => property.id === 'module-stroke-cap');
  const dashGap = properties.find(property => property.id === 'module-stroke-dash-gap');
  const colorValue = color ? (values[color.id] ?? color.defaultValue) : null;
  const weightValue = weight ? (values[weight.id] ?? weight.defaultValue) : null;
  const styleValue = style ? (values[style.id] ?? style.defaultValue) : null;
  const sideValue = side ? (values[side.id] ?? side.defaultValue) : null;
  const positionValue = position ? (values[position.id] ?? position.defaultValue) : null;
  const joinValue = join ? (values[join.id] ?? join.defaultValue) : null;
  const capValue = cap ? (values[cap.id] ?? cap.defaultValue) : null;
  const dashGapValue = dashGap ? (values[dashGap.id] ?? dashGap.defaultValue) : null;

  if (
    color &&
    weight &&
    style &&
    side &&
    position &&
    join &&
    cap &&
    dashGap &&
    colorValue?.type === 'color' &&
    weightValue?.type === 'number' &&
    styleValue?.type === 'select' &&
    sideValue?.type === 'select' &&
    positionValue?.type === 'select' &&
    joinValue?.type === 'select' &&
    capValue?.type === 'select' &&
    dashGapValue?.type === 'pair'
  ) {
    const remaining = properties.filter(property => !modulePriorityStrokeIds.has(property.id));
    return (
      <>
        <SettingsStrokeStack
          cap={capValue.value}
          capOptions={cap.control.kind === 'segmented' ? cap.control.options : []}
          color={colorValue.value}
          dashGap={dashGapValue as PairValue}
          join={joinValue.value}
          joinOptions={join.control.kind === 'segmented' ? join.control.options : []}
          position={positionValue.value}
          positionOptions={position.control.kind === 'segmented' ? position.control.options : []}
          side={sideValue.value}
          sideOptions={side.control.kind === 'segmented' ? side.control.options : []}
          style={styleValue.value}
          styleOptions={style.control.kind === 'segmented' ? style.control.options : []}
          swatches={
            color.control.kind === 'color'
              ? (color.control.swatches ?? [colorValue.value])
              : [colorValue.value]
          }
          weight={weightValue.value}
          onCapChange={next => onPropertyChange(cap, { ...capValue, value: next })}
          onColorChange={next => onPropertyChange(color, { ...colorValue, value: next })}
          onDashGapChange={next => onPropertyChange(dashGap, { type: 'pair', ...next })}
          onJoinChange={next => onPropertyChange(join, { ...joinValue, value: next })}
          onPositionChange={next => onPropertyChange(position, { ...positionValue, value: next })}
          onSideChange={next => onPropertyChange(side, { ...sideValue, value: next })}
          onStyleChange={next => onPropertyChange(style, { ...styleValue, value: next })}
          onWeightChange={next => onPropertyChange(weight, { ...weightValue, value: next })}
        />
        {remaining.map(property => (
          <DesignPropertyField
            key={property.id}
            property={property}
            value={values[property.id] ?? property.defaultValue}
            onChange={nextValue => onPropertyChange(property, nextValue)}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {properties.map(property => (
        <DesignPropertyField
          key={property.id}
          property={property}
          value={values[property.id] ?? property.defaultValue}
          onChange={nextValue => onPropertyChange(property, nextValue)}
        />
      ))}
    </>
  );
}

function DesignTypographyFields({
  onPropertyChange,
  properties,
  values,
}: {
  onPropertyChange(property: DesignProperty, nextValue: DesignPropertyValue): void;
  properties: DesignProperty[];
  values: DesignPropertyValues;
}) {
  const headerSize = properties.find(property => property.id === 'module-typography-header-size');
  const fontFamily = properties.find(property => property.id === 'module-typography-font-family');
  const bodySize = properties.find(property => property.id === 'module-typography-body-size');
  const verticalAlign = properties.find(
    property => property.id === 'module-typography-vertical-align',
  );
  const lineHeight = properties.find(property => property.id === 'module-typography-line-height');
  const paragraphSpacing = properties.find(
    property => property.id === 'module-typography-paragraph-spacing',
  );
  const letterSpacing = properties.find(
    property => property.id === 'module-typography-letter-spacing',
  );
  const weight = properties.find(property => property.id === 'module-typography-body-weight');
  const textAlign = properties.find(property => property.id === 'module-typography-text-align');
  const textCase = properties.find(property => property.id === 'module-typography-text-case');
  const decoration = properties.find(property => property.id === 'module-typography-decoration');
  const truncation = properties.find(property => property.id === 'module-typography-truncation');
  const headerSizeValue = headerSize ? (values[headerSize.id] ?? headerSize.defaultValue) : null;
  const fontFamilyValue = fontFamily ? (values[fontFamily.id] ?? fontFamily.defaultValue) : null;
  const bodySizeValue = bodySize ? (values[bodySize.id] ?? bodySize.defaultValue) : null;
  const verticalAlignValue = verticalAlign
    ? (values[verticalAlign.id] ?? verticalAlign.defaultValue)
    : null;
  const lineHeightValue = lineHeight ? (values[lineHeight.id] ?? lineHeight.defaultValue) : null;
  const paragraphSpacingValue = paragraphSpacing
    ? (values[paragraphSpacing.id] ?? paragraphSpacing.defaultValue)
    : null;
  const letterSpacingValue = letterSpacing
    ? (values[letterSpacing.id] ?? letterSpacing.defaultValue)
    : null;
  const weightValue = weight ? (values[weight.id] ?? weight.defaultValue) : null;
  const textAlignValue = textAlign ? (values[textAlign.id] ?? textAlign.defaultValue) : null;
  const textCaseValue = textCase ? (values[textCase.id] ?? textCase.defaultValue) : null;
  const decorationValue = decoration ? (values[decoration.id] ?? decoration.defaultValue) : null;
  const truncationValue = truncation ? (values[truncation.id] ?? truncation.defaultValue) : null;

  if (
    headerSize &&
    fontFamily &&
    bodySize &&
    verticalAlign &&
    lineHeight &&
    paragraphSpacing &&
    letterSpacing &&
    weight &&
    textAlign &&
    textCase &&
    decoration &&
    truncation &&
    headerSizeValue?.type === 'number' &&
    fontFamilyValue?.type === 'select' &&
    bodySizeValue?.type === 'number' &&
    verticalAlignValue?.type === 'select' &&
    lineHeightValue?.type === 'number' &&
    paragraphSpacingValue?.type === 'number' &&
    letterSpacingValue?.type === 'number' &&
    weightValue?.type === 'select' &&
    textAlignValue?.type === 'select' &&
    textCaseValue?.type === 'select' &&
    decorationValue?.type === 'select' &&
    truncationValue?.type === 'select'
  ) {
    const remaining = properties.filter(property => !modulePriorityTypographyIds.has(property.id));
    return (
      <>
        <SettingsTypographyStack
          bodySize={bodySizeValue.value}
          decoration={decorationValue.value}
          decorationOptions={
            decoration.control.kind === 'segmented' ? decoration.control.options : []
          }
          fontFamily={fontFamilyValue.value}
          fontFamilyOptions={fontFamily.control.kind === 'select' ? fontFamily.control.options : []}
          headerSize={headerSizeValue.value}
          letterSpacing={letterSpacingValue.value}
          lineHeight={lineHeightValue.value}
          paragraphSpacing={paragraphSpacingValue.value}
          textAlign={textAlignValue.value}
          textAlignOptions={textAlign.control.kind === 'segmented' ? textAlign.control.options : []}
          textCase={textCaseValue.value}
          textCaseOptions={textCase.control.kind === 'segmented' ? textCase.control.options : []}
          truncation={truncationValue.value}
          truncationOptions={truncation.control.kind === 'select' ? truncation.control.options : []}
          verticalAlign={verticalAlignValue.value}
          verticalAlignOptions={
            verticalAlign.control.kind === 'segmented' ? verticalAlign.control.options : []
          }
          weight={weightValue.value}
          weightOptions={weight.control.kind === 'select' ? weight.control.options : []}
          onBodySizeChange={next => onPropertyChange(bodySize, { ...bodySizeValue, value: next })}
          onDecorationChange={next =>
            onPropertyChange(decoration, { ...decorationValue, value: next })
          }
          onFontFamilyChange={next =>
            onPropertyChange(fontFamily, { ...fontFamilyValue, value: next })
          }
          onHeaderSizeChange={next =>
            onPropertyChange(headerSize, { ...headerSizeValue, value: next })
          }
          onLetterSpacingChange={next =>
            onPropertyChange(letterSpacing, { ...letterSpacingValue, value: next })
          }
          onLineHeightChange={next =>
            onPropertyChange(lineHeight, { ...lineHeightValue, value: next })
          }
          onParagraphSpacingChange={next =>
            onPropertyChange(paragraphSpacing, { ...paragraphSpacingValue, value: next })
          }
          onTextAlignChange={next =>
            onPropertyChange(textAlign, { ...textAlignValue, value: next })
          }
          onTextCaseChange={next => onPropertyChange(textCase, { ...textCaseValue, value: next })}
          onTruncationChange={next =>
            onPropertyChange(truncation, { ...truncationValue, value: next })
          }
          onVerticalAlignChange={next =>
            onPropertyChange(verticalAlign, { ...verticalAlignValue, value: next })
          }
          onWeightChange={next => onPropertyChange(weight, { ...weightValue, value: next })}
        />
        {remaining.map(property => (
          <DesignPropertyField
            key={property.id}
            property={property}
            value={values[property.id] ?? property.defaultValue}
            onChange={nextValue => onPropertyChange(property, nextValue)}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {properties.map(property => (
        <DesignPropertyField
          key={property.id}
          property={property}
          value={values[property.id] ?? property.defaultValue}
          onChange={nextValue => onPropertyChange(property, nextValue)}
        />
      ))}
    </>
  );
}

function DesignAutoLayoutFields({
  onPropertyChange,
  properties,
  values,
}: {
  onPropertyChange(property: DesignProperty, nextValue: DesignPropertyValue): void;
  properties: DesignProperty[];
  values: DesignPropertyValues;
}) {
  const rowHeight = properties.find(property => property.id === 'module-auto-layout-row-height');
  const padding = properties.find(property => property.id === 'module-auto-layout-cell-padding');
  const alignment = properties.find(property => property.id === 'module-auto-layout-alignment');
  const rowHeightValue = rowHeight ? (values[rowHeight.id] ?? rowHeight.defaultValue) : null;
  const paddingValue = padding ? (values[padding.id] ?? padding.defaultValue) : null;
  const alignmentValue = alignment ? (values[alignment.id] ?? alignment.defaultValue) : null;

  if (
    rowHeight &&
    padding &&
    alignment &&
    rowHeightValue?.type === 'number' &&
    paddingValue?.type === 'quad' &&
    alignmentValue?.type === 'select'
  ) {
    const remaining = properties.filter(property => !modulePriorityAutoLayoutIds.has(property.id));
    return (
      <>
        <SettingsAutoLayoutStack
          alignment={alignmentValue.value}
          padding={paddingValue as QuadValue}
          rowHeight={rowHeightValue.value}
          onAlignmentChange={next =>
            onPropertyChange(alignment, { ...alignmentValue, value: next })
          }
          onPaddingChange={next => onPropertyChange(padding, { type: 'quad', ...next })}
          onRowHeightChange={next =>
            onPropertyChange(rowHeight, { ...rowHeightValue, value: next })
          }
        />
        {remaining.map(property => (
          <DesignPropertyField
            key={property.id}
            property={property}
            value={values[property.id] ?? property.defaultValue}
            onChange={nextValue => onPropertyChange(property, nextValue)}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {properties.map(property => (
        <DesignPropertyField
          key={property.id}
          property={property}
          value={values[property.id] ?? property.defaultValue}
          onChange={nextValue => onPropertyChange(property, nextValue)}
        />
      ))}
    </>
  );
}

function DesignPositionSizeFields({
  onPropertyChange,
  properties,
  values,
}: {
  onPropertyChange(property: DesignProperty, nextValue: DesignPropertyValue): void;
  properties: DesignProperty[];
  values: DesignPropertyValues;
}) {
  const minWidth = properties.find(property => property.id === 'module-position-min-width');
  const maxHeight = properties.find(property => property.id === 'module-position-max-height');
  const size = properties.find(property => property.id === 'module-position-size');
  const offset = properties.find(property => property.id === 'module-position-offset');
  const lockRatio = properties.find(property => property.id === 'module-position-lock-ratio');
  const rotation = properties.find(property => property.id === 'module-position-rotation');
  const layerOrder = properties.find(property => property.id === 'module-position-layer-order');
  const minWidthValue = minWidth ? (values[minWidth.id] ?? minWidth.defaultValue) : null;
  const maxHeightValue = maxHeight ? (values[maxHeight.id] ?? maxHeight.defaultValue) : null;
  const sizeValue = size ? (values[size.id] ?? size.defaultValue) : null;
  const offsetValue = offset ? (values[offset.id] ?? offset.defaultValue) : null;
  const lockRatioValue = lockRatio ? (values[lockRatio.id] ?? lockRatio.defaultValue) : null;
  const rotationValue = rotation ? (values[rotation.id] ?? rotation.defaultValue) : null;
  const layerOrderValue = layerOrder ? (values[layerOrder.id] ?? layerOrder.defaultValue) : null;

  if (
    minWidth &&
    maxHeight &&
    size &&
    offset &&
    lockRatio &&
    rotation &&
    layerOrder &&
    minWidthValue?.type === 'number' &&
    maxHeightValue?.type === 'number' &&
    sizeValue?.type === 'pair' &&
    offsetValue?.type === 'pair' &&
    lockRatioValue?.type === 'boolean' &&
    rotationValue?.type === 'number' &&
    layerOrderValue?.type === 'select'
  ) {
    const remaining = properties.filter(
      property => !modulePriorityPositionSizeIds.has(property.id),
    );
    return (
      <>
        <SettingsPositionSizeStack
          layerOrder={layerOrderValue.value}
          layerOrderOptions={
            layerOrder.control.kind === 'segmented' ? layerOrder.control.options : []
          }
          lockRatio={lockRatioValue.value}
          maxHeight={maxHeightValue.value}
          minWidth={minWidthValue.value}
          offset={offsetValue as PairValue}
          rotation={rotationValue.value}
          size={sizeValue as PairValue}
          onLayerOrderChange={next =>
            onPropertyChange(layerOrder, { ...layerOrderValue, value: next })
          }
          onLockRatioChange={next =>
            onPropertyChange(lockRatio, { ...lockRatioValue, value: next })
          }
          onMaxHeightChange={next =>
            onPropertyChange(maxHeight, { ...maxHeightValue, value: next })
          }
          onMinWidthChange={next => onPropertyChange(minWidth, { ...minWidthValue, value: next })}
          onOffsetChange={next => onPropertyChange(offset, { type: 'pair', ...next })}
          onRotationChange={next => onPropertyChange(rotation, { ...rotationValue, value: next })}
          onSizeChange={next => onPropertyChange(size, { type: 'pair', ...next })}
        />
        {remaining.map(property => (
          <DesignPropertyField
            key={property.id}
            property={property}
            value={values[property.id] ?? property.defaultValue}
            onChange={nextValue => onPropertyChange(property, nextValue)}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {properties.map(property => (
        <DesignPropertyField
          key={property.id}
          property={property}
          value={values[property.id] ?? property.defaultValue}
          onChange={nextValue => onPropertyChange(property, nextValue)}
        />
      ))}
    </>
  );
}

function DesignFillFields({
  onPropertyChange,
  properties,
  values,
}: {
  onPropertyChange(property: DesignProperty, nextValue: DesignPropertyValue): void;
  properties: DesignProperty[];
  values: DesignPropertyValues;
}) {
  const fill = properties.find(property => property.id === 'module-fill-selected-row');
  const opacity = properties.find(property => property.id === 'module-fill-opacity');
  const visible = properties.find(property => property.id === 'module-fill-visible');
  const fillValue = fill ? (values[fill.id] ?? fill.defaultValue) : null;
  const opacityValue = opacity ? (values[opacity.id] ?? opacity.defaultValue) : null;
  const visibleValue = visible ? (values[visible.id] ?? visible.defaultValue) : null;

  if (
    fill &&
    opacity &&
    visible &&
    fillValue?.type === 'gradient' &&
    opacityValue?.type === 'number' &&
    visibleValue?.type === 'boolean'
  ) {
    const remaining = properties.filter(property => !modulePriorityFillIds.has(property.id));
    return (
      <>
        <SettingsFillStack
          label="Fill layer"
          opacity={opacityValue.value}
          value={fillValue as GradientValue}
          visible={visibleValue.value}
          onGradientChange={next => onPropertyChange(fill, { type: 'gradient', ...next })}
          onOpacityChange={next => onPropertyChange(opacity, { ...opacityValue, value: next })}
          onVisibleChange={next => onPropertyChange(visible, { ...visibleValue, value: next })}
        />
        {remaining.map(property => (
          <DesignPropertyField
            key={property.id}
            property={property}
            value={values[property.id] ?? property.defaultValue}
            onChange={nextValue => onPropertyChange(property, nextValue)}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {properties.map(property => (
        <DesignPropertyField
          key={property.id}
          property={property}
          value={values[property.id] ?? property.defaultValue}
          onChange={nextValue => onPropertyChange(property, nextValue)}
        />
      ))}
    </>
  );
}

function DesignEffectsFields({
  onPropertyChange,
  properties,
  values,
}: {
  onPropertyChange(property: DesignProperty, nextValue: DesignPropertyValue): void;
  properties: DesignProperty[];
  values: DesignPropertyValues;
}) {
  const shadow = properties.find(property => property.id === 'module-effects-shadow');
  const opacity = properties.find(property => property.id === 'module-effects-opacity');
  const blendMode = properties.find(property => property.id === 'module-effects-blend-mode');
  const backgroundBlur = properties.find(
    property => property.id === 'module-effects-backdrop-blur',
  );
  const shadowValue = shadow ? (values[shadow.id] ?? shadow.defaultValue) : null;
  const opacityValue = opacity ? (values[opacity.id] ?? opacity.defaultValue) : null;
  const blendModeValue = blendMode ? (values[blendMode.id] ?? blendMode.defaultValue) : null;
  const backgroundBlurValue = backgroundBlur
    ? (values[backgroundBlur.id] ?? backgroundBlur.defaultValue)
    : null;

  if (
    shadow &&
    opacity &&
    blendMode &&
    backgroundBlur &&
    shadowValue?.type === 'shadow' &&
    opacityValue?.type === 'number' &&
    blendModeValue?.type === 'select' &&
    backgroundBlurValue?.type === 'number'
  ) {
    const remaining = properties.filter(property => !modulePriorityEffectIds.has(property.id));
    return (
      <>
        <SettingsEffectStack
          backgroundBlur={backgroundBlurValue.value}
          blendMode={blendModeValue.value}
          blendModeOptions={blendMode.control.kind === 'select' ? blendMode.control.options : []}
          label="Layer effects"
          opacity={opacityValue.value}
          shadow={shadowValue as ShadowValue}
          onBackgroundBlurChange={next =>
            onPropertyChange(backgroundBlur, { ...backgroundBlurValue, value: next })
          }
          onBlendModeChange={next =>
            onPropertyChange(blendMode, { ...blendModeValue, value: next })
          }
          onOpacityChange={next => onPropertyChange(opacity, { ...opacityValue, value: next })}
          onShadowChange={next => onPropertyChange(shadow, { type: 'shadow', ...next })}
        />
        {remaining.map(property => (
          <DesignPropertyField
            key={property.id}
            property={property}
            value={values[property.id] ?? property.defaultValue}
            onChange={nextValue => onPropertyChange(property, nextValue)}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {properties.map(property => (
        <DesignPropertyField
          key={property.id}
          property={property}
          value={values[property.id] ?? property.defaultValue}
          onChange={nextValue => onPropertyChange(property, nextValue)}
        />
      ))}
    </>
  );
}

function SelectionActionBar({
  actions,
  selectedTarget,
}: {
  actions: SelectionAction[];
  selectedTarget: EditableElementTarget;
}) {
  return (
    <div className="selection-action-bar" aria-label="선택 작업">
      {actions.map(action => (
        <button
          key={action.id}
          aria-label={`${action.label}: ${action.description}`}
          disabled={!action.enabled}
          onClick={() => {
            if (!action.enabled) return;
            dispatchControlPreview(buildSelectionActionPreviewRequest(selectedTarget, action.id));
          }}
          title={action.description}
          type="button"
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

function SelectionNavigationBar({
  navigation,
  onNavigateTarget,
}: {
  navigation: SelectionNavigationState;
  onNavigateTarget(targetId: string): void;
}) {
  return (
    <nav className="selection-navigation" aria-label="선택 탐색">
      <NavigationButton
        label="상위"
        target={navigation.parent}
        onNavigateTarget={onNavigateTarget}
      />
      <NavigationButton
        label="이전"
        target={navigation.previousSibling}
        onNavigateTarget={onNavigateTarget}
      />
      <NavigationButton
        label="다음"
        target={navigation.nextSibling}
        onNavigateTarget={onNavigateTarget}
      />
      <NavigationButton
        label="하위"
        target={navigation.firstChild}
        onNavigateTarget={onNavigateTarget}
      />
    </nav>
  );
}

function NavigationButton({
  label,
  onNavigateTarget,
  target,
}: {
  label: string;
  onNavigateTarget(targetId: string): void;
  target?: SelectionNavigationTarget;
}) {
  return (
    <button
      aria-label={target ? `${label} ${target.label} 선택` : `${label} 선택 불가`}
      className="selection-navigation-button"
      disabled={!target}
      onClick={() => {
        if (target) onNavigateTarget(target.id);
      }}
      type="button"
    >
      <span>{label}</span>
    </button>
  );
}

function DesignPropertyField({
  onChange,
  property,
  value,
}: {
  onChange(next: DesignPropertyValue): void;
  property: DesignProperty;
  value: DesignPropertyValue;
}) {
  const disabled = property.availability === 'blocked';
  const label = property.label;

  if (disabled) return null;

  if (property.control.kind === 'number' && value.type === 'number') {
    return (
      <SettingsNumber
        label={label}
        min={property.control.min}
        max={property.control.max}
        step={property.control.step}
        unit={value.unit}
        value={value.value}
        onChange={next => onChange(updateDesignProperty(value, next))}
      />
    );
  }

  if (property.control.kind === 'toggle' && value.type === 'boolean') {
    return (
      <SettingsToggle
        label={label}
        value={value.value}
        onChange={next => onChange(updateDesignProperty(value, next))}
      />
    );
  }

  if (property.control.kind === 'token-picker' && value.type === 'select') {
    return (
      <SettingsTokenPicker
        label={label}
        options={property.control.options}
        tokenType={property.control.tokenType}
        value={value.value}
        onChange={next => onChange(updateDesignProperty(value, next))}
      />
    );
  }

  if (property.control.kind === 'variant-property' && value.type === 'select') {
    return (
      <SettingsVariantProperty
        label={label}
        options={property.control.options}
        value={value.value}
        onChange={next => onChange(updateDesignProperty(value, next))}
      />
    );
  }

  if (property.control.kind === 'select' && value.type === 'select') {
    return (
      <SettingsSelect
        label={label}
        options={property.control.options}
        value={value.value}
        onChange={next => onChange(updateDesignProperty(value, next))}
      />
    );
  }

  if (property.control.kind === 'segmented' && value.type === 'select') {
    return (
      <SettingsSegmented
        label={label}
        columns={property.control.columns}
        options={property.control.options}
        value={value.value}
        onChange={next => onChange(updateDesignProperty(value, next))}
      />
    );
  }

  if (property.control.kind === 'color' && value.type === 'color') {
    return (
      <SettingsColor
        label={label}
        options={property.control.swatches ?? [value.value]}
        value={value.value}
        onChange={next => onChange(updateDesignProperty(value, next))}
      />
    );
  }

  if (property.control.kind === 'pair' && value.type === 'pair') {
    return (
      <SettingsPair
        label={label}
        min={property.control.min}
        max={property.control.max}
        step={property.control.step}
        value={value as PairValue}
        onChange={next => onChange({ type: 'pair', ...next })}
      />
    );
  }

  if (property.control.kind === 'quad' && value.type === 'quad') {
    if (property.section === 'radius') {
      return (
        <SettingsRadius
          label={label}
          min={property.control.min}
          max={property.control.max}
          step={property.control.step}
          value={value as QuadValue}
          onChange={next => onChange({ type: 'quad', ...next })}
        />
      );
    }

    return (
      <SettingsQuad
        label={label}
        min={property.control.min}
        max={property.control.max}
        step={property.control.step}
        value={value as QuadValue}
        onChange={next => onChange({ type: 'quad', ...next })}
      />
    );
  }

  if (property.control.kind === 'alignment-matrix' && value.type === 'select') {
    return (
      <SettingsAlignmentMatrix
        label={label}
        value={value.value}
        onChange={next => onChange(updateDesignProperty(value, next))}
      />
    );
  }

  if (property.control.kind === 'shadow' && value.type === 'shadow') {
    return (
      <SettingsShadow
        label={label}
        value={value as ShadowValue}
        onChange={next => onChange({ type: 'shadow', ...next })}
      />
    );
  }

  if (property.control.kind === 'gradient' && value.type === 'gradient') {
    return (
      <SettingsGradient
        label={label}
        value={value as GradientValue}
        onChange={next => onChange({ type: 'gradient', ...next })}
      />
    );
  }

  return (
    <div className="settings-fallback-row">
      <span>{label}</span>
      <strong>{propertyValueDisplay(value)}</strong>
    </div>
  );
}

function updateDesignProperty(value: DesignPropertyValue, next: string | number | boolean) {
  return updateDesignPropertyValue(value, next);
}

function dispatchControlPreview(request: ControlPreviewRequest) {
  window.dispatchEvent(
    new CustomEvent<ControlPreviewRequest>(CONTROL_PREVIEW_EVENT, {
      detail: request,
    }),
  );
}
