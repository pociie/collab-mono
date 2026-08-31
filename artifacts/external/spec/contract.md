# External Artifact Contract

## Purpose

`external-artifact/v1` defines the provider-neutral manifest for versioned
provider and external-domain facts stored under `artifacts/external/**`.
It separates durable external capability knowledge from Workflow semantics,
runtime adapters, Skills, MCP activation, mutable provider observations, and
effect authority.

## Owned Meaning

An external artifact owns:

- one project-owned external artifact identity and category;
- external owner/source references and exact fact files;
- observation time, currentness, refresh triggers, and expiry;
- normalized advertised capabilities and effect classes;
- adapter, Skill, Tool, and MCP references without embedding their behavior;
- qualification requirements, fallback, limitations, and lifecycle;
- an explicit runtime/private-data exclusion boundary.

It must not own provider-neutral business decisions, live capability
availability, authentication, commands, runtime sessions, raw provider
responses, assignment, acceptance, or effect authority.

## Categories

- `provider_capability`: model, API, SDK, service, or provider feature facts;
- `tool_surface`: externally owned CLI/API Tool facts;
- `mcp_surface`: MCP server capability and compatibility facts;
- `external_domain_reference`: reusable facts owned outside this repository;
- `adapter_compatibility`: a versioned provider-to-port compatibility profile.

## Files

- `schemas/external-artifact.schema.json` defines the portable shape;
- `scripts/check_external_artifact.py` validates source placement, currentness,
  capability, authority, and privacy rules;
- `scripts/test_external_artifact.py` tests the OpenAI provider artifact and
  adversarial mutations.

The first concrete artifact is
`artifacts/external/model-provider/openai-gpt-5-6/external-artifact.json`.

## Validation

```sh
python3 artifacts/external/spec/scripts/check_external_artifact.py \
  artifacts/external/model-provider/openai-gpt-5-6/external-artifact.json

python3 artifacts/external/spec/scripts/test_external_artifact.py
```

A passing record is report-only. It does not prove current provider
availability, grant a capability, connect MCP, authorize a request, accept a
cost, or perform an external effect.
