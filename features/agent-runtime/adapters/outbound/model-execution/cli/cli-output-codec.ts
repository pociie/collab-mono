export function parseJsonFromCliOutput<T>(text: string): T {
  const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) ?? text.match(/(\{[\s\S]*\})/);
  if (!jsonMatch?.[1]) throw new Error('CLI 응답에서 JSON을 추출하지 못했습니다.');
  return JSON.parse(jsonMatch[1]) as T;
}

export function textChunks(text: string): string[] {
  return text.match(/[\s\S]{1,180}/g) ?? (text ? [text] : []);
}

export function stderrTraceChunks(text: string): string[] {
  return stripTerminalControls(text)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .filter(line => !/warning: no stdin data received/i.test(line))
    .filter(line => !/^pulling manifest\b/i.test(line))
    .filter(line => !/^pulling\b/i.test(line))
    .filter(line => !/^[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏. ]+$/.test(line))
    .slice(-20);
}

export function isOllamaCliError(text: string): boolean {
  return /\b(error|failed|failure|not found|unknown flag|invalid|unauthorized|forbidden|timeout|timed out)\b/i.test(text);
}

export function isTerminalNoise(text: string): boolean {
  return stripTerminalControls(text).trim().length === 0;
}

export function stripTerminalControls(text: string): string {
  return text
    .replace(/\u001b\][^\u0007]*(?:\u0007|\u001b\\)/g, '')
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\u001b[@-Z\\-_]/g, '')
    .replace(/\r/g, '\n')
    .replace(/\u0008+/g, '')
    .replace(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\s*/g, '')
    .replace(/\n{3,}/g, '\n\n');
}

export function splitOllamaThinking(text: string): {
  visible: string;
  thinking: string;
  thinkingStarted: boolean;
  thinkingDone: boolean;
} {
  const clean = stripTerminalControls(text);
  const thinkingTag = splitTaggedOllamaThinking(clean);
  if (thinkingTag.thinkingStarted) return thinkingTag;

  const startMatch = /Thinking\.\.\./i.exec(clean);
  if (!startMatch?.index && startMatch?.index !== 0) {
    return { visible: clean, thinking: '', thinkingStarted: false, thinkingDone: false };
  }
  const start = startMatch.index;
  const thinkingStart = start + startMatch[0].length;
  const endMatch = /\.\.\.done thinking\./i.exec(clean.slice(thinkingStart));
  if (!endMatch) {
    return {
      visible: clean.slice(0, start),
      thinking: clean.slice(thinkingStart),
      thinkingStarted: true,
      thinkingDone: false,
    };
  }
  const end = thinkingStart + endMatch.index;
  return {
    visible: `${clean.slice(0, start)}${clean.slice(end + endMatch[0].length)}`,
    thinking: clean.slice(thinkingStart, end),
    thinkingStarted: true,
    thinkingDone: true,
  };
}

function splitTaggedOllamaThinking(text: string): {
  visible: string;
  thinking: string;
  thinkingStarted: boolean;
  thinkingDone: boolean;
} {
  const openMatch = /<think>/i.exec(text);
  if (!openMatch?.index && openMatch?.index !== 0) {
    return { visible: text, thinking: '', thinkingStarted: false, thinkingDone: false };
  }

  const start = openMatch.index;
  const thinkingStart = start + openMatch[0].length;
  const closeMatch = /<\/think>/i.exec(text.slice(thinkingStart));
  if (!closeMatch) {
    return {
      visible: text.slice(0, start),
      thinking: text.slice(thinkingStart),
      thinkingStarted: true,
      thinkingDone: false,
    };
  }

  const end = thinkingStart + closeMatch.index;
  return {
    visible: `${text.slice(0, start)}${text.slice(end + closeMatch[0].length)}`,
    thinking: text.slice(thinkingStart, end),
    thinkingStarted: true,
    thinkingDone: true,
  };
}

export function summarizeUnknown(value: unknown): string {
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim().slice(0, 240);
  try {
    return JSON.stringify(value).replace(/\s+/g, ' ').slice(0, 240);
  } catch {
    return String(value).slice(0, 240);
  }
}
