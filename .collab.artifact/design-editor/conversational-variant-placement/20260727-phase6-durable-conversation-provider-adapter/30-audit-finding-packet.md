# Phase 6 Audit Finding Packet

## durable_conversation

The browser previously persisted only after a terminal provider response. A
crash or duplicate dispatch could therefore lose the causal turn or invoke the
gateway twice. The gateway does not provide the Design Editor's required
request-reference deduplication.

Decision: the Design Editor bridge owns a durable `begin` before socket send and
one terminal `finalize`. A replayed queued turn is rejected without redispatch;
a replayed terminal turn returns the canonical stored result.

## source_integrity

The component recipe approval pin survived candidate-to-plan projection, but
later work packets, proposals, approvals, and the authoritative merge script
trusted packet IDs without content identity.

Decision: hash the canonical work-packet content, pin it in the proposal and
approval, and make the merge writer reread and compare the exact work packet,
operation projection, complete approved ID set, and hashes. Recipe source
mapping remains blocked rather than manufacturing a source operation.

## image_provider

The repository had an unavailable provider seam but no HTTP implementation,
binary staging, MIME/dimension validation, or durable materializer.

Decision: implement a fetch-based OpenAI Images adapter following the official
`POST /v1/images/generations` contract, explicit model configuration, base64
decode to contained staging, PNG validation, bounded transient retry, abort,
and content-hashed materialization. Runtime composition remains gated until a
durable image-operation reservation prevents duplicate paid dispatch.
