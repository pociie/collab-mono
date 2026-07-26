export function SettingsTypographyStack({
  bodySize,
  decoration,
  decorationOptions,
  fontFamily,
  fontFamilyOptions,
  headerSize,
  letterSpacing,
  lineHeight,
  onBodySizeChange,
  onDecorationChange,
  onFontFamilyChange,
  onHeaderSizeChange,
  onLetterSpacingChange,
  onLineHeightChange,
  onParagraphSpacingChange,
  onTextAlignChange,
  onTextCaseChange,
  onTruncationChange,
  onVerticalAlignChange,
  onWeightChange,
  paragraphSpacing,
  textAlign,
  textAlignOptions,
  textCase,
  textCaseOptions,
  truncation,
  truncationOptions,
  verticalAlign,
  verticalAlignOptions,
  weight,
  weightOptions,
}: {
  bodySize: number;
  decoration: string;
  decorationOptions: Array<{ label: string; value: string }>;
  fontFamily: string;
  fontFamilyOptions: Array<{ label: string; value: string }>;
  headerSize: number;
  letterSpacing: number;
  lineHeight: number;
  onBodySizeChange(next: number): void;
  onDecorationChange(next: string): void;
  onFontFamilyChange(next: string): void;
  onHeaderSizeChange(next: number): void;
  onLetterSpacingChange(next: number): void;
  onLineHeightChange(next: number): void;
  onParagraphSpacingChange(next: number): void;
  onTextAlignChange(next: string): void;
  onTextCaseChange(next: string): void;
  onTruncationChange(next: string): void;
  onVerticalAlignChange(next: string): void;
  onWeightChange(next: string): void;
  paragraphSpacing: number;
  textAlign: string;
  textAlignOptions: Array<{ label: string; value: string }>;
  textCase: string;
  textCaseOptions: Array<{ label: string; value: string }>;
  truncation: string;
  truncationOptions: Array<{ label: string; value: string }>;
  verticalAlign: string;
  verticalAlignOptions: Array<{ label: string; value: string }>;
  weight: string;
  weightOptions: Array<{ label: string; value: string }>;
}) {
  return (
    <div className="settings-typography-stack" aria-label="Typography">
      <header>
        <span>Typography</span>
        <strong>
          {bodySize}px · {weightLabel(weightOptions, weight)}
        </strong>
      </header>
      <div className="settings-typography-selects">
        <label>
          <span>Font family</span>
          <select
            aria-label="Font family"
            value={fontFamily}
            onChange={event => onFontFamilyChange(event.currentTarget.value)}
          >
            {fontFamilyOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Weight</span>
          <select
            aria-label="Weight"
            value={weight}
            onChange={event => onWeightChange(event.currentTarget.value)}
          >
            {weightOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Truncation</span>
          <select
            aria-label="Truncation"
            value={truncation}
            onChange={event => onTruncationChange(event.currentTarget.value)}
          >
            {truncationOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="settings-typography-metrics">
        <NumberBox label="Header size" value={headerSize} onChange={onHeaderSizeChange} />
        <NumberBox label="Body size" value={bodySize} onChange={onBodySizeChange} />
        <NumberBox
          label="Line height"
          step={0.05}
          value={lineHeight}
          onChange={onLineHeightChange}
        />
        <NumberBox
          label="Paragraph spacing"
          step={0.5}
          value={paragraphSpacing}
          onChange={onParagraphSpacingChange}
        />
        <NumberBox
          label="Letter spacing"
          step={0.05}
          value={letterSpacing}
          onChange={onLetterSpacingChange}
        />
      </div>
      <SegmentedGroup
        label="Vertical align"
        options={verticalAlignOptions}
        value={verticalAlign}
        onChange={onVerticalAlignChange}
      />
      <SegmentedGroup
        label="Text align"
        options={textAlignOptions}
        value={textAlign}
        onChange={onTextAlignChange}
      />
      <SegmentedGroup
        label="Case"
        options={textCaseOptions}
        value={textCase}
        onChange={onTextCaseChange}
      />
      <SegmentedGroup
        label="Decoration"
        options={decorationOptions}
        value={decoration}
        onChange={onDecorationChange}
      />
    </div>
  );
}

function NumberBox({
  label,
  onChange,
  step,
  value,
}: {
  label: string;
  onChange(next: number): void;
  step?: number;
  value: number;
}) {
  return (
    <label>
      <span>{label}</span>
      <input
        type="number"
        aria-label={label}
        step={step}
        value={value}
        onChange={event => onChange(Number(event.currentTarget.value))}
      />
    </label>
  );
}

function SegmentedGroup({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange(next: string): void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <div className="settings-typography-segment" role="radiogroup" aria-label={label}>
      <span>{label}</span>
      <div>
        {options.map(option => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function weightLabel(options: Array<{ label: string; value: string }>, value: string) {
  return options.find(option => option.value === value)?.label ?? value;
}
