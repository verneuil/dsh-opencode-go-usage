// @deepseek-ai/schemastery 是宿主包：静态 ESM import 在隔离环境解析失败会拖垮整棵插件树。
// 逐级动态解析；拿不到真库时退回最小 shim 与 ~standard 校验，保证模块仍可加载。
async function resolveSchemaFactory() {
  try {
    const { createRequire } = await import("node:module");
    const anchor = typeof process.argv[1] === "string" && process.argv[1] !== "" ? process.argv[1] : process.execPath;
    const factory = createRequire(anchor)("@deepseek-ai/schemastery");
    if (factory != null && typeof factory.object === "function") return factory;
  } catch (e) {  }
  try {
    const { createRequire: cr2 } = await import("node:module");
    const selfAnchor = new URL(import.meta.url);
    const req2 = cr2(selfAnchor);
    const factory2 = req2("@deepseek-ai/schemastery");
    if (factory2 != null && typeof factory2.object === "function") return factory2;
  } catch (e) {  }
  try {
    const resolved = await import("@deepseek-ai/schemastery");
    const factory = (resolved && (resolved.default || resolved.Schema)) || null;
    return factory != null && typeof factory.object === "function" ? factory : null;
  } catch (e) { return null; }
}
const zReal = await resolveSchemaFactory();
function makeSchemaShim() {
  var node = function () {
    var self = {
      default: function () { return self; }, volatile: function () { return self; }, role: function () { return self; },
      description: function () { return self; }, min: function () { return self; }, max: function () { return self; },
      optional: function () { return self; }, required: function () { return self; }, deprecated: function () { return self; },
      hidden: function () { return self; }
    };
    return self;
  };
  return { object: node, string: node, number: node, boolean: node, array: node, dict: node, any: node, union: node, "const": node, enum: node };
}
const z = zReal || makeSchemaShim();
import { GO_DATA_SNAPSHOT, fetchGoModelsLive, fetchFxLive, USER_AGENT as GO_USER_AGENT } from "./go-fetch.js"

// Config 字段必须声明 volatile，设置页才能读写并在不重启插件时生效；ns 等于本行 patch 的 entry id。
// 本插件自带设置页，apply 中会关闭自动生成的表单页。
export const name = "opencode-go-usage"
// 定时器使用原生 API 并由 ctx.effect 托管清理，不依赖任何版本的 timer 服务键；因此只声明 settings。
export const inject = ["settings"]

