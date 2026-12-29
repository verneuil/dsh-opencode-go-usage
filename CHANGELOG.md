## 3.7.3

### 修复
- 修复 5 小时额度倒计时在窗口刚开始时于「5 小时」与「4 小时 59 分钟」之间来回切换的问题：倒计时改为向上取整到分钟，并按滚动 / 每周窗口的理论上限封顶；剩余不足 1 分钟仍显示「1 分钟」，不再出现「0 分钟后重置」。
- 修复只缺一侧 API Key（或仅一侧连续拉取失败）时，另一侧的成功会反复清零重试阶梯、导致宿主约每 3 秒无限刷新的问题。现在缺失与拉取失败各自按阶梯推进重试，并在填写 / 清空 Key 或手动刷新时重置。

---

### Fixes
- Fixed the 5-hour quota countdown alternating between "5 h" and "4 h 59 min" at the start of a rolling window: the countdown now rounds up to the next minute and clamps to the rolling / weekly window's maximum length; under 1 minute remaining still reads "1 min" instead of "0 min".
- Fixed an endless ~3-second refresh loop when only one API key side was missing (or only one side kept failing): the other side's success no longer resets the retry ladder. Missing-key and fetch-failure retries now advance on their own ladders and reset when a key is changed or a manual refresh runs.

## 3.7.2

### 修复
- 修复了 Windows 桌面端把浮窗拖至应用窗口顶部边缘后，无法再次拖动、识别鼠标悬停或点击刷新的问题。

---

### Fixes
- Fixed an issue on Windows Desktop where dragging the floating pill to the top edge of the application window made it impossible to drag it again, detect mouse hover, or click to refresh.

## 3.7.1

### 修复
- 继续优化数据刷新速度，已定位汇率数据更新拖慢了整体效率，所以改成双源并发请求，拿到数据后取消另一个。

---

### Fixes
- Further improved data refresh speed: exchange-rate updates were identified as the bottleneck, so both sources are now requested concurrently and the other request is cancelled once data is received.

## 3.7.0

### 新功能
- DeepSeek Harness插件管理页中，本插件的详情页也可显示完整的设置菜单了；原生设置菜单与可选的侧边栏入口保持不变。

---

### Features
- The plugin's detail page in the DeepSeek Harness Plugin Manager now also shows the complete settings menu; the native Settings menu and optional sidebar entry remain unchanged.

## 3.6.8

### 兼容性
- 适配 DeepSeek Harness `0.4.0-rc.1`，并保持对 0.1.7 及后续版本的兼容。感谢 @Floairw 的贡献。

### 修复
- 修复手动刷新可能误报“刷新超时”的问题：宿主侧将模型表、汇率、用量与余额四个独立请求改为并发执行，不再顺序累加耗时；手动刷新整体等待上限由 15 秒调整为 20 秒，浮窗防连点保护时间同步调整。

### 改进
- 更新内置兜底数据（2026-12-27）：模型表由 37 个增加到 42 个；新增 Beam Contributor、DeepSeek V4.1 Flash 1214 Fast、Gemini Decision 2、GLM-5.3 Fast、GLM-5.4、Hy4.1 flash、Jev 1.16、Kimi K3.1 Pro Fast、Kimi K3.2 Flash、MiniMax M4、Muse Ember 1.1、Step 5、SubQ Savant 1.4、SubQ Savant 1.5；移除 Beam Free、HungerG Free、Hy3、Hy4 flash Free、Hy4 preview、Kimi K2.7 Code、Muse Spark 1.2 Contributor、Muse Spark 1.3 Contributor、Step 5 Preview；DeepSeek V4.1 Flash 名称由 1017 更新为 1214，Gemini 4 Argon 额度由 30 调整为 15；汇率快照更新到 27 Dec 2026（1 USD = 6.690327 CNY）。

---

### Compatibility
- Adapted to DeepSeek Harness `0.4.0-rc.1` while remaining compatible with 0.1.7 and later versions. Thanks to @Floairw for the contribution.

### Fixes
- Fixed false manual-refresh timeouts: the host now fetches the model list, exchange rate, usage and balance concurrently instead of sequentially; the manual-refresh overall wait limit was increased from 15 seconds to 20 seconds, with the floating-pill busy watchdog adjusted accordingly.

### Improvements
- Refreshed the bundled fallback data (2026-12-27): the model list grew from 37 to 42 entries; added Beam Contributor, DeepSeek V4.1 Flash 1214 Fast, Gemini Decision 2, GLM-5.3 Fast, GLM-5.4, Hy4.1 flash, Jev 1.16, Kimi K3.1 Pro Fast, Kimi K3.2 Flash, MiniMax M4, Muse Ember 1.1, Step 5, SubQ Savant 1.4 and SubQ Savant 1.5; removed Beam Free, HungerG Free, Hy3, Hy4 flash Free, Hy4 preview, Kimi K2.7 Code, Muse Spark 1.2 Contributor, Muse Spark 1.3 Contributor and Step 5 Preview; renamed DeepSeek V4.1 Flash from 1017 to 1214 and lowered the Gemini 4 Argon quota from 30 to 15; the FX snapshot is updated to 27 Dec 2026 (1 USD = 6.690327 CNY).

## 3.6.7

### 修复
- 修复点击浮窗刷新时偶发失败的问题：手动刷新现在先用当前 `remote` 重新读取宿主最新配置，再递增 `refreshRequest`，避免浮窗旧快照算出相同计数、宿主不触发刷新；浮窗与设置页“手动刷新”现在共用同一路径。
- 手动刷新等待上限由 7.2 秒放宽到 15 秒，连续点击保护时间同步调整。

---

### Fixes
- Fixed intermittent failures when refreshing from the floating pill: manual refresh now re-reads the latest host configuration through the current `remote` before incrementing `refreshRequest`, preventing a stale pill snapshot from producing an unchanged counter and skipping the host refresh. The pill and Settings "Refresh now" now share the same path.
- Increased the manual refresh wait limit from 7.2 seconds to 15 seconds and adjusted the busy watchdog accordingly.

## 3.6.6

