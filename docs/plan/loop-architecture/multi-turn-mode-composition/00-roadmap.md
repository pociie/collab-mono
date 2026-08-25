# Multi-Turn Mode Composition Roadmap

## Purpose

This roadmap orders the bounded, report-only contract work for composing the
six AI execution modes across turns. It is planning and ordering context, not
mutable session state, runtime selection, effect authority, or acceptance.

## Selected Phase

1. [Report-only contract and offline evaluation](phases/10-report-only-contract-and-offline-evaluation.md)
   defines sequential transitions, bounded nested segments, document and
   memory continuity, a noncompensatory rubric, deterministic validation, and
   adversarial fixtures.

## Held Successors

The following work is deliberately not selected by this roadmap:

- runtime selector or continuation-transfer changes under `apps/**`;
- online shadow evaluation against live prompt runs;
- automatic source-document or knowledge publication;
- automatic session mutation, mode transition, phase advancement, or recovery;
- learned routing or aggregate-score optimization.

A successor must be selected separately after a runtime owner accepts the
contract, representative multi-turn traces are sanitized, baseline labels are
independently reviewed, and rollback and observation boundaries are available.
