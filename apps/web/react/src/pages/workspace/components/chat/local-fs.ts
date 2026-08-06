// Browser-only local filesystem access via the File System Access API.
// No backend involved — the user grants access to a workspace folder once,
// and everything below (listing, recursive search, preview) runs client-side.

export interface LocalFsEntry {
  name: string;
  relPath: string; // path relative to the picked workspace root
  kind: 'file' | 'directory';
  ext?: string;
  size?: number;
  lastModified?: number;
  handle: FileSystemHandle;
}

const SKIP_NAMES = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.turbo',
  '.cache',
  'coverage',
]);

export function isLocalFsSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export async function pickWorkspaceRoot(): Promise<FileSystemDirectoryHandle> {
  return window.showDirectoryPicker({ mode: 'read' });
}

function extOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
}

export async function listDirectoryEntries(
  dir: FileSystemDirectoryHandle,
  relPrefix = '',
): Promise<LocalFsEntry[]> {
  const entries: LocalFsEntry[] = [];
  for await (const [name, handle] of dir.entries()) {
    if (name.startsWith('.') || SKIP_NAMES.has(name)) continue;
    const relPath = relPrefix ? `${relPrefix}/${name}` : name;
    if (handle.kind === 'file') {
      const file = await (handle as FileSystemFileHandle).getFile();
      entries.push({
        name,
        relPath,
        kind: 'file',
        ext: extOf(name),
        size: file.size,
        lastModified: file.lastModified,
        handle,
      });
    } else {
      entries.push({ name, relPath, kind: 'directory', handle });
    }
  }
  entries.sort((a, b) =>
    a.kind !== b.kind ? (a.kind === 'directory' ? -1 : 1) : a.name.localeCompare(b.name),
  );
  return entries;
}

// Builds a flat index of files and directories under `dir`, used to power live
// "@" mention search.
// Capped by depth/count so a huge workspace can't hang the browser.
export async function walkRecursive(
  dir: FileSystemDirectoryHandle,
  opts: { maxDepth?: number; maxEntries?: number } = {},
): Promise<LocalFsEntry[]> {
  const { maxDepth = 8, maxEntries = 3000 } = opts;
  const result: LocalFsEntry[] = [];

  async function walk(handle: FileSystemDirectoryHandle, prefix: string, depth: number) {
    if (depth > maxDepth || result.length >= maxEntries) return;
    const entries = await listDirectoryEntries(handle, prefix);
    for (const entry of entries) {
      if (result.length >= maxEntries) return;
      if (entry.kind === 'file') {
        result.push(entry);
      } else {
        result.push(entry);
        await walk(entry.handle as FileSystemDirectoryHandle, entry.relPath, depth + 1);
      }
    }
  }

  await walk(dir, '', 0);
  return result;
}

const TEXT_EXTS = new Set([
  'ts',
  'tsx',
  'js',
  'jsx',
  'json',
  'md',
  'mdx',
  'yaml',
  'yml',
  'css',
  'html',
  'txt',
  'csv',
]);

export function isPreviewableText(ext?: string): boolean {
  return !!ext && TEXT_EXTS.has(ext);
}

export async function readTextPreview(
  handle: FileSystemFileHandle,
  maxChars = 1200,
): Promise<string> {
  const file = await handle.getFile();
  const text = await file.text();
  return text.slice(0, maxChars);
}

export function formatBytes(size?: number): string {
  if (size == null) return '--';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatModified(ms?: number): string {
  if (!ms) return '--';
  return new Date(ms).toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