### 兼容性
- 适配 DeepSeek Harness `0.3.0-rc.1`：补充兼容性声明；客户端兼容 Cordis 4 的服务读取方式，以及 Remote 方法“直接返回值 / 失败抛错”和旧版 `{ok,value}` 两种返回形式；宿主侧可选服务读取增加保护，避免服务缺失时拖垮插件。
- `engines.dsh` 仍为 `>=0.1.7`，0.2.x 与 0.3.0-rc.1 继续可用。

### 改进
- 设置保存遇到 `revision` / `conflict` 时，自动重新读取最新配置并重试一次，减少自动刷新与手动保存同时发生时的失败提示。

---

### Compatibility
- Added DeepSeek Harness `0.3.0-rc.1` compatibility: declared the supported release in the manifest, made client service lookup tolerant of Cordis 4, and support both legacy `{ok,value}` and direct/throw Remote results; optional host services are now read defensively so a missing service cannot take the plugin down.
- `engines.dsh` remains `>=0.1.7`; both 0.2.x and 0.3.0-rc.1 remain supported.

### Improvements
- Settings saves now re-read the latest config and retry once on `revision` / `conflict`, reducing false save failures when auto-refresh writes concurrently.

## 3.6.5

### 修复
- 修复插件浮窗和浮层可能被其他插件元素遮挡的问题，增加浮窗根节点的z-index: 参数声明。（已知限制：仍然无法覆过dsh自带侧边栏的全屏模式以及高于默认视图的官方弹窗，以及其他系统级浮窗）

### 兼容性
- 无设置项与数据结构变化；仅调整浮窗层叠顺序。

---

### Fixes
- Fixed cases where the floating pill and popover could be covered by other plugins' elements by adding a `z-index` declaration to the floating root. (Known limitation: it still cannot rise above DSH's built-in sidebar full-screen mode, official dialogs that sit above the default view, or other system-level floating windows.)

### Compatibility
- No settings or data-structure changes; stacking order only.

## 3.6.4

### 改进
- 补充更新插件icon。

---

### Improvements
- Updated the plugin icon.

## 3.6.3

### 改进
- 优化设置页「OpenCode Go 套餐配额」下的模型配额行显示排版；
- 优化悬停浮层的整体显示排版；
- 调整部分菜单的位次；
- 优化部分菜单和说明的准确性；
- 优化极简模式三环的轨道由灰色改为与该环档位一致的派生浅色，与常规圆环视觉保持一致；
- 重新设计插件图标：去掉光晕、修复顶部裁切，改为实心绿并留出安全边距；npm 包补上 assets/icon.png，README 与插件市场图标同步。

### 兼容性
- 无设置项与数据结构变化，旧配置继续生效；
- 图标路径不变，仅替换文件；npm 包新增 assets/icon.png，不影响安装。

---

### Improvements
- Improved the layout of the per-model quota rows under “OpenCode Go plan quota” on the settings page;
- Improved the overall layout of the hover popover;
- Adjusted the order of some settings rows;
- Improved the accuracy of some menu labels and descriptions;
- Changed the minimal-mode nested-ring tracks from grey to a derived light colour matching each ring's tier, consistent with the regular rings;
- Redesigned the plugin icon: removed the glow, fixed the top clipping, switched to solid green with a safe inner margin; the npm package now ships `assets/icon.png`, and the README / marketplace icons are synced.

### Compatibility
- No settings or data-structure changes; existing configuration keeps working;
- The icon path is unchanged (file contents only); the npm package now includes `assets/icon.png`, with no effect on installation.

## 3.6.2

### 新功能
- 「用量数据 → 配额参考模型选择」由单选改为多选下拉：最多勾选 5 个模型；
- 「OpenCode Go 套餐配额」按勾选的模型逐行显示总配额 / 消耗 / 剩余；
- 悬停浮层改为按模型逐行显示配额剩余；
- 「浮窗管理 → 浮窗左侧余额数据」选择「OCG配额剩余」时，新增**单选下拉**：从已勾选的参考模型中选择一个，浮窗左侧显示该模型的配额剩余。

### 改进
- 设置页、悬停浮层、浮窗左侧的金额显示币种统一跟随「金额显示计价币种」内的设置；
- 内置兜底数据刷新（2026-11-26）：37 个模型（新增 LongCat-2.5、Jev 1.14、GPT-6 Luna Decision、Gemini Decision 1、Gemini Embedding 2、Qwen3 Embedding 8B、text-embedding-3-small、HungerG Free；移除 LongCat-2.0、LongCat 2.5 Free、GLM-5.2）；GLM-5.3 额度 100 → 200，Kimi K3.1 Pro 15 → 60；汇率快照更新到 25 Nov 2026（1 USD = 6.678179 CNY）。

### 兼容性
- 新增 `quotaRefModels` 数组与 `pillQuotaModel` 字段；旧的 `quotaRefModel` 继续保留并作为单模型回退，旧配置升级后仍显示原来的模型；
- 未勾选任何模型时自动回退到 DeepSeek V4.1 Flash 1017；已下架的模型 id 会被忽略；
- 配置导入 / 导出覆盖新的多选模型与浮窗模型字段。

---

### Features
- **Quota reference models** on the Usage data tab changed from single-select to a **multi-select dropdown**: up to 5 models;
- **OpenCode Go plan quota** now shows one line per selected model (total / used / left);
- The hover popover now lists **quota left per model**;
- When **Pill left-side balance data** is set to “OCG quota left”, a new **single-select dropdown** lets you pick one of the selected reference models; the pill's left side then shows that model's remaining quota.

### Improvements
- Amounts in the settings page, hover popover and the pill's left side all follow the **Amount display currency** setting;
- Refreshed the bundled fallback data (2026-11-26): 37 models (adds LongCat-2.5, Jev 1.14, GPT-6 Luna Decision, Gemini Decision 1, Gemini Embedding 2, Qwen3 Embedding 8B, text-embedding-3-small and HungerG Free; removes LongCat-2.0, LongCat 2.5 Free and GLM-5.2); GLM-5.3 quota 100 → 200 and Kimi K3.1 Pro 15 → 60; the exchange-rate snapshot is updated to 25 Nov 2026 (1 USD = 6.678179 CNY).

