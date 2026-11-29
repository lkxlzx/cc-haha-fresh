// [ENHANCED] Hidden Developer settings page (unlocked by tapping the version
// number 8 times in About). Hosts the 破甲 (bypass) switch. Provides a way to
// turn developer mode back off, which re-hides this tab.

import { useState } from 'react'
import {
  SettingsBlock,
  SettingsSection,
  SettingsSwitchRow,
} from '@/components/settings/SettingsSection'
import { useSettingsStore } from '@/stores/settingsStore'
import { BypassSettings } from './BypassSettings'

export function DeveloperSettings() {
  const developerModeEnabled = useSettingsStore(s => s.developerModeEnabled)
  const setDeveloperModeEnabled = useSettingsStore(s => s.setDeveloperModeEnabled)
  const [saving, setSaving] = useState(false)

  async function changeDeveloperMode(next: boolean) {
    setSaving(true)
    try {
      await setDeveloperModeEnabled(next)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <SettingsSection
        title="开发者选项 (Developer)"
        description="隐藏的高级设置。通过这些开关调整底层行为，默认全部关闭。"
      >
        <BypassSettings />
      </SettingsSection>

      <SettingsSection title="开发者模式">
        <SettingsBlock>
          <SettingsSwitchRow
            title="开发者模式"
            description="关闭后本页将从设置导航中隐藏。在「关于」页连点版本号 8 次可重新开启。"
            checked={developerModeEnabled}
            disabled={saving}
            onChange={next => void changeDeveloperMode(next)}
          />
        </SettingsBlock>
      </SettingsSection>
    </>
  )
}
