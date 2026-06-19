import type { ReportPluginContext } from '../types.js';
import type { ReportShareViewWithDesign } from '../types.js';

export async function grapesjsDataMapper(
  view: ReportShareViewWithDesign,
  _ctx: ReportPluginContext,
): Promise<ReportShareViewWithDesign> {
  if (!view.designOptions?.length) return view;

  const enrichedOptions = view.designOptions.map(option => ({
    ...option,
    projectData: option.projectData ?? htmlToGrapesjsProject(option.html),
  }));

  // design 블록이 view.blocks에 있으면 projectData를 병합
  const blocks = view.blocks.map(block => {
    if (block.type !== 'design') return block;
    const designBlock = block as import('../types.js').DesignBlockView;
    const match = enrichedOptions.find(o => o.id === designBlock.designId);
    if (!match) return block;
    return {
      ...designBlock,
      projectData: match.projectData,
      state:       match.state,
      anchor:      match.anchor,
    };
  });

  return { ...view, blocks, designOptions: enrichedOptions };
}

function htmlToGrapesjsProject(html: string): Record<string, unknown> {
  return { pages: [{ name: 'Page', component: html }] };
}
