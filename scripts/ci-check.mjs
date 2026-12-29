// 仓库自检：把「发版前必须成立」的约束写成可执行断言，交给 GitHub Actions 每次 push 跑一遍。
// 全部为纯 Node 实现，无第三方依赖，Windows / macOS / Linux 行为一致。
//
// 覆盖的坑（都是真实踩过的）：
//   · 语法错误导致插件整树加载失败（3.1.0 的漏逗号）
//   · 打包产物里语法错误 / 少了文件（3.1.1 的坏包）
//   · 版本号三段不一致（package.json / go-fetch UA / CHANGELOG 首节）
//   · 宿主包被静态 import（dsh.so 沙箱 L5 因此 failed）
//   · 清单与 patch 文件结构漂移（dsh.bundle.patch / id / name）
//   · 内置兜底数据格式或取值崩坏

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let failures = 0
const ok = (name) => console.log(`  ok   ${name}`)
const fail = (name, detail) => {
  failures += 1
  console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`)
}
const check = (name, fn) => {
  try {
    const result = fn()
    if (result === false) fail(name)
    else ok(name)
  } catch (error) {
    fail(name, error instanceof Error ? error.message : String(error))
  }
}
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const exists = (file) => fs.existsSync(path.join(root, file))

console.log('# files')
for (const file of [
  'index.js', 'client.js', 'go-fetch.js', 'go-data.js', 'cordis.patch.yml',
  'package.json', 'README.md', 'README.zh.md', 'CHANGELOG.md', 'LICENSE', 'icon.svg',
  'locale/zh.json', 'locale/en.json', 'screenshots.json',
]) {
  check(`exists ${file}`, () => exists(file))
}

console.log('# syntax (host + client halves and data modules)')
for (const file of ['index.js', 'client.js', 'go-fetch.js', 'go-data.js']) {
  check(`node --check ${file}`, () => {
    execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'pipe' })
    return true
  })
}

console.log('# version triple')
const pkg = JSON.parse(read('package.json'))
check('semver-ish version', () => /^\d+\.\d+\.\d+$/.test(pkg.version))
check('go-fetch User-Agent carries the same version', () => read('go-fetch.js').includes(`dsh-opencode-go-usage/${pkg.version}`))
check('CHANGELOG has a section for this version', () => read('CHANGELOG.md').split('\n').includes(`## ${pkg.version}`))
check('CHANGELOG newest section is this version', () => (read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+)$/m) || [])[1] === pkg.version)

