import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { withLocalSkillContext } from '../adapters/outbound/model-execution/local-skill-context.js';

describe('local skill prompt context', () => {
  it('keeps local skill inventory descriptor-only and loads only selected excerpts', async () => {
    const previousCodexHome = process.env['CODEX_HOME'];
    const root = await mkdtemp(join(tmpdir(), 'collab-skill-context-'));
    const skillDir = join(root, 'skills', 'context-budget');

    try {
      await mkdir(skillDir, { recursive: true });
      await mkdir(join(skillDir, 'references'), { recursive: true });
      await mkdir(join(skillDir, 'scripts'), { recursive: true });
      await mkdir(join(skillDir, 'assets'), { recursive: true });
      await writeFile(
        join(skillDir, 'SKILL.md'),
        [
          '---',
          'name: context-budget',
          'description: Use when testing descriptor budget behavior.',
          '---',
          '',
          'SENTINEL_SELECTED_SKILL_BODY',
        ].join('\n'),
        'utf8',
      );
      process.env['CODEX_HOME'] = root;

      const result = await withLocalSkillContext(
        {
          messages: [{
            role: 'user',
            content: 'context-budget descriptor budget behavior를 확인해줘.',
          }],
        },
        { tool: 'codex' },
      );

      const prompt = result.messages[0]?.content ?? '';
      expect(prompt).toContain('[Collab Local Skill Inventory - Descriptor Only]');
      expect(prompt).toContain('context-budget [codex]: Use when testing descriptor budget behavior.');
      expect(prompt).toContain('Absolute descriptor paths and package bodies are intentionally omitted');
      expect(prompt).toContain('Runtime discovery never registers skills into agent artifacts automatically');
      expect(prompt).toContain('[Collab Loaded Skill Excerpt: context-budget]');
      expect(prompt).toContain('loadMode: progressive_excerpt');
      expect(prompt).toContain('[Skill Package Budget]');
      expect(prompt).toContain('referencesAvailable: true');
      expect(prompt).toContain('scriptsAvailable: true');
      expect(prompt).toContain('assetsAvailable: true');
      expect(prompt).toContain('scripts require tool policy and approval before execution');
      expect(prompt).toContain('SENTINEL_SELECTED_SKILL_BODY');
      expect(prompt).not.toContain(skillDir);
      expect(prompt).not.toContain(`${skillDir}/SKILL.md`);
    } finally {
      if (previousCodexHome === undefined) {
        delete process.env['CODEX_HOME'];
      } else {
        process.env['CODEX_HOME'] = previousCodexHome;
      }
      await rm(root, { recursive: true, force: true });
    }
  });
});
