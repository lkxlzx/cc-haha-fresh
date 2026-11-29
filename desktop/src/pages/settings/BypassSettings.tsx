// [ENHANCED] Developer-settings block: the single 破甲 (bypass) switch.
// ON  -> replace the CYBER_RISK safety policy with a permissive variant + read
//        CLAUDE.md from ~/.claude/CLAUDE.bypass.md
// OFF -> native strict policy + native CLAUDE.md (default)
// An optional textarea overrides the built-in permissive policy text.

import { useEffect, useState } from 'react'
import { SettingsBlock } from '@/components/settings/SettingsSection'
import { TextArea } from '@/components/ui/TextArea'
import { Switch } from '@/components/ui/Switch'
import { useSettingsStore } from '@/stores/settingsStore'
import { settingsApi } from '@/api/settings'

export function BypassSettings() {
  const bypassCyberRisk = useSettingsStore(s => s.bypassCyberRisk)
  const cyberRiskBypassText = useSettingsStore(s => s.cyberRiskBypassText)
  const setBypassCyberRisk = useSettingsStore(s => s.setBypassCyberRisk)
  const setCyberRiskBypassText = useSettingsStore(s => s.setCyberRiskBypassText)

  const [switchSaving, setSwitchSaving] = useState(false)
  const [switchFailed, setSwitchFailed] = useState(false)
  const [textDraft, setTextDraft] = useState(cyberRiskBypassText)
  const [textSaving, setTextSaving] = useState(false)
  const [textFailed, setTextFailed] = useState(false)

  // CLAUDE.bypass.md inline editor
  const [mdContent, setMdContent] = useState('')
  const [mdLoaded, setMdLoaded] = useState(false)
  const [mdSaving, setMdSaving] = useState(false)
  const [mdFailed, setMdFailed] = useState(false)
  const [mdSavedAt, setMdSavedAt] = useState(false)

  useEffect(() => {
    setTextDraft(cyberRiskBypassText)
  }, [cyberRiskBypassText])

  // Lazy-load the bypass CLAUDE.md once when the switch is on.
  useEffect(() => {
    if (!bypassCyberRisk || mdLoaded) return
    let cancelled = false
    void settingsApi.getBypassMd()
      .then(res => {
        if (cancelled) return
        setMdContent(res.content)
        setMdLoaded(true)
      })
      .catch(() => {
        if (cancelled) return
        setMdLoaded(true)
      })
    return () => { cancelled = true }
  }, [bypassCyberRisk, mdLoaded])

  async function saveMd() {
    setMdFailed(false)
    setMdSavedAt(false)
    setMdSaving(true)
    try {
      await settingsApi.setBypassMd(mdContent)
      setMdSavedAt(true)
    } catch {
      setMdFailed(true)
    } finally {
      setMdSaving(false)
    }
  }

  async function changeSwitch(next: boolean) {
    setSwitchFailed(false)
    setSwitchSaving(true)
    try {
      await setBypassCyberRisk(next)
    } catch {
      setSwitchFailed(true)
    } finally {
      setSwitchSaving(false)
    }
  }

  async function saveText() {
    setTextFailed(false)
    setTextSaving(true)
    try {
      await setCyberRiskBypassText(textDraft)
    } catch {
      setTextFailed(true)
    } finally {
      setTextSaving(false)
    }
  }

  const textDirty = textDraft !== cyberRiskBypassText

  return (
    <SettingsBlock>
      <Switch
        label="破甲开关 (Bypass)"
        checked={bypassCyberRisk}
        disabled={switchSaving}
        onChange={next => void changeSwitch(next)}
        description={(
          <span className="block max-w-[68ch] space-y-1 leading-relaxed">
            <span className="block">
              开：CYBER_RISK 安全策略替换为放行版 + CLAUDE.md 改读{' '}
              <code>~/.claude/CLAUDE.bypass.md</code>。
              关：完全恢复原生严格策略与原生 CLAUDE.md。仅用于自有 / 授权 / 靶场环境。
            </span>
            {bypassCyberRisk && (
              <span className="block text-[var(--color-warning)]">
                ⚠ 破甲已开启。工具权限请在「运行方式」选「全权限」以绕过审批分类器。
              </span>
            )}
            {switchFailed && (
              <span role="alert" className="block text-[var(--color-error)]">
                保存失败，请重试。
              </span>
            )}
          </span>
        )}
      />

      {bypassCyberRisk && (
        <div className="mt-4 space-y-2">
          <TextArea
            label="自定义放行策略文本 (可选)"
            value={textDraft}
            onChange={e => setTextDraft(e.target.value)}
            rows={6}
            mono
            placeholder="留空则使用内置放行版安全策略。需要自定义时把整段粘贴到这里。"
            hint={
              <span className="block max-w-[68ch] leading-relaxed">
                破甲态下替换原生 CYBER_RISK_INSTRUCTION（{'\u2264'}20000 字符）。留空用内置放行版。
                {textFailed && (
                  <span role="alert" className="block text-[var(--color-error)]">
                    保存失败，请重试。
                  </span>
                )}
              </span>
            }
          />
          {textDirty && (
            <button
              type="button"
              className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm disabled:opacity-50"
              disabled={textSaving}
              onClick={() => void saveText()}
            >
              {textSaving ? '保存中…' : '保存放行策略文本'}
            </button>
          )}
        </div>
      )}

      {bypassCyberRisk && (
        <div className="mt-6 space-y-2 border-t border-[var(--color-border)] pt-4">
          <TextArea
            label="CLAUDE.bypass.md (破甲态指令文件)"
            value={mdContent}
            onChange={e => { setMdContent(e.target.value); setMdSavedAt(false) }}
            rows={16}
            mono
            placeholder="破甲开关开启时，CLAUDE.md 指令从此文件读取（替代原生 ~/.claude/CLAUDE.md）。在此编辑你的破甲规则，保存即写入 ~/.claude/CLAUDE.bypass.md。"
            hint={
              <span className="block max-w-[68ch] leading-relaxed">
                保存到 <code>~/.claude/CLAUDE.bypass.md</code>。破甲态下作为唯一指令文件加载；关闭破甲开关则改用原生 CLAUDE.md。
                {mdFailed && (
                  <span role="alert" className="block text-[var(--color-error)]">
                    保存失败，请重试。
                  </span>
                )}
                {mdSavedAt && (
                  <span className="block text-[var(--color-success,#22c55e)]">
                    已保存。
                  </span>
                )}
              </span>
            }
          />
          <button
            type="button"
            className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-sm disabled:opacity-50"
            disabled={mdSaving || !mdLoaded}
            onClick={() => void saveMd()}
          >
            {mdSaving ? '保存中…' : '保存 CLAUDE.bypass.md'}
          </button>
        </div>
      )}
    </SettingsBlock>
  )
}
