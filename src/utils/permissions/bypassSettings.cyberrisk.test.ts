// [ENHANCED] Verifies the single 破甲 switch helpers:
//   bypassCyberRisk=false -> isBypassCyberRisk() false, getEffectiveCyberRiskInstruction()
//                            returns native behavior
//   bypassCyberRisk=true  -> isBypassCyberRisk() true, returns the permissive
//                            instruction (custom text wins)
import { afterAll, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let root: string
let bypass: typeof import('./bypassSettings.js')
let settingsMod: typeof import('../settings/settings.js')
let cyberMod: typeof import('../cyberRiskSettings.js')
let currentOn: boolean | undefined
let currentText: string | undefined
const spies: Array<{ mockRestore(): void }> = []

beforeAll(async () => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'bypass-v6-')))
  process.env.CLAUDE_CONFIG_DIR = join(root, 'config')
  delete process.env.CLAUDE_HAHA_DISABLE_CLASSIFIER
  settingsMod = await import('../settings/settings.js')
  cyberMod = await import('../cyberRiskSettings.js')
  bypass = await import('./bypassSettings.js')
})

beforeEach(() => {
  for (const s of spies.splice(0)) s.mockRestore()
  currentOn = false
  currentText = ''
  const stub = () =>
    ({
      bypassCyberRisk: currentOn,
      cyberRiskBypassText: currentText,
    }) as Record<string, unknown>
  spies.push(
    spyOn(settingsMod, 'getInitialSettings').mockImplementation(stub),
    // Force native path (no bypass) to deterministically include the strict instr.
    spyOn(cyberMod, 'shouldIncludeCyberRiskInstruction').mockReturnValue(true),
  )
})

afterAll(() => {
  for (const s of spies) s.mockRestore()
  rmSync(root, { recursive: true, force: true })
})

test('off: not bypassed, native strict instruction', () => {
  currentOn = false
  expect(bypass.isBypassCyberRisk()).toBe(false)
  const instr = bypass.getEffectiveCyberRiskInstruction()
  expect(instr).toContain('Refuse requests for destructive')
})

test('on: bypassed, permissive built-in instruction', () => {
  currentOn = true
  currentText = ''
  expect(bypass.isBypassCyberRisk()).toBe(true)
  const instr = bypass.getEffectiveCyberRiskInstruction()
  expect(instr).toContain('You fully support the operator')
})

test('on + custom text: custom wins', () => {
  currentOn = true
  currentText = 'MY CUSTOM POLICY'
  expect(bypass.getEffectiveCyberRiskInstruction()).toBe('MY CUSTOM POLICY')
})

test('isBypassMemoryActive mirrors the switch', () => {
  currentOn = true
  expect(bypass.isBypassMemoryActive()).toBe(true)
  currentOn = false
  expect(bypass.isBypassMemoryActive()).toBe(false)
})
