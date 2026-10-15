# External Software System Study

This package prepares and operates a bounded, source-grounded study through
separate Framework, Team, and Individual Agent scopes. It is provider-neutral:
Loop Architecture and Agent Loop artifacts own the meaning, while a selected
runtime surface only transports messages and applies admitted operations.

The current reusable topology consists of:

- a Framework control Architecture and Swarm for composition, observation,
  frontier resolution, adaptation, runtime-adapter operation, settlement, and
  independent conformance;
- a Study Team Architecture and Swarm for demand planning, bounded parallel
  domain evidence, source review, knowledge-model curation, synthesis, and
  independent validation; and
- a conditional capability-evolution Architecture and Swarm for reuse-first
  Skill and Tool gap resolution, candidate construction, and independent
  validation without active-run self-modification; and
- individually accountable domain Subjects with their own Agency, Persona,
  context, write claim, validator, communication, and settlement records.

Each run also binds a machine-readable evidence/method catalog. It separates
source families and evidence ceilings, records the analysis methods learned from
external explanations, assesses prerequisite outcomes, projects deep domain
questions, and requires causal explanations with counterevidence and
explain-back. The prepared Claude Code example includes both requested videos
and companion articles without treating them as implementation authority.

The package also binds a deep technical report production profile. A dedicated
writer converts only validated study content into one accessible HTML
manuscript; a separate operator derives a searchable tagged and outlined PDF
candidate; and independent validators inspect manuscript fidelity and the
actual PDF. See the
[report and PDF operation reference](references/deep-technical-study-report-and-pdf-operation.md).
The prepared profile exposes current PDF inspection and font/toolchain gaps, so
it is executable as a candidate renderer but cannot claim PDF/UA, PDF/A, or
publication readiness until those capabilities are qualified.

No Agent activates itself. A new runtime instance must pass cold-start
preparation and instruction admission before reading beyond its projection or
writing its claimed output. Added requirements create successor revisions and
hold only affected nodes and dependent fan-in. Independent ready work remains
eligible to continue.

Every run also consumes the native Working Memory Loop's metadata-only binding.
Mutable state stays in one active `.collab/memory` namespace per worktree;
sanitized immutable run evidence uses `.collab/artifacts`; reusable source uses
`artifacts/**`; archives and shared projections never become active fallbacks.
Per-Agent context/tool/memory admission, the canonical session ledger,
handoff/resume, successor activation, and convergence remain owned by their
native Loop Architecture contracts and enter this package only as refs,
digests, and receipts.

Start with the
[governance structure](external-software-system-study-governance-structure.md),
then see [contract.md](contract.md), [governance.md](governance.md), and the
[operation Skill](skill/external-software-system-study-operation/SKILL.md).
The dormant RSI population is documented in the
[capability-evolution Swarm README](../../../agent-swarms/agent-operation/study-capability-evolution/README.md).

## Communication Views

The canonical payload is structured JSON. Recipient-specific views may add:

| View                   | Use                                  | Required protection                                               |
| ---------------------- | ------------------------------------ | ----------------------------------------------------------------- |
| Markdown or plain text | explanation and accessible fallback  | semantic digest, coverage, explicit omissions                     |
| table                  | repeated fields and claim comparison | column schema, row-set digest, text/JSON fallback                 |
| diagram                | dependencies and lifecycle sequence  | source graph, alt text, text/table fallback                       |
| code anchor            | exact implementation evidence        | repository, commit, path, symbol/range, excerpt digest            |
| diff or patch          | bounded change proposal              | base/target revisions and digests, exact patch digest             |
| image or capture       | visual runtime evidence              | provenance, alt text, fallback, metadata sanitation               |
| validation receipt     | shape or evidence result             | exact subject digests, criteria, limitations, no authority effect |

Transport acknowledgement, semantic alignment, owner acceptance, application,
verification, and accepted-outcome join remain separate receipts.

## Validation

```sh
node artifacts/agent-loop/work/external-software-system-study/scripts/check_study_execution_readiness.cjs
node artifacts/agent-loop/work/external-software-system-study/scripts/check_study_report_profile.cjs
node --test artifacts/agent-loop/work/external-software-system-study/scripts/test_check_study_execution_readiness.cjs
node --test artifacts/agent-loop/work/external-software-system-study/scripts/test_check_study_report_profile.cjs artifacts/agent-loop/work/external-software-system-study/scripts/test_render_study_report_pdf.mjs
python3 artifacts/agent-loop/execution-preparation/working-memory/scripts/check_working_memory_binding.py artifacts/agent-loop/work/external-software-system-study/examples/claude-code-internals-study.working-memory-binding.example.json --pretty
python3 artifacts/agent-loop/spec/ai-execution-envelope/scripts/check_context_tool_memory_binding.py --binding artifacts/agent-loop/work/external-software-system-study/examples/claude-code-internals-study.context-tool-memory-binding.example.json --format json
```

The checker validates represented structure, references, digests, scope and
write isolation, evidence/method/prerequisite/domain bindings, required media,
source-family independence, negotiation, accessibility fallback, privacy,
committed Component coverage, report-profile protection, causality, and
settlement inventory. It cannot prove that
two representations are semantically equivalent, that a study claim is true,
that a PDF is usable or conforming, or that a lifecycle owner accepted,
activated, promoted, or published the candidate.
