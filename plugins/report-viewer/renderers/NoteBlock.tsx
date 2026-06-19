import type { NoteBlockView } from '../types.js';

export function NoteBlock({ block }: { block: NoteBlockView }) {
  return (
    <div
      className="plugin-report-viewer__note"
      data-tone={block.tone ?? 'default'}
    >
      <span className="plugin-report-viewer__note-icon" aria-hidden="true">📝</span>
      <p className="plugin-report-viewer__note-text">{block.text}</p>
    </div>
  );
}
