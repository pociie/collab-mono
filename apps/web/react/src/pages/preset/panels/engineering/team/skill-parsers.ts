import type { AgentSkill, AgentSkillMeta, SkillFileFormat } from '../types';

function formatFromFileName(fileName: string): SkillFileFormat {
  if (/\.ya?ml$/i.test(fileName)) return 'yaml';
  if (/\.ts$/i.test(fileName)) return 'ts';
  return 'json';
}

function slugFromFileName(fileName: string): string {
  return fileName.replace(/\.(skill\.)?(json|yaml|yml|ts)$/i, '');
}

// Minimal flat "key: value" frontmatter reader — covers SKILL.md-style metadata
// (name / description / allowed-tools) without pulling in a full YAML parser.
function parseFlatFrontmatter(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const match = /^\s*([\w-]+)\s*:\s*(.+?)\s*$/.exec(line);
    if (!match) continue;
    fields[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
  return fields;
}

function splitToolList(value: string): string[] {
  return value
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

function parseJsonSkill(text: string): AgentSkillMeta {
  const data = JSON.parse(text) as Record<string, unknown>;
  const name = typeof data.name === 'string' ? data.name : '';
  const description = typeof data.description === 'string' ? data.description : '';
  const allowedTools = Array.isArray(data.allowedTools)
    ? data.allowedTools.filter((v): v is string => typeof v === 'string')
    : undefined;
  if (!name) throw new Error('name 필드가 없습니다');
  return { name, description, allowedTools };
}

function parseYamlSkill(text: string): AgentSkillMeta {
  const fields = parseFlatFrontmatter(text);
  if (!fields.name) throw new Error('name 필드가 없습니다');
  const toolsField = fields['allowed-tools'] ?? fields.allowedTools;
  return {
    name: fields.name,
    description: fields.description ?? '',
    allowedTools: toolsField ? splitToolList(toolsField) : undefined,
  };
}

function parseTsSkill(text: string): AgentSkillMeta {
  const block = /\/\*\*\s*@skill([\s\S]*?)\*\//.exec(text);
  if (!block) throw new Error('@skill 메타데이터 주석을 찾을 수 없습니다');
  const fields = parseFlatFrontmatter(block[1].replace(/^\s*\*/gm, ''));
  if (!fields.name) throw new Error('name 필드가 없습니다');
  const toolsField = fields['allowed-tools'] ?? fields.allowedTools;
  return {
    name: fields.name,
    description: fields.description ?? '',
    allowedTools: toolsField ? splitToolList(toolsField) : undefined,
  };
}

export function parseSkillFile(fileName: string, raw: string): AgentSkill {
  const format = formatFromFileName(fileName);
  const id = slugFromFileName(fileName) || 'skill';
  try {
    const parsed =
      format === 'json'
        ? parseJsonSkill(raw)
        : format === 'yaml'
          ? parseYamlSkill(raw)
          : parseTsSkill(raw);
    return { id, fileName, format, version: '1.0.0', enabled: true, raw, parsed };
  } catch (e) {
    return {
      id,
      fileName,
      format,
      version: '1.0.0',
      enabled: true,
      raw,
      error: e instanceof Error ? e.message : '메타데이터를 해석할 수 없습니다',
    };
  }
}