console.log('# manifest')
check('name', () => pkg.name === '@verneuil/dsh-opencode-go-usage')
check('type is module', () => pkg.type === 'module')
check('main is index.js', () => pkg.main === 'index.js')
check('exports has "."', () => Boolean(pkg.exports?.['.']))
check('engines.dsh declared', () => typeof pkg.engines?.dsh === 'string' && pkg.engines.dsh.length > 0)
check('engines.dsh is a broad prerelease-safe range (>=x.y.z)', () => /^>=\d+\.\d+\.\d+$/.test(String(pkg.engines?.dsh || '').trim()))
check('engines.dsh covers the hosts we have tested', () => {
  const m = /^>=(\d+)\.(\d+)\.(\d+)$/.exec(String(pkg.engines?.dsh || '').trim())
  if (!m) return false
  const floor = [Number(m[1]), Number(m[2]), Number(m[3])]
  // 升级 DSH 并实测后，把新版本加进这里（同时更新 LOCAL_DEV_NOTES/11 的兼容矩阵）
  const tested = ['0.2.1-rc.3', '0.2.1-rc.5', '0.4.0-rc.1']
  return tested.every((v) => {
    const base = v.split('-')[0].split('.').map(Number)
    return base[0] > floor[0] || (base[0] === floor[0] && (base[1] > floor[1] || (base[1] === floor[1] && base[2] >= floor[2])))
  })
})
check('no @deepseek-ai/dsh* peer pins (prerelease-range trap)', () => Object.keys(pkg.peerDependencies ?? {}).every((name) => name !== '@deepseek-ai/dsh' && !name.startsWith('@deepseek-ai/dsh-')))
check('README documents the compatibility policy', () => read('README.md').includes('## Compatibility') && read('README.zh.md').includes('## 兼容性'))
check('dsh.manifestVersion === 1', () => pkg.dsh?.manifestVersion === 1)
check('dsh.bundle.patch points at an existing file', () => {
  const declared = pkg.dsh?.bundle?.patch
  if (typeof declared !== 'string') return false
  return exists(declared.replace(/^\.\//, ''))
})
check('dsh.client.platform === "web"', () => pkg.dsh?.client?.platform === 'web')
check('compatibility matrix declares 0.4.0-rc.1+', () => Boolean(pkg.dsh?.compatibility?.dshReleases?.['0.4.0-rc.1+']))
check('files[] covers every shipped entry', () => {
  const files = Array.isArray(pkg.files) ? pkg.files : []
  return ['index.js', 'client.js', 'go-fetch.js', 'go-data.js', 'cordis.patch.yml', 'locale', 'icon.svg', 'README.md', 'README.zh.md', 'CHANGELOG.md', 'LICENSE']
    .every((entry) => files.includes(entry))
})
check('no runtime dependency on host packages', () => {
  const deps = Object.keys(pkg.dependencies ?? {})
  const peers = Object.keys(pkg.peerDependencies ?? {});
  return deps.length === 0 && peers.length === 1 && peers[0] === '@deepseek-ai/schemastery'
})
check('host packages are never regular dependencies', () => Object.keys(pkg.dependencies ?? {}).every((n) => !n.startsWith('@deepseek-ai/')))

console.log('# loader patch')
const patch = read('cordis.patch.yml')
check('patch declares an insert row', () => /^\s*-\s*insert:/m.test(patch))
check('patch row id is opencode-go-usage', () => /id:\s*opencode-go-usage\b/.test(patch))
check('patch row name is the package name', () => patch.includes(`'${pkg.name}'`) || patch.includes(`"${pkg.name}"`))

console.log('# host half contract')
const host = read('index.js')
check('exports name', () => /export\s+const\s+name\b/.test(host))
check('exports apply', () => /export\s+(async\s+)?function\s+apply\b/.test(host) || /export\s*\{[^}]*\bapply\b[^}]*\}/.test(host))
check('exports Config', () => /export\s+const\s+Config\b/.test(host))
check('declares inject', () => /export\s+const\s+inject\b/.test(host))
check('host inject avoids the removed timer service key', () => /export\s+const\s+inject\s*=\s*\["settings"\]/.test(host))
check('host uses effect-managed native timers (cross-version)', () => host.includes('function hostTimeout(') && host.includes('function hostInterval(') && !/ctx\.(timeout|interval)\(/.test(host))
check('host starts model, FX, usage and balance requests concurrently', () => {
  const a = host.indexOf('const goPromise = ensureGoModels(force)')
  const b = host.indexOf('const fxPromise = ensureFx(force)')
  const c = host.indexOf('const usagePromise =')
  const d = host.indexOf('const balancePromise =')
  return a >= 0 && b > a && c > b && d > c && host.indexOf('await goPromise') > d
})
check('FX sources race concurrently with first-success and abort', () => {
  const gf = read('go-fetch.js')
  return gf.includes('new AbortController()') && gf.includes('Promise.any(tasks)') && gf.includes('controller.abort()')
})
check('host retry ladders advance independently of the other side success', () => host.includes('if (ocg.key && ds.key) missingRetries = 0') && host.includes('let missingRetryNeeded = false') && host.includes('let fetchRetryNeeded = false') && host.includes('if (missingRetryNeeded) scheduleMissingRetry()') && host.includes('if (fetchRetryNeeded) scheduleFetchRetry()') && host.includes('else fetchRetryStep = 0'))
check('host resets retry ladders on key change and manual refresh', () => {
  const a = host.indexOf('if (next.apiKey !== prev.apiKey || next.deepseekApiKey !== prev.deepseekApiKey)')
  const b = host.indexOf('if (next.refreshRequest !== prev.refreshRequest)')
  return a >= 0 && b > a && /missingRetries = 0\s*\n\s*fetchRetryStep = 0\s*\n\s*refreshAll\(\)/.test(host.slice(a, b)) && /missingRetries = 0\s*\n\s*fetchRetryStep = 0\s*\n\s*refreshAll\(true\)/.test(host.slice(b))
})
check('no static import of host packages (sandbox L5 regression guard)', () => !/^import\s[^;]*from\s+['"]@deepseek-ai\//m.test(host))
check('schemastery resolved lazily in two stages', () => host.includes('createRequire') && host.includes('await import("@deepseek-ai/schemastery")'))
check('Config degrades to an inline Standard Schema', () => host.includes('looseConfig') && host.includes('"~standard"') && host.includes('realConfig || looseConfig'))

console.log('# client half contract')
const client = read('client.js')
for (const [label, needle] of [
  ['module loader wrapper', '__ModuleLoader__'],
  ['shell.overlay seat', 'shell.overlay'],
  ['settings.section seat', 'settings.section'],
  ['sidebar.panellist seat', 'sidebar.panellist'],
  ['main panel seat', "'main'"],
  ['locale registration', 'locale.register'],
  ['settings nav icon marker', 'data-ocgu-nav'],
  ['sidebar logo glyph', 'function SidebarLogo'],
  ['popover refresh state', 'refreshState'],
]) {
  check(`client contains ${label}`, () => client.includes(needle))
}
check('client registers the 0.2.2+ settings.section.icon slot', () => client.includes("slots.inject('settings.section.icon'"))
check('client gates the legacy nav-icon CSS on host capability', () => client.includes("data-ocgu-icon") && client.includes("[data-ocgu-nav][data-ocgu-icon]::before{display:none}"))
check('client inject avoids version-specific remote settings key', () => /inject:\s*\['slots', 'locale', 'remote'\]/.test(client))
check('client probes both remote settings service keys', () => client.includes("ctx.get('remote:settings')") && client.includes("ctx.get('remote.settings')"))
check('client manual refresh timeout is 20 seconds', () => /finish\(false, ERR_TIMEOUT, null\);\s*\}, 20000\)/.test(client) && !client.includes('maxTries'))
check('client contributes bundle settings panel for its own DSH 0.4 bundle', () => client.includes("slots.inject('plugins.bundle.settings'") && client.includes("subject.kind !== 'bundle'") && client.includes("subject.pkg.name !== '@verneuil/dsh-opencode-go-usage'") && client.includes('embedded: true'))
check('client excludes floating pill and popover from Electron window drag regions', () => client.includes('.ocgu-float,.ocgu-tip{-webkit-app-region:no-drag;app-region:no-drag}'))
check('countdown rounds up to whole minutes and clamps window maxima', () => client.includes('var WINDOW_MAX_MINUTES = { rolling: 5 * 60, weekly: 7 * 24 * 60 }') && client.includes('var mins = Math.ceil(ms / 60000)') && client.includes('if (maxMins > 0 && mins > maxMins) mins = maxMins') && client.includes('if (mins < 1) mins = 1') && !client.includes('Math.floor(ms / 60000)'))
check('countdown call sites pass the window kind', () => client.includes('fmtCountdown(tw.resetsAt, t, w.key)') && client.includes('fmtCountdown(win.resetsAt, t, props.winKey)') && client.includes('winKey: w.key'))

console.log('# ring mapping')
check('Config declares the three ring fields', () => ['ringOuter', 'ringMiddle', 'ringInner'].every((k) => read('index.js').includes('  ' + k + ': z.string()')))
check('ring defaults keep outer=M / middle=W / inner=R', () => /ringOuter: z\.string\(\)\.default\("monthly"\)/.test(read('index.js')) && /ringMiddle: z\.string\(\)\.default\("weekly"\)/.test(read('index.js')) && /ringInner: z\.string\(\)\.default\("rolling"\)/.test(read('index.js')))
check('client resolves the mapping with a uniqueness fallback', () => read('client.js').includes('function ringKeysOf'))
check('client renders the live preview block', () => read('client.js').includes('ocgu-rmap') && read('client.js').includes('ringMapPreview'))
check('minimal pill consumes the mapping', () => read('client.js').includes('NEST_RADII'))
check('Config declares the pill scale', () => read('index.js').includes('widgetScale: z.number().default(1)'))
check('apply is wrapped so a boot error cannot fail the tree', () => host.includes('function applyImpl(') && /export function apply\(ctx, config\)/.test(host))
check('client exposes the eight slider stops', () => read('client.js').includes('var SCALE_STEPS = [0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2]') && read('client.js').includes('ocgu-scale-input'))
check('default pill position is the bottom-left corner', () => read('client.js').includes("DEFAULT_ANCHORS = { widgetAnchorX: 'view-left', widgetOffsetX: 7, widgetAnchorY: 'view-bottom', widgetOffsetY: -9.2 }"))
check('segmented controls share one sliding indicator', () => { const src = read('client.js'); const rawWrappers = (src.match(/className: 'ocgu-seg'/g) || []).length; return rawWrappers === 1 && src.includes('ocgu-seg-ind') && src.includes('ResizeObserver') && (src.match(/React\.createElement\(Seg/g) || []).length >= 5 })
check('import path is hardened against untrusted JSON', () => read('client.js').includes('IMPORT_MAX_BYTES') && read('client.js').includes('Object.prototype.hasOwnProperty.call(src, k)') && read('client.js').includes('IMPORT_MAX_STRING') && read('client.js').includes('Array.isArray(src)'))
check('import whitelist never accepts key fields', () => { const m = read('client.js').match(/var IMPORT_TYPES = \{([\s\S]*?)\};/); return !!m && !/apiKey|deepseekApiKey/i.test(m[1]) })
check('config export never lists API keys', () => { const m = read('client.js').match(/var EXPORT_KEYS = \[([\s\S]*?)\];/); return !!m && !/apiKey|deepseekApiKey/.test(m[1]) })
check('export asks for confirmation first', () => read('client.js').includes('ocgu-modal-mask') && read('client.js').includes("t('dlg.export.body1')") && read('client.js').includes("t('dlg.export.body2')") && read('client.js').includes("data-em"))
check('pill root applies the scale transform', () => read('client.js').includes("'scale(' + pillScale + ')'"))

console.log('# colour theming (3.5.0)')
check('Config declares the colour fields', () => ['colorUnified', 'colorAll', 'colorRing', 'colorBar'].every((k) => read('index.js').includes('  ' + k + ': z.')))
check('progress colours read the ring / bar CSS variables', () => {
  const src = read('client.js')
  return src.includes('--ocgu-c-ring,var(--dsw-alias-state-success-primary)') &&
    src.includes('--ocgu-c-bar,var(--dsw-alias-state-success-primary)') &&
    src.includes('function colorVarStyle') &&
    // 配色变量必须挂在组件根元素的 inline style 上（:root 上存 var(--dsw-…) 会解析不到，跟随宿主失效）
    src.includes('colorVarStyle(value)')
})
check('client ships the native-colour picker and the four-state preview', () => {
  const src = read('client.js')
  return src.includes('function ColorControl') && src.includes("type: 'color'") &&
    src.includes('function hex6Of') && src.includes('function normalizeColor') &&
    src.includes('ocgu-cprev') && src.includes('color.preview.normal') &&
    src.includes('ocgu-cprev-pace') && src.includes("color.preview.pace") &&
    // 预览不再显示金额：旧的金额 / 分隔线类必须彻底清掉
    !src.includes('ocgu-cprev-bal') && !src.includes('ocgu-cprev-sep')
})
check('the colour picker applies live without a save button', () => {
  const src = read('client.js')
  return src.includes('ocgu-color-native') && !src.includes("t('btn.apply')")
})
check('every progress tier has its own colour and follow-host is wired', () => {
  const src = read('client.js')
  return ['--ocgu-c-ring-warn', '--ocgu-c-ring-danger', '--ocgu-c-bar-warn', '--ocgu-c-bar-danger']
    .every((v) => src.includes(v)) && src.includes('colorFollowHost') && src.includes('HOST_ACCENT')
})
check('colour preview shows all three tiers and follows the percent basis', () => {
  const src = read('client.js')
  return src.includes('DEMO_LEVEL') && src.includes('DEMO_USED') && src.includes('pctOf')
})
check('colour settings live on their own tab', () => read('client.js').includes("tabButton('color', 'tab.color')") && read('client.js').includes("tab === 'color'"))
check('colour settings are exportable and key-free', () => {
  const keys = (read('client.js').match(/var EXPORT_KEYS = \[([\s\S]*?)\];/) || [])[1] || ''
  return ['colorUnified', 'colorFollowHost', 'colorAll', 'colorAllWarn', 'colorAllDanger', 'colorBarDanger']
    .every((k) => keys.includes("'" + k + "'")) && !/apiKey|deepseekApiKey/i.test(keys)
})

console.log('# subscription pace (3.6.0)')
check('pace line derives from the monthly reset date (no extra endpoint)', () => {
  const src = read('client.js')
  return src.includes('function paceOf') && src.includes("windowOf(usage, 'monthly')") &&
    src.includes('setMonth(startD.getMonth() - 1)') && src.includes('rawF = used / frac')
})
check('pace chart ships the 100% limit, today marker and both segments', () => {
  const src = read('client.js')
  return src.includes('ocgu-pace-limit') && src.includes('ocgu-pace-today') &&
    src.includes("'data-kind': 'actual'") && src.includes("'data-kind': 'forecast'") &&
    src.includes('ocgu-pace-xaxis') && src.includes('ocgu-pace-vaxis') &&
    src.includes("'50%'") && src.includes("t('pace.title')")
})
check('pace chart sits under the bars in the usage card and the hover tip', () => {
  const src = read('client.js')
  const uses = src.match(/React\.createElement\(PaceChart, \{/g) || []
  return uses.length >= 2 && src.includes('compact: true')
})
check('pace strings are bilingual', () => {
  const src = read('client.js')
  const count = (re) => (src.match(re) || []).length
  return count(/'pace\.title':/g) === 2 && count(/'pace\.aria':/g) === 2 && count(/'pace\.renews':/g) === 2
})
check('forecast hover tooltip is settings-only and bilingual', () => {
  const src = read('client.js')
  const count = (re) => (src.match(re) || []).length
  return src.includes('var interactive = !compact') &&
    src.includes('ocgu-pace-tip-h') && src.includes('ocgu-pace-hoverdot') &&
    count(/'pace\.tipForecast':/g) === 2 && count(/'pace\.tipDaily':/g) === 2
})
check('pace actual segment follows the normal-tier bar colour', () => {
  const src = read('client.js')
  return src.includes('.ocgu-pace-line[data-kind="actual"]{stroke:var(--ocgu-c-bar,') &&
    src.includes('.ocgu-pace-line[data-kind="forecast"]{stroke:var(--ocgu-c-bar,') &&
    src.includes('.ocgu-pace-area[data-kind="actual"]{fill:color-mix(in srgb,var(--ocgu-c-bar,') &&
    src.includes('.ocgu-pace-dot{') && src.includes('background:var(--ocgu-c-bar,')
})
check('forecast segment is dashed and capped once rate limited', () => {
  const src = read('client.js')
  return src.includes('stroke-linecap:butt') && src.includes('fcDash') &&
    src.includes('strokeDasharray: fcDash') && src.includes('used >= 99.5')
})
check('overshoot stops at the 100% line and labels the exhaust date', () => {
  const src = read('client.js')
  return src.includes('rawF > 100.4') && src.includes('xEnd = 100 / rawF') &&
    src.includes('var fcLabelText = pace.overshoot') && src.includes('pace.labelDate') &&
    src.includes('pace.ariaOver')
})
check('pace labels get dedicated rows: date above, percent to the right', () => {
  const src = read('client.js')
  return src.includes('ocgu-pace-body') && src.includes('ocgu-pace-toprow') &&
    src.includes('ocgu-pace-topdate') && src.includes('ocgu-pace-side') &&
    src.includes('ocgu-pace-sideval') && src.includes("'data-side'") &&
    // 右侧列宽按标签实测宽度动态计算，不再固定让出 38px
    src.includes('setSideW') && src.includes('getBoundingClientRect().width) + 14')
})
check('popover chart is its own module with a shared divider', () => {
  const src = read('client.js')
  return src.includes("key: 'paceSep'") && src.includes('ocgu-tip-sep') &&
    src.includes('.ocgu-pace[data-compact="1"]{gap:10px;margin-top:0;padding-top:0;border-top:0')
})
check('popover forecast chart is toggleable', () => {
  const src = read('client.js')
  const idx = read('index.js')
  const count = (re) => (src.match(re) || []).length
  return idx.includes('tipShowPace: z.boolean()') &&
    src.includes('toggleTipPace') && src.includes('tipShowPace && tipPace') &&
    src.includes('tipShowPace: !(value.tipShowPace !== false)') &&
    count(/'tip\.chkPace':/g) === 2 &&
    (src.match(/var EXPORT_KEYS = \[([\s\S]*?)\];/) || [])[1].includes("'tipShowPace'") &&
    (src.match(/var IMPORT_TYPES = \{([\s\S]*?)\};/) || [])[1].includes('tipShowPace')
})

console.log('# locale bundles')
for (const file of ['locale/zh.json', 'locale/en.json']) {
  check(`${file} parses and carries meta.title`, () => {
    const parsed = JSON.parse(read(file))
    return typeof parsed.meta?.title === 'string' && parsed.meta.title.length > 0
  })
}

console.log('# bundled snapshot data')
const snapshot = await import(new URL('../go-data.js', import.meta.url))
const data = snapshot.GO_DATA_SNAPSHOT
check('snapshotDate is an ISO date', () => /^\d{4}-\d{2}-\d{2}$/.test(data.snapshotDate))
check('snapshotDate is not in the future', () => new Date(`${data.snapshotDate}T00:00:00Z`).getTime() <= Date.now() + 86400000)
check('snapshotDate is not older than 400 days', () => Date.now() - new Date(`${data.snapshotDate}T00:00:00Z`).getTime() < 400 * 86400000)
check('live model list parses the public Go models JSON', () => {
  const src = read('go-fetch.js')
  const m = /export const GO_MODELS_URL = "([^"]+)"/.exec(src)
  return !!m && m[1] === 'https://opencode.ai/inference/go/v1/models' &&
    src.includes('monthly_usage') && !src.includes('GO_PAGE_URL')
})
check('popover quota row labels the reference model', () => {
  const client = read('client.js')
  const host = read('index.js')
  return client.includes('QUOTA_MAX_MODELS') && client.includes('quotaRefModels') &&
    client.includes('ocgu-quota-line') && client.includes('pillQuotaModel') &&
    client.includes('ocgu-qset-grid') && client.includes('quotaSetRows') &&
    client.includes('usage.barsTitle') && client.includes('quota.colLeft') &&
    host.includes('quotaRefModels') && host.includes('pillQuotaModel')
})
check('usdCny looks like a real rate', () => typeof data.fx?.usdCny === 'number' && data.fx.usdCny > 1 && data.fx.usdCny < 20)
check('model table has at least 20 entries', () => Array.isArray(data.models) && data.models.length >= 20)
check('every model has id and name', () => data.models.every((m) => typeof m.id === 'string' && m.id && typeof m.name === 'string' && m.name))
check('quota values are null or positive numbers', () => data.models.every((m) => m.go === null || (typeof m.go === 'number' && m.go > 0)))

console.log('# docs point at the release channel')
for (const file of ['README.md', 'README.zh.md']) {
  check(`${file} links the release channel`, () => {
    const text = read(file)
    return text.includes('/releases/latest') || text.includes(`/releases/tag/v${pkg.version}`)
  })
}

// 对外文本里绝不能出现本机信息（盘符路径 / 用户名 / 本地工作区目录）：仓库是公开的，
// 这类内容属于隐私泄漏。通用占位（如 file:D:/your/path/xxx.tgz）不受影响。
console.log('# public texts (no local paths or usernames)')
const LOCAL_NOISE = [
  /[A-Za-z]:\\/,        // 盘符绝对路径：C:\Users\… / D:\Others\…
  /\bUsers\\/i,         // …\Users\…
  /AppData/i,
  /中转站/,
  /dsh-runtimes/i,
  /DeepSeek-Harness/,   // 本机旧 DSH_HOME 目录名（区分大小写，避免误伤 keywords 里的 deepseek-harness）
  /\blvshu\b/i,
]
check('no local machine paths or usernames in public texts', () => {
  for (const file of ['README.md', 'README.zh.md', 'CHANGELOG.md', 'SECURITY.md', 'package.json', 'index.js', 'client.js', 'go-fetch.js', 'go-data.js', 'cordis.patch.yml']) {
    const text = read(file)
    for (const re of LOCAL_NOISE) {
      const hit = re.exec(text)
      if (hit) throw new Error(`${file} → ${re} @ ${JSON.stringify(text.slice(Math.max(0, hit.index - 24), hit.index + 24))}`)
    }
  }
  return true
})

console.log('# screenshots referenced by the manifest exist')
check('screenshots.json lists existing files', () => {
  const list = JSON.parse(read('screenshots.json'))
  const rows = Array.isArray(list) ? list : list.screenshots
  return Array.isArray(rows) && rows.length > 0 && rows.every((rel) => exists(rel))
})

// 打包冒烟：真正跑一次 npm pack，核对产物内容并逐文件 node --check。
// 这一步就是为了挡住「仓库里是好的、发出去的包里是坏的」这类事故。
console.log('# pack smoke test')
const packDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocgu-pack-'))
try {
  check('npm pack succeeds', () => {
    execFileSync('npm', ['pack', '--silent', '--pack-destination', packDir], { cwd: root, stdio: 'pipe', shell: process.platform === 'win32' })
    return fs.readdirSync(packDir).some((f) => f.endsWith('.tgz'))
  })
  const tarball = fs.readdirSync(packDir).find((f) => f.endsWith('.tgz'))
  const entries = tarball
    ? execFileSync('tar', ['-tzf', path.join(packDir, tarball)], { stdio: 'pipe' }).toString('utf8').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    : []
  check('tarball ships the plugin entry points', () => ['index.js', 'client.js', 'go-fetch.js', 'go-data.js', 'cordis.patch.yml', 'package.json']
    .every((name) => entries.includes(`package/${name}`)))
  check('tarball excludes build leftovers', () => !entries.some((e) => /\.tgz$|\/scripts\/|node_modules|\/screenshots\//.test(e)))
  check('packed javascript parses', () => {
    if (!tarball) return false
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ocgu-unpack-'))
    try {
      execFileSync('tar', ['-xzf', path.join(packDir, tarball), '-C', out], { stdio: 'pipe' })
      for (const file of ['index.js', 'client.js', 'go-fetch.js', 'go-data.js']) {
        execFileSync(process.execPath, ['--check', path.join(out, 'package', file)], { stdio: 'pipe' })
      }
      return true
    } finally {
      fs.rmSync(out, { recursive: true, force: true })
    }
  })
  check('packed package.json version matches the repo', () => {
    if (!tarball) return false
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ocgu-unpack-'))
    try {
      execFileSync('tar', ['-xzf', path.join(packDir, tarball), '-C', out, 'package/package.json'], { stdio: 'pipe' })
      return JSON.parse(fs.readFileSync(path.join(out, 'package', 'package.json'), 'utf8')).version === pkg.version
    } finally {
      fs.rmSync(out, { recursive: true, force: true })
    }
  })
} finally {
  fs.rmSync(packDir, { recursive: true, force: true })
}

console.log('')
if (failures > 0) {
  console.error(`CI check failed: ${failures} problem(s).`)
  process.exit(1)
}
console.log('CI check passed.')
