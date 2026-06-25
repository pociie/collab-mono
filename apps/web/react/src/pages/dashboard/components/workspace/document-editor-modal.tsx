import { lazy, Suspense } from 'react';

const DocumentEditorDialog = lazy(() =>
  import('./document-editor-dialog.js').then(module => ({
    default: module.DocumentEditorDialog,
  })),
);

interface DocumentEditorModalProps {
  open: boolean;
  onClose: () => void;
}

export function DocumentEditorModal({ open, onClose }: DocumentEditorModalProps) {
  if (!open) return null;

  return (
    <Suspense fallback={null}>
      <DocumentEditorDialog open={open} onClose={onClose} />
    </Suspense>
  );
}