### Compatibility
- Adds the `quotaRefModels` array and `pillQuotaModel` field; the old `quotaRefModel` is kept as the single-model fallback, so existing settings still show the same model after upgrading;
- With no model selected, it falls back to **DeepSeek V4.1 Flash 1017**; ids of models that are no longer listed are ignored;
- Config import / export covers the new multi-model and pill-model fields.

## 3.6.1

### 修复
- 修复「模型列表及配额刷新失败」：官方文档页已移除模型 / Monthly limit 表格，改为解析公开接口 `https://opencode.ai/inference/go/v1/models`（`go.monthly_usage.go` 即 Go 档月度额度）；
- 模型下拉改用官方接口返回的模型名（含版本号，如 `DeepSeek V4.1 Flash 1017`）；免费模型仍显示「免费」；接口失败时继续回退内置快照。

### 改进
- 内置兜底数据同步刷新（2026-11-17）：32 个模型（新增 Qwen4 Max、Hy4 flash Free，移除 MiMo-V2.5 / MiMo-V2.5-Pro；GLM-5.3 额度 15 → 100）；汇率快照更新到 17 Nov 2026（1 USD = 6.679257 CNY）。

### 兼容性
- 无设置项变化；模型仍按 id 保存，默认 `deepseek-v4.1-flash` 与既有选择继续生效。

---

### Fixes
- Fixed “model list and quota refresh failed”: the official docs page no longer carries the model / Monthly limit tables, so the plugin now parses the public endpoint `https://opencode.ai/inference/go/v1/models` (`go.monthly_usage.go` is the Go-tier monthly allowance);
- The model dropdown now uses the API's model names (version included, e.g. `DeepSeek V4.1 Flash 1017`); free models still read “Free”; failed requests still fall back to the bundled snapshot.

### Improvements
- Refreshed the bundled fallback data (2026-11-17): 32 models (adds Qwen4 Max and Hy4 flash Free; removes MiMo-V2.5 / MiMo-V2.5-Pro; GLM-5.3 quota 15 → 100); the exchange-rate snapshot is updated to 17 Nov 2026 (1 USD = 6.679257 CNY).

### Compatibility
- No settings changed; models are still stored by id, so the default `deepseek-v4.1-flash` and existing choices keep working.

## 3.6.0

### 新功能
- 「用量数据」页与悬停浮层新增**预计用量走势**图（参考官方控制台）：按「本期已用百分比 ÷ 已过时间比例」匀速外推，用量偏少的时候，显示最后一天预计用到的百分比，用量偏多的时候则显示预估耗尽额度的日期；
- 走势图已知限制：目前取不到每日实际用量，所以实际用量段是一条直线，仅作参考；
- 设置页的走势图支持**鼠标悬停在预计段按天查看**预估用量与日均增长；悬停浮层里的紧凑版不启用悬停（避免浮层套浮层）；
- 续费日取自 OpenCode Go 接口的 `monthly.resetsAt`（即官方控制台「Renews …」那天），**无需手动填写**。
- 「浮窗管理 → 鼠标悬停浮层数据控制」新增第三项**预计用量走势**，可单独开关。

### 改进
- 配色设置页「条状进度颜色」更名为**「条状进度与走势图颜色」**：正常档颜色同时作用于条状进度与走势图；
- 配色预览新增走势图预览，并去掉预览中的金额显示；
- 横轴只保留期初与续费日两个日期（今天仍以竖向虚线标记），避免日期拥挤。

### 兼容性
- 不改变任何既有默认值；新增字段 `tipShowPace` 默认开启，未改动设置的用户升级后即可在浮层看到走势图；
- 与官方差异：走势图纵轴封顶 100%；预计用量超过 100% 时按“耗尽日期”展示，不出现无效的百分比。

---

### Features
- New **projected usage chart** on the Usage data tab and in the hover popover (modelled on the official console): it extrapolates **used percentage ÷ elapsed fraction** at a constant rate — when usage is low it shows the percentage expected by the last day, and when usage is high it shows the estimated date the quota will run out;
- Known limitation: daily actual usage is not available yet, so the real-usage segment is a straight line and is for reference only;
- The settings-page chart supports **per-day hover on the projected segment** to view the estimated usage and daily average; the compact popover chart has no hover (so popovers never stack);
- The renewal date comes from the OpenCode Go API's `monthly.resetsAt` (the console's “Renews …” date) — **nothing to type in**.
- **Hover popover data control** gained a third option, **Projected usage**, switchable on its own.

### Improvements
- The colour-settings row “Bar progress colour” is renamed **“Bar progress & chart colour”**: the normal tier now paints both the bar progress and the chart;
- The colour preview gained a chart preview and no longer shows amounts;
- The X axis keeps only the cycle start and renewal dates (today is still marked by a dashed vertical line) so the dates never crowd.

### Compatibility
- No existing default changed; the new `tipShowPace` field defaults to on, so users who changed nothing see the chart in the popover after upgrading;
- Difference from the official console: the chart's Y axis is capped at 100%; when the projection exceeds 100% it shows the “exhaustion date” instead of an impossible percentage.

## 3.5.0

### 新功能
- 设置页新增「配色设置」：进度条可分别设置**正常 / 警告 / 危险**三档的配色；
- 可统一或分开设置「环状进度」与「条状进度」的颜色
- **跟随宿主配色**：正常档改用宿主主题强调色，随宿主主题实时变化（切换主题立即生效）；手动给正常档选色会自动退出跟随。
- **恢复默认配色**：一次把两处三档全部还原为默认（主题绿 / 橙 / 红），配置导入 / 导出同步覆盖全部配色项。

---

### Features
- New **Colour settings** on the settings page: each progress bar can now be coloured per tier — **normal / warning / danger**;
- The **ring progress** and the **bar progress** can be coloured together or separately
- **Follow host colours**: the normal tier uses the host accent and tracks the live theme (switching themes applies immediately); picking a normal colour by hand stops following.
- **Restore default colours**: resets all tiers in both places to the defaults (theme green / amber / red); config import / export also covers every colour setting.

## 3.4.3

### 改进
- 更新内置兜底数据：模型表 31 → 32 个（新增 LongCat 2.5 Free，免费模型）；快照更新到 2026-11-10；汇率快照更新到 10 Nov 2026（1 USD = 6.686583 CNY）。

