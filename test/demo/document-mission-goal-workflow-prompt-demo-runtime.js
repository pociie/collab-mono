(function exposeCollabDemoRuntime(root, factory) {
  const runtime = factory();
  if (typeof module === 'object' && module.exports) module.exports = runtime;
  if (root) root.CollabDemoRuntime = runtime;
}(typeof globalThis === 'object' ? globalThis : this, function createCollabDemoRuntime() {
  const array = value => Array.isArray(value) ? value : [];
  const clone = value => JSON.parse(JSON.stringify(value));

  const parseMarkdown = (markdown) => {
    const blocks = [];
    const anchors = {};
    const diagnostics = [];
    const headingPath = [];
    const lines = markdown.split(/\r?\n/);
    let pendingAnchor;

    const addBlock = (type, text, line, extra = {}) => {
      const id = `block-${blocks.length + 1}`;
      const block = { id, type, text, ...extra };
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
      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      const anchor = /<!--\s*collab:anchor\s+id=["']([^"']+)["']\s*-->/.exec(line);
      const listItem = /^\s*[-*+]\s+(.+)$/.exec(line);

      if (anchor) {
        if (anchors[anchor[1]] || pendingAnchor === anchor[1]) {
          diagnostics.push({
            level: 'error',
            code: 'markdown.anchor_duplicate',
            message: `Anchor "${anchor[1]}"가 중복 선언되었습니다.`,
          });
        }
        pendingAnchor = anchor[1];
        return;
      }
      if (heading) {
        const depth = heading[1].length;
        headingPath.splice(depth - 1);
        headingPath[depth - 1] = heading[2];
        addBlock('heading', heading[2], lineNumber, { depth });
        return;
      }
      if (listItem) {
        addBlock('list', listItem[1], lineNumber, { items: [listItem[1]], ordered: false });
        return;
      }
      if (/^>\s?/.test(line)) {
        addBlock('blockquote', line.replace(/^>\s?/, ''), lineNumber);
        return;
      }
      if (line.trim()) addBlock('paragraph', line.trim(), lineNumber);
    });

    if (pendingAnchor) {
      diagnostics.push({
        level: 'warning',
        code: 'markdown.anchor_block_missing',
        message: `Anchor "${pendingAnchor}" 뒤에 연결할 Markdown block이 없습니다.`,
      });
    }

    return { blocks, anchors, diagnostics };
  };

  const normalizeSnapshot = (value) => {
    const source = value && typeof value === 'object' ? value : {};
    const doc = source.doc && typeof source.doc === 'object' ? source.doc : {};
    return {
      version: typeof source.version === 'number' ? source.version : 1,
      doc: {
        id: doc.id || 'doc-demo',
        source: doc.source || 'demo.md',
        title: doc.title || 'Demo Document',
        teamIcon: doc.teamIcon || '📄',
        syncedAt: doc.syncedAt,
      },
      missions: array(source.missions).map((mission, missionIndex) => ({
        ...mission,
        id: mission.id || `mission-${missionIndex + 1}`,
        status: mission.status || 'deployed',
        goals: array(mission.goals).map((goal, goalIndex) => ({
          ...goal,
          id: goal.id || `${mission.id || `mission-${missionIndex + 1}`}-goal-${goalIndex + 1}`,
          order: goal.order || goalIndex + 1,
        })),
        previous: array(mission.previous),
        next: array(mission.next),
        collaborators: array(mission.collaborators),
        reviewers: array(mission.reviewers),
        agents: array(mission.agents),
      })),
      promptTemplates: array(source.promptTemplates),
      workflows: array(source.workflows).map(workflow => ({
        ...workflow,
        status: workflow.status || 'planned',
        steps: array(workflow.steps),
      })),
      adjustmentRequests: array(source.adjustmentRequests),
      shareSessions: array(source.shareSessions),
    };
  };

  const createDocument = (markdown, snapshot, parsed) => ({
    id: snapshot.doc.id,
    title: snapshot.doc.title,
    icon: snapshot.doc.teamIcon,
    syncedAt: snapshot.doc.syncedAt,
    markdown,
    blocks: parsed.blocks,
    anchors: parsed.anchors,
    diagnostics: parsed.diagnostics,
  });

  const createMissions = (snapshot, document) => snapshot.missions.map(mission => {
    const anchor = document.anchors[mission.sourceAnchor] || {};
    return {
      mode: 'saved',
      ...mission,
      phase: mission.phase || 'deployed',
      source: {
        documentId: document.id,
        documentTitle: document.title,
        icon: document.icon,
        anchorId: mission.sourceAnchor,
        headingPath: anchor.headingPath || [],
        excerpt: anchor.excerpt || mission.title,
      },
    };
  });

  const projectAdjustment = (snapshot, request) => ({
    ...request,
    options: array(request.options).map(option => ({ ...option, artifacts: array(option.artifacts) })),
    feedback: snapshot.shareSessions
      .filter(session => session.adjustmentRequestId === request.id)
      .flatMap(session => array(session.feedback)),
    blocking: Boolean(request.blocking),
  });

  const projectWorkflow = (snapshot, workflowId) => {
    const workflow = snapshot.workflows.find(item => item.id === workflowId);
    if (!workflow) return undefined;
    const adjustments = snapshot.adjustmentRequests
      .filter(request => request.workflowId === workflow.id)
      .map(request => projectAdjustment(snapshot, request));

    return {
      ...workflow,
      adjustments,
      steps: workflow.steps.map(step => ({
        ...step,
        promptTemplate: snapshot.promptTemplates
          .filter(template => template.id === step.promptTemplateId)
          .map(template => ({
            id: template.id,
            title: template.title,
            agent: template.agent,
            category: template.category,
            purpose: template.purpose,
          }))[0],
        outputs: array(step.outputs),
        adjustments: adjustments.filter(request => request.stepId === step.id),
      })),
    };
  };

  const pending = request => request.status !== 'resolved' && request.status !== 'rejected';

  const resolveGoalStatus = (workflow) => {
    if (!workflow) return 'planned';
    if (workflow.steps.some(step => step.status === 'rejected')) return 'rejected';
    if (workflow.adjustments.some(request => request.blocking && pending(request))) return 'waiting_feedback';
    if (workflow.steps.length && workflow.steps.every(step => step.status === 'done')) return 'done';
    if (workflow.steps.some(step => step.status === 'running')) return 'running';
    return workflow.status;
  };

  const createGoals = (snapshot, missionId) => {
    const mission = snapshot.missions.find(item => item.id === missionId);
    if (!mission) return [];
    return mission.goals
      .map(goal => {
        const workflow = projectWorkflow(snapshot, goal.agentWorkflow?.workflowId);
        const outputs = workflow?.steps.flatMap(step => step.outputs.map(output => ({
          ...output,
          workflowId: workflow.id,
          stepId: step.id,
        }))) || [];
        const adjustments = workflow?.adjustments || [];
        const completed = workflow?.steps.filter(step => step.status === 'done').length || 0;
        const stepCount = workflow?.steps.length || 0;
        return {
          ...goal,
          missionId,
          status: resolveGoalStatus(workflow),
          progress: stepCount ? Math.round((completed / stepCount) * 100) : 0,
          primaryAgent: workflow?.primaryAgent,
          workflow,
          outputs,
          adjustments,
          summary: {
            primaryAgent: workflow?.primaryAgent,
            workflowStepCount: stepCount,
            completedStepCount: completed,
            outputCount: outputs.length,
            pendingAdjustmentCount: adjustments.filter(pending).length,
            blockingAdjustmentCount: adjustments.filter(request => request.blocking && pending(request)).length,
          },
        };
      })
      .sort((left, right) => left.order - right.order);
  };

  const compileDemoPair = ({ markdown, sidecar, parseYaml }) => {
    const parsed = parseMarkdown(markdown);
    const snapshot = normalizeSnapshot(parseYaml(sidecar));
    const document = createDocument(markdown, snapshot, parsed);
    return {
      snapshot,
      document,
      missions: createMissions(snapshot, document),
      diagnostics: parsed.diagnostics,
    };
  };

  const readProposal = (output) => {
    if (output && typeof output === 'object') return output;
    const source = String(output || '');
    const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(source);
    return JSON.parse(fenced ? fenced[1] : source);
  };

  const aliases = {
    single_select: 'single_select',
    option_select: 'single_select',
    visual_select: 'visual_select',
    'visual-select': 'visual_select',
    visual_decision: 'visual_select',
    code_direction: 'code_direction',
    'code-select': 'code_direction',
    direction: 'form',
    form: 'form',
  };

  const normalizeProposal = (output) => {
    const source = readProposal(output);
    const interaction = source.interaction || source;
    const kind = aliases[interaction.kind || interaction.type || interaction.template] || 'single_select';
    return {
      category: source.category || 'Spec',
      type: source.type || kind,
      title: source.title || source.label || 'Agent 의견 조정',
      question: source.question || source.prompt || source.request || '',
      blocking: Boolean(source.blocking),
      interaction: { kind, options: array(interaction.options) },
    };
  };

  const materializePromptAdjustment = (snapshotValue, input) => {
    const snapshot = clone(snapshotValue);
    const proposal = normalizeProposal(input.output);
    const request = {
      id: input.requestId,
      goalId: input.goalId,
      missionId: input.missionId,
      workflowId: input.workflowId,
      stepId: input.stepId,
      promptTemplateId: input.promptTemplateId,
      requestedBy: { userId: '@demo', agentId: input.agentId || 'spec' },
      category: proposal.category,
      type: proposal.type,
      status: 'waiting_feedback',
      title: proposal.title,
      question: proposal.question,
      options: proposal.interaction.options,
      interaction: proposal.interaction,
      blocking: proposal.blocking,
      provenance: {
        promptRunId: input.promptRunId,
        schemaVersion: 1,
        parserVersion: 'demo-1',
      },
    };

    snapshot.adjustmentRequests = [
      ...snapshot.adjustmentRequests.filter(item => item.id !== request.id),
      request,
    ];
    snapshot.workflows = snapshot.workflows.map(workflow => workflow.id !== request.workflowId
      ? workflow
      : {
          ...workflow,
          status: 'waiting_feedback',
          steps: workflow.steps.map(step => step.id !== request.stepId
            ? step
            : { ...step, status: 'waiting_feedback', adjustmentRequestId: request.id }),
        });

    return {
      snapshot,
      request,
      promptRun: {
        id: input.promptRunId,
        promptTemplateId: input.promptTemplateId,
        workflowId: input.workflowId,
        stepId: input.stepId,
        provider: 'fixture',
        status: 'materialized',
      },
    };
  };

  const resolveAdjustment = (snapshotValue, requestId, optionId) => {
    const snapshot = clone(snapshotValue);
    const request = snapshot.adjustmentRequests.find(item => item.id === requestId);
    if (!request) throw new Error(`Adjustment request not found: ${requestId}`);
    request.status = 'resolved';
    snapshot.shareSessions.push({
      id: `share-${requestId}`,
      adjustmentRequestId: request.id,
      goalId: request.goalId,
      missionId: request.missionId,
      status: 'resolved',
      sharedBy: '@demo',
      reviewers: [],
      visibility: 'private',
      feedback: [{
        id: `feedback-${requestId}`,
        author: '현재 사용자',
        status: 'resolved',
        body: `${optionId}으로 결정했습니다.`,
        selectedOptionId: optionId,
      }],
    });
    snapshot.workflows = snapshot.workflows.map(workflow => workflow.id !== request.workflowId
      ? workflow
      : {
          ...workflow,
          status: 'running',
          steps: workflow.steps.map(step => step.id !== request.stepId
            ? step
            : { ...step, status: 'running' }),
        });
    return snapshot;
  };

  return {
    compileDemoPair,
    createGoals,
    createMissions,
    materializePromptAdjustment,
    normalizeProposal,
    parseMarkdown,
    projectWorkflow,
    resolveAdjustment,
    resolveGoalStatus,
  };
}));