// schema 放在函数里构造：宿主包版本不兼容时只在这里抛错，并由下方捕获降级。
function buildConfigSchema() {
// 官方接口字段：status / percent（已用 0~100）/ resetsAt（ISO 8601）。
const UsageWindow = z.object({
  status: z.string().default(""),
  percent: z.number().default(0),
  resetsAt: z.string().default(""),
})

const UsageSnapshot = z.object({
  rolling: UsageWindow.default({}),
  weekly: UsageWindow.default({}),
  monthly: UsageWindow.default({}),
})

const BalanceInfo = z.object({
  isAvailable: z.boolean().default(false),
  currency: z.string().default(""),
  totalBalance: z.string().default(""),
  grantedBalance: z.string().default(""),
  toppedUpBalance: z.string().default(""),
})

return z.object({
  // 两把 Key 可留空，留空时从 DSH 凭据库查找（候选名见下方 OCG_CREDENTIALS / DS_CREDENTIALS）。
  apiKey: z.string().role("secret").default("").volatile(),
  deepseekApiKey: z.string().role("secret").default("").volatile(),
  refreshMinutes: z.number().default(5).volatile(),
  widgetVisible: z.boolean().default(true).volatile(),
  widgetScale: z.number().default(1).volatile(),
  sidebarEntry: z.boolean().default(false).volatile(),
  showBalance: z.boolean().default(false).volatile(),
  pillBalanceSource: z.string().default("deepseek").volatile(),
  pillQuotaModel: z.string().default("").volatile(),
  tipShowBalance: z.boolean().default(true).volatile(),
  tipShowQuota: z.boolean().default(true).volatile(),
  tipShowPace: z.boolean().default(true).volatile(),
  percentMode: z.string().default("used").volatile(),
  quotaRefModel: z.string().default("deepseek-v4.1-flash").volatile(),
  quotaRefModels: z.array(z.string()).default([]).volatile(),
  currencyMode: z.string().default("auto").volatile(),
  minimalMode: z.boolean().default(true).volatile(),
  ringOuter: z.string().default("monthly").volatile(),
  ringMiddle: z.string().default("weekly").volatile(),
  ringInner: z.string().default("rolling").volatile(),
  // 配色分统一 / 环 / 条三槽 × 正常 / 警告 / 危险三档；空串表示该档主题默认色。
  // colorFollowHost 只替换正常档；客户端手动选择正常色时会取消跟随。
  colorUnified: z.boolean().default(true).volatile(),
  colorFollowHost: z.boolean().default(false).volatile(),
  colorAll: z.string().default("").volatile(),
  colorAllWarn: z.string().default("").volatile(),
  colorAllDanger: z.string().default("").volatile(),
  colorRing: z.string().default("").volatile(),
  colorRingWarn: z.string().default("").volatile(),
  colorRingDanger: z.string().default("").volatile(),
  colorBar: z.string().default("").volatile(),
  colorBarWarn: z.string().default("").volatile(),
  colorBarDanger: z.string().default("").volatile(),
  // 浮窗只保存锚线 + 偏移，不保存绝对坐标；card-* 仅用于兼容旧配置。
  widgetAnchorX: z.string().default("view-left").volatile(),
  widgetOffsetX: z.number().default(7).volatile(),
  widgetAnchorY: z.string().default("view-bottom").volatile(),
  widgetOffsetY: z.number().default(-9.2).volatile(),
  // refreshRequest 由客户端递增触发手动刷新；refreshTick 由宿主在每轮真正开始拉取前递增，驱动自动刷新流光。
  refreshRequest: z.number().default(0).volatile(),
  refreshTick: z.number().default(0).volatile(),
  // 派生快照。keyStatus 默认必须是 loading 而非 missing，否则客户端在首个真实快照前会画成警告态。
  keyStatus: z.string().default("loading").volatile(),
  keyHint: z.string().default("").volatile(),
  usageError: z.string().default("").volatile(),
  usage: UsageSnapshot.default({}).volatile(),
  balanceKeyStatus: z.string().default("loading").volatile(),
  balanceKeyHint: z.string().default("").volatile(),
  balanceError: z.string().default("").volatile(),
  balance: BalanceInfo.default({}).volatile(),
  // 整轮刷新的时间；客户端用它的变化判断本轮完成。
  lastUpdated: z.string().default("").volatile(),
  pluginVersion: z.string().default("").volatile(),
  // 模型表与汇率：实时值 source=live；抓取失败回退内置快照 source=snapshot，并在 error 保留原因。
  // go：>0 为月度配额美元数，0 免费，-1 无限制。
  goModels: z.array(z.object({
    id: z.string().default(""),
    name: z.string().default(""),
    go: z.number().default(0),
  })).default([]).volatile(),
  goModelsAt: z.string().default("").volatile(),
  goModelsSource: z.string().default("").volatile(),
  goModelsError: z.string().default("").volatile(),
  fxUsdCny: z.number().default(0).volatile(),
  fxAt: z.string().default("").volatile(),
  // fxAt 是本插件抓取成功的时刻；fxRateDate 是数据源自带日期（多为前一天或更早）。
  fxRateDate: z.string().default("").volatile(),
  fxSource: z.string().default("").volatile(),
  fxError: z.string().default("").volatile(),
})
}

// 真库不可用时的最小 Standard Schema 兜底；字段读取仍由 vget 兼容普通值。
const looseConfig = {
  "~standard": {
    version: 1,
    vendor: "opencode-go-usage",
    validate: function (value) {
      return { value: value && typeof value === "object" && !Array.isArray(value) ? value : {} };
    }
  }
};

let realConfig = null;
if (zReal) {
  try {
    const built = buildConfigSchema();
    const std = built && built["~standard"];
    if (std && typeof std.validate === "function") realConfig = built;
    else console.warn("[opencode-go-usage] Config schema 缺少 ~standard，已降级为宽松校验");
  } catch (e) {
    console.warn("[opencode-go-usage] 构造 Config schema 失败，已降级为宽松校验：" + ((e && e.message) || e));
  }
}
export const Config = realConfig || looseConfig;

