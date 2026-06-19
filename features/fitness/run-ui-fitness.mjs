import { checkDocumentFitness } from '../document/fitness/document-fitness.mjs';
import { checkGoalFitness } from '../goal/fitness/goal-fitness.mjs';
import { checkMissionFitness } from '../mission/fitness/mission-fitness.mjs';
import { checkReportFitness } from '../report/fitness/report-fitness.mjs';
import { check, read } from './fitness-helpers.mjs';

const expectedRootAssets = [
  'ui/document/adapters/inbound/react/active-docs/active-docs.css',
  'ui/mission/adapters/inbound/react/active-docs/mission-active-docs.css',
  'ui/mission/adapters/inbound/react/card/mission-card.css',
  'ui/mission/adapters/inbound/react/editor/mission-editor.css',
  'ui/document/adapters/inbound/react/active-docs/markdown-document.jsx',
  'ui/document/adapters/inbound/react/active-docs/active-docs-panel.jsx',
  'ui/mission/adapters/inbound/react/active-docs/mission-anchor-action.jsx',
  'ui/mission/adapters/inbound/react/active-docs/mission-active-docs-panel.jsx',
  'ui/mission/adapters/inbound/react/card/mission-card.jsx',
  'ui/mission/adapters/inbound/react/editor/mission-source.jsx',
  'ui/mission/adapters/inbound/react/editor/mission-sidebar.jsx',
  'ui/mission/adapters/inbound/react/editor/mission-goal-editor.jsx',
  'ui/mission/adapters/inbound/react/editor/mission-editor-modal.jsx',
];

const expectedDemoAssets = expectedRootAssets.map(path => path.replace(/^ui\//, '../'));
const expectedWorkspaceAssets = [
  'ui/goal/adapters/inbound/react/workspace/goal-workspace.css',
  'ui/goal/adapters/inbound/react/adjustment/adjustment-request-list.jsx',
  'ui/goal/adapters/inbound/react/timeline/goal-workflow-timeline.jsx',
  'ui/goal/adapters/inbound/react/workspace/goal-workspace-list.jsx',
  'ui/goal/adapters/inbound/react/workspace/goal-output-card.jsx',
  'ui/goal/adapters/inbound/react/workspace/goal-workspace-detail.jsx',
];
const expectedWorkspaceDemoAssets = expectedWorkspaceAssets.map(path => path.replace(/^ui\//, '../'));

const checkHtmlFitness = () => {
  const failures = [];
  const rootHtml = read('Collab.AI Prototype.html');
  const demoHtml = read('ui/demo/document-mission-demo.html');
  const workspaceDemoHtml = read('ui/demo/goal-agent-workflow-demo.html');

  expectedRootAssets.forEach(asset => {
    check(failures, rootHtml.includes(asset), 'root HTML loads component asset', asset);
  });

  expectedDemoAssets.forEach(asset => {
    check(failures, demoHtml.includes(asset), 'demo HTML loads component asset', asset);
  });
  expectedWorkspaceAssets.forEach(asset => {
    check(failures, rootHtml.includes(asset), 'root HTML loads workspace module asset', asset);
  });
  expectedWorkspaceDemoAssets.forEach(asset => {
    check(failures, workspaceDemoHtml.includes(asset), 'workspace demo HTML loads workspace module asset', asset);
  });

  check(failures, !/(?:document|mission)\/render\//.test(rootHtml + demoHtml + workspaceDemoHtml), 'HTML does not load legacy render paths');
  check(failures, rootHtml.indexOf('active-docs-panel.jsx') < rootHtml.indexOf('mission-active-docs-panel.jsx'), 'document component loads before mission extension', 'Collab.AI Prototype.html');
  check(failures, demoHtml.includes('missions={missions}'), 'demo passes Mission data separately', 'ui/demo/document-mission-demo.html');
  check(failures, demoHtml.includes('candidates={candidates}'), 'demo passes candidate data separately', 'ui/demo/document-mission-demo.html');
  check(failures, workspaceDemoHtml.includes('goals={goals}'), 'workspace demo passes Goal data separately', 'ui/demo/goal-agent-workflow-demo.html');
  check(failures, workspaceDemoHtml.includes('renderWorkflow={workflow =>'), 'workspace demo composes workflow slot', 'ui/demo/goal-agent-workflow-demo.html');
  check(failures, workspaceDemoHtml.includes('renderAdjustments={requests =>'), 'workspace demo composes adjustment slot', 'ui/demo/goal-agent-workflow-demo.html');

  return failures;
};

const suites = [
  ['document', checkDocumentFitness],
  ['mission', checkMissionFitness],
  ['goal', checkGoalFitness],
  ['report', checkReportFitness],
  ['html', checkHtmlFitness],
];

const failures = suites.flatMap(([suite, run]) => (
  run().map(failure => ({ suite, ...failure }))
));

if (failures.length > 0) {
  console.error(`UI fitness failed (${failures.length})`);
  failures.forEach(({ suite, rule, detail }) => {
    console.error(`- [${suite}] ${rule}${detail ? `: ${detail}` : ''}`);
  });
  process.exitCode = 1;
} else {
  console.log(`UI fitness passed (${suites.length} suites)`);
}
