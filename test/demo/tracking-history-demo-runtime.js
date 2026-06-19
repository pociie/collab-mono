(function exposeTrackingHistoryDemoRuntime(root, factory) {
  const runtime = factory();
  if (typeof module === 'object' && module.exports) module.exports = runtime;
  if (root) root.CollabTrackingHistoryDemo = runtime;
}(typeof globalThis === 'object' ? globalThis : this, function createTrackingHistoryDemoRuntime() {
  const array = value => Array.isArray(value) ? value : [];

  const syntaxDefinitions = [
    { id: 'heading', label: 'Heading', status: 'supported', test: source => /^#{1,6}\s+/m.test(source) },
    { id: 'inline', label: 'Bold, italic, inline code', status: 'flattened', test: source => /(?:\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/.test(source) },
    { id: 'link', label: 'Link', status: 'flattened', test: source => /\[[^\]]+\]\([^)]+\)/.test(source) },
    { id: 'unordered_list', label: 'Unordered list', status: 'supported', test: source => /^\s*[-*+]\s+(?!\[[ xX]\])/m.test(source) },
    { id: 'ordered_list', label: 'Ordered list', status: 'supported', test: source => /^\s*\d+\.\s+/m.test(source) },
    { id: 'blockquote', label: 'Blockquote', status: 'supported', test: source => /^>\s+/m.test(source) },
    { id: 'thematic_break', label: 'Thematic break', status: 'supported', test: source => /^(?:---+|\*\*\*+|___+)$/m.test(source) },
    { id: 'fenced_code', label: 'Fenced code block', status: 'supported', test: source => /^```[\w-]*$/m.test(source) },
    { id: 'task_list', label: 'Task list', status: 'flattened', test: source => /^\s*[-*+]\s+\[[ xX]\]\s+/m.test(source) },
    { id: 'table', label: 'GFM table', status: 'browser_only', test: source => /^\|.+\|$/m.test(source) && /^\|\s*:?-+/m.test(source) },
  ];

  const syntaxChecks = markdown => syntaxDefinitions
    .filter(definition => definition.test(markdown))
    .map(({ test, ...definition }) => definition);

  const parseMarkdown = (markdown) => {
    const blocks = [];
    const anchors = {};
    const diagnostics = [];
    const headingPath = [];
    const lines = markdown.split(/\r?\n/);
    let pendingAnchor;
    let fence;

    const addBlock = (type, text, line, extra = {}) => {
      const block = { id: `block-${blocks.length + 1}`, type, text, ...extra };
      if (pendingAnchor) {
        block.anchorId = pendingAnchor;
        anchors[pendingAnchor] = {
          id: pendingAnchor,
          headingPath: [...headingPath],
          excerpt: text,
          range: { startLine: line, endLine: line },
        };
        pendingAnchor = undefined;
      }
      blocks.push(block);
    };

    lines.forEach((line, index) => {
      const lineNumber = index + 1;
      const anchor = /<!--\s*collab:anchor\s+id=["']([^"']+)["']\s*-->/.exec(line);
      const fenceMarker = /^```([\w-]*)\s*$/.exec(line);

      if (fence) {
        if (fenceMarker) {
          addBlock('code', fence.lines.join('\n'), fence.line, { language: fence.language });
          fence = undefined;
        } else {
          fence.lines.push(line);
        }
        return;
      }
      if (fenceMarker) {
        fence = { language: fenceMarker[1] || undefined, line: lineNumber, lines: [] };
        return;
      }
      if (anchor) {
        if (anchors[anchor[1]] || pendingAnchor === anchor[1]) {
          diagnostics.push({ level: 'error', code: 'anchor.duplicate', message: `Anchor "${anchor[1]}"가 중복 선언되었습니다.` });
        }
        pendingAnchor = anchor[1];
        return;
      }

      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      if (heading) {
        const depth = heading[1].length;
        headingPath.splice(depth - 1);
        headingPath[depth - 1] = heading[2];
        addBlock('heading', heading[2], lineNumber, { depth });
        return;
      }
      if (/^(?:---+|\*\*\*+|___+)$/.test(line.trim())) {
        addBlock('thematic_break', '', lineNumber);
        return;
      }
      const unordered = /^\s*[-*+]\s+(.+)$/.exec(line);
      if (unordered) {
        addBlock('list', unordered[1], lineNumber, { ordered: false, items: [unordered[1]] });
        return;
      }
      const ordered = /^\s*\d+\.\s+(.+)$/.exec(line);
      if (ordered) {
        addBlock('list', ordered[1], lineNumber, { ordered: true, items: [ordered[1]] });
        return;
      }
      if (/^>\s?/.test(line)) {
        addBlock('blockquote', line.replace(/^>\s?/, ''), lineNumber);
        return;
      }
      if (line.trim()) addBlock('paragraph', line.trim(), lineNumber);
    });

    if (fence) diagnostics.push({ level: 'warning', code: 'markdown.fence_unclosed', message: '닫히지 않은 fenced code block이 있습니다.' });
    if (pendingAnchor) diagnostics.push({ level: 'warning', code: 'anchor.target_missing', message: `Anchor "${pendingAnchor}" 뒤에 연결할 Markdown block이 없습니다.` });

    return { anchors, blocks, diagnostics, syntaxChecks: syntaxChecks(markdown) };
  };

  const nodeId = {
    mission: id => `mission:${id}`,
    goal: id => `goal:${id}`,
    workflow: (snapshotId, id) => `workflow:${snapshotId}:${id}`,
    step: (snapshotId, id) => `step:${snapshotId}:${id}`,
    promptRun: id => `prompt-run:${id}`,
    adjustment: id => `adjustment:${id}`,
    feedback: id => `feedback:${id}`,
    decision: id => `decision:${id}`,
    evidence: id => `evidence:${id}`,
    publication: id => `publication:${id}`,
  };

  const buildTrackingGraph = (seed) => {
    const nodesById = {};
    const links = [];
    const linkKeys = new Set();
    const addNode = node => { nodesById[node.id] = node; };
    const addLink = link => {
      const key = `${link.type}:${link.from}:${link.to}`;
      if (linkKeys.has(key)) return;
      linkKeys.add(key);
      links.push(link);
    };
    const missionId = nodeId.mission(seed.missionId);

    addNode({ kind: 'mission', id: missionId, label: seed.missionId });
    array(seed.snapshots).forEach(snapshot => {
      array(snapshot.previousMissionIds).forEach(previousMissionId => {
        const id = nodeId.mission(previousMissionId);
        addNode({ kind: 'mission', id, label: previousMissionId });
        addLink({ type: 'derived_from', from: missionId, to: id });
      });
      array(snapshot.goals).forEach(goal => {
        const goalId = nodeId.goal(goal.goalId);
        addNode({ kind: 'goal', id: goalId, label: goal.goalId });
        addLink({ type: 'contains', from: missionId, to: goalId });
        if (!goal.workflow) return;
        const workflowId = nodeId.workflow(snapshot.id, goal.workflow.workflowId);
        addNode({ kind: 'workflow_snapshot', id: workflowId, label: goal.workflow.workflowId });
        addLink({ type: 'contains', from: goalId, to: workflowId });
        array(goal.workflow.steps).forEach((step, index) => {
          const stepId = nodeId.step(snapshot.id, step.stepId);
          addNode({ kind: 'step_snapshot', id: stepId, label: step.stepId });
          addLink({ type: 'contains', from: workflowId, to: stepId });
          const previous = goal.workflow.steps[index - 1];
          if (previous) addLink({ type: 'follows', from: nodeId.step(snapshot.id, previous.stepId), to: stepId });
          array(step.promptRunIds).forEach(promptRunId => {
            const id = nodeId.promptRun(promptRunId);
            addNode({ kind: 'prompt_run', id, label: promptRunId });
            addLink({ type: 'uses_prompt', from: stepId, to: id });
          });
          array(step.adjustmentRequestIds).forEach(adjustmentRequestId => {
            const id = nodeId.adjustment(adjustmentRequestId);
            addNode({ kind: 'adjustment', id, label: adjustmentRequestId });
            addLink({ type: 'raised_during', from: stepId, to: id });
          });
          array(step.evidenceIds).forEach(evidenceId => {
            const id = nodeId.evidence(evidenceId);
            addNode({ kind: 'evidence', id, label: evidenceId });
            addLink({ type: 'produced', from: stepId, to: id });
          });
        });
      });
    });
    array(seed.reviewSessions).forEach(session => {
      array(session.feedback).forEach(feedback => {
        const id = nodeId.feedback(feedback.id);
        addNode({ kind: 'feedback', id, label: feedback.id });
        if (feedback.adjustmentRequestId) addLink({ type: 'responds_to', from: id, to: nodeId.adjustment(feedback.adjustmentRequestId) });
      });
      array(session.decisions).forEach(decision => {
        const id = nodeId.decision(decision.id);
        addNode({ kind: 'decision', id, label: decision.id });
        if (decision.adjustmentRequestId) addLink({ type: 'resolved_by', from: nodeId.adjustment(decision.adjustmentRequestId), to: id });
      });
    });
    array(seed.evidence).forEach(evidence => {
      const id = nodeId.evidence(evidence.id);
      addNode({ kind: 'evidence', id, label: evidence.id });
      if (evidence.adjustmentRequestId) addLink({ type: 'produced', from: nodeId.adjustment(evidence.adjustmentRequestId), to: id });
    });
    array(seed.publications).forEach(publication => {
      const id = nodeId.publication(publication.id);
      addNode({ kind: 'publication', id, label: publication.id });
      array(publication.evidenceIds).forEach(evidenceId => addLink({ type: 'published_as', from: nodeId.evidence(evidenceId), to: id }));
    });

    const outgoingByNodeId = {};
    const incomingByNodeId = {};
    links.forEach(link => {
      outgoingByNodeId[link.from] = [...(outgoingByNodeId[link.from] || []), link];
      incomingByNodeId[link.to] = [...(incomingByNodeId[link.to] || []), link];
    });
    return { nodesById, links, outgoingByNodeId, incomingByNodeId };
  };

  const traceProvenance = (graph, targetId) => {
    const allowed = new Set(['published_as', 'produced', 'raised_during', 'contains']);
    const walk = (currentId, nodes, links, visited) => {
      const candidates = array(graph.incomingByNodeId[currentId])
        .filter(link => allowed.has(link.type) && !visited.has(link.from));
      if (!candidates.length) return [{ nodes: [...nodes].reverse(), links: [...links].reverse() }];
      return candidates.flatMap(link => walk(link.from, [...nodes, link.from], [...links, link], new Set([...visited, link.from])));
    };
    return graph.nodesById[targetId] ? walk(targetId, [targetId], [], new Set([targetId])) : [];
  };

  const compileDemo = ({ markdown, sidecar }) => {
    const document = parseMarkdown(markdown);
    const workflowsById = Object.fromEntries(array(sidecar.workflows).map(workflow => [workflow.id, workflow]));
    const missions = array(sidecar.missions).map(mission => ({
      ...mission,
      anchor: document.anchors[mission.sourceAnchor],
      goals: array(mission.goals).map(goal => ({ ...goal, workflow: workflowsById[goal.agentWorkflow?.workflowId] })),
    }));
    const graph = buildTrackingGraph(sidecar.tracking);
    const targets = Object.values(graph.nodesById).filter(node => node.kind === 'publication' || node.kind === 'evidence');
    return { document, graph, missions, sidecar, targets };
  };

  return { buildTrackingGraph, compileDemo, parseMarkdown, syntaxChecks, traceProvenance };
}));