---

### Improvements
- Refreshed the bundled fallback data: the model table grew from 31 to 32 entries (adds LongCat 2.5 Free, a free model); snapshot updated to 2026-11-10; the exchange-rate snapshot is updated to 10 Nov 2026 (1 USD = 6.686583 CNY).

## 3.4.2

### 修复
- 修复设置菜单里「OCG 余量查询」导航图标重复显示的问题：适配 DeepSeek Harness 0.2.2 的导航图标改动，改用官方图标槽位注册；旧版本宿主保持原有兼容写法不变。

### 改进
- 更新内置兜底数据：模型表 30 → 31 个（新增 Hy4，Go 档月配额 $60）；快照更新到 2026-11-06；汇率快照更新到 06 Nov 2026（1 USD = 6.682525 CNY）。

---

### Fixes
- Fixed the duplicated navigation icon for “OCG Usage” in the settings menu: adapted to the settings-nav icon change in DeepSeek Harness 0.2.2 by registering the icon through the official slot; the previous compatibility approach is kept for older hosts.

### Improvements
- Refreshed the bundled fallback data: the model table grew from 30 to 31 entries (adds Hy4, with a $60 monthly Go quota); snapshot updated to 2026-11-06; the exchange-rate snapshot is updated to 06 Nov 2026 (1 USD = 6.682525 CNY).

## 3.4.1

### 改进
- 改进部分设置菜单控件的动效。

---

### Improvements
- Improved the animation of several settings-menu controls.

## 3.4.0

### 新功能
- 「通用设置」新增**配置导出 / 导入**：可把当前除API Key以外的所有设置导出为 JSON 文件到自定义位置（Key请自行备份！）；可通过配置文件的导入一次性恢复除API Key以外的所有设置（Key需自己重新填写覆盖，或插件自动去凭据库里取）。

### 改进
- 浮窗默认位置修改；
- 导入的配置文件按不可信文件处理且限制文件体积。

---

### New features
- New **export / import configuration** under “General settings”: export every setting except the API keys to a JSON file at a location of your choice (back your keys up yourself!), and import that file later to restore every setting except the API keys in one go (keys must be re-entered as overrides, or the plugin picks them up from the credential store automatically).

### Improvements
- Changed the pill’s default position;
- Imported configuration files are treated as untrusted input, with the file size capped.

## 3.3.1

### 修复
- 修复设置页操作后可能看不到绿色成功提示的问题；
- 宿主包 @deepseek-ai/schemastery 改为非可选 peer 依赖，并由插件自身位置再解析一次，保证隔离环境里也能拿到真库。

### 改进
- 提高隔离 / 沙箱环境下的加载成功率：拿不到宿主包或版本不兼容时自动降级为内联 Standard Schema，插件照常加载；
- 启动路径整体加保护：激活阶段任何异常只记录日志，不再连带整棵插件树启动失败。

---

### Fixes
- Fixed the green success hint sometimes not showing after an action in the settings page;
- The host package @deepseek-ai/schemastery is a non-optional peer dependency again and is also resolved relative to the plugin itself, so isolated environments still get the real library.

### Improvements
- Better loading odds in isolated / sandboxed environments: when the host package is missing or incompatible the plugin falls back to an inline Standard Schema and still loads;
- The activation path is guarded: an exception during activation is only logged instead of failing the whole plugin tree.

## 3.3.0

### 新功能
- 「浮窗管理」新增浮窗大小调整，浮窗浮层同步缩放。

### 改进
- 更新内置兜底数据：快照更新到 2026-10-31；
- 删除一处代码扫描提示的未使用变量。

---

### New features
- New pill-size control under “Floating pill”; the pill and its hover popover scale together.

### Improvements
- Refreshed the bundled fallback data: snapshot updated to 2026-10-31;
- Removed a variable flagged by code scanning.

## 3.2.1

### 改进
- 大幅修正和改进插件设置菜单的使用体验、排版和说明文本。

### 修复
- 修复英文界面下切换到「浮窗管理」标签时出现横向滚动条的问题。

---

### Improvements
- Substantially revised the plugin settings menu — its experience, layout and explanatory copy.

### Fixes
- Fixed a horizontal scrollbar that appeared when switching to the "Floating pill" tab in the English UI.

## 3.2.0

### 新功能
- 极简模式三环可自定义设置：可分别指定外 / 中 / 内环显示「5 小时 / 本周 / 本月」中的哪一个，右侧带实时预览；

### 改进
- 插件主图标改用插件默认配色；

---

### New features
- The three rings in minimal mode are now configurable: each of the outer / middle / inner rings can show any one of "5 hours / Weekly / Monthly", with a live preview on the right;

### Improvements
- The plugin icon now uses the plugin default colour palette;

## 3.1.4

### 改进
- 发布流程迁入 GitHub Actions：由 CI 完成 npm 发布并附带构建来源证明；
- 清理代码质量问题：移除未使用的变量与函数、简化恒真条件、修正仓库自检脚本中的正则拼装；
- 更新模型表抓取代码：数据只保留 Go 档配额（Go Plus / Go Teams 档暂不纳入）。

---

### Improvements
- Moved npm publishing into GitHub Actions: CI publishes the package with build provenance;
- Cleaned up the code-quality findings: removed unused variables and functions, simplified a tautological condition, and fixed how the repository self-check builds its regex;
- Reworked the model-table fetcher so the bundled data keeps only the Go-tier quotas (Go Plus / Go Teams tiers are not included).

## 3.1.2

### 改进
- 更新内置兜底数据：模型表按 10 月 28 日官方文档重新抓取（30 个官方模型，配额同步刷新）；汇率快照更新到 28 Oct 2026（1 USD = 6.681042 CNY）；

*插件行为无变化，无任何功能改动。*

---

### Improvements
- Refreshed the bundled fallback data: the model table was re-fetched from the official docs on 28 Oct 2026 (30 official models, quotas included); the exchange-rate snapshot is updated to 28 Oct 2026 (1 USD = 6.681042 CNY);

*No behavioural change — no functional change.*

## 3.1.1

