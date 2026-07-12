# Agent Runtime Observer Visual Brief

## Product Intent

`Agent Runtime Observer`는 AI agent 실행이 어떤 context, confidence, routing, policy, approval, coordination, workflow quality, static module quality 신호에 의해 진행되는지 진단하는 운영형 observability dashboard다.

이 디자인 루프는 구현 전에 여러 visual direction을 이미지로 비교하고, 사용자 피드백을 통해 디자인 시스템, 레이아웃, 컴포넌트 계약, motion rule로 수렴시키기 위해 사용한다.

## Primary Users

- AI workflow/operator
- agent runtime designer
- frontend/product engineer
- architecture/refactor reviewer

## Core Decisions

- 지금 실행을 계속해도 되는가?
- confidence 저하 원인은 context, routing, approval, coordination 중 무엇인가?
- 어떤 coordination request가 실행을 막고 있는가?
- workflow 품질은 개선되고 있는가?
- 어떤 module을 먼저 리팩토링해야 하는가?
- trace/evidence가 감사 가능한 수준으로 충분한가?

## Required Dashboard Signals

- Global run state: live, stale, disconnected, fixture/imported
- Context readiness: missing, risky, misplaced, budget exceeded
- Confidence: score, threshold, decision, required approvals
- Routing: route kind, topology, selected agents, policy adjustment count
- Coordination: open/stale/resolved requests, recommended action, response count
- Workflow quality: low confidence ratio, recovery rate, handoff gap, evidence refs
- Refactor priority: module score, fan-in/fan-out, cycle, hotspot, test ratio
- Runtime trace: manifest snapshots, event groups, selected event detail, raw evidence

## Design Constraints

- Operational dashboard, not marketing page.
- Dense enough for repeated use, but not visually noisy.
- Status must use text + color, never color alone.
- Raw JSON belongs in detail/drawer, not the primary canvas.
- Tables need search/filter/sort/reset/result count when implemented.
- Mobile must prioritize status, filters, primary rows, then detail.
- Avoid decorative gradients, fake hero sections, vague AI-themed visuals, and oversized cards.

## Initial Visual Exploration Set

Generate or review six directions:

1. Dense Operational Console
2. Calm Analytical Dashboard
3. Command Center Observer
4. Evidence-Centric Inspector
5. Refactor Intelligence Board
6. Minimal Executive Quality Review

## Selected Direction

Selected: Option E. Refactor Intelligence Board

Follow-up direction:

- Keep Option E's module priority, runtime/static correlation, architecture signals, selected detail, evidence timeline, and recommendation queue.
- Make the first screen read as `Agent Runtime Observer`, not as a generic code quality dashboard.
- Put runtime trust signals first: context readiness, execution confidence, coordination blockers, workflow quality, trace freshness, and required approvals.
- Treat refactor priority as the action layer produced by runtime and static evidence.
- Mix in Option C's live urgency, Option D's evidence inspection, Option A's compact table scanning, and Option B's calmer operational surface.

## Common Image Prompt Seed

```text
Use case: ui-mockup
Asset type: desktop product UI concept for design direction review
Primary request: Create a realistic operational observability dashboard mockup named Agent Runtime Observer.
Subject: AI agent execution quality dashboard for context readiness, confidence, coordination blockers, workflow health, runtime trace, and refactor priority.
Required UI: global command bar, risk overview cards, workspace navigation, metric cards, dense table, event timeline, selected detail/evidence pane, text-labeled status badges.
Constraints: operational dashboard, not marketing landing page; calm and professional; no decorative hero illustration; no abstract AI art; readable Korean/English mixed labels; clear hierarchy; realistic spacing; desktop screenshot.
```

## Feedback Format

```text
유지할 것:
- 

제거할 것:
- 

다른 옵션과 섞고 싶은 것:
- 

정보 밀도:
- 더 높게 / 현재 적절 / 더 낮게

색감:
- 더 차분하게 / 현재 적절 / 더 선명하게

레이아웃:
- navigation:
- overview:
- detail:
- table:
- timeline:

컴포넌트 선호:
- metric card:
- risk card:
- table:
- detail pane:
- timeline:

다음 iteration 지시:
- 
```
