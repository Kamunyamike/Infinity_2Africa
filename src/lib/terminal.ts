/**
 * Simulated Linux shell.
 *
 * Interprets a small set of commands against the virtual filesystem.
 * There is deliberately NO path from here to the host OS: no eval, no
 * child processes, no network. Unknown commands are rejected.
 */
import {
  type VfsState,
  VfsError,
  children,
  createNode,
  displayPath,
  pathOf,
  resolve,
  splitPath,
  writeFile,
  remove,
  isProtected,
  fileKind,
} from './vfs'
import { htmlToText, escapeHtml } from './validation'

export interface ShellContext {
  vfs: VfsState
  cwdId: string
  user: string
  host: string
  now?: Date
  history?: string[]
  /** Called after the filesystem changes so the caller can persist. */
  onChange?: () => void
}

export interface ShellResult {
  output: string[]
  cwdId: string
  clear?: boolean
  error?: boolean
}

export const COMMANDS: Record<string, string> = {
  help: 'Show available commands',
  ls: 'List files (ls [-l] [path])',
  pwd: 'Print working directory',
  cd: 'Change directory (cd [path])',
  mkdir: 'Create a folder (mkdir name)',
  touch: 'Create an empty file (touch name)',
  echo: 'Print text, or write to a file with > or >>',
  cat: 'Show a file’s contents',
  rm: 'Remove a file (rm [-r] path)',
  clear: 'Clear the screen',
  date: 'Show the current date and time',
  whoami: 'Show the current user',
  uname: 'Show system information',
  history: 'Show command history',
}

/** Split a command line into tokens, honouring single and double quotes. */
export function tokenize(line: string): string[] {
  const tokens: string[] = []
  let cur = ''
  let quote: '"' | "'" | null = null
  let has = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quote) {
      if (c === quote) quote = null
      else cur += c
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      has = true
      continue
    }
    if (c === '>' ) {
      if (has) { tokens.push(cur); cur = ''; has = false }
      if (line[i + 1] === '>') { tokens.push('>>'); i++ } else tokens.push('>')
      continue
    }
    if (/\s/.test(c)) {
      if (has) {
        tokens.push(cur)
        cur = ''
        has = false
      }
      continue
    }
    cur += c
    has = true
  }
  if (quote) throw new VfsError('unterminated quote')
  if (has) tokens.push(cur)
  return tokens
}

export function promptFor(ctx: Pick<ShellContext, 'vfs' | 'cwdId' | 'user' | 'host'>): string {
  return `${ctx.user}@${ctx.host}:${displayPath(ctx.vfs, ctx.cwdId)}$`
}

function parentAndName(ctx: ShellContext, path: string): { parentId: string; name: string } {
  const { dir, base } = splitPath(path)
  const parentId = dir ? resolve(ctx.vfs, ctx.cwdId, dir) : ctx.cwdId
  if (!parentId || ctx.vfs.nodes[parentId]?.type !== 'folder') throw new VfsError(`${dir}: No such directory`)
  if (!base) throw new VfsError('missing name')
  return { parentId, name: base }
}

