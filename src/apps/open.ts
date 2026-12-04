import { useWindows } from '@/stores/windows'
import { fileKind, type VfsNode } from '@/lib/vfs'
import { useToasts } from '@/stores/toasts'

/** Open a workspace file with the right application. */
export function openFileInApp(node: VfsNode) {
  const wm = useWindows()
  const kind = fileKind(node.name)
  if (kind === 'spreadsheet') return wm.open('sheet', { fileId: node.id, title: node.name })
  if (kind === 'document' || kind === 'text') return wm.open('editor', { fileId: node.id, title: node.name })
  useToasts().push('info', 'No app for this file type', 'Download it to open on your device.')
}
