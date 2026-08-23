#!/usr/bin/env python3
"""Check common loop architecture shape."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path

from _loop_checks import Finding, LOOP_ARCHITECTURE, exit_code, markdown_files, print_report, read, rel, text_without_fenced_code
from check_loop_links import check_links


REQUIRED_PATHS = (
    "README.md",
    "core/loop-governance.md",
    "core/loop-execution-guardrails.md",
    "core/plan-execution-efficiency-governance.md",
    "core/agent-configuration-governance.md",
    "core/agent-knowledge-role-governance.md",
    "core/ai-execution-governance.md",
    "core/ai-execution-mode-operation-governance.md",
    "core/runtime-work-session-governance.md",
    "core/runtime-artifact-governance.md",
    "core/slice-delivery-observability-governance.md",
    "core/loop-composition-guide.md",
    "core/loop-scope-hierarchy-governance.md",
    "core/workflow-loop-agent-responsibility-governance.md",
    "core/human-in-the-loop-governance.md",
    "core/user-understanding-and-persona-governance.md",
    "core/adaptive-agent-architecture-transition-governance.md",
    "core/engineering-rubric-operation-governance.md",
    "core/engineering-optimization-governance.md",
    "core/engineering-gate-governance.md",
    "core/engineering-calibration-and-review-governance.md",
    "core/source-control-governance.md",
    "core/semantic-contribution-integration-governance.md",
    "core/distributed-work-coordination-governance.md",
    "core/ubiquitous-language-governance.md",
    "core/tool-integration-governance.md",
    "core/agent-loop-extraction-governance.md",
    "core/artifact-recursive-improvement-governance.md",
    "core/operational-observability-governance.md",
    "core/knowledge-governance.md",
    "package/loop-package-standard.md",
    "package/loop-scope-hierarchy-contract/README.md",
    "package/loop-scope-hierarchy-contract/schemas/loop-scope-binding.schema.json",
    "package/loop-scope-hierarchy-contract/schemas/loop-scope-registry.schema.json",
    "package/loop-scope-hierarchy-contract/vocabularies/loop-scope-catalog.json",
    "package/loop-scope-hierarchy-contract/vocabularies/loop-component-reuse-catalog.json",
    "package/loop-scope-hierarchy-contract/vocabularies/loop-scope-registry.json",
    "package/loop-scope-hierarchy-contract/examples/framework-workflow-pattern-execution.example.json",
    "package/loop-scope-hierarchy-contract/examples/team-visual-parity-remediation.example.json",
    "package/loop-scope-hierarchy-contract/examples/personal-engineering-loop-template.example.json",
    "package/loop-scope-hierarchy-contract/scripts/check_loop_scope_hierarchy.py",
    "package/loop-scope-hierarchy-contract/scripts/test_check_loop_scope_hierarchy.py",
    "package/loop-context-contract.md",
    "package/loop-fitness-checks.md",
    "package/engineering-rubric-operation-contract/README.md",
    "package/engineering-rubric-operation-contract/schemas/engineering-rubric-operation.schema.json",
    "package/engineering-rubric-operation-contract/vocabularies/engineering-rubric-operating-policy.json",
    "package/engineering-rubric-operation-contract/examples/engineering-rubric-operation.example.json",
    "package/engineering-rubric-operation-contract/scripts/check_engineering_rubric_operation.py",
    "package/engineering-rubric-operation-contract/scripts/test_engineering_rubric_operation.py",
    "package/user-understanding-projection-contract/README.md",
    "package/user-understanding-projection-contract/schemas/engineering-user-persona-projection.schema.json",
    "package/user-understanding-projection-contract/schemas/mode-user-support-projection.schema.json",
    "package/user-understanding-projection-contract/vocabularies/persona-evidence-policy.json",
    "package/user-understanding-projection-contract/vocabularies/mode-user-support-profile-catalog.json",
    "package/user-understanding-projection-contract/vocabularies/user-understanding-rubric-catalog.json",
    "package/user-understanding-projection-contract/vocabularies/user-understanding-metric-catalog.json",
    "package/user-understanding-projection-contract/examples/engineering-user-persona-projection.example.json",
    "package/user-understanding-projection-contract/examples/mode-user-support-projection.investigation.example.json",
    "package/user-understanding-projection-contract/scripts/check_user_understanding_projection.py",
    "package/user-understanding-projection-contract/scripts/test_user_understanding_projection.py",
    "package/adaptive-agent-architecture-transition-contract/README.md",
    "package/adaptive-agent-architecture-transition-contract/schemas/workflow-bottleneck-diagnostic.schema.json",
    "package/adaptive-agent-architecture-transition-contract/schemas/task-redistribution-protocol.schema.json",
    "package/adaptive-agent-architecture-transition-contract/schemas/adaptive-architecture-transition.schema.json",
    "package/adaptive-agent-architecture-transition-contract/schemas/adaptive-architecture-shadow-comparison.schema.json",
    "package/adaptive-agent-architecture-transition-contract/vocabularies/adaptive-transition-policy-catalog.json",
    "package/adaptive-agent-architecture-transition-contract/vocabularies/adaptive-transition-rubric.json",
    "package/adaptive-agent-architecture-transition-contract/vocabularies/adaptive-transition-metric-catalog.json",
    "package/adaptive-agent-architecture-transition-contract/examples/coordinator-bottleneck.example.json",
    "package/adaptive-agent-architecture-transition-contract/examples/contract-net-redistribution.example.json",
    "package/adaptive-agent-architecture-transition-contract/examples/auction-consensus-redistribution.example.json",
    "package/adaptive-agent-architecture-transition-contract/examples/work-stealing-redistribution.example.json",
    "package/adaptive-agent-architecture-transition-contract/examples/central-to-hierarchical-transition.example.json",
    "package/adaptive-agent-architecture-transition-contract/examples/adaptive-architecture-shadow-comparison.example.json",
    "package/adaptive-agent-architecture-transition-contract/scripts/check_adaptive_architecture_transition.cjs",
    "package/adaptive-agent-architecture-transition-contract/scripts/test_adaptive_architecture_transition.cjs",
    "package/runtime-operation-convergence-contract.md",
    "package/agent-composition-binding-contract.md",
    "package/dynamic-agent-composition-contract/README.md",
    "package/dynamic-agent-composition-contract/schemas/dynamic-agent-blueprint.schema.json",
    "package/dynamic-agent-composition-contract/vocabularies/dynamic-agent-vocabulary.json",
    "package/dynamic-agent-composition-contract/examples/dynamic-agent-blueprint.example.json",
    "package/dynamic-agent-composition-contract/scripts/check_dynamic_agent_blueprint.cjs",
    "package/dynamic-agent-composition-contract/scripts/test_check_dynamic_agent_blueprint.cjs",
    "package/dynamic-loop-composition-contract/README.md",
    "package/dynamic-loop-composition-contract/schemas/dynamic-loop-blueprint.schema.json",
    "package/dynamic-loop-composition-contract/examples/dynamic-loop-blueprint.example.json",
    "package/dynamic-loop-composition-contract/scripts/check_dynamic_loop_blueprint.cjs",
    "package/dynamic-loop-composition-contract/scripts/test_check_dynamic_loop_blueprint.cjs",
    "package/runtime-artifact-bundle-contract/README.md",
    "package/runtime-artifact-bundle-contract/schemas/runtime-artifact-bundle.schema.json",
    "package/runtime-artifact-bundle-contract/examples/materialization-request.example.json",
    "package/runtime-artifact-bundle-contract/scripts/check_runtime_artifact_bundle.cjs",
    "package/runtime-artifact-bundle-contract/scripts/materialize_runtime_artifact_bundle.cjs",
    "package/runtime-artifact-bundle-contract/scripts/test_runtime_artifact_bundle.cjs",
    "package/agent-capability-package/README.md",
    "package/agent-capability-package/schemas/source-agent-capability-manifest.schema.json",
    "package/agent-capability-package/scripts/check_agent_capability_package.py",
    "package/agent-capability-package/scripts/test_check_agent_capability_package.py",
    "package/agent-responsibility-catalog.json",
    "package/assurance-agent-authority-contract/README.md",
    "package/assurance-agent-authority-contract/schemas/assurance-agent-authority.schema.json",
    "package/assurance-agent-authority-contract/examples/accepted-report-only-shadow.json",
    "package/assurance-agent-authority-contract/scripts/assurance_agent_authority.py",
    "package/assurance-agent-authority-contract/scripts/check_assurance_agent_authority.py",
    "package/assurance-agent-authority-contract/scripts/test_assurance_agent_authority.py",
    "package/assurance-authority-transition-contract/README.md",
    "package/assurance-authority-transition-contract/schemas/assurance-authority-transition.schema.json",
    "package/assurance-authority-transition-contract/examples/ready-for-integration.synthetic.json",
    "package/assurance-authority-transition-contract/examples/missing-external-authority.synthetic.json",
    "package/assurance-authority-transition-contract/scripts/assurance_authority_transition.py",
    "package/assurance-authority-transition-contract/scripts/check_assurance_authority_transition.py",
    "package/assurance-authority-transition-contract/scripts/test_assurance_authority_transition.py",
    "package/ai-execution-envelope-contract.md",
    "package/ai-execution-mode-catalog.json",
    "package/ai-execution-mode-operation-catalog.json",
    "package/ai-execution-routing-policy-catalog.json",
    "package/instruction-execution-admission-contract/README.md",
    "package/instruction-execution-admission-contract/schemas/instruction-execution-admission.schema.json",
    "package/instruction-execution-admission-contract/fixtures/six-mode-admission-matrix.json",
    "package/instruction-execution-admission-contract/examples/missing-worker-done.incident.json",
    "package/instruction-execution-admission-contract/scripts/check_instruction_execution_admission.cjs",
    "package/instruction-execution-admission-contract/scripts/test_check_instruction_execution_admission.cjs",
    "package/harness-phase-contract/examples/phase-runtime-release-rejected-after-stop-observation.json",
    "package/harness-phase-contract/schemas/phase-realization-manifest.schema.json",
    "package/harness-phase-contract/examples/phase-realization-manifest.example.json",
    "package/harness-phase-contract/scripts/check_phase_realization_manifest.py",
    "package/harness-phase-contract/scripts/test_check_phase_realization_manifest.py",
    "package/runtime-capability-catalog.json",
    "package/runtime-evidence-policy-catalog.json",
    "package/work-history-checkpoint-recovery-contract.md",
    "package/semantic-contribution-reconciliation/README.md",
    "package/semantic-contribution-reconciliation/schemas/semantic-contribution-reconciliation.schema.json",
    "package/semantic-contribution-reconciliation/vocabularies/contribution-disposition-vocabulary.json",
    "package/engineering-ubiquitous-language-vocabulary.json",
    "package/human-decision-loop-contract/README.md",
    "package/human-decision-loop-contract/profiles/material-human-decision.profile.json",
    "package/human-decision-loop-contract/schemas/human-decision-loop.schema.json",
    "package/human-decision-loop-contract/examples/human-decision-loop.example.json",
    "package/human-decision-loop-contract/scripts/check_human_decision_loop.cjs",
    "package/human-decision-loop-contract/scripts/test_check_human_decision_loop.cjs",
    "package/engineering-optimization-contract/README.md",
    "package/engineering-optimization-contract/vocabularies/engineering-optimization-criterion-catalog.json",
    "package/engineering-optimization-contract/schemas/engineering-optimization.schema.json",
    "package/engineering-optimization-contract/schemas/artifact-governance-baseline.schema.json",
    "package/engineering-optimization-contract/examples/engineering-optimization.example.json",
    "package/engineering-optimization-contract/examples/artifact-governance-baseline.example.json",
    "package/engineering-optimization-contract/scripts/check_engineering_optimization.cjs",
    "package/engineering-optimization-contract/scripts/check_artifact_governance_baseline.cjs",
    "package/engineering-optimization-contract/scripts/collect_artifact_governance_baseline.cjs",
    "package/engineering-optimization-contract/scripts/measure_artifact_governance_checks.cjs",
    "package/engineering-optimization-contract/scripts/test_check_engineering_optimization.cjs",
    "package/engineering-optimization-contract/scripts/test_artifact_governance_baseline.cjs",
    "package/engineering-optimization-contract/vocabularies/deprecated-artifact-root-baseline.json",
    "package/engineering-optimization-contract/scripts/check_deprecated_artifact_roots.cjs",
    "package/engineering-optimization-contract/scripts/test_deprecated_artifact_roots.cjs",
    "package/engineering-gate-contract/README.md",
    "package/engineering-gate-contract/vocabularies/engineering-gate-pattern-catalog.json",
    "package/engineering-gate-contract/schemas/engineering-gate.schema.json",
    "package/engineering-gate-contract/examples/engineering-gate.example.json",
    "package/engineering-gate-contract/scripts/check_engineering_gate.cjs",
    "package/engineering-gate-contract/scripts/test_check_engineering_gate.cjs",
    "package/engineering-calibration-readiness-contract/README.md",
    "package/engineering-calibration-readiness-contract/schemas/engineering-calibration-readiness.schema.json",
    "package/engineering-calibration-readiness-contract/schemas/engineering-independent-review-input.schema.json",
    "package/engineering-calibration-readiness-contract/schemas/engineering-representative-calibration-plan.schema.json",
    "package/engineering-calibration-readiness-contract/examples/engineering-calibration-readiness.example.json",
    "package/engineering-calibration-readiness-contract/examples/engineering-independent-review-input.example.json",
    "package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json",
    "package/engineering-calibration-readiness-contract/scripts/check_engineering_calibration_readiness.cjs",
    "package/engineering-calibration-readiness-contract/scripts/check_engineering_calibration_bundle.cjs",
    "package/engineering-calibration-readiness-contract/scripts/check_engineering_independent_review_input.cjs",
    "package/engineering-calibration-readiness-contract/scripts/check_engineering_representative_calibration_plan.cjs",
    "package/engineering-calibration-readiness-contract/scripts/test_check_engineering_calibration_readiness.cjs",
    "package/engineering-calibration-readiness-contract/scripts/test_check_engineering_calibration_bundle.cjs",
    "package/engineering-calibration-readiness-contract/scripts/test_check_engineering_independent_review_input.cjs",
    "package/engineering-calibration-readiness-contract/scripts/test_check_engineering_representative_calibration_plan.cjs",
    "package/work-objective-change-contract/README.md",
    "package/work-objective-change-contract/schemas/work-objective-change.schema.json",
    "package/work-objective-change-contract/vocabularies/work-objective-change-vocabulary.json",
    "package/tool-adapter-contract/README.md",
    "package/tool-adapter-contract/schemas/tool-adapter-manifest.schema.json",
    "package/tool-adapter-contract/schemas/external-tool-operation-binding.schema.json",
    "package/tool-adapter-contract/examples/external-tool-operation-binding.ambient-notice.example.json",
    "package/tool-adapter-contract/examples/external-tool-operation-binding.targeted-lifecycle.example.json",
    "package/tool-adapter-contract/scripts/check_tool_adapter_manifest.py",
    "package/tool-adapter-contract/scripts/test_check_tool_adapter_manifest.py",
    "package/tool-adapter-contract/scripts/check_external_tool_operation_binding.py",
    "package/tool-adapter-contract/scripts/test_check_external_tool_operation_binding.py",
    "package/tool-adapter-contract/schemas/loop-architecture-checker-registry.schema.json",
    "package/tool-adapter-contract/vocabularies/loop-architecture-checker-registry.json",
    "package/tool-adapter-contract/scripts/check_loop_architecture_checker_registry.py",
    "package/tool-adapter-contract/scripts/test_check_loop_architecture_checker_registry.py",
    "package/operational-observability-contract/README.md",
    "package/operational-observability-contract/schemas/operational-observation-snapshot.schema.json",
    "package/operational-observability-contract/schemas/workflow-pattern-observation.schema.json",
    "package/operational-observability-contract/vocabularies/operational-metric-catalog.json",
    "package/operational-observability-contract/examples/orca-history-baseline.example.json",
    "package/operational-observability-contract/examples/loop-scope-reuse-observation.example.json",
    "package/operational-observability-contract/examples/workflow-pattern-observation.example.json",
    "package/operational-observability-contract/scripts/check_operational_observation.py",
    "package/operational-observability-contract/scripts/test_check_operational_observation.py",
    "package/operational-observability-contract/scripts/check_workflow_pattern_observation.py",
    "package/operational-observability-contract/scripts/test_check_workflow_pattern_observation.py",
    "package/knowledge-context-contract/README.md",
    "package/knowledge-context-contract/schemas/knowledge-context.schema.json",
    "package/knowledge-context-contract/schemas/knowledge-context-v2.schema.json",
    "package/knowledge-context-contract/schemas/knowledge-projection.schema.json",
    "package/knowledge-context-contract/schemas/execution-context.schema.json",
    "package/knowledge-context-contract/schemas/knowledge-change-set.schema.json",
    "package/knowledge-context-contract/vocabularies/knowledge-vocabulary.json",
    "package/knowledge-context-contract/vocabularies/knowledge-vocabulary-v2.json",
    "package/knowledge-context-contract/vocabularies/knowledge-projection-vocabulary.json",
    "package/knowledge-context-contract/examples/task-context.example.json",
    "package/knowledge-context-contract/examples/task-context-v2.example.json",
    "package/knowledge-context-contract/examples/knowledge-projection.example.json",
    "package/knowledge-context-contract/examples/execution-context.example.json",
    "package/knowledge-context-contract/examples/knowledge-change-set.example.json",
    "package/knowledge-context-contract/scripts/check_knowledge_contract.py",
    "package/knowledge-context-contract/scripts/test_check_knowledge_contract.py",
    "package/knowledge-store-projection-contract/README.md",
    "package/knowledge-store-projection-contract/schemas/knowledge-source-catalog.schema.json",
    "package/knowledge-store-projection-contract/schemas/knowledge-corpus-projection.schema.json",
    "package/knowledge-store-projection-contract/schemas/knowledge-corpus-sync-observation.schema.json",
    "package/knowledge-store-projection-contract/vocabularies/knowledge-store-projection-vocabulary.json",
    "package/knowledge-store-projection-contract/examples/knowledge-source-catalog.example.json",
    "package/knowledge-store-projection-contract/examples/knowledge-corpus-projection.example.json",
    "package/knowledge-store-projection-contract/examples/knowledge-corpus-sync-observation.example.json",
    "package/knowledge-store-projection-contract/scripts/check_knowledge_store_projection.py",
    "package/knowledge-store-projection-contract/scripts/test_check_knowledge_store_projection.py",
    "package/knowledge-store-projection-contract/scripts/check_knowledge_contract_schemas.cjs",
    "package/knowledge-store-projection-contract/scripts/test_knowledge_contract_schemas.cjs",
    "package/knowledge-context-assessment-contract/README.md",
    "package/knowledge-context-assessment-contract/schemas/knowledge-context-assessment.schema.json",
    "package/knowledge-context-assessment-contract/vocabularies/knowledge-context-assessment-vocabulary.json",
    "package/knowledge-context-assessment-contract/examples/knowledge-context-assessment.example.json",
    "package/knowledge-context-assessment-contract/scripts/check_knowledge_context_assessment.py",
    "package/knowledge-context-assessment-contract/scripts/test_check_knowledge_context_assessment.py",
    "package/knowledge-offline-gate-evaluation-contract/README.md",
    "package/knowledge-offline-gate-evaluation-contract/schemas/knowledge-offline-gate-evaluation.schema.json",
    "package/knowledge-offline-gate-evaluation-contract/examples/knowledge-offline-gate-evaluation.example.json",
    "package/knowledge-offline-gate-evaluation-contract/scripts/check_knowledge_offline_gate_evaluation.py",
    "package/knowledge-offline-gate-evaluation-contract/scripts/test_check_knowledge_offline_gate_evaluation.py",
    "package/agent-knowledge-consumption-contract/README.md",
    "package/agent-knowledge-consumption-contract/schemas/agent-knowledge-consumption-receipt.schema.json",
    "package/agent-knowledge-consumption-contract/examples/agent-knowledge-consumption-receipt.example.json",
    "package/agent-knowledge-consumption-contract/scripts/check_agent_knowledge_consumption.py",
    "package/agent-knowledge-consumption-contract/scripts/test_check_agent_knowledge_consumption.py",
    "package/knowledge-repository-gate-policy.json",
    "package/work-history-checkpoint-recovery-catalog.json",
    "package/architecture-domain-research-contract/schemas/architecture-domain-semantic-ir.schema.json",
    "package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.example.json",
    "package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs",
    "package/architecture-domain-research-contract/scripts/test_check_architecture_domain_semantic_ir.cjs",
    "package/semantic-rule-responsibility-contract/README.md",
    "package/semantic-rule-responsibility-contract/schemas/semantic-rule-responsibility-catalog.schema.json",
    "package/semantic-rule-responsibility-contract/schemas/semantic-rule-record.schema.json",
    "package/semantic-rule-responsibility-contract/schemas/responsibility-binding.schema.json",
    "package/semantic-rule-responsibility-contract/schemas/tracked-file-admission.schema.json",
    "package/semantic-rule-responsibility-contract/schemas/conformance-record.schema.json",
    "package/semantic-rule-responsibility-contract/vocabularies/canonical-root-vocabulary.json",
    "package/semantic-rule-responsibility-contract/vocabularies/property-semantics.json",
    "package/semantic-rule-responsibility-contract/examples/artifact-semantic-rule-responsibility-catalog.candidate.json",
    "package/semantic-rule-responsibility-contract/scripts/generate_semantic_rule_responsibility_candidate.cjs",
    "package/semantic-rule-responsibility-contract/scripts/check_semantic_rule_responsibility.cjs",
    "package/semantic-rule-responsibility-contract/scripts/test_check_semantic_rule_responsibility.cjs",
    "package/operation-order-lifecycle-contract/README.md",
    "package/operation-order-lifecycle-contract/schemas/operation-order-lifecycle-contract.schema.json",
    "package/operation-order-lifecycle-contract/vocabularies/property-semantics.json",
    "package/operation-order-lifecycle-contract/examples/operation-order-lifecycle.candidate.json",
    "package/operation-order-lifecycle-contract/fixtures/adversarial-fixtures.json",
    "package/operation-order-lifecycle-contract/scripts/operation_order_lifecycle_model.cjs",
    "package/operation-order-lifecycle-contract/scripts/generate_operation_order_lifecycle_candidate.cjs",
    "package/operation-order-lifecycle-contract/scripts/check_operation_order_lifecycle.cjs",
    "package/operation-order-lifecycle-contract/scripts/test_check_operation_order_lifecycle.cjs",
    "package/artifact-improvement-cycle-contract/README.md",
    "package/artifact-improvement-cycle-contract/schemas/artifact-improvement-cycle.schema.json",
    "package/artifact-improvement-cycle-contract/schemas/artifact-portfolio-snapshot.schema.json",
    "package/artifact-improvement-cycle-contract/schemas/artifact-operation-historical-corpus.schema.json",
    "package/artifact-improvement-cycle-contract/schemas/artifact-semantic-consumer-graph.schema.json",
    "package/artifact-improvement-cycle-contract/schemas/artifact-operation-historical-replay.schema.json",
    "package/artifact-improvement-cycle-contract/schemas/artifact-evolution-candidate.schema.json",
    "package/artifact-improvement-cycle-contract/vocabularies/artifact-improvement-rubric-catalog.json",
    "package/artifact-improvement-cycle-contract/vocabularies/artifact-rsi-profile-catalog.json",
    "package/artifact-improvement-cycle-contract/vocabularies/artifact-evolution-evidence-rubric-catalog.json",
    "package/artifact-improvement-cycle-contract/vocabularies/artifact-operation-label-guide.json",
    "package/artifact-improvement-cycle-contract/vocabularies/artifact-semantic-graph-adapter-catalog.json",
    "package/artifact-improvement-cycle-contract/examples/artifact-improvement-cycle.split.example.json",
    "package/artifact-improvement-cycle-contract/examples/artifact-portfolio.current.snapshot.json",
    "package/artifact-improvement-cycle-contract/examples/artifact-operation-shadow-report.example.json",
    "package/artifact-improvement-cycle-contract/examples/artifact-operation-historical-corpus.current.json",
    "package/artifact-improvement-cycle-contract/examples/artifact-semantic-consumer-graph.current.json",
    "package/artifact-improvement-cycle-contract/examples/artifact-operation-historical-replay.current.json",
    "package/artifact-improvement-cycle-contract/examples/artifact-evolution-candidate.current.json",
    "package/artifact-improvement-cycle-contract/fixtures/artifact-operation-shadow-cases.json",
    "package/artifact-improvement-cycle-contract/scripts/check_artifact_improvement_cycle.cjs",
    "package/artifact-improvement-cycle-contract/scripts/test_artifact_improvement_cycle.cjs",
    "package/artifact-improvement-cycle-contract/scripts/collect_artifact_portfolio.cjs",
    "package/artifact-improvement-cycle-contract/scripts/check_artifact_portfolio.cjs",
    "package/artifact-improvement-cycle-contract/scripts/evaluate_artifact_operation_shadow.cjs",
    "package/artifact-improvement-cycle-contract/scripts/test_artifact_portfolio_rsi.cjs",
    "package/artifact-improvement-cycle-contract/scripts/collect_artifact_history_candidates.cjs",
    "package/artifact-improvement-cycle-contract/scripts/check_artifact_history_labels.cjs",
    "package/artifact-improvement-cycle-contract/scripts/collect_artifact_semantic_graph.cjs",
    "package/artifact-improvement-cycle-contract/scripts/check_artifact_semantic_graph.cjs",
    "package/artifact-improvement-cycle-contract/scripts/evaluate_artifact_historical_replay.cjs",
    "package/artifact-improvement-cycle-contract/scripts/generate_artifact_evolution_candidate.cjs",
    "package/artifact-improvement-cycle-contract/scripts/check_artifact_evolution_candidate.cjs",
    "package/artifact-improvement-cycle-contract/scripts/test_artifact_evolution_readiness.cjs",
    "lifecycle/loop-lifecycle.md",
    "registry/loop-artifact-index.md",
    "hooks/README.md",
    "hooks/plan-readiness-review.md",
    "hooks/session-checkpoint.md",
    "hooks/session-execution-supervision.md",
    "hooks/checkpoint-recovery.md",
    "hooks/slice-delivery-checkpoint.md",
    "hooks/semantic-contribution-reconciliation.md",
    "hooks/work-objective-change-propagation.md",
    "hooks/operational-observability-review.md",
    "hooks/composition-improvement-review.md",
    "hooks/knowledge-discovery.md",
    "hooks/knowledge-context-assessment.md",
    "hooks/knowledge-change-publication.md",
    "scripts/README.md",
    "scripts/review_plan_readiness.py",
    "scripts/test_check_loop_architecture.py",
    "scripts/check_portable_artifact_docs.py",
    "scripts/test_check_portable_artifact_docs.py",
    "scripts/check_runtime_operation_convergence.py",
    "scripts/test_check_runtime_operation_convergence.py",
    "scripts/check_agent_composition.cjs",
    "scripts/test_check_agent_composition.cjs",
    "scripts/check_ai_execution_contract.cjs",
    "scripts/test_check_ai_execution_contract.cjs",
    "scripts/check_work_history_contract.py",
    "scripts/check_semantic_contribution_reconciliation.py",
    "scripts/test_check_semantic_contribution_reconciliation.py",
    "package/work-objective-change-contract/scripts/check_work_objective_change.py",
    "package/work-objective-change-contract/scripts/test_check_work_objective_change.py",
    "scripts/check_engineering_ubiquitous_language.py",
    "scripts/test_check_engineering_ubiquitous_language.py",
)

REQUIRED_CONTENT = {
    "core/loop-scope-hierarchy-governance.md": (
        "Canonical Scope Decision",
        "Framework Loop",
        "Team Loop",
        "Personal Loop",
        "Runtime Instance Boundary",
        "authorityEffect: none",
    ),
    "package/loop-scope-hierarchy-contract/README.md": (
        "loop-scope-hierarchy-contract/v1",
        "framework",
        "team",
        "personal",
        "runtime instance (not a reusable scope)",
        "MCP",
        "authorityEffect: none",
    ),
    "core/human-in-the-loop-governance.md": (
        "Decision Purposes",
        "Last Responsible Point",
        "Rubric Binding",
        "Correction, Appeal, And Revocation",
        "authorityEffect",
    ),
    "core/engineering-optimization-governance.md": (
        "non-compensatory",
        "Optimization Decision Context",
        "Personalized Preference Evidence",
        "Robust Recommendation",
        "Characteristic Composition",
    ),
    "core/engineering-gate-governance.md": (
        "Canonical Responsibility Split",
        "Workflow Placement Patterns",
        "Named Gate Sets",
        "Ordering And Priority",
        "Evaluation, Authority, Activation, And Postcondition",
    ),
    "package/human-decision-loop-contract/README.md": (
        "human-decision-loop/v1",
        "Role Separation",
        "Guaranteed And Discovered Evidence",
        "Governance And Guardrails",
    ),
    "package/engineering-optimization-contract/README.md": (
        "engineering-optimization/v1",
        "Role Separation",
        "Guaranteed And Discovered Evidence",
        "Governance And Guardrails",
    ),
    "package/engineering-gate-contract/README.md": (
        "engineering-gate/v1",
        "Role Separation",
        "Guaranteed And Discovered Evidence",
        "Governance And Guardrails",
    ),
    "core/engineering-calibration-and-review-governance.md": (
        "Canonical Responsibility Split",
        "Evidence Classes",
        "Required Calibration Domains And Evidence Layers",
        "Readiness State Machine",
        "Disposition Separation",
    ),
    "package/engineering-calibration-readiness-contract/README.md": (
        "engineering-calibration-readiness/v1",
        "engineering-independent-review-input/v1",
        "engineering-representative-calibration-plan/v1",
        "Cross-Artifact Closure",
        "Role Separation",
        "Guaranteed And Discovered Evidence",
        "Governance And Guardrails",
    ),
    "core/workflow-loop-agent-responsibility-governance.md": (
        "Canonical Definitions",
        "Responsibility Matrix",
        "Required Responsibility Handshake",
        "Profile Conformance Levels",
        "Lifecycle And Promotion",
    ),
    "core/agent-knowledge-role-governance.md": (
        "Persona Contract",
        "Knowledge-use Contract",
        "Instruction Contract",
        "Dynamic-agent Synthesis",
        "authorityEffect: none",
    ),
    "package/dynamic-agent-composition-contract/README.md": (
        "dynamic-agent-blueprint/v1",
        "coverage gap",
        "ephemeral",
        "report-only",
    ),
    "package/dynamic-loop-composition-contract/README.md": (
        "dynamic-loop-blueprint/v1",
        "registered loop",
        "finite phase DAG",
        "ephemeral",
        "report-only",
    ),
    "core/runtime-artifact-governance.md": (
        ".collab/artifacts",
        ".collab/memory",
        "Four Artifact Identities",
        "Composition Improvement Review",
        "automatic",
    ),
    "package/runtime-artifact-bundle-contract/README.md": (
        "runtime-artifact-bundle/v1",
        ".collab/artifacts/<work-id>/<run-id>/",
        "immutable",
        "automaticPromotion",
        "report-only",
    ),
    "package/work-execution-binding-contract/README.md": (
        "work-execution-binding/v1",
        "intake Orchestrator",
        "worktree loop owner",
        "deterministic event router",
        "review_ready",
    ),
    "core/ai-execution-governance.md": (
        "AI Execution Modes",
        "communication",
        "investigation",
        "single_task",
        "loop",
        "orchestration",
        "session_control",
        "Report-Only And Hardening Policy",
    ),
    "core/ai-execution-mode-operation-governance.md": (
        "Minimum Operation Envelope",
        "Instruction Execution Admission",
        "instruction-execution-admission/v1",
        "acceptedAsEvidence: false",
        "Reassessment And New Instructions",
        "Checkpoint, Rollback, And Recovery",
        "Runtime Compatibility Boundary",
    ),
    "core/runtime-work-session-governance.md": (
        ".collab/memory/",
        "session.db",
        "schema-version.json",
        "configuration/",
        "sessions/<session-id>/",
        "workers/<assignment-id>/",
        "Operation State Convergence",
        "immutable-id conflict",
    ),
    "core/execution-provenance-governance.md": (
        "Worker Startup Evidence",
        "Independent Outcome Axes",
        "task_acknowledged",
    ),
    "core/model-cost-routing-governance.md": (
        "approval: the authorized owner",
        "configuration: the runtime",
        "effective activation",
        "observation: effective calls",
    ),
    "hooks/session-checkpoint.md": (
        ".collab/memory",
        "runtime operation convergence",
    ),
    "package/runtime-operation-convergence-contract.md": (
        "runtime-operation-convergence/v1",
        "runtime-operation-convergence/v2",
        "Completion Convergence",
        "Decision Projection Parity",
        "approvalState",
        "configurationState",
        "effectiveState",
        "observationState",
    ),
    "hooks/session-execution-supervision.md": (
        "Meaningful Progress",
        "State Classification",
        "lastMeaningfulProgressAt",
        "declared_wait",
        "settlement_pending",
        "stalled",
        "orphaned",
        "Close And Hygiene Check",
    ),
    "hooks/README.md": (
        "Checkpoint Recovery",
        "Phase Acceptance Gate",
        "policy_refs_only_activation_off",
    ),
    "package/reasoning-evidence-retention-contract.md": (
        "policy_refs_only_activation_off",
        "Hidden provider reasoning is never requested",
        "Activation is exactly `none` / `off`.",
    ),
    "package/work-history-checkpoint-recovery-contract.md": (
        "Rollback never rewrites facts",
        "fork_from_checkpoint",
    ),
    "package/loop-phase-workflow-candidate.md": (
        "readonly canonicalRoot: '.collab/memory'",
    ),
    "core/phase-acceptance-gate-governance.md": (
        "phase_acceptance/v1",
        "completed",
        "accepted",
        "Do not dispatch readiness",
        "acceptanceDecisionRef",
    ),
    "hooks/phase-acceptance-gate.md": (
        "worker_done",
        "phase_acceptance/v1",
    ),
    "skill/loop-operation/SKILL.md": (
        "Session Execution Supervision Hook",
        "Phase Acceptance Gate Hook",
        "semantic-integration-protocol.md",
    ),
    "core/semantic-contribution-integration-governance.md": (
        "A commit is a carrier of work intent, not the intent itself.",
        "ported_semantically",
        "absorbed_by_stronger_implementation",
        "Pull Request Readiness",
    ),
    "package/semantic-contribution-reconciliation/README.md": (
        "semantic-contribution-reconciliation/v1",
        "Invariant Mapping",
        "Privacy And Safety",
    ),
    "hooks/semantic-contribution-reconciliation.md": (
        "same-issue worktree outside the selected lineage",
        "Do not restore older helpers",
        "partially_ported",
    ),
    "core/distributed-work-coordination-governance.md": (
        "Four Authority Axes",
        "Objective Revision And A2A Propagation",
        "Architecture-Specific Propagation",
        "review capacity",
    ),
    "core/ubiquitous-language-governance.md": (
        "Canonical Terms",
        "Provider Anti-Corruption Mappings",
        "agent profile",
        "Dispatch",
    ),
    "core/tool-integration-governance.md": (
        "Declarative Core And Procedural Extension",
        "composition binding",
        "fail closed",
    ),
    "core/agent-loop-extraction-governance.md": (
        "Evidence Threshold",
        "Spawn Contract",
        "Privacy And Retention",
    ),
    "package/work-objective-change-contract/README.md": (
        "work-objective-change/v1",
        "acknowledgement",
        "provider-neutral",
    ),
    "package/tool-adapter-contract/README.md": (
        "Procedural Extension Gate",
        "composition layer",
        "Use, Instruction, And Operation Separation",
        "external-tool-operation-binding/v1",
    ),
    "package/agent-capability-package/README.md": (
        "artifacts/agents/<context>/",
        ".collab/memory/configuration/",
        ".collab.artifact/agents/personal",
        "default deny",
    ),
    "core/operational-observability-governance.md": (
        "Canonical Metric Families",
        "Orca History Baseline",
        "Anti-Gaming And Human Guardrails",
        "authorityEffect: none",
    ),
    "package/operational-observability-contract/README.md": (
        "operational-observation-snapshot/v1",
        "workflow-pattern-observation/v1",
        "selected, activated, completed, accepted, and converged",
        "Signal And Decision Separation",
        "high-cardinality",
    ),
    "hooks/operational-observability-review.md": (
        "Unknown is not zero",
        "authorityEffect: none",
        "No individual productivity ranking",
    ),
    "core/knowledge-governance.md": (
        "Separation From A Knowledge Store",
        "Knowledge Context Packet",
        "Find And Compose Protocol",
        "Multi-Perspective Evidence Architecture",
        "Component Evaluation And Feedback",
        "Add, Update, Supersede, And Archive Protocol",
        "Cross-Session And Cross-Worktree Rules",
    ),
    "package/knowledge-context-contract/README.md": (
        "knowledge-context/v1",
        "knowledge-context/v2",
        "knowledge-projection/v1",
        "execution-context/v1",
        "knowledge-change-set/v1",
        "V1 remains unchanged and valid",
        "authorityEffect",
        "report-only",
    ),
    "package/knowledge-store-projection-contract/README.md": (
        "knowledge-source-catalog/v1",
        "knowledge-corpus-projection/v1",
        "knowledge-corpus-sync-observation/v1",
        "Source freshness and Projection synchronization are separate axes",
        "authorityEffect: none",
    ),
    "package/knowledge-context-assessment-contract/README.md": (
        "knowledge-context-assessment/v1",
        "typed retrieval observation",
        "sufficient",
        "request_context",
        "authorityEffect: none",
    ),
    "package/knowledge-offline-gate-evaluation-contract/README.md": (
        "Required Case Families",
        "adapter-observation normalization equivalence",
        "report-only",
        "Runtime adoption requires",
    ),
    "package/agent-knowledge-consumption-contract/README.md": (
        "agent-knowledge-consumption-receipt/v1",
        "available < discovered < retrieved < selected < delivered < applied < accepted",
        "runtime_memory",
        "authorityEffect",
    ),
    "package/instruction-execution-admission-contract/README.md": (
        "instruction-execution-admission/v1",
        "instruction-execution-admission/v2",
        "instruction-execution-admission-report/v1",
        "instruction-execution-admission-report/v2",
        "report_only_candidate",
        "legacy_unverified",
        "issue-execution-intake/v2",
        "lifecycleScope: pre_existing",
        "acceptedAsEvidence: false",
        "authorityEffect: none",
    ),
    "hooks/knowledge-discovery.md": (
        "catalog snapshot",
        "knowledge-context/v1",
        "knowledge-context/v2",
        "risk class",
    ),
    "hooks/knowledge-context-assessment.md": (
        "knowledge-context-assessment/v1",
        "typed retrieval outcome",
        "authorityEffect: none",
        "accept a phase",
    ),
    "hooks/knowledge-change-publication.md": (
        "knowledge-change-set/v1",
        "publication owner",
        "worktree settlement",
    ),
    "hooks/work-objective-change-propagation.md": (
        "Delivery",
        "acknowledgement",
        "fan-in",
    ),
}

CONTEXT_SPECIFIC_PATTERNS = (
    re.compile(r"resources/(plan|artifact)/(agent|chat-gateway|conversation)/"),
    re.compile(r"\bagent-runtime\b"),
    re.compile(r"\bchat-gateway\b"),
)

CHECKER_REGISTRY = (
    LOOP_ARCHITECTURE
    / "package"
    / "tool-adapter-contract"
    / "vocabularies"
    / "loop-architecture-checker-registry.json"
)

BOOTSTRAP_CHECKS = (
    (
        "checker:registry:check",
        (
            "python3",
            "artifacts/loop-architecture/package/tool-adapter-contract/scripts/check_loop_architecture_checker_registry.py",
            "--input",
            "artifacts/loop-architecture/package/tool-adapter-contract/vocabularies/loop-architecture-checker-registry.json",
        ),
    ),
    (
        "checker:registry:test",
        (
            "python3",
            "artifacts/loop-architecture/package/tool-adapter-contract/scripts/test_check_loop_architecture_checker_registry.py",
        ),
    ),
)


def registered_composed_checks(registry_path: Path = CHECKER_REGISTRY) -> tuple[tuple[str, tuple[str, ...]], ...]:
    if not registry_path.is_file():
        return ()
    registry = json.loads(registry_path.read_text(encoding="utf-8"))
    return tuple(
        (entry["checkerId"], tuple(entry["command"]))
        for entry in registry.get("entries", [])
        if entry.get("centralRequired") is True
    )


COMPOSED_CHECKS = BOOTSTRAP_CHECKS + registered_composed_checks()


def repository_content_snapshot(repository_root: Path) -> dict[str, str]:
    """Hash tracked and visible untracked files while excluding runtime-local state."""

    paths: set[str] = set()
    for command in (
        ("git", "ls-files", "-z"),
        ("git", "ls-files", "--others", "--exclude-standard", "-z"),
    ):
        result = subprocess.run(command, cwd=repository_root, check=False, capture_output=True)
        if result.returncode != 0:
            continue
        paths.update(item.decode("utf-8") for item in result.stdout.split(b"\0") if item)
    snapshot: dict[str, str] = {}
    for relative in sorted(paths):
        if relative == ".collab" or relative.startswith(".collab/"):
            continue
        path = repository_root / relative
        if path.is_file():
            snapshot[relative] = hashlib.sha256(path.read_bytes()).hexdigest()
    return snapshot


def repository_node_runtime_findings(runner=subprocess.run) -> list[Finding]:
    repository_root = LOOP_ARCHITECTURE.parents[1]
    selected = (repository_root / ".nvmrc").read_text(encoding="utf-8").strip()
    result = runner(
        ("node", "--version"),
        cwd=repository_root,
        check=False,
        capture_output=True,
        text=True,
    )
    observed = getattr(result, "stdout", "").strip().removeprefix("v")
    if result.returncode != 0 or observed != selected:
        return [
            Finding(
                "issue",
                rel(CHECKER_REGISTRY),
                f"repository Node runtime mismatch: selected {selected}, observed {observed or 'unavailable'}",
            )
        ]
    return []


def composed_check_findings(
    checks: tuple[tuple[str, tuple[str, ...]], ...] = COMPOSED_CHECKS,
    runner=subprocess.run,
    snapshotter=None,
) -> list[Finding]:
    """Execute bounded package mechanisms with stable, non-governance identities."""

    findings: list[Finding] = []
    repository_root = LOOP_ARCHITECTURE.parents[1]
    production_runner = runner is subprocess.run
    if production_runner:
        runtime_findings = repository_node_runtime_findings(runner)
        if runtime_findings:
            return runtime_findings
    if snapshotter is None and production_runner:
        snapshotter = lambda: repository_content_snapshot(repository_root)
    before = snapshotter() if snapshotter else None
    child_environment = os.environ.copy()
    child_environment["PYTHONDONTWRITEBYTECODE"] = "1"
    for check_id, command in checks:
        result = runner(
            command,
            cwd=repository_root,
            check=False,
            capture_output=True,
            text=True,
            env=child_environment,
        )
        if result.returncode != 0:
            findings.append(
                Finding(
                    "issue",
                    rel(LOOP_ARCHITECTURE),
                    f"{check_id} composed mechanism failed with exit {result.returncode}",
                )
            )
    after = snapshotter() if snapshotter else None
    if before is not None and after != before:
        changed = sorted(set(before or {}) ^ set(after or {}))
        changed.extend(
            path for path in sorted(set(before or {}) & set(after or {})) if before[path] != after[path]
        )
        findings.append(
            Finding(
                "issue",
                rel(CHECKER_REGISTRY),
                "central no-write checker set mutated repository files: " + ", ".join(changed[:8]),
            )
        )
    return findings


def json_integrity_findings(path: Path) -> list[Finding]:
    """Reject invalid JSON and duplicate object keys before schema validation."""

    duplicate_keys: list[str] = []

    def reject_duplicates(pairs: list[tuple[str, object]]) -> dict[str, object]:
        result: dict[str, object] = {}
        for key, value in pairs:
            if key in result:
                duplicate_keys.append(key)
            result[key] = value
        return result

    try:
        document = json.loads(read(path), object_pairs_hook=reject_duplicates)
    except json.JSONDecodeError as error:
        return [
            Finding(
                "issue",
                rel(path),
                f"invalid JSON before schema validation at line {error.lineno}, column {error.colno}",
            )
        ]

    findings = [
        Finding(
            "issue",
            rel(path),
            f"duplicate JSON object key before schema validation: {key}",
        )
        for key in sorted(set(duplicate_keys))
    ]
    findings.extend(semantic_identifier_findings(path, document))
    return findings


def semantic_identifier_findings(path: Path, document: object) -> list[Finding]:
    """Reject duplicate responsibility identities inside one declared collection."""

    findings: list[Finding] = []

    def visit(value: object, location: str) -> None:
        if isinstance(value, list):
            seen: dict[str, int] = {}
            for index, item in enumerate(value):
                if not isinstance(item, dict):
                    continue
                identifier = item.get("responsibilityId")
                if not isinstance(identifier, str):
                    continue
                if identifier in seen:
                    findings.append(
                        Finding(
                            "issue",
                            rel(path),
                            "duplicate semantic responsibilityId "
                            f"at {location}[{seen[identifier]}] and {location}[{index}]: {identifier}",
                        )
                    )
                else:
                    seen[identifier] = index
            for index, item in enumerate(value):
                visit(item, f"{location}[{index}]")
        elif isinstance(value, dict):
            for key, item in value.items():
                visit(item, f"{location}.{key}")

    visit(document, "$")
    return findings


def check_architecture() -> list[Finding]:
    findings: list[Finding] = []
    for relative in REQUIRED_PATHS:
        path = LOOP_ARCHITECTURE / relative
        if not path.exists():
            findings.append(Finding("issue", rel(path), "missing required loop architecture file"))

    findings.extend(composed_check_findings())

    for relative, markers in REQUIRED_CONTENT.items():
        path = LOOP_ARCHITECTURE / relative
        if not path.exists():
            continue
        content = read(path)
        for marker in markers:
            if marker not in content:
                findings.append(
                    Finding(
                        "issue",
                        rel(path),
                        f"missing required architecture marker: {marker}",
                    )
                )

    common_paths = [
        LOOP_ARCHITECTURE / "README.md",
        *(LOOP_ARCHITECTURE / "core").glob("*.md"),
        *(LOOP_ARCHITECTURE / "package").glob("*.md"),
        *(LOOP_ARCHITECTURE / "lifecycle").glob("*.md"),
    ]
    for path in sorted(item for item in common_paths if item.exists()):
        text = read(path)
        for pattern in CONTEXT_SPECIFIC_PATTERNS:
            if pattern.search(text):
                findings.append(
                    Finding(
                        "warning",
                        rel(path),
                        f"possible context-specific wording in common architecture: {pattern.pattern}",
                    )
                )
                break

    for path in markdown_files(LOOP_ARCHITECTURE):
        text = text_without_fenced_code(read(path))
        if "[TODO" in text or re.search(r"\bTODO:\s", text):
            findings.append(Finding("warning", rel(path), "unresolved scaffold TODO"))

    for path in sorted(LOOP_ARCHITECTURE.rglob("*.json")):
        findings.extend(json_integrity_findings(path))

    findings.extend(check_links(LOOP_ARCHITECTURE))
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on warnings as well as issues.")
    args = parser.parse_args()

    findings = check_architecture()
    print_report("Loop Architecture Check", findings)
    return exit_code(findings, args.strict)


if __name__ == "__main__":
    raise SystemExit(main())
