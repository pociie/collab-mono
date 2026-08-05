import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import type { ReportReaderPort } from '../../application/ports/inbound/report-reader-port.js';
import { REPORT_READER } from '../../providers/report.tokens.js';
import { ReadReportQuery } from '../queries/read-report.query.js';

@QueryHandler(ReadReportQuery)
export class ReadReportHandler implements IQueryHandler<ReadReportQuery> {
  constructor(
    @Inject(REPORT_READER) private readonly reader: ReportReaderPort,
  ) {}

  execute(query: ReadReportQuery) {
    return this.reader.read(query.reportId);
  }
}
