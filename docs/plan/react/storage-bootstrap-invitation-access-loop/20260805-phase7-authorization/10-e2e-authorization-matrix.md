# Phase 7 Coordinator E2E Authorization Matrix

## Purpose

This matrix is the coordinator-owned fan-in gate after the three module
writers complete. It does not infer authorization from hidden UI controls; the
direct API result and server-filtered response remain authoritative.

## Required Actors

- anonymous browser;
- expired or revoked normal session;
- observer in the target team;
- member in the target team;
- owner in the target team without `storage:manage`;
- principal with `storage:manage` independently of Team owner role;
- authenticated principal outside the target team;
- exact internal service identity with and without the required capability;
- exact service identity with a verified and mismatched OBO subject.

## Required Decisions

| Surface                          | Read expectation                                             | Mutation expectation                                          | Non-enumeration evidence                                                     |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Team navigation/context          | filter to current membership and allowed projects            | owner-only settings/membership actions                        | missing and outside-Team targets share `404 resource.not-found`              |
| Team invitation administration   | owner capability only                                        | issue/rotate/revoke/recover require exact Origin              | no list/action/error exposes plaintext, selector, digest, or provider detail |
| Team storage                     | coarse health separated from protected diagnostics           | `storage:manage`, independent of owner role                   | denial does not expose configured provider/resource/credential state         |
| Board workspace/project snapshot | observer/member/owner reads only within allowed Team/project | observer denied; member/owner allowed only for resolved scope | missing and outside-project resources share status/body shape                |
| Board graph/mission/document     | resolve resource to Team/project before authorization        | observer denied; contradictory body scope rejected            | caller-supplied Team/project cannot change effective scope                   |
| Diagnostics/health               | public health remains strictly coarse                        | diagnostics restricted to storage administrator               | raw path, provider, token, database, identifier, and adapter detail absent   |
| RSC/browser clients              | derive browser actor from normal session                     | same Origin/capability rules as JSON routes                   | environment or query `userId` cannot select another actor                    |
| Internal service/OBO             | exact audience/capability and verified subject               | no browser-cookie or URL-prefix fallback                      | missing/wrong identity returns `401 internal-service.unauthorized`           |

## HTTP Status Contract

```text
missing/invalid/expired/revoked browser session -> 401 auth.unauthenticated
authenticated but coarse capability/role denied -> 403 auth.forbidden
missing or out-of-scope resource                -> 404 resource.not-found
missing/wrong internal identity                 -> 401 internal-service.unauthorized
```

Every error body must contain only `code`, `retryable`, and `correlationId`.
The tests must compare complete status/body shapes for missing versus
out-of-scope resources, not merely assert both requests failed.

## Cache And Role-Change Contract

After membership, role, or storage permission changes:

1. the server persists the decision;
2. every normal session for the affected principal is revoked or rejected on
   its next authoritative lookup;
3. Web clears the full principal context (`auth-session`, personal settings,
   navigation, dashboard, work areas, workspace, storage status, and revision);
4. cached visibility never substitutes for the server decision.

## Execution Gate

Do not materialize route-specific tests until the Admin and Board writer
receipts freeze their controller constructors and authority adapters. The final
suite belongs under `e2e/tests/authorization/`, runs with `test:p0p1`, and must
name any excluded hidden caller as a stopped residual rather than silently
omitting it.