const OCG_ENDPOINT = "https://opencode.ai/zen/go/v1/usage"
const DS_ENDPOINT = "https://api.deepseek.com/user/balance"
// 凭据名按优先级尝试。
const OCG_CREDENTIALS = ["OPENCODE_GO_API_KEY", "OPENCODE_API_KEY"]
const DS_CREDENTIALS = ["DEEPSEEK_API_KEY"]
// 接口要求自定义 User-Agent；版本号统一从 UA 解析，避免多处漂移。
const USER_AGENT = GO_USER_AGENT
const PLUGIN_VERSION = (USER_AGENT.match(/dsh-opencode-go-usage\/([0-9.]+)/) || [, ""])[1]
// 单请求总超时；refreshAll 的 inflight 去重保证请求不会叠加。
const REQUEST_TIMEOUT_MS = 20000

// 展开 fetch / undici 的 error.cause（DNS、超时、TLS 等），否则只有笼统的 "fetch failed"。
function describeError(e) {
  const msg = (e && e.message) || String(e)
  const cause = e && e.cause
  if (!cause) return msg
  const code = cause.code || cause.name || ""
  let cmsg = String(cause.message || cause)
  cmsg = cmsg.replace(/\s*\(attempted addresses?:[^)]*\)/i, "").trim()
  if (cmsg.length > 120) cmsg = cmsg.slice(0, 120) + "…"
  const detail = code && cmsg && cmsg !== code ? code + "：" + cmsg : (code || cmsg)
  return detail ? msg + "（" + detail + "）" : msg
}

// Key 掩码：短 Key 只留尾 2 位，避免暴露过多。
function maskKey(key) {
  if (!key) return ""
  if (key.length < 12) return "****" + key.slice(-2)
  return key.slice(0, 3) + "****" + key.slice(-4)
}

// volatile 字段经 Loader 包装成带 .get() 的稳定引用；普通值和缺失情况也兼容。
function vget(ref, fallback) {
  if (ref && typeof ref.get === "function") {
    const v = ref.get()
    return v === undefined ? fallback : v
  }
  return ref === undefined || ref === null ? fallback : ref
}

function toNumber(v) {
  if (typeof v === "number" && isFinite(v)) return v
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v)
    if (isFinite(n)) return n
  }
  return null
}

function normalizeIso(value) {
  if (typeof value !== "string" || !value) return ""
  const ts = Date.parse(value)
  if (!isFinite(ts)) return ""
  return new Date(ts).toISOString()
}

// 兼容官方字段及常见变体；坏数据只影响单个窗口，百分比夹到 0~100 并保留一位小数。
function pickWindow(raw) {
  const w = raw && typeof raw === "object" ? raw : {}
  const status = typeof w.status === "string" ? w.status : ""

  let percent = null
  for (const k of ["percent", "usedPercent", "used_percent", "usagePercent", "usage_percent"]) {
    const n = toNumber(w[k])
    if (n !== null) { percent = n; break }
  }
  if (percent === null) {
    for (const k of ["remainingPercent", "remaining_percent", "leftPercent", "left_percent"]) {
      const n = toNumber(w[k])
      if (n !== null) { percent = 100 - n; break }
    }
  }
  if (percent === null) {
    const used = toNumber(w.used) ?? toNumber(w.usedDollars) ?? toNumber(w.spend) ?? toNumber(w.spent)
    const limit = toNumber(w.limit) ?? toNumber(w.limitDollars) ?? toNumber(w.cap)
    if (used !== null && limit !== null && limit > 0) percent = (used / limit) * 100
  }
  if (percent === null) percent = 0
  percent = Math.min(100, Math.max(0, Math.round(percent * 10) / 10))

  let resetsAt = ""
  for (const k of ["resetsAt", "resets_at", "resetAt", "reset_at"]) {
    resetsAt = normalizeIso(w[k])
    if (resetsAt) break
  }
  if (!resetsAt) {
    for (const k of ["resetInSec", "resetsInSeconds", "resetsInSec", "resetInSeconds", "secondsUntilReset"]) {
      const n = toNumber(w[k])
      if (n !== null) { resetsAt = new Date(Date.now() + n * 1000).toISOString(); break }
    }
  }
  return { status, percent, resetsAt }
}