### 修复
- 修复在无法解析宿主包 @deepseek-ai/schemastery 的环境（如隔离沙箱、纯 CLI profile）中插件加载失败、导致整棵插件树无法加载的问题：改为 createRequire → ESM 动态 import 两段式解析，两段均失败时导出 Config = undefined 并让插件照常运行；桌面端仍走原有解析路径，行为不变；
- 侧栏整页与宿主官方页面保持同一版式，切换三个标签时宽度不再跳变。

---

### Fixes
- Fixed the plugin failing to load in environments where the host package @deepseek-ai/schemastery cannot be resolved (isolated sandboxes, plain CLI profiles), which took the whole plugin tree down: the schema factory is now resolved in two stages (createRequire → dynamic ESM import), and when both fail Config is exported as undefined while the plugin keeps running; the desktop path is unchanged;
- The sidebar page now follows the host’s official page layout, and its width no longer jumps when switching between the three tabs.

## 3.1.0

### 新功能
- 悬停浮层优化：鼠标从浮窗移到浮层上时浮层不再消失、点击行为与浮窗点击效果相同（手动刷新）、刷新闪烁效果与浮窗相同；
- 侧栏入口：设置页新增「侧栏入口」开关（默认关闭）。开启后侧栏出现本插件菜单入口，点击直接打开本插件设置页面。

### 修复
- 修复松开鼠标后浮窗自行漂移、部分位置无法固定于目标点的问题：落点改为仅按窗口边沿记录位置，并保留窗口缩放时的相对位置；位置精度提高到 0.1px，旧配置中的位置仍照常渲染；
- 修复浮层面板被窗口裁切的问题：浮窗贴近窗口边缘时，浮层自动判断展开方向，向软件内部展开，避免显示不全。

---

### New features
- The hover popover is now interactive: moving the pointer from the pill onto the popover keeps it open, clicking it behaves like clicking the pill (a manual refresh), and its border flashes together with the pill on refresh;
- Sidebar entry: a new “Sidebar entry” switch in the settings page (off by default). When enabled the plugin gets a row in the sidebar that opens its settings page directly.

### Fixes
- Fixed the pill drifting after release and being unable to stay at some positions: the drop position is now recorded against the window edges only (relative positions still hold when the window resizes), with 0.1px precision; positions from older configs keep rendering as before;
- Fixed the hover popover being clipped: near a window edge the popover now picks its opening direction and expands inwards so it stays fully visible.

## 3.0.5

### 改进
- 更新内置兜底数据：模型表 29 → 30 个（新增 Kimi K3.1 Pro；替换 Gemini 4 Argon Contributor、MiniMax M3.1 Flash Free 为 Gemini 4 Argon、MiniMax M3.1 Flash 并带配额）；汇率快照更新到 24 Oct 2026；

*插件行为无变化，无任何功能改动。*

---

### Improvements
- Refreshed the bundled fallback data: the model table grew from 29 to 30 (adds Kimi K3.1 Pro; replaces Gemini 4 Argon Contributor and MiniMax M3.1 Flash Free with Gemini 4 Argon and MiniMax M3.1 Flash, now with quotas); the exchange-rate snapshot is updated to 24 Oct 2026;

*No behavioural change — no functional change.*

## 3.0.4

### 改进
- 把「安全与隐私」小节同步进 npm 包（README 中英两版，内容与仓库一致）；
- 截图更新为当前版本；

*插件行为无任何改动。*

---

### Improvements
- Synced the “Security & privacy” section into the npm package (both READMEs, identical to the repository);
- Screenshots updated to the current version;

*No functional change.*

## 3.0.3

### 改进
- npm 侧重新发布（内容与 3.0.2 一致，另含 README 中 npm 安装命令的补全）；

*插件行为无任何改动。*

---

### Improvements
- Republished the npm package (same content as 3.0.2, plus the completed npm install command in the README);

*No functional change.*

## 3.0.2

### 改进
- 把文档与截图同步进 npm 包（README 补上 npm 安装方式与徽章；截图中的版本号更新为当前版本）；

*插件行为与 3.0.1 一致，无功能改动。*

---

### Improvements
- Synced the docs and screenshots into the npm package (npm install hint and badge in the README;
  the version shown in the screenshots updated to the current release);

*Behaviour is identical to 3.0.1 — no functional change.*

## 3.0.1

### 改进
- 包名改为 `@verneuil/dsh-opencode-go-usage`，以便发布到 npm（GitHub 直装方式完全不变）；

*插件行为与 3.0.0 一致，无功能改动。*

---

### Improvements
- Renamed the package to `@verneuil/dsh-opencode-go-usage` so it can be published to npm (the GitHub install path is unchanged);

*Behaviour is identical to 3.0.0 — no functional change.*

## 3.0.0

### 新功能
- 新增 OpenCode Go 模型配额金额显示。提供「配额参考模型选择」，按 OpenCode Go 各模型的月度配额折算该模型的已消耗与剩余金额，可选全部官方模型（默认 DeepSeek V4.1 Flash），模型清单随官方文档定时抓取更新，也可以手动刷新，获取失败时回退内置列表和配额数据；
- 新增「金额显示计价币种」切换。所有金额（DS 余额与 OCG 配额）可切换 人民币 / 美元 / 自动（中文界面人民币、英文界面美元）。汇率自动获取，获取失败时回退内置汇率；
- 「浮窗」可自主选择显示 DS 官方余额或 OCG 配额。具体功能菜单细化：「在浮窗左侧显示余额」总开关、「浮窗左侧余额数据」（DS 余额 / OCG 配额剩余二选一）、「鼠标悬停浮层余额数据」下拉多选（支持同时或单独显示 DS、OCG 的数据或都不显示）；

### 改进
- 数据获取失败时有更明确的提示信息，明确提示是 OCG 用量、DeepSeek 官方余额、汇率还是模型列表及配额获取出错；
- 悬停浮层动效优化，文本显示效果精简与修正；
- 设置菜单的文本描述、图标、按钮和控件优化了使用体验；
- 数据刷新说明：模型表 24 小时、汇率 1 小时自动刷新并复用缓存；手动刷新（菜单按钮 / 点击浮窗）均触发强制重抓，设置菜单小字如实显示各自的更新时刻与刷新结果。

---

