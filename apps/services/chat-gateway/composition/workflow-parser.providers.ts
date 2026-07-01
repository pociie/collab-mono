import type { Provider } from '@nestjs/common';
import { WorkflowModificationParserService } from '../adapters/outbound/workflow-modification/workflow-modification-parser.js';
import {
  WORKFLOW_MODIFICATION_PARSER,
} from '../application/ports/outbound/workflow/workflow-modification-parser.js';

export const WORKFLOW_PARSER_PROVIDERS: Provider[] = [
  {
    provide: WORKFLOW_MODIFICATION_PARSER,
    useClass: WorkflowModificationParserService,
  },
];
