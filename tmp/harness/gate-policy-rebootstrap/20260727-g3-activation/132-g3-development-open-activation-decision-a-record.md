# G3 Development-Open Activation Decision A Record

## Decision

- `decision`: `yes`
- `selected_decision`: `Decision A — bounded Conversation development-open semantics and campaign envelope`
- `recorded_on`: `2026-08-05`
- `decision_basis`: `user standing structural yes`
- `decision_a_status`: `passed`
- `decision_b_status`: `not_decided`
- `source_implementation_authorized`: `false`
- `positive_workspace_authority_authorized`: `false`
- `live_activation_authorized`: `false`
- `g3_status`: `not_started`
- `g2_status`: `passed`
- `formal_g0b_status`: `conditional`
- `track_b_p1_p4_status`: `not_selected`

The user's standing instruction is:

> 목표와 관련되어 일관성있는 구조로 구조적인 설계 확장에 유리하다고
> 판단되면 yes로 간주하고 작업을 이어가주었으면 해.

Decision A packet `126` is bounded to one existing non-hard Conversation
transition, preserves owner boundaries, keeps production and every hard safety
floor strict, and requires Decision B plus a combined readiness fan-in before
any writer starts. Fresh independent review `131` passed the final packet and
confirmed that the three earlier RETURN histories were closed without adding
Decision B, implementation, activation, public schema, Runtime relaxation, or
product-track authority.

The standing structural `yes` therefore applies to Decision A exactly as
reviewed. It does not apply to Decision B or any later implementation or
activation decision.

## Immutable binding

| Material                      | Result                 | SHA-256                                                            |
| ----------------------------- | ---------------------- | ------------------------------------------------------------------ |
| Active implementation plan    | G2 passed; G3 separate | `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279` |
| G3 readiness audit `125`      | PASS-STOP              | `cc7e6212a2b9549473a7ab2ff33cf6f1963e1eaa57a94d2eac8fda69bba4cda0` |
| Final Decision A packet `126` | selected `yes`         | `0ef80c4e79b4d6c5f4c31294acada0d46af2daad5762afb393011a2d6fcaebfc` |
| First RETURN review `127`     | preserved history      | `3dd76ce84cdd0df66b4680a8ec44a37c5295e901998c1b8c7af050e36d4f248f` |
| Second RETURN review `128`    | preserved history      | `18e78e4800d9fc2c286cfef55cdee97b0216decb116d4173fa4c9f9ae8e5f8e7` |
| Third RETURN review `129`     | preserved history      | `1b2c0319be964e0a9b96a786407fef7936c863e782a6490334d612058a497cb5` |
| Final PASS review `131`       | PASS                   | `9e5988afff74081ca7d0d0c6c9c6f5f1075eb7afd396b51874bb2aa262a2f287` |

Any byte change to packet `126` or review `131` invalidates this record and
requires a fresh review and decision binding.

## Selected semantics

For the one exact matched local/test campaign request, and only after every
packet predicate is true, Conversation may return:

```text
top level: require_approval -> allow
authority: write_after_approval -> write_granted
wouldBlock: true

ordered differing rules:
1. ordinary-workspace-edit-approval
2. route-approval-required
```

Both rule rows remain `hardSafety=false`; every hard-safety rule, eligibility
miss, default start, production start, expired campaign, wrong request/root,
scope miss, and rollback remains strict parity. The Conversation owner builds
the complete effective route contract. Chat Gateway may validate the exact
envelope and pass the owner result through, but may not infer authority,
synthesize approval, traverse route meaning, or reconstruct the contract.

The campaign is bounded to the exact packet `126` request, root, actor
`g3_track_a_project_owner`, maximum 30-minute TTL, one worker, one retry, and
the deterministic cost budget and idempotency rules in that packet. Existing
public schemas and keys remain unchanged; only the packet's enumerated matched
row values may differ.

## Authority explicitly not granted

This record does not authorize:

- a positive workspace-authority issuer, verifier, carrier, settlement, run
  binding, consumption path, or final-edge write;
- any Decision B implementation or use of this record as an approval
  settlement attestation;
- any source/test writer, provider override, live process, Socket/CLI
  activation run, deploy, or external action;
- an Agent Runtime relaxation, tool/provider/MCP/grant/shell/network/host
  capability, or synthetic approval;
- a public field, event, enum, export, dependency, or package change;
- G3/G3.5 PASS, formal G0B PASS, Track B, or P1-P4 selection; or
- reuse of the standing `yes` for a security-authority decision.

Production workspace authority remains frozen
`{ hasWriteAccess: false, source: unavailable }`; Agent Runtime's relaxation
allowlist remains empty.

## Next allowed move

Materialize a separate Decision B positive workspace-authority request from
readiness audit `130`. It must receive a fresh independent review and an
explicit user decision because it creates security authority and final-edge
write provenance. Only after Decision A and Decision B have independent PASS
records may a combined readiness fan-in decide whether the serialized source
implementation DAG can start.
