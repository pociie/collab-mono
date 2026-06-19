import { createElement } from 'react';
import type { ReportPlugin } from './types.js';
import type { DesignBlockView } from './types.js';
import type { ReportShareViewWithDesign } from './types.js';
import type { ReportPluginContext } from './types.js';
import { grapesjsDataMapper }  from './transforms/grapesjs-data-mapper.js';
import { DesignEditorBlock }   from './renderers/DesignEditorBlock.js';

export const designEditorPlugin: ReportPlugin = {
  id: 'design-editor',

  async transformOverview(view, ctx: ReportPluginContext) {
    return grapesjsDataMapper(view as ReportShareViewWithDesign, ctx);
  },

  blockRenderers: {
    design: block => createElement(DesignEditorBlock, { block: block as DesignBlockView }),
  },

  // wrapViewer 없음: 인터랙션은 블록 레벨 Client Component에서 처리 (AD-23)
};