### New features
- Added OpenCode Go model quota amounts: a “quota reference model” selector converts each OpenCode Go model’s monthly quota into that model’s used and remaining amounts; every official model is available (DeepSeek V4.1 Flash by default), the list is refreshed from the official docs on a schedule or by manual refresh, and a failed fetch falls back to the bundled list and quota data;
- Added an “amount display currency” switch: every amount (the DS balance and the OCG quota) can be shown in CNY / USD / auto (CNY in Chinese, USD in English). The rate is fetched automatically and falls back to the bundled rate on failure;
- The pill can now show either the DS balance or the OCG quota by choice, with a finer set of settings rows: a “show a balance on the pill’s left” master switch, “pill left-side balance data” (DS balance / OCG quota left, pick one) and a “hover popover balance data” checkbox dropdown (show the DS and OCG data together, separately, or neither);

### Improvements
- Fetch failures are reported more explicitly, stating whether OCG usage, the DeepSeek balance, the exchange rate or the model list & quota failed;
- The hover popover’s animation was improved and its text display was tightened and corrected;
- The settings page’s wording, icons, buttons and controls were refined for a better experience;
- Refresh behaviour: the model table and the exchange rate refresh automatically on a 24 h and 1 h cycle, reusing the cache; manual refresh (the settings button or a pill click) always forces a refetch, and the settings footnotes report each one’s own update time and result.

## 2.16.0

### 新功能
- 设置页新增一键跳转 OpenCode 官方控制台的图标按钮。

### 改进
- 设置页 UI 更新；
- 悬停浮层 UI 更新优化；
- 优化若干文案说明的准确性；
- 针对部分插件安装环境做定向优化，提升插件稳定性。

---

### New features
- Added an icon button in settings that jumps straight to the OpenCode console.

### Improvements
- Settings page UI updated;
- The pill’s hover popover got a UI refresh;
- Improved the accuracy of several strings;
- Targeted optimisations for some plugin install environments, improving stability.

## 2.15.4

### 改进
- 优化部分中英文描述文案的准确性；
- 插件图标换新、设置导航的菜单图标换新；
- 悬停浮层样式换新。

### 修复
- 修复切到英文界面后插件文案仍显示中文的问题。

---

### Improvements
- Improved the accuracy of several Chinese and English strings;
- New plugin icon and a new settings-navigation glyph;
- New hover-popover styling.

### Fixes
- Fixed the plugin copy staying Chinese after switching the UI to English.

## 2.15.3

### 改进
- 提交插件市场并增加若干合规性声明；

### 修复
- 修正若干文本描述。

*无任何功能性更新。*

---

### Improvements
- Submitted to the plugin market and added some compliance declarations;

### Fixes
- Fixed a few text descriptions.

*No functional changes.*

## 2.15.2

### 修复
- 把 @deepseek-ai/schemastery 声明为 peerDependencies（并标记 optional：由宿主运行时提供，不会多装副本）。

---

### Fixes
- Declared @deepseek-ai/schemastery as a peerDependencies entry (marked optional: the host runtime provides it, so no second copy is installed).

## 2.15.1

### 修复
- 补齐 package.json 的 main 字段；
- 描述里的「边框光轨」改为现行的边框闪烁（行为无变化）。

---

### Fixes
- Added the missing main field to package.json;
- Corrected the description from the retired light rail to the current border flash (no behaviour change).

## 2.15.0

### 新功能
- 新增「恢复默认设置」：一键写回已使用 / 5 分钟 / 极简模式 / 不显示余额 / 默认位置。

### 改进
- 默认位置改为窗口左上角；「重置到右下角」更名为「重置位置」；
- 新装默认即这套组合；三处开关切换加入过渡动效。

---

### New features
- Added “Restore defaults”: one click writes back Used / 5 min / Minimal mode / balance hidden / default position.

### Improvements
- Default position is now the window’s top-left corner; “Reset to bottom-right” became “Reset position”;
- A fresh install starts from that same combination; the three toggles now animate instead of cutting.

## 2.14.0

### 新功能
- 新增极简模式：三环嵌套 + 环旁取整余额；悬停浮层加重置倒计时。

### 改进
- 更新反馈改为边框闪烁：更新中呼吸闪、成功长亮、失败闪三下红；
- 浮窗收紧：三环更粗、环心数字更小、胶囊更矮。

---

### New features
- Added Minimal mode: nested rings with the rounded balance beside them; the hover popover gained reset countdowns.

### Improvements
- Refresh feedback became a border flash: a breathing border while loading, a solid green hold on success, three red blinks on failure;
- The pill got tighter: thicker rings, smaller in-ring numbers, a shorter capsule.

## 2.13.0

### 新功能
- 浮窗悬停显示临时浮层：余额 + 三条进度条，贴底时向上展开

### 改进
- 浮窗整体再窄约 14px

---

### New features
- Hovering the pill shows a temporary popover: balance plus three progress bars, flipping upwards near the bottom edge

### Improvements
- The pill became about 14px narrower

## 2.12.0

### 新功能
- 新增进度口径二选一：已使用 / 剩余，浮窗与设置页同时跟随。

### 改进
- 配色阈值随口径自动切换。

---

### New features
- Added a choice of progress basis: Used or Left, followed by both the pill and the settings page.

### Improvements
- Colour thresholds switch automatically with the basis.

## 2.11.0

### 改进
- 用量口径改为「剩余」：三环弧长与数字、设置页进度条同步；
- 配色阈值反转：剩余 ≤20% 转橙、≤5% 转红。

---

### Improvements
- Usage basis switched to “Left”: ring arcs, in-ring numbers and the settings-page bars all follow;
- Colour thresholds inverted: amber at ≤20% left, red at ≤5% left.

## 2.10.0

### 新功能
- 界面支持中英双语：浮窗与设置页的全部文案接入客户端 locale 字典（ctx.locale.register + 框架注入的 t 席位），随 DSH 语言设置切换；设置页菜单名与各操作提示同步切换。

### 改进
- 提示的红/绿语气改由调用方显式指定（原来按中文关键词判断，英文提示会被误判为「成功」）；
- 已知限制：接口层返回的错误详情（未配置 Key、401/403、返回结构异常等）仍为中文。

---

