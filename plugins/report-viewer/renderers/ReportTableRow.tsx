import type { ReportTableRowBlockView } from '../types.js';

export function ReportTableRow({ block }: { block: ReportTableRowBlockView }) {
  return (
    <tr className="plugin-report-viewer__table-row" data-status={block.status}>
      <td className="plugin-report-viewer__table-cell plugin-report-viewer__table-cell--status">
        <span
          className="plugin-report-viewer__row-status"
          data-status={block.status}
        >
          {block.status}
        </span>
      </td>
      <td className="plugin-report-viewer__table-cell plugin-report-viewer__table-cell--label">
        {block.label}
      </td>
      {block.rationale ? (
        <td className="plugin-report-viewer__table-cell plugin-report-viewer__table-cell--rationale">
          {block.rationale}
        </td>
      ) : (
        <td className="plugin-report-viewer__table-cell plugin-report-viewer__table-cell--rationale" />
      )}
    </tr>
  );
}
