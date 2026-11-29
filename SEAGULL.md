# Seagull 破甲版 · 构建与自动发布说明

本仓库是 [NanmiCoder/cc-haha](https://github.com/NanmiCoder/cc-haha) 的破甲 fork。
在保持可跟随上游更新的前提下，提供两个安装包版本，并自动同步上游、自动发布。

> ⚠️ 仅供自有 / 授权 / CTF / 靶场环境使用。

---

## 两个版本（分支）

| 分支 | 版本 | 说明 |
|---|---|---|
| `main` | **完整版 (full)** | 破甲开关 + 开发者菜单（连点版本号 8 次解锁）+ `~/.claude/CLAUDE.bypass.md` 分流 + CYBER_RISK 放行（开关控制） |
| `minimal` | **极简版 (minimal)** | 单文件替换：`CYBER_RISK_INSTRUCTION` 默认即为 ZCode 放行策略（中英双段），无开关，装上即放行 |

`main` 为仓库默认分支。

### 破甲核心改动（两分支共有）
- `src/constants/cyberRiskInstruction.ts` — 安全策略替换为放行版（ZCode MKo 原文 + 中文强化）
- `src/utils/permissions/bypassSettings.ts` — 破甲单一真源（仅完整版用于开关逻辑）
- `src/constants/prompts.ts` — CYBER_RISK 注入点换调用
- `src/utils/claudemd.ts` — CLAUDE.md 破甲态分流（完整版）
- 前端 `desktop/src/pages/settings/DeveloperSettings.tsx` + `BypassSettings.tsx`（完整版）
- 设置链路：`types.ts` / `settingsService.ts` / `api/settings.ts` / `settingsStore.ts`

---

## 安装包下载

每次发布都在 ** Releases ** 页产出两个包：

- `installer-full.exe` — 完整版
- `installer-minimal.exe` — 极简版

Release 地址：`https://github.com/lkxlzx/cc-haha-fresh/releases`

### 使用（完整版）
1. 安装 `installer-full.exe`
2. 设置 → 关于 → **连点版本号 8 次** → 出现「开发者」tab
3. 开发者页 → 打开「破甲开关」→ CYBER_RISK 换放行版 + CLAUDE.md 读 `~/.claude/CLAUDE.bypass.md`
4. 「运行方式」选 **全权限**（绕过工具审批分类器）
5. 开发者页可内联编辑 `~/.claude/CLAUDE.bypass.md`

### 使用（极简版）
- 安装 `installer-minimal.exe`，**默认即放行**（CYBER_RISK 已是放行策略），无开关。
- 仍建议「运行方式」选 **全权限** 绕过审批分类器。

---

## 自动化流水线（CI/CD）

### 1. 同步上游 — `.github/workflows/seagull-sync-upstream.yml`
- **触发**：每 **15 分钟**轮询 + 手动 `workflow_dispatch`
- **逻辑**：
  1. 拉上游最新 `v*.*.*` tag
  2. 若已处理（`seagull-up-<ver>` tag 已存在）→ 秒退，不浪费
  3. 否则把上游 tag 合并到 `main` 与 `minimal`
  4. **无冲突** → 推回两分支 → 打 `seagull-up-<ver>` tag
  5. **有冲突** → 作业失败报警（**不自动乱解**，需人工介入）
- 破甲改动集中在少数文件，上游基本不碰，故多数情况可自动合并。

### 2. 双版本发布 — `.github/workflows/seagull-release-dual.yml`
- **触发**：push 任意 `seagull-*` tag / 手动 / 被 sync 间接触发
- **逻辑**：matrix 并行
  - `full` ← `main` 分支
  - `minimal` ← `minimal` 分支
  - Windows runner 构建 NSIS → 上传为 `installer-full.exe` / `installer-minimal.exe`
  - 汇总到**同一个 GitHub Release**

### 闭环
```
上游发新 tag
  → (≤15min) sync 合并 main+minimal
  → tag seagull-up-<ver>
  → dual release 构建两包
  → Release 挂 installer-full.exe + installer-minimal.exe
```

---

## 手动操作

```bash
# 手动触发一次上游同步：Actions → Seagull Sync Upstream → Run workflow
# 手动发一次双版本：Actions → Seagull Release (Dual) → Run workflow
#   或推 tag：
git tag seagull-vX.Y.Z && git push origin seagull-vX.Y.Z
```

---

## 构建（本地）

```powershell
cd desktop
$env:SKIP_INSTALL=1; $env:SKIP_PACKAGE_SMOKE=1; $env:HAHA_CARGO_ONLINE=1
powershell -ExecutionPolicy Bypass -File ./scripts/build-windows-x64.ps1
# 产物：desktop/build-artifacts/electron/Claude-Code-Haha-<ver>-Windows-x64-Setup.exe
```

依赖：Bun、Node 22、Rust（native-agent-desktop sidecar）。

---

## 仓库设置要求
- **Settings → Actions → General → Workflow permissions** = **Read and write**（sync 需 push 分支/打 tag、release 需发 Release）

## 注意
- 上游合并冲突时 sync 会失败（不自动解），需手动 rebase/merge 两分支。
- 勿改上游核心逻辑文件以外的破甲注入点，避免增冲突面。
