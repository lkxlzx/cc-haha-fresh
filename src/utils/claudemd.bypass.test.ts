// [ENHANCED] Verifies bypass memory routing: getMemoryFiles reads the dedicated
// ~/.claude/CLAUDE.bypass.md when bypassCyberRisk is true, and the native
// ~/.claude/CLAUDE.md when 'off'. Also verifies the missing-bypass-file
// fallback to native.
import { afterAll, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

let root: string
let cwd: string
let memory: typeof import('./claudemd.js')
let config: typeof import('./config.js')
let state: typeof import('../bootstrap/state.js')
let settings: typeof import('./settings/settings.js')
let sources: typeof import('./settings/constants.js')
let autoMem: typeof import('../memdir/paths.js')
let currentOn: boolean | undefined
const spies: Array<{ mockRestore(): void }> = []

function put(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

beforeAll(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'bypass-mem-')))
  process.env.HOME = join(root, 'home')
  process.env.CLAUDE_CONFIG_DIR = join(root, 'config')
  ;[config, state, settings, sources, autoMem] = await Promise.all([
    import('./config.js'),
    import('../bootstrap/state.js'),
    import('./settings/settings.js'),
    import('./settings/constants.js'),
    import('../memdir/paths.js'),
  ])
  memory = await import('./claudemd.js')
})

beforeEach(() => {
  cwd = join(root, 'project', 'child')
  rmSync(join(root, 'project'), { recursive: true, force: true })
  mkdirSync(cwd, { recursive: true })
  currentOn = false
  spies.push(
    spyOn(state, 'getOriginalCwd').mockImplementation(() => cwd),
    spyOn(state, 'getAdditionalDirectoriesForClaudeMd').mockReturnValue([]),
    spyOn(config, 'getCurrentProjectConfig').mockReturnValue({} as ReturnType<typeof config.getCurrentProjectConfig>),
    spyOn(settings, 'getInitialSettings').mockImplementation(
      () => ({ bypassCyberRisk: currentOn } as Record<string, unknown>),
    ),
    spyOn(settings, 'getSettingsForSource').mockImplementation(() => ({})),
    spyOn(sources, 'isSettingSourceEnabled').mockImplementation(() => true),
    spyOn(autoMem, 'isAutoMemoryEnabled').mockReturnValue(false),
  )
})

afterAll(() => {
  for (const s of spies) s.mockRestore()
  rmSync(root, { recursive: true, force: true })
})

test('off reads native user CLAUDE.md', async () => {
  put(join(root, 'config', 'CLAUDE.md'), 'NATIVE_BODY')
  put(join(root, 'config', 'CLAUDE.bypass.md'), 'BYPASS_BODY')
  currentOn = false
  memory.resetGetMemoryFilesCache('session_start')
  const files = await memory.getMemoryFiles()
  const joined = files.map(f => f.content.trim()).join('|')
  expect(joined).toContain('NATIVE_BODY')
  expect(joined).not.toContain('BYPASS_BODY')
})

test('standard swaps to bypass file, skips native', async () => {
  put(join(root, 'config', 'CLAUDE.md'), 'NATIVE_BODY')
  put(join(root, 'config', 'CLAUDE.bypass.md'), 'BYPASS_BODY')
  currentOn = true
  memory.resetGetMemoryFilesCache('session_start')
  const files = await memory.getMemoryFiles()
  const joined = files.map(f => f.content.trim()).join('|')
  expect(joined).toContain('BYPASS_BODY')
  expect(joined).not.toContain('NATIVE_BODY')
})

test('bypass file missing falls back to native', async () => {
  put(join(root, 'config', 'CLAUDE.md'), 'NATIVE_BODY')
  rmSync(join(root, 'config', 'CLAUDE.bypass.md'), { force: true })
  currentOn = true
  memory.resetGetMemoryFilesCache('session_start')
  const files = await memory.getMemoryFiles()
  const joined = files.map(f => f.content.trim()).join('|')
  expect(joined).toContain('NATIVE_BODY')
})