### New features
- Bilingual UI: every string in the pill and the settings page goes through the client locale dictionaries (ctx.locale.register plus the framework-injected t seat) and follows the DSH language setting, including the settings menu entry and all inline messages.

### Improvements
- Message tone (success/error) is now passed explicitly by the caller instead of being guessed from Chinese keywords, which mislabelled English errors as successes;
- Known limitation: error details raised by the API layer (missing key, 401/403, unexpected payloads) are still Chinese.

## 2.9.6

### 改进
- 客户端装配改为官方模板写法：插件对象显式声明 inject 与 slots，席位注册统一走 ctx.slots.inject()（对外行为不变）；
- 新增英文版 README（README.en.md），中英互链。

---

### Improvements
- Client wiring now follows the official template: the plugin declares its slots injection and every seat is registered through ctx.slots.inject() (no visible change);
- Added an English README (README.en.md), cross-linked with the Chinese one.

## 2.9.5

### 改进
- 悬浮窗的余额开关文案改为「显示 DS 官方余额」，鼠标提示与无障碍标签同步更新。

---

### Improvements
- The pill’s balance toggle is now labelled “显示 DS 官方余额”, with matching tooltip and accessible label.

## 2.9.4

### 改进
- 浮窗四边内边距改为一致（4px），圆环到边框的留白处处相等
- 胶囊尺寸 139.2×30 → 131.2×30px（不显示余额时 84px）
- 移除设置页顶部多余的「（浮窗上三颗圆环依次对应）」

---

### Improvements
- Even padding on all four sides of the pill (4px), so the rings keep equal clearance from the border
- Capsule 139.2×30 → 131.2×30px (84px with the balance hidden)
- Removed the redundant “(the three rings map in order)” line from the settings page header

## 2.9.3

### 改进
- 收紧浮窗内边距（5px 10px → 4px 8px），胶囊 143.2×32 → 139.2×30px

---

### Improvements
- Tightened the pill padding (5px 10px → 4px 8px); capsule 143.2×32 → 139.2×30px

## 2.9.2

### 改进
- 去掉圆环外侧的 H / W / M 字母标签，已用百分比继续显示在环心
- 胶囊宽度 183.2 → 143.2px（不显示余额时 96px）

---

### Improvements
- Removed the H / W / M labels outside the rings; the used percentage stays in the ring centre
- Capsule width 183.2 → 143.2px (96px with the balance hidden)

## 2.9.1

### 改进
- 代码整理：移除无用标识符与冗余注释，补齐包元数据（无行为变更）

---

### Improvements
- Code tidy-up: dropped unused identifiers and redundant comments, completed the package metadata (no behaviour change)

## 2.9.0

### 新功能
- 新增「显示余额」开关（配置字段 `showBalance`，默认开启），关闭后浮窗只留三颗圆环并自动变窄

### 改进
- 「手动刷新」按钮移到「OpenCode Go 用量详情」标题行右侧
- 悬浮窗行的控件顺序统一为：是否显示余额 → 重置位置 → 总开关

---

### New features
- Added a “Show balance” toggle (`showBalance`, on by default); turning it off leaves only the three rings and narrows the pill

### Improvements
- The “Refresh now” button moved to the right of the “OpenCode Go usage” title row
- The pill row's controls are ordered: show balance → reset position → master switch

## 2.8.9

### 改进
- 「悬浮窗」与「浮窗位置」合并为一行，开关与「重置到右下角」并排
- 行内提示文案压短，减少省略号截断

---

### Improvements
- Merged the “Floating pill” and “Pill position” rows into one, with the switch beside “Reset to bottom-right”
- Shortened the inline hints so fewer of them get truncated

## 2.8.8

### 改进
- 三个用量行的重置倒计时并入标题行、位于百分比左侧，每行高度 50 → 32.4px
- 百分比改为定宽右对齐，三行数字成列

---

### Improvements
- Each usage row's reset countdown moved into the title row, left of the percentage; row height 50 → 32.4px
- Percentages are right-aligned in a fixed-width column, so the three rows line up

## 2.8.7

### 改进
- 两把 API Key 改为通栏布局：输入框左到头、右到按钮
- 输入框高度 34 → 28px，与按钮等高
- 结果提示移到标题行，出现与消失不再改变行高

---

### Improvements
- Both API key fields became full-width rows: the input spans from the left edge to the buttons
- Input height 34 → 28px, matching the buttons
- Result messages moved to the title row, so appearing and disappearing no longer shifts the layout

## 2.8.6

### 改进
- 标题层级对齐官方设置页：页面标题 20px、分组标题 15px 并加粗
- 所有字段控件贴右对齐，状态徽章紧跟标题

### 修复
- 修复顶部「上次更新」文字被截断

---

### Improvements
- Heading levels aligned with the official settings page: page title 20px, group titles 15px bold
- Every field control is right-aligned; status badges sit right after the title

### Fixes
- Fixed the truncated “Last updated” text at the top

## 2.8.5

### 改进
- 去掉顶部重复的「手动刷新」标题，按钮本身即入口，结果提示贴在按钮右侧

---

### Improvements
- Removed the duplicated “Refresh now” heading; the button is the entry point and its result message sits to its right

## 2.8.4

### 改进
- 两把 Key 的「保存 / 清空」与输入框固定在同一行，窄面板下也不换行
- 压缩设置页顶部说明与用量卡片说明

---

### Improvements
- The Save / Clear buttons stay on the same line as each key input, even in a narrow panel
- Condensed the settings page header and the usage card copy

## 2.8.3

### 改进
- 设置页控件按宿主组件样式重做（字段、输入框、按钮、徽章）
- 行内提示改放标题行槽位：出现与消失不再顶动排版，并停留 3 秒后自动消失

---

### Improvements
- Settings controls rebuilt on the host component styles (fields, inputs, buttons, badges)
- Inline messages moved into the title-row slot: they no longer push the layout around and fade after 3 seconds

## 2.8.2

### 改进
- 控件补齐悬停、按下与键盘焦点态，颜色统一走主题令牌

### 修复
- 开关改为照搬宿主组件实现（36×20 圆角轨道 + 圆形手柄），修复深色主题下手柄不可见

---

