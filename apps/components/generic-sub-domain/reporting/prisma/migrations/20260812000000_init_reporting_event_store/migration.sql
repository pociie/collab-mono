-- CreateTable
CREATE TABLE "report_streams" (
    "stream_id" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "report_streams_pkey" PRIMARY KEY ("stream_id"),
    CONSTRAINT "report_streams_revision_nonnegative" CHECK ("revision" >= 0)
);

-- CreateTable
CREATE TABLE "report_events" (
    "event_id" UUID NOT NULL,
    "stream_id" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,
    "envelope" JSONB NOT NULL,

    CONSTRAINT "report_events_pkey" PRIMARY KEY ("event_id"),
    CONSTRAINT "report_events_sequence_positive" CHECK ("sequence" > 0),
    CONSTRAINT "report_events_envelope_shape" CHECK (
        jsonb_typeof("envelope") = 'object'
        AND jsonb_typeof("envelope" -> 'eventId') = 'string'
        AND jsonb_typeof("envelope" -> 'streamId') = 'string'
        AND jsonb_typeof("envelope" -> 'sequence') = 'number'
        AND jsonb_typeof("envelope" -> 'occurredAt') = 'string'
        AND jsonb_typeof("envelope" -> 'schemaVersion') = 'number'
        AND jsonb_typeof("envelope" -> 'actor') = 'object'
        AND jsonb_typeof("envelope" -> 'payload') = 'object'
    ),
    CONSTRAINT "report_events_envelope_event_id_matches" CHECK (
        LOWER("envelope" ->> 'eventId') = "event_id"::TEXT
    ),
    CONSTRAINT "report_events_envelope_stream_id_matches" CHECK (
        "envelope" ->> 'streamId' = "stream_id"
    ),
    CONSTRAINT "report_events_envelope_sequence_matches" CHECK (
        "envelope" ->> 'sequence' = "sequence"::TEXT
    ),
    CONSTRAINT "report_events_envelope_occurrence_matches" CHECK (
        ("envelope" ->> 'occurredAt')::TIMESTAMPTZ = "occurred_at"
    ),
    CONSTRAINT "report_events_envelope_schema_version_positive" CHECK (
        ("envelope" ->> 'schemaVersion')::NUMERIC > 0
        AND MOD(("envelope" ->> 'schemaVersion')::NUMERIC, 1) = 0
    )
);

-- CreateIndex
CREATE UNIQUE INDEX "report_events_stream_id_sequence_key"
ON "report_events"("stream_id", "sequence");

-- CreateIndex
CREATE INDEX "report_events_occurred_at_idx"
ON "report_events"("occurred_at");

-- AddForeignKey
ALTER TABLE "report_events"
ADD CONSTRAINT "report_events_stream_id_fkey"
FOREIGN KEY ("stream_id") REFERENCES "report_streams"("stream_id")
ON DELETE RESTRICT ON UPDATE CASCADE;