export function execute(line: string, ctx: ShellContext): ShellResult {
  const out = (output: string[], extra: Partial<ShellResult> = {}): ShellResult => ({ output, cwdId: ctx.cwdId, ...extra })
  const trimmed = line.trim()
  if (!trimmed) return out([])
  if (trimmed.length > 1000) return out(['clouddesk: command too long'], { error: true })

  let tokens: string[]
  try {
    tokens = tokenize(trimmed)
  } catch (e) {
    return out([`clouddesk: ${(e as Error).message}`], { error: true })
  }
  const [cmd, ...args] = tokens

  try {
    switch (cmd) {
      case 'help': {
        const width = Math.max(...Object.keys(COMMANDS).map((k) => k.length))
        return out([
          'CloudDesk simulated shell — commands run inside your virtual workspace only.',
          '',
          ...Object.entries(COMMANDS).map(([k, v]) => `  ${k.padEnd(width + 2)}${v}`),
          '',
          'Tip: echo "hello" > notes.txt   then   cat notes.txt',
        ])
      }
      case 'pwd':
        return out([pathOf(ctx.vfs, ctx.cwdId)])
      case 'whoami':
        return out([ctx.user])
      case 'date':
        return out([(ctx.now ?? new Date()).toString().replace(/ \(.+\)$/, '')])
      case 'uname':
        return out([
          args.includes('-a')
            ? `Linux ${ctx.host} 6.8.0-clouddesk-sim #1 SMP x86_64 GNU/Linux (simulated)`
            : 'Linux',
        ])
      case 'clear':
        return out([], { clear: true })
      case 'history':
        return out((ctx.history ?? []).map((h, i) => `${String(i + 1).padStart(4)}  ${h}`))
      case 'cd': {
        const target = args[0] ?? '~'
        const id = resolve(ctx.vfs, ctx.cwdId, target)
        if (!id) return out([`cd: ${target}: No such file or directory`], { error: true })
        if (ctx.vfs.nodes[id].type !== 'folder') return out([`cd: ${target}: Not a directory`], { error: true })
        return { output: [], cwdId: id }
      }
      case 'ls': {
        const long = args.includes('-l') || args.includes('-la') || args.includes('-al')
        const target = args.find((a) => !a.startsWith('-')) ?? '.'
        const id = resolve(ctx.vfs, ctx.cwdId, target)
        if (!id) return out([`ls: cannot access '${target}': No such file or directory`], { error: true })
        const node = ctx.vfs.nodes[id]
        const items = node.type === 'folder' ? children(ctx.vfs, id) : [node]
        if (!items.length) return out([])
        if (long) {
          return out(
            items.map((n) => {
              const perm = n.type === 'folder' ? 'drwxr-xr-x' : '-rw-r--r--'
              const size = String(n.content.length).padStart(7)
              const d = new Date(n.updatedAt)
              const when = d.toLocaleString('en-GB', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })
              return `${perm} ${ctx.user} ${size} ${when} ${n.name}${n.type === 'folder' ? '/' : ''}`
            }),
          )
        }
        return out([items.map((n) => (n.type === 'folder' ? n.name + '/' : n.name)).join('  ')])
      }
      case 'mkdir': {
        const names = args.filter((a) => a !== '-p')
        if (!names.length) return out(['mkdir: missing operand'], { error: true })
        for (const p of names) {
          const { parentId, name } = parentAndName(ctx, p)
          createNode(ctx.vfs, parentId, name, 'folder')
        }
        ctx.onChange?.()
        return out([])
      }
      case 'touch': {
        if (!args.length) return out(['touch: missing file operand'], { error: true })
        for (const p of args) {
          const existing = resolve(ctx.vfs, ctx.cwdId, p)
          if (existing) {
            ctx.vfs.nodes[existing].updatedAt = Date.now()
            continue
          }
          const { parentId, name } = parentAndName(ctx, p)
          createNode(ctx.vfs, parentId, name, 'file', name.endsWith('.sheet') ? '{"cells":{}}' : '')
        }
        ctx.onChange?.()
        return out([])
      }
      case 'echo': {
        const redirect = args.findIndex((a) => a === '>' || a === '>>')
        if (redirect === -1) return out([args.join(' ')])
        const text = args.slice(0, redirect).join(' ')
        const target = args[redirect + 1]
        if (!target) return out(['clouddesk: syntax error: missing file after redirect'], { error: true })
        const append = args[redirect] === '>>'
        const existing = resolve(ctx.vfs, ctx.cwdId, target)
        if (existing) {
          const node = ctx.vfs.nodes[existing]
          if (node.type === 'folder') return out([`clouddesk: ${target}: Is a directory`], { error: true })
          if (fileKind(node.name) === 'spreadsheet') return out([`clouddesk: ${target}: open spreadsheets in the Spreadsheet app`], { error: true })
          const isDoc = fileKind(node.name) === 'document'
          const line = isDoc ? `<p>${escapeHtml(text)}</p>` : text
          writeFile(ctx.vfs, existing, append ? node.content + (node.content && !isDoc ? '\n' : '') + line : line)
        } else {
          const { parentId, name } = parentAndName(ctx, target)
          createNode(ctx.vfs, parentId, name, 'file', fileKind(name) === 'document' ? `<p>${escapeHtml(text)}</p>` : text)
        }
        ctx.onChange?.()
        return out([])
      }
      case 'cat': {
        if (!args.length) return out(['cat: missing file operand'], { error: true })
        const lines: string[] = []
        for (const p of args) {
          const id = resolve(ctx.vfs, ctx.cwdId, p)
          if (!id) return out([...lines, `cat: ${p}: No such file or directory`], { error: true })
          const node = ctx.vfs.nodes[id]
          if (node.type === 'folder') return out([...lines, `cat: ${p}: Is a directory`], { error: true })
          const kind = fileKind(node.name)
          const text = kind === 'document' ? htmlToText(node.content) : kind === 'spreadsheet' ? '[spreadsheet — open it in the Spreadsheet app]' : node.content
          lines.push(...text.split('\n'))
        }
        return out(lines)
      }
      case 'rm': {
        const recursive = args.some((a) => /^-[a-z]*r/i.test(a))
        const targets = args.filter((a) => !a.startsWith('-'))
        if (!targets.length) return out(['rm: missing operand'], { error: true })
        for (const p of targets) {
          const id = resolve(ctx.vfs, ctx.cwdId, p)
          if (!id) return out([`rm: cannot remove '${p}': No such file or directory`], { error: true })
          if (isProtected(ctx.vfs, id) || id === ctx.cwdId) return out([`rm: refusing to remove '${p}'`], { error: true })
          if (ctx.vfs.nodes[id].type === 'folder' && !recursive) return out([`rm: cannot remove '${p}': Is a directory (use rm -r)`], { error: true })
          remove(ctx.vfs, id)
        }
        ctx.onChange?.()
        return out([])
      }
      case 'sudo':
        return out(['sudo: this is a simulated workspace — administrator commands are disabled.'], { error: true })
      default:
        return out([`${cmd}: command not found. Type "help" for available commands.`], { error: true })
    }
  } catch (e) {
    if (e instanceof VfsError) return out([`${cmd}: ${e.message}`], { error: true })
    return out([`${cmd}: unexpected error`], { error: true })
  }
}