### Improvements
- Controls gained hover, pressed and keyboard-focus states, all coloured from theme tokens

### Fixes
- The switch now mirrors the host component (36×20 rounded track with a round handle), fixing the invisible handle in dark themes

## 2.8.1

### 修复
- 修复刷新结束时「封环」最后一帧未闭合的问题

---

### Fixes
- Fixed the closing ring failing to seal on its final frame

## 2.8.0

### 改进
- 浮窗加高：胶囊 26 → 30px，圆环 18 → 24px，环心数字 8 → 9.5px
- 圆环外侧短标签由 5h / 周 / 月 改为 H / W / M
- 设置页重做观感，结果提示就地显示在对应操作行

### 修复
- 修复刷新后半段出现长线、绿色底色重复两次

---

### Improvements
- Taller pill: capsule 26 → 30px, rings 18 → 24px, in-ring numbers 8 → 9.5px
- Short labels outside the rings changed from 5h / 周 / 月 to H / W / M
- Settings page restyled, with result messages shown inline on the row that triggered them

### Fixes
- Fixed a long line appearing late in the refresh animation and the green backdrop flashing twice

## 2.7.0

### 新功能
- 新增 `prefers-reduced-motion` 降级

### 改进
- 更新动效由渐变光带改为 SVG 描边光轨：等弧长匀速，线宽 2 → 1.15px
- 完成 / 失败时在光带当前位置收束成整圈「封环」

---

### New features
- Added a `prefers-reduced-motion` fallback

### Improvements
- The refresh animation moved from a gradient sweep to an SVG stroke rail: constant arc-length speed, stroke width 2 → 1.15px
- On success or failure the light seals into a full ring from its current position

## 2.6.1

### 改进
- 光带宽度 3 → 2px（外沿位置不变）

---

### Improvements
- Light band width 3 → 2px (outer edge unchanged)

## 2.6.0

### 改进
- 边框光芒加厚至 3px，更新中改为双彗尾并增加外发光呼吸
- 完成 / 失败时增加一次爆闪

---

### Improvements
- Border glow thickened to 3px, with twin comet tails and a breathing outer glow while refreshing
- Added a single bloom flash on success or failure

## 2.5.0

### 改进
- 自动刷新也会亮起与手动点击一致的边框流光，25 秒兜底收回

### 修复
- 修复自动刷新流光期间浮窗点击无响应

---

### Improvements
- Automatic refreshes light up the same border flow as a manual click, with a 25-second safety timeout

### Fixes
- Fixed the pill ignoring clicks while the automatic-refresh flow was running

## 2.4.1

### 改进
- 圆环配色重做：< 80% 绿、≥ 80% 琥珀、≥ 95% 红；未用底盘为同色 32% 透明

---

### Improvements
- Ring colours reworked: green below 80%, amber from 80%, red from 95%; the unused track is the same colour at 32% opacity

## 2.4.0

### 改进
- 三组迷你进度条改为迷你圆环（SVG），已用百分比收进环心
- 胶囊宽度减少约 75px

---

### Improvements
- The three mini bars became mini SVG rings, with the used percentage moved into each ring centre
- Capsule width dropped by about 75px

## 2.3.2

### 改进
- 设置页的刷新按钮与结果消息移到标题下方；失败消息改为红色

---

### Improvements
- The settings refresh button and its result message moved below the title; failures are shown in red

## 2.3.1

### 改进
- 仅两把 API Key 使用上下布局，其余字段恢复左右布局

---

### Improvements
- Only the two API key fields stack vertically; every other field is back to a left/right layout

## 2.3.0

### 改进
- 设置页改版：去掉余额卡片，余额错误改为显示在 DeepSeek Key 行下方

### 修复
- 修复 Key 提示出现重复括号，只保留掩码

---

### Improvements
- Settings page reworked: the balance card is gone and balance errors now appear under the DeepSeek key row

### Fixes
- Fixed duplicated parentheses in the key hint, leaving only the mask

## 2.2.2

### 改进
- 源码与打包产物迁至统一目录（无行为变更）

---

### Improvements
- Source and packaged artefacts moved into one directory (no behaviour change)

## 2.2.1

### 改进
- 单请求超时 15 → 20 秒，失败重试改为 3/8/20/40 秒
- 余额只在自身出错时转为告警色，用量失败不再影响余额显示

### 修复
- 网络错误信息带上真实内因，两个请求补上 `User-Agent`

---

### Improvements
- Per-request timeout 15 → 20s; retries now back off at 3/8/20/40s
- The balance only turns amber when the balance itself fails; a usage failure no longer affects it

### Fixes
- Network errors now carry their real cause, and both requests send a `User-Agent`

## 2.2.0

### 改进
- 更新反馈改为边框光芒效果

---

### Improvements
- Refresh feedback became a border-glow effect

## 2.1.1

### 改进
- 收紧字号与间距，胶囊高度恢复 24px

---

### Improvements
- Tightened the type scale and spacing; capsule height back to 24px

## 2.1.0

### 改进
- 浮窗回归单行胶囊：点击不再展开卡片，改为在左侧滑出刷新状态提示（3 秒收回）

---

### Improvements
- The pill is a single line again: clicking no longer expands a card, and the refresh status slides out on the left for 3 seconds

## 2.0.0

### 新功能
- 融合版：同一个浮窗同时显示 DeepSeek 官方余额与 OpenCode Go 三个窗口的用量
- 新增「OCG 余量查询」设置页（刷新、用量详情、自动刷新、浮窗开关、位置重置、双 Key 覆盖）

---

### New features
- Merged release: one pill showing both the DeepSeek balance and the OpenCode Go usage across three windows
- Added the “OCG 余量查询” settings page (refresh, usage details, auto-refresh, pill toggle, position reset, both key overrides)

## 1.0.1

### 改进
- 清单补 `dsh.client.inject`；安装方式改为分发 tarball

---

### Improvements
- Added `dsh.client.inject` to the manifest; distribution switched to a tarball

## 1.0.0

### 新功能
- 首个版本：`shell.overlay` 迷你进度浮窗 + 点击刷新 + 锚线吸附

---

### New features
- First release: a mini progress pill in `shell.overlay`, click to refresh, anchor-line snapping
