(function () {
  const clusters = [
    { key: 'core', area: 'Core Focus', agent: 'spec', label: 'Core Engineering Focus' },
    { key: 'risk', area: 'Risk Surface', agent: 'code', label: 'Risk / Regression Surface' },
    { key: 'validation', area: 'Validation', agent: 'qa', label: 'Validation Cluster' },
    { key: 'planning', area: 'Planning', agent: 'spec', label: 'Planning / Spec Cluster' },
    { key: 'automation', area: 'Automation', agent: 'code', label: 'Automation Readiness' },
    { key: 'telemetry', area: 'Telemetry', agent: 'report', label: 'Telemetry / Reporting' },
  ];
  const missionTitles = [
    '결제 모듈 PRD 작성', '결제 검증 QA 시나리오', 'iOS 푸시 권한 플로우', 'API 스펙 문서화',
    '로그인 화면 디자인', '주간 리포트 자동 생성', '회귀 테스트 자동화', 'SDK 보안 검증',
    '온보딩 카피 리뷰', '오류 코드 표준화', '성능 예산 점검', '릴리즈 체크리스트',
  ];
  const statusCycle = ['active', 'active', 'progress', 'done', 'wait', 'blocked'];
  const baseMissionIds = ['M-1042', 'M-1040', 'M-1038', 'M-1039', 'M-1041', 'M-1037'];
  const count = 500;
  const nodes = [];
  const edges = [];
  let seed = 53491;

  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i += 1) {
    const cluster = clusters[i % clusters.length];
    const newestBias = 1 - i / (count - 1);
    const status = i < 34 ? 'active' : statusCycle[(i + Math.floor(rand() * 3)) % statusCycle.length];
    const angle = i * 2.399963229728653 + (rand() - 0.5) * 0.46;
    const radius = 0.08 + Math.pow(i / (count - 1), 0.68) * 3.95 + (rand() - 0.5) * 0.18;
    const activeBoost = status === 'active' ? 14 : status === 'blocked' ? 8 : 0;
    const harnessScore = Math.round(42 + newestBias * 46 + activeBoost + rand() * 8);
    const riskScore = Math.round(24 + (cluster.key === 'risk' ? 48 : 12) + rand() * 26);
    const reuseScore = Math.round(26 + (cluster.key === 'automation' ? 36 : 10) + newestBias * 24 + rand() * 18);
    const validationScore = Math.round(28 + (cluster.key === 'validation' ? 44 : 12) + rand() * 18);
    const date = new Date(Date.UTC(2026, 4, 28 - Math.floor(i / 28), 9 + (i % 9), (i * 7) % 60));
    const important = status === 'active' || harnessScore >= 88;
    const baseSize = 1.8 + Math.sqrt(Math.max(harnessScore, reuseScore)) * 0.18;

    nodes.push({
      id: `GM-${String(i + 1).padStart(4, '0')}`,
      missionId: baseMissionIds[i % baseMissionIds.length] || `M-${1042 + i}`,
      title: `${missionTitles[i % missionTitles.length]} · ${String(i + 1).padStart(3, '0')}`,
      date: date.toISOString().slice(0, 10),
      updatedAt: date.toISOString(),
      status,
      area: cluster.area,
      community: cluster.key,
      clusterLabel: cluster.label,
      agent: cluster.agent,
      score: harnessScore,
      citations: reuseScore,
      riskScore,
      reuseScore,
      validationScore,
      harnessScore,
      x: Math.cos(angle) * radius * 1.12,
      y: Math.sin(angle) * radius,
      size: important ? baseSize + 1.35 : baseSize,
      inFocusRange: status === 'active' || harnessScore >= 82,
      superconnected: important,
    });
  }

  nodes.slice(0, 18).forEach((node, i) => {
    Object.assign(node, {
      x: Math.cos(i * 0.65) * (0.06 + i * 0.026),
      y: Math.sin(i * 0.65) * (0.05 + i * 0.022),
      size: 4.9 + (18 - i) * 0.12,
      status: 'active',
      inFocusRange: true,
      superconnected: true,
      score: Math.max(node.score, 90),
    });
  });

  for (let i = 1; i < count; i += 1) {
    const parent = Math.max(0, Math.floor(i * Math.pow(rand(), 1.35)));
    edges.push({
      source: nodes[i].id,
      target: nodes[parent].id,
      type: 'depends on',
      weight: 0.35 + rand() * 0.5,
      size: 0.28 + rand() * 0.55,
    });

    if (i % 2 === 0) {
      const peer = Math.floor(rand() * count);
      edges.push({
        source: nodes[i].id,
        target: nodes[peer].id,
        type: 'shared agent',
        weight: 0.18 + rand() * 0.36,
        size: 0.22 + rand() * 0.38,
      });
    }

    if (i % 5 === 0) {
      const bridge = Math.floor(rand() * Math.min(92, count));
      edges.push({
        source: nodes[i].id,
        target: nodes[bridge].id,
        type: 'harness reuse',
        weight: 0.46 + rand() * 0.4,
        size: 0.34 + rand() * 0.5,
      });
    }

    if (i % 4 === 0) {
      const nearby = Math.max(0, Math.min(count - 1, i + Math.floor((rand() - 0.5) * 58)));
      edges.push({
        source: nodes[i].id,
        target: nodes[nearby].id,
        type: 'same focus range',
        weight: 0.22 + rand() * 0.32,
        size: 0.18 + rand() * 0.28,
      });
    }
  }

  window.MONITOR_GRAPH_DATA = {
    type: 'mission-harness-graph',
    generatedAt: '2026-05-28',
    nodes,
    edges,
    fogRegions: [
      { label: 'Active Focus', description: '현재 활성 미션과 높은 harnessScore 영역', xPct: 48, yPct: 50, rxPct: 28, ryPct: 23, weight: 0.96, count: nodes.filter(n => n.status === 'active').length },
      { label: 'Risk Surface', description: 'riskScore 72 이상 영역', xPct: 63, yPct: 42, rxPct: 20, ryPct: 16, weight: 0.72, count: nodes.filter(n => n.riskScore >= 72).length },
      { label: 'Validation Heavy', description: 'validationScore 72 이상 영역', xPct: 38, yPct: 62, rxPct: 21, ryPct: 16, weight: 0.62, count: nodes.filter(n => n.validationScore >= 72).length },
    ],
  };
})();
