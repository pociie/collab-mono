import { createElement } from 'react';
import type { DocumentViewerPlugin } from '@collab/app-board';
import { HeadingBlock } from './renderers/HeadingBlock.js';
import { ParagraphBlock } from './renderers/ParagraphBlock.js';
import { CalloutBlock } from './renderers/CalloutBlock.js';
import { TodoBlock } from './renderers/TodoBlock.js';
import { CodeBlock } from './renderers/CodeBlock.js';
import { MetaBlock } from './renderers/MetaBlock.js';
import { MissionBlock } from './renderers/MissionBlock.js';
import { candidateMarkerTransform } from './transforms/candidate-marker.js';
import { wrapWithDocumentShell } from './shell/DocumentShell.js';

export const documentViewerPlugin: DocumentViewerPlugin = {
  id: 'document-viewer',

  transformOverview: candidateMarkerTransform,

  blockRenderers: {
    h1: block => createElement(HeadingBlock, { block }),
    h2: block => createElement(HeadingBlock, { block }),
    paragraph: block => createElement(ParagraphBlock, { block }),
    bullet: block => createElement(ParagraphBlock, { block }),
    callout: block => createElement(CalloutBlock, { block }),
    todo: block => createElement(TodoBlock, { block }),
    code: block => createElement(CodeBlock, { block }),
    meta: block => createElement(MetaBlock, { block }),
    mission: block => createElement(MissionBlock, { block }),
  },

  wrapViewer: wrapWithDocumentShell,
};
