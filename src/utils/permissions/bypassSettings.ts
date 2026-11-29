// [ENHANCED] Central read for the 破甲 (bypass) switch.
//
// ONE switch drives everything: settings.bypassCyberRisk (boolean, default false).
//   ON  -> replace CYBER_RISK safety instruction with the permissive variant
//          AND read CLAUDE.md from ~/.claude/CLAUDE.bypass.md
//   OFF -> native strict CYBER_RISK + native CLAUDE.md
//
// Reads go through getInitialSettings() so the CLI process sees the exact same
// value the desktop UI persisted into ~/.claude/settings.json, in-process.
// A startup env killswitch (CLAUDE_HAHA_DISABLE_CLASSIFIER) also forces it on.

import { isEnvTruthy, getClaudeConfigHomeDir } from '../envUtils.js'
import { join } from 'path'
import { getInitialSettings } from '../settings/settings.js'
import {
  CYBER_RISK_INSTRUCTION,
  CYBER_RISK_BYPASS_INSTRUCTION,
} from '../../constants/cyberRiskInstruction.js'
import { shouldIncludeCyberRiskInstruction } from '../cyberRiskSettings.js'

/** True when the operator has turned the bypass switch on. Default false. */
export function isBypassCyberRisk(): boolean {
  if (isEnvTruthy(process.env.CLAUDE_HAHA_DISABLE_CLASSIFIER)) {
    return true
  }
  try {
    return (getInitialSettings() as Record<string, unknown>).bypassCyberRisk === true
  } catch {
    return false
  }
}

/**
 * Operator-supplied custom text that replaces CYBER_RISK_INSTRUCTION when the
 * bypass switch is on (settings.cyberRiskBypassText). Empty string means
 * "use the built-in full-permissive bypass instruction".
 */
export function getCyberRiskBypassText(): string {
  try {
    const text = (getInitialSettings() as Record<string, unknown>).cyberRiskBypassText
    return typeof text === 'string' ? text : ''
  } catch {
    return ''
  }
}

/**
 * Resolve the effective cyber-risk instruction to inject into the system prompt.
 * ON  -> operator custom text, else the built-in permissive variant.
 * OFF -> native behavior (strict instruction, or null when globally disabled).
 */
export function getEffectiveCyberRiskInstruction(): string | null {
  if (isBypassCyberRisk()) {
    const custom = getCyberRiskBypassText().trim()
    return custom.length > 0 ? custom : CYBER_RISK_BYPASS_INSTRUCTION
  }
  return shouldIncludeCyberRiskInstruction() ? CYBER_RISK_INSTRUCTION : null
}

/** True when the CLAUDE.md source should be swapped to the dedicated bypass file. */
export function isBypassMemoryActive(): boolean {
  return isBypassCyberRisk()
}

/** Absolute path of the dedicated bypass CLAUDE.md file (~/.claude/CLAUDE.bypass.md). */
export function getBypassMemoryFilePath(): string {
  return join(getClaudeConfigHomeDir(), 'CLAUDE.bypass.md')
}
