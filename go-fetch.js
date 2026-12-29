/**
 * 抓取 OpenCode Go 模型配额表与 USD/CNY 汇率（宿主侧 ESM）。
 * 失败一律抛错，由调用方回退到 go-data.js 的内置快照并在界面明确报错。
 */
import { GO_DATA_SNAPSHOT } from "./go-data.js"

export const GO_MODELS_URL = "https://opencode.ai/inference/go/v1/models"
export const FX_SOURCES = [
  { name: "open.er-api.com", url: "https://open.er-api.com/v6/latest/USD" },
  { name: "frankfurter.app", url: "https://api.frankfurter.app/latest?from=USD&to=CNY" },
]
export { GO_DATA_SNAPSHOT }

// UA 只定义一次，供两个抓取函数复用。
export const USER_AGENT = "dsh-opencode-go-usage/3.7.3 (+DeepSeek Harness plugin; +https://github.com/verneuil/dsh-opencode-go-usage)"
const UA = USER_AGENT

/**
 * 抓取官方模型表：data[].go.monthly_usage.go 是 Go 档月度配额（美元）。
 * @returns {Promise<{models: Array<{id:string,name:string,go:number|null}>, at: string, source: string}>}
 */
export async function fetchGoModelsLive(timeoutMs) {
  const res = await fetch(GO_MODELS_URL, {
    headers: { "user-agent": UA, accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs || 20000),
  })
  if (!res.ok) throw new Error("官方模型接口返回 HTTP " + res.status)
  const json = await res.json()
  const list = json && Array.isArray(json.data) ? json.data : []
  if (list.length < 5) throw new Error("接口返回异常：只有 " + list.length + " 个模型")

  const models = []
  for (const m of list) {
    if (!m || typeof m.id !== "string" || !m.id) continue
    const goRaw = m.go && m.go.monthly_usage ? m.go.monthly_usage.go : null
    const go = typeof goRaw === "number" && isFinite(goRaw) ? goRaw : null
    const name = typeof m.name === "string" && m.name.trim() ? m.name.trim() : m.id
    models.push({ id: m.id, name, go })
  }
  models.sort((a, b) => a.name.localeCompare(b.name))
  if (models.length < 5) throw new Error("解析结果异常：只得到 " + models.length + " 个模型")
  return { models, at: new Date().toISOString(), source: "live" }
}

/**
 * 两个汇率源并发请求，取第一个成功且数值合法的结果；成功后取消另一个源。
 * @returns {Promise<{usdCny:number, date:string, source:string}>}
 */
export async function fetchFxLive(timeoutMs) {
  const limit = timeoutMs || 20000
  const errors = new Array(FX_SOURCES.length).fill("")
  const controllers = []
  const tasks = FX_SOURCES.map(function (src, index) {
    const controller = new AbortController()
    controllers.push(controller)
    const timer = setTimeout(function () {
      try { controller.abort(new Error("请求超时")) } catch (e) {  }
    }, limit)
    return fetch(src.url, {
        headers: { "user-agent": UA, accept: "application/json" },
        signal: controller.signal,
      })
      .then(async function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status)
        const j = await res.json()
        const rate = j && j.rates && Number(j.rates.CNY)
        if (!(rate > 0)) throw new Error("响应缺少 CNY 汇率")
        const date = (j.time_last_update_utc || j.date || "").toString()
        return { usdCny: rate, date, source: src.name }
      })
      .catch(function (e) {
        errors[index] = src.name + "：" + ((e && e.message) || String(e))
        throw e
      })
      .finally(function () { clearTimeout(timer) })
  })
  try {
    const winner = await Promise.any(tasks)
    for (const controller of controllers) {
      try { controller.abort() } catch (e) {  }
    }
    return winner
  } catch (e) {
    throw new Error(errors.filter(Boolean).join("；") || ((e && e.message) || String(e)))
  }
}
