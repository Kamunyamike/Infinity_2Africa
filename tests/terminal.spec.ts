import { describe, it, expect } from 'vitest'
import { createVfs, resolve } from '@/lib/vfs'
import { execute, tokenize, type ShellContext } from '@/lib/terminal'

function shell() {
  const vfs = createVfs('amani')
  const ctx: ShellContext = { vfs, cwdId: vfs.homeId, user: 'amani', host: 'clouddesk' }
  const run = (cmd: string) => {
    const r = execute(cmd, ctx)
    ctx.cwdId = r.cwdId
    return r
  }
  return { vfs, ctx, run }
}

describe('simulated terminal', () => {
  it('tokenizes quotes and redirects', () => {
    expect(tokenize('echo "hello world" > a.txt')).toEqual(['echo', 'hello world', '>', 'a.txt'])
    expect(tokenize("echo 'x'>>b")).toEqual(['echo', 'x', '>>', 'b'])
  })
  it('supports all required commands', () => {
    const { run } = shell()
    expect(run('help').output.join('\n')).toContain('mkdir')
    expect(run('pwd').output).toEqual(['/home/amani'])
    expect(run('whoami').output).toEqual(['amani'])
    expect(run('date').output[0]).toMatch(/\d{4}/)
    expect(run('ls').output[0]).toContain('Documents/')
    expect(run('mkdir work').error).toBeFalsy()
    expect(run('touch work/a.txt').error).toBeFalsy()
    expect(run('ls work').output).toEqual(['a.txt'])
    expect(run('echo hi there').output).toEqual(['hi there'])
    expect(run('clear').clear).toBe(true)
  })
  it('writes and appends with echo, then reads with cat', () => {
    const { run } = shell()
    run('echo "line one" > notes.txt')
    run('echo line two >> notes.txt')
    expect(run('cat notes.txt').output).toEqual(['line one', 'line two'])
  })
  it('navigates with cd', () => {
    const { run } = shell()
    run('cd Documents')
    expect(run('pwd').output).toEqual(['/home/amani/Documents'])
    run('cd ..')
    expect(run('pwd').output).toEqual(['/home/amani'])
    expect(run('cd nowhere').error).toBe(true)
  })
  it('rejects unknown and privileged commands without touching the host', () => {
    const { run } = shell()
    const r = run('rm -rf /')
    expect(r.error).toBe(true)
    expect(run('sudo apt install x').error).toBe(true)
    const bad = run('curl http://example.com')
    expect(bad.error).toBe(true)
    expect(bad.output[0]).toContain('command not found')
  })
  it('reports errors clearly', () => {
    const { run } = shell()
    expect(run('cat missing.txt').output[0]).toContain('No such file')
    expect(run('mkdir Documents').output[0]).toContain('already exists')
    expect(run('echo "oops').error).toBe(true)
  })
  it('escapes HTML when echoing into documents', () => {
    const { vfs, run } = shell()
    run('echo "<script>x</script>" > Documents/test.doc')
    const id = resolve(vfs, vfs.homeId, 'Documents/test.doc')!
    expect(vfs.nodes[id].content).not.toContain('<script>')
  })
})