// 不跟随重定向，API Key 只发往规范主机。
async function fetchUsage(key) {
  const res = await fetch(OCG_ENDPOINT, {
    method: "GET",
    headers: { Authorization: "Bearer " + key, Accept: "application/json", "User-Agent": USER_AGENT },
    redirect: "error",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  let bodyText = ""
  try {
    bodyText = await res.text()
  } catch (e) {  }
  if (res.status === 401) throw new Error("API Key 无效或已失效（HTTP 401）")
  if (res.status === 403) throw new Error("该 Key 没有 OpenCode Go 订阅（HTTP 403）")
  if (!res.ok) {
    let detail = bodyText.slice(0, 200)
    try {
      const j = JSON.parse(bodyText)
      if (j && j.error && j.error.message) detail = j.error.message
    } catch (e) {  }
    throw new Error("HTTP " + res.status + (detail ? "：" + detail : ""))
  }
  let parsed
  try {
    parsed = JSON.parse(bodyText)
  } catch (e) {
    throw new Error("用量接口返回非 JSON：" + bodyText.slice(0, 120))
  }
  const u = parsed && typeof parsed.usage === "object" && parsed.usage ? parsed.usage : parsed
  const hasAny = u && (u.rolling || u.weekly || u.monthly || u.fiveHour || u["5h"] || u.week || u.month || u.session)
  if (!hasAny) {
    throw new Error("用量接口返回结构不符合预期：" + bodyText.slice(0, 160))
  }
  return {
    rolling: pickWindow(u.rolling || u.fiveHour || u["5h"] || u.session),
    weekly: pickWindow(u.weekly || u.week),
    monthly: pickWindow(u.monthly || u.month),
  }
}

async function fetchBalance(key) {
  const res = await fetch(DS_ENDPOINT, {
    method: "GET",
    headers: { Authorization: "Bearer " + key, Accept: "application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  let bodyText = ""
  try {
    bodyText = await res.text()
  } catch (e) {  }
  if (!res.ok) {
    let detail = bodyText.slice(0, 200)
    try {
      const j = JSON.parse(bodyText)
      if (j && j.error && j.error.message) detail = j.error.message
    } catch (e) {  }
    throw new Error("HTTP " + res.status + (detail ? "：" + detail : ""))
  }
  let parsed
  try {
    parsed = JSON.parse(bodyText)
  } catch (e) {
    throw new Error("余额接口返回非 JSON：" + bodyText.slice(0, 120))
  }
  const infos = Array.isArray(parsed.balance_infos) ? parsed.balance_infos : []
  const row = infos.find((i) => i && i.currency === "CNY") || infos[0] || null
  return {
    isAvailable: !!parsed.is_available,
    currency: row && row.currency != null ? String(row.currency) : "",
    totalBalance: row && row.total_balance != null ? String(row.total_balance) : "",
    grantedBalance: row && row.granted_balance != null ? String(row.granted_balance) : "",
    toppedUpBalance: row && row.topped_up_balance != null ? String(row.topped_up_balance) : "",
  }
}

// 配置写回处于 Loader 的 HMR 事务内，而事务不可嵌套；借 AsyncLocalStorage.exit 开一个干净上下文，
// 让回写作为独立顶层事务执行。无 hmr 时直接执行。
function outsideTransaction(ctx, run) {
  let hmr = null
  try { hmr = ctx.get("hmr") } catch (e) {  }
  const executing = hmr && hmr.executing
  if (executing && typeof executing.exit === "function") return executing.exit(run)
  return run()
}

// 原生定时器登记到插件自己的 ctx.effect，随插件卸载自动清理。
function hostTimeout(ctx, callback, delay) {
  return ctx.effect(function () {
    const id = setTimeout(callback, delay)
    return function () { clearTimeout(id) }
  })
}

function hostInterval(ctx, callback, delay) {
  return ctx.effect(function () {
    const id = setInterval(callback, delay)
    return function () { clearInterval(id) }
  })
}

// 启动先校验实际会用的宿主契约；缺失时记录警告并安全退出，而不是抛错让插件树加载失败。
function applyImpl(ctx, config) {
  const missing = []
  if (!ctx.settings || typeof ctx.settings.configure !== "function" || typeof ctx.settings.update !== "function") missing.push("ctx.settings.configure()/update()")
  if (typeof ctx.effect !== "function") missing.push("ctx.effect()")
  if (typeof ctx.on !== "function") missing.push("ctx.on()")
  if (typeof ctx.get !== "function") missing.push("ctx.get()")
  if (missing.length > 0) {
    const msg = `[opencode-go-usage] 宿主契约不匹配，已跳过激活（本插件按 DSH 0.1.7–0.4.x 插件契约编写）。缺失：${missing.join("、")}。请把 DSH 回退到已验证版本，或更新本插件。`
    const logger = typeof ctx.logger === "function" ? ctx.logger("opencode-go-usage") : null
    if (logger && typeof logger.warn === "function") logger.warn(msg)
    else console.warn(msg)
    return
  }
  const settings = ctx.settings

  // 配置投影 ns 取当前 patch entry id；取不到时回退到 cordis.patch.yml 中的 id。
  function ownEntryId() {
    try {
      const id = ctx.fiber && ctx.fiber.entry && ctx.fiber.entry.options && ctx.fiber.entry.options.id
      if (typeof id === "string" && id) return id
    } catch (e) {  }
    return "opencode-go-usage"
  }
  const ENTRY_ID = ownEntryId()

  ctx.effect(function () {
    try {
      // 本插件自带设置页，关闭宿主自动生成的表单页，避免出现两个配置界面。
      return settings.configure({ auto: false }, ctx.fiber)
    } catch (e) {
      console.warn("[opencode-go-usage] 关闭自动配置页失败（可能出现重复页面）：" + ((e && e.message) || e))
      return undefined
    }
  })

  function readCfg() {
    return {
      apiKey: String(vget(config.apiKey, "") || ""),
      deepseekApiKey: String(vget(config.deepseekApiKey, "") || ""),
      refreshMinutes: Number(vget(config.refreshMinutes, 5)),
      refreshRequest: Number(vget(config.refreshRequest, 0)) || 0,
      refreshTick: Number(vget(config.refreshTick, 0)) || 0,
    }
  }

  // 派生快照写回本行 Config；客户端通过 remote.settings.describe() 读取。
  async function writeBack(patch) {
    try {
      await outsideTransaction(ctx, function () { return settings.update(ENTRY_ID, patch) })
    } catch (e) {
      const msg = (e && e.message) || String(e)
      if (msg.indexOf("No configurable plugin entry") === -1
        && msg.indexOf("no volatile fields") === -1
        && msg.indexOf("is not registered") === -1) {
        console.error("[opencode-go-usage] 写回快照失败", msg)
      }
    }
  }

  // 手动字段优先，其次 DSH 凭据库；answered=false 表示凭据服务尚未给出结论，不能当作“未配置”。
  async function resolveKey(manual, names) {
    if (manual) return { key: manual, status: "manual", hint: maskKey(manual), answered: true }
    let credentials = null
    try { credentials = ctx.get("credentials") } catch (e) { credentials = null }
    if (!credentials || typeof credentials.resolve !== "function") {
      return { key: "", status: "missing", hint: "", answered: false }
    }
    let threw = false
    for (const name of names) {
      try {
        const hit = await credentials.resolve(name)
        if (hit && hit.value) {
          return { key: hit.value, status: "auto", hint: maskKey(hit.value) + "（" + name + "）", answered: true }
        }
      } catch (e) {
        threw = true
      }
    }
    return { key: "", status: "missing", hint: "", answered: !threw }
  }

  // 缺 Key / 凭据服务尚未就绪时的阶梯重试；凭据服务常在插件之后注册，取到 Key 后归零。
  const MISSING_RETRY_DELAYS = [3000, 8000, 20000, 40000, 60000, 120000]
  let missingRetries = 0
  const retryDisposers = []
  function scheduleMissingRetry() {
    if (missingRetries >= MISSING_RETRY_DELAYS.length) return
    const delay = MISSING_RETRY_DELAYS[missingRetries]
    missingRetries++
    retryDisposers.push(hostTimeout(ctx, function () { refreshAll().catch(function () {}) }, delay))
    trimRetries()
  }
  function trimRetries() {
    if (retryDisposers.length > 24) retryDisposers.splice(0, retryDisposers.length - 24)
  }

  // 网络拉取失败的阶梯重试（约 71 秒）；没有失败时归零，避免持续抖动。
  const FETCH_RETRY_DELAYS = [3000, 8000, 20000, 40000]
  let fetchRetryStep = 0
  function scheduleFetchRetry() {
    if (fetchRetryStep >= FETCH_RETRY_DELAYS.length) return
    const delay = FETCH_RETRY_DELAYS[fetchRetryStep]
    fetchRetryStep++
    retryDisposers.push(hostTimeout(ctx, function () { refreshAll().catch(function () {}) }, delay))
    trimRetries()
  }

  // 上一次成功快照从配置投影读取：启动早期或单次拉取失败时保住界面数字，不以空值覆盖。
  function readLastGood() {
    const out = { usage: null, balance: null }
    try {
      const u = vget(config.usage, null)
      const ks = String(vget(config.keyStatus, "") || "")
      if (u && typeof u === "object" && u.monthly && typeof u.monthly === "object" && ks && ks !== "missing") {
        out.usage = { keyStatus: ks, keyHint: String(vget(config.keyHint, "") || ""), usage: u }
      }
    } catch (e) {  }
    try {
      const b = vget(config.balance, null)
      const ks = String(vget(config.balanceKeyStatus, "") || "")
      if (b && typeof b === "object" && b.totalBalance && ks && ks !== "missing") {
        out.balance = { keyStatus: ks, keyHint: String(vget(config.balanceKeyHint, "") || ""), balance: b }
      }
    } catch (e) {  }
    return out
  }
  const lastGoodInit = readLastGood()
  let lastGoodUsage = lastGoodInit.usage
  let lastGoodBalance = lastGoodInit.balance
  let ocgMisses = 0
  let dsMisses = 0

  // 模型表 / 汇率进程内缓存：自动刷新按 TTL 复用，手动刷新 force 强制重抓；
  // 失败回退内置快照并携带 error。
  const GO_TTL_MS = 24 * 3600 * 1000
  const FX_TTL_MS = 3600 * 1000
  let goCache = null
  let fxCache = null

  async function ensureGoModels(force) {
    if (!force && goCache && !goCache.error && Date.now() - goCache.atMs < GO_TTL_MS) return goCache
    try {
      const r = await fetchGoModelsLive(REQUEST_TIMEOUT_MS)
      goCache = { models: r.models, at: r.at, atMs: Date.now(), source: "live", error: "" }
    } catch (e) {
      goCache = {
        models: GO_DATA_SNAPSHOT.models.map(function (x) { return { id: x.id, name: x.name, go: x.go === null ? -1 : x.go } }),
        at: GO_DATA_SNAPSHOT.snapshotDate,
        atMs: Date.now(),
        source: "snapshot",
        error: describeError(e),
      }
    }
    return goCache
  }

  async function ensureFx(force) {
    if (!force && fxCache && !fxCache.error && Date.now() - fxCache.atMs < FX_TTL_MS) return fxCache
    try {
      const r = await fetchFxLive(REQUEST_TIMEOUT_MS)
      // fxAt 记本次成功抓取时刻；rateDate 另存第三方数据日期，避免误以为刷新未生效。
      fxCache = { usdCny: r.usdCny, rateDate: r.date, at: new Date().toISOString(), atMs: Date.now(), source: "live", error: "" }
    } catch (e) {
      fxCache = {
        usdCny: GO_DATA_SNAPSHOT.fx.usdCny,
        rateDate: GO_DATA_SNAPSHOT.fx.date,
        at: new Date().toISOString(),
        atMs: Date.now(),
        source: "snapshot",
        error: describeError(e),
      }
    }
    return fxCache
  }

  // 同一时刻只允许一轮刷新，并发调用复用同一个 Promise。
  let inflight = null
  async function refreshAll(force) {
    if (inflight) return inflight
    inflight = (async function () {
      const cfg = readCfg()
      const resolved = await Promise.all([
        resolveKey(cfg.apiKey, OCG_CREDENTIALS),
        resolveKey(cfg.deepseekApiKey, DS_CREDENTIALS),
      ])
      const ocg = resolved[0]
      const ds = resolved[1]

      // 凭据服务还没给出结论时，不覆盖已有快照，也不把界面判成“未配置”。
      const ocgNotReady = !ocg.key && !ocg.answered
      const dsNotReady = !ds.key && !ds.answered
      const bothNotReady = ocgNotReady && dsNotReady
      // 只有两侧都有 Key 才重置缺失阶梯；单侧成功不能清零另一侧，否则只缺一把 Key 会每约 3 秒无限刷新。
      if (ocg.key && ds.key) missingRetries = 0

      // 模型表、汇率、用量、余额并行启动；用量 / 余额失败转成已决值，避免等待其它请求时出现未处理 rejection。
      const goPromise = ensureGoModels(force)
      const fxPromise = ensureFx(force)
      const usagePromise = (!ocgNotReady && ocg.key)
        ? fetchUsage(ocg.key).then(
          function (value) { return { ok: true, value: value } },
          function (error) { return { ok: false, error: error } },
        )
        : null
      const balancePromise = (!dsNotReady && ds.key)
        ? fetchBalance(ds.key).then(
          function (value) { return { ok: true, value: value } },
          function (error) { return { ok: false, error: error } },
        )
        : null

      // 真正开始拉取前先递增 refreshTick，客户端据此点亮自动刷新流光；结果写回后再显示成功 / 失败。
      if (!bothNotReady) await writeBack({ refreshTick: cfg.refreshTick + 1 })

      const go = await goPromise
      const fx = await fxPromise
      const auxPatch = {
        pluginVersion: PLUGIN_VERSION,
        goModels: go.models,
        goModelsAt: go.at,
        goModelsSource: go.source,
        goModelsError: go.error,
        fxUsdCny: fx.usdCny,
        fxAt: fx.at,
        fxRateDate: fx.rateDate || "",
        fxSource: fx.source,
        fxError: fx.error,
      }

      // 两把 Key 都未就绪：只写模型表 / 汇率，不碰用量和余额字段，避免覆盖上次成功快照。
      if (bothNotReady) {
        await writeBack(auxPatch)
        scheduleMissingRetry()
        return
      }

      const patch = {}
      // 每轮汇总缺失与拉取失败：每种原因最多排一个重试计时器。
      let missingRetryNeeded = false
      let fetchRetryNeeded = false

      if (ocgNotReady) {
        missingRetryNeeded = true
      } else if (ocg.key) {
        ocgMisses = 0
        patch.keyStatus = ocg.status
        patch.keyHint = ocg.hint
        const usage = await usagePromise
        if (usage.ok) {
          patch.usage = usage.value
          patch.usageError = ""
          lastGoodUsage = { keyStatus: ocg.status, keyHint: ocg.hint, usage: patch.usage }
        } else {
          patch.usageError = describeError(usage.error)
          // 单次拉取失败保留上次成功用量，不把空值写进持久化配置。
          patch.usage = lastGoodUsage ? lastGoodUsage.usage : {}
          fetchRetryNeeded = true
        }
      } else {
        ocgMisses++
        // 没有成功快照时立即报未配置；有快照时先容忍几次失手，覆盖凭据 provider 的慢启动。
        if (lastGoodUsage && ocgMisses < 3) {
          patch.keyStatus = lastGoodUsage.keyStatus
          patch.keyHint = lastGoodUsage.keyHint
          patch.usage = lastGoodUsage.usage
          patch.usageError = ""
        } else {
          patch.keyStatus = "missing"
          patch.keyHint = ""
          patch.usageError = "未配置 OpenCode Go API Key（可在本插件设置页填写，或写入 DSH 凭据库的 OPENCODE_GO_API_KEY）"
          patch.usage = {}
        }
        missingRetryNeeded = true
      }

      if (dsNotReady) {
        missingRetryNeeded = true
      } else if (ds.key) {
        dsMisses = 0
        patch.balanceKeyStatus = ds.status
        patch.balanceKeyHint = ds.hint
        const balance = await balancePromise
        if (balance.ok) {
          patch.balance = balance.value
          patch.balanceError = ""
          lastGoodBalance = { keyStatus: ds.status, keyHint: ds.hint, balance: patch.balance }
        } else {
          patch.balanceError = describeError(balance.error)
          patch.balance = lastGoodBalance ? lastGoodBalance.balance : {}
          fetchRetryNeeded = true
        }
      } else {
        dsMisses++
        if (lastGoodBalance && dsMisses < 3) {
          patch.balanceKeyStatus = lastGoodBalance.keyStatus
          patch.balanceKeyHint = lastGoodBalance.keyHint
          patch.balance = lastGoodBalance.balance
          patch.balanceError = ""
        } else {
          patch.balanceKeyStatus = "missing"
          patch.balanceKeyHint = ""
          patch.balanceError = "未配置 DeepSeek API Key（可在本插件设置页填写，或写入 DSH 凭据库的 DEEPSEEK_API_KEY）"
          patch.balance = {}
        }
        missingRetryNeeded = true
      }

      // 两条阶梯只看本轮对应问题是否仍存在；失败侧不再被另一侧成功清零。
      if (missingRetryNeeded) scheduleMissingRetry()
      if (fetchRetryNeeded) scheduleFetchRetry()
      else fetchRetryStep = 0

      // 模型表与汇率的结论始终存在（实时或快照）；本轮一定有内容可写，最后推进本轮时间。
      Object.assign(patch, auxPatch)
      patch.lastUpdated = new Date().toISOString()
      await writeBack(patch)
    })().finally(function () { inflight = null })
    return inflight
  }

  let autoDisposer = null
  // 自动刷新最短 30 秒，refreshMinutes 限制在 0.5~1440 分钟。
  function applyAutoRefresh() {
    if (autoDisposer) {
      autoDisposer()
      autoDisposer = null
    }
    const mins = readCfg().refreshMinutes
    const m = Number.isFinite(mins) ? Math.min(1440, Math.max(0.5, mins)) : 5
    autoDisposer = hostInterval(ctx, function () { refreshAll().catch(function () {}) }, Math.max(30000, Math.round(m * 60000)))
  }

  // 配置变更也包含宿主写回的派生快照：只按字段差异响应；Key 变更或手动刷新时重置两条重试阶梯。
  let lastCfg = readCfg()
  ctx.on("loader/volatile-update", function () {
    const next = readCfg()
    const prev = lastCfg
    lastCfg = next
    if (next.refreshMinutes !== prev.refreshMinutes) applyAutoRefresh()
    if (next.apiKey !== prev.apiKey || next.deepseekApiKey !== prev.deepseekApiKey) {
      missingRetries = 0
      fetchRetryStep = 0
      refreshAll().catch(function () {})
    }
    if (next.refreshRequest !== prev.refreshRequest) {
      missingRetries = 0
      fetchRetryStep = 0
      refreshAll(true)
    }
  })

  ctx.effect(function () {
    refreshAll()
    applyAutoRefresh()
    return function () {
      if (autoDisposer) {
        autoDisposer()
        autoDisposer = null
      }
      for (let i = 0; i < retryDisposers.length; i++) retryDisposers[i]()
      retryDisposers.length = 0
    }
  })
}

// 启动期兜底：apply 抛错只记日志，不让插件条目或整棵插件树加载失败。
export function apply(ctx, config) {
  const cfg = config && typeof config === "object" ? config : {};
  try {
    applyImpl(ctx, cfg);
  } catch (e) {
    const msg = "[opencode-go-usage] 启动失败（已跳过激活，不影响宿主）：" + ((e && e.stack) || e);
    const logger = typeof ctx.logger === "function" ? ctx.logger("opencode-go-usage") : null;
    if (logger && typeof logger.error === "function") logger.error(msg);
    else console.error(msg);
  }
}
