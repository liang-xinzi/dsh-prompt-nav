/**
 * dsh-chat-prompt-nav — host 侧：会话提示词元数据 API。
 *
 * GET /dshcpn/api/stats
 * 返回当前最近活跃会话的用户提示词统计（发送时间/轮次/耗时/首字/速度/tokens/模型），
 * 面板按出现顺序与 DOM 条目一一对应消费。
 *
 * 数据源：session 服务（可选，ctx.get('session')）的活动会话事件流。
 * 防御式实现：任何会话数据畸形都跳过，不让 API 500。
 */

export const name = 'dsh-chat-prompt-nav'

export const inject = ['webServer', 'sessions']

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: '/dshcpn/api',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url, 'http://localhost')
        if (!url.pathname.endsWith('/stats')) {
          res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' })
          res.end('{"error":"not found"}')
          return
        }
        const q = url.searchParams.get('q') || ''
        const sid = url.searchParams.get('sid') || ''
        // 调试模式：?debug=1 返回最近若干条 user/message 的原始 source 结构与文本前缀，
        // 用于核对"哪些消息是注入类（不应承接 turn 归属）"
        if (url.searchParams.get('debug')) {
          const dbg = debugUserMessages(ctx, sid, Number(url.searchParams.get('n') || 25))
          res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
          res.end(JSON.stringify(dbg))
          return
        }
        const payload = computeStats(ctx, q, sid)
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify(payload))
      } catch (err) {
        try {
          res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
          res.end(JSON.stringify({ items: [], error: String(err && err.message || err) }))
        } catch (e2) { /* socket 已断 */ }
      }
    },
  }), 'dsh-chat-prompt-nav: stats api')
}

function computeStats(ctx, q, sid) {
  const out = { items: [], sessionId: null, error: null }
  try {
    const sessionService = ctx.sessions
    if (!sessionService || typeof sessionService.list !== 'function') {
      out.error = 'sessions service unavailable'
      return out
    }
    const sessions = sessionService.list()
    if (!Array.isArray(sessions) || sessions.length === 0) {
      out.error = 'no live sessions'
      return out
    }

    // 1) 按 sid 精确锁定（客户端从 sessions 服务拿到当前会话 id，最可靠）
    let matched = null
    if (sid) {
      for (const s of sessions) {
        if (String(s.id) === String(sid)) { matched = s; break }
      }
    }

    // 2) 无 sid 或 sid 失效 → 多段文本尾部指纹（当前会话最后几条用户消息，| 分隔）
    if (!matched) {
      const segs = (q || '').split('|').map(s => s.trim()).filter(Boolean).slice(0, 3)
      if (segs.length) {
        for (const s of sessions) {
          try {
            const userTexts = []
            for (const ev of eventsOf(s)) {
              if (ev && ev.type === 'user/message' && ev.data && ev.data.content) {
                userTexts.push(blocksText(ev.data.content))
              }
            }
            if (userTexts.length === 0) continue
            let ok = true
            for (let i = 0; i < segs.length; i++) {
              const cand = userTexts[userTexts.length - 1 - i]
              const want = segs[i]
              if (cand === undefined || cand !== want) { ok = false; break }
            }
            if (ok) { matched = s; break }
          } catch (e) { /* skip */ }
        }
      }
    }

    // 3) 兜底：最新事件时间最大者（排除无事件的空会话）
    let best = matched, bestTime = -1
    if (!best) {
      for (const s of sessions) {
        try {
          const events = eventsOf(s)
          let last = 0
          for (const ev of events) {
            if (ev && typeof ev.time === 'number' && ev.time > last) last = ev.time
          }
          if (last > bestTime) { bestTime = last; best = s }
        } catch (e) { /* skip */ }
      }
    }
    if (!best) { out.error = 'no session with events'; return out }
    out.sessionId = best.id
    out.items = computeItems(best)
    // 全会话统计汇总（事件流全量，不依赖 DOM 是否加载了历史）
    let inSum = 0, outSum = 0, withUsage = 0
    let cacheRead = 0, cacheWrite = 0, reasoning = 0
    let completed = 0, errored = 0
    let ttftSum = 0, ttftN = 0, durSum = 0, durN = 0, genTokSum = 0, genDurMs = 0
    for (const it of out.items) {
      if (typeof it.inTok === 'number') inSum += it.inTok
      if (typeof it.outTok === 'number') outSum += it.outTok
      if (typeof it.cacheRead === 'number') cacheRead += it.cacheRead
      if (typeof it.cacheWrite === 'number') cacheWrite += it.cacheWrite
      if (typeof it.reasoning === 'number') reasoning += it.reasoning
      if (typeof it.inTok === 'number' || typeof it.outTok === 'number') withUsage++
      if (it.status === 'completed') completed++
      else if (it.status) errored++
      if (typeof it.ttftMs === 'number' && it.ttftMs >= 0 && it.ttftMs < 60000) { ttftSum += it.ttftMs; ttftN++ }
      if (typeof it.startMs === 'number' && typeof it.endMs === 'number' && it.endMs >= it.startMs) {
        const dur = it.endMs - it.startMs
        if (dur > 0 && dur < 120000) {
          durSum += dur; durN++
          if (typeof it.outTok === 'number') {
            genTokSum += it.outTok
            // 纯生成时长 = 用时 − 首 token 等待（对应 App 的 tok/s 口径）
            const genTime = dur - (typeof it.ttftMs === 'number' && it.ttftMs >= 0 ? it.ttftMs : 0)
            genDurMs += (genTime > 0 ? genTime : dur)
          }
        }
      }
    }
    out.totals = {
      turns: out.items.length, withUsage, completed, errored,
      inTok: inSum, outTok: outSum, cacheRead, cacheWrite, reasoning,
      avgTtftMs: ttftN ? Math.round(ttftSum / ttftN) : null,
      avgDurMs: durN ? Math.round(durSum / durN) : null,
      avgTps: genDurMs > 0 ? Math.round(genTokSum / (genDurMs / 1000)) : null
    }
  } catch (err) {
    out.error = String(err && err.message || err)
  }
  return out
}

function computeItems(session) {
  const events = eventsOf(session)
  const items = []
  let turn = null
  let cur = null
  const pushCur = () => { if (cur) { items.push(cur.item); cur = null } }

  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue
    const t = ev.type
    const time = typeof ev.time === 'number' ? ev.time : null

    if (t === 'user/message') {
      const data = ev.data || {}
      const text = blocksText(data.content)
      // 只认"真实用户提示词"，用白名单而非黑名单：
      //   真实：source.kind === 'user'（0.1.5 带 rpcId/clientTimeZone），或旧版无 source
      //   注入：source.kind 为 'plugin'（system-prompt 快照）、'agent-instructions'（AGENTS.md 变更）、
      //         'model-selection'（模型切换通知）等——它们都会以 user/message 形式入日志，
      //         且 dsh 0.1.5 会把它们排在真实提示词之后，导致 turn/start 落到注入消息上。
      //         因此必须只让真实提示词承接 turn，否则真实提示词拿不到 turn/用量/模型。
      const srcKind = data.source && typeof data.source.kind === 'string' ? data.source.kind : null
      const isRealUser = srcKind === null || srcKind === 'user' || srcKind === 'steering'
      if (!isRealUser) continue
      pushCur()
      cur = {
        item: {
          seq: typeof ev.seq === 'number' ? ev.seq : null,
          time,
          turn: null,
          kind: 'user',
          text,
          nkey: normKey(text),
          model: null, inTok: null, outTok: null,
          cacheRead: null, cacheWrite: null, reasoning: null, consumed: null,
          startMs: time, endMs: null, ttftMs: null, tps: null,
          status: null
        },
        turnStart: time,
        firstChunk: null,
        usage: null,
        model: null
      }
      turn = null
    } else if (t === 'turn/start' && cur) {
      turn = typeof ev.data?.turn === 'number' ? ev.data.turn : null
      cur.item.turn = turn
      cur.turnStart = time
      cur.item.startMs = time
    } else if (t === 'assistant/chunk' && cur && cur.firstChunk === null) {
      cur.firstChunk = time
      cur.item.ttftMs = (time !== null && cur.turnStart !== null) ? time - cur.turnStart : null
    } else if (t === 'assistant/message' && cur) {
      const src = ev.data?.message?.source
      if (src && typeof src.model === 'string') cur.model = src.model
      const u = ev.data?.usage
      if (u) {
        // 累加式：一轮内多次模型请求（重试/多段）的用量全部计入，接近官方"所有请求合计"口径
        if (!cur.usage) cur.usage = { inTok: 0, outTok: 0, cacheRead: 0, cacheWrite: 0, reasoning: 0 }
        if (typeof u.inputTokens === 'number') cur.usage.inTok += u.inputTokens
        if (typeof u.outputTokens === 'number') cur.usage.outTok += u.outputTokens
        if (typeof u.cacheReadTokens === 'number') cur.usage.cacheRead += u.cacheReadTokens
        if (typeof u.cacheWriteTokens === 'number') cur.usage.cacheWrite += u.cacheWriteTokens
        if (typeof u.reasoningTokens === 'number') cur.usage.reasoning += u.reasoningTokens
      }
    } else if (t === 'request/header' && cur) {
      // 模型名的兜底来源（0.1.5 的 request/header 形如 data.header.config.model）
      const cfg = ev.data?.header?.config
      if (cfg && typeof cfg.model === 'string') cur.model = cur.model || cfg.model
    } else if (t === 'turn/end' && cur) {
      if (typeof ev.data?.turn === 'number' && cur.item.turn === null) cur.item.turn = ev.data.turn
      if (time !== null && cur.turnStart !== null) cur.item.endMs = time
      const reason = ev.data?.reason
      cur.item.status = (reason && typeof reason === 'object') ? (typeof reason.kind === 'string' ? reason.kind : null)
        : (typeof reason === 'string' ? reason : null)
      if (cur.usage) {
        cur.item.inTok = cur.usage.inTok
        cur.item.outTok = cur.usage.outTok
        cur.item.cacheRead = cur.usage.cacheRead
        cur.item.cacheWrite = cur.usage.cacheWrite
        cur.item.reasoning = cur.usage.reasoning
        // 官方口径的"本轮用量"：各次模型请求的 输入+输出+缓存读+缓存写 合计
        cur.item.consumed = (cur.usage.inTok || 0) + (cur.usage.outTok || 0)
          + (cur.usage.cacheRead || 0) + (cur.usage.cacheWrite || 0)
        if (cur.item.endMs !== null && cur.item.startMs !== null && cur.item.outTok) {
          const secs = (cur.item.endMs - cur.item.startMs) / 1000
          if (secs > 0) cur.item.tps = cur.item.outTok / secs
        }
      }
      cur.item.model = cur.model
      pushCur()
    }
  }
  pushCur() // 进行中的 turn
  return items
}

/**
 * 读取会话的事件日志，跨 dsh 版本兼容：
 *  - dsh >= 0.1.5：Session 公开字段 `log`（数组），`get events()` 已被移除
 *  - dsh 0.1.1 及更早：`events` getter / 方法
 * 取不到时返回空数组，调用方按“无事件”降级，不抛错。
 */
function eventsOf(session) {
  if (!session) return []
  try {
    if (Array.isArray(session.log)) return session.log
  } catch (e) { /* getter 抛错时继续尝试其它分支 */ }
  try {
    if (Array.isArray(session.events)) return session.events
  } catch (e) { /* 同上 */ }
  try {
    if (typeof session.events === 'function') {
      const v = session.events()
      if (Array.isArray(v)) return v
    }
  } catch (e) { /* 同上 */ }
  return []
}

function blocksText(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  const out = []
  for (const b of content) {
    if (b && b.type === 'text' && typeof b.text === 'string') out.push(b.text)
    else if (b && b.type === 'image') out.push('[图片]')
  }
  return out.join(' ').replace(/\s+/g, ' ').trim()
}

// 归一化匹配键：去图片标记/空白/大小写——客户端与 host 两边一致，用于跨端文本对齐
function normKey(s) {
  return (s || '').replace(/\[图片\]/g, '').replace(/\s+/g, '').toLowerCase()
}

/**
 * 调试：列出最近 n 条 user/message 事件的 source 结构与文本前缀。
 * 用途：核对注入类消息（system-reminder / runtime context 等）的真实 source 形态，
 * 以便正确区分"真实用户提示词"与"注入消息"，避免 turn 归属挂错对象。
 */
function debugUserMessages(ctx, sid, n) {
  const out = { sessionId: null, total: 0, kinds: {}, items: [] }
  try {
    const svc = ctx.sessions
    if (!svc || typeof svc.list !== 'function') { out.error = 'sessions service unavailable'; return out }
    const sessions = svc.list()
    let best = null
    if (sid) { for (const s of sessions) if (String(s.id) === String(sid)) { best = s; break } }
    if (!best) {
      let bestTime = -1
      for (const s of sessions) {
        let last = 0
        for (const ev of eventsOf(s)) if (ev && typeof ev.time === 'number' && ev.time > last) last = ev.time
        if (last > bestTime) { bestTime = last; best = s }
      }
    }
    if (!best) { out.error = 'no session'; return out }
    out.sessionId = best.id
    const ums = []
    for (const ev of eventsOf(best)) {
      if (ev && ev.type === 'user/message') ums.push(ev)
    }
    out.total = ums.length
    for (const ev of ums) {
      const src = ev.data?.source
      const key = src === undefined ? '(none)' : JSON.stringify(src)
      out.kinds[key] = (out.kinds[key] || 0) + 1
    }
    for (const ev of ums.slice(-n)) {
      const txt = blocksText(ev.data?.content)
      out.items.push({
        seq: ev.seq,
        source: ev.data?.source === undefined ? null : ev.data.source,
        head: txt.slice(0, 48),
        len: txt.length
      })
    }
  } catch (err) {
    out.error = String(err && err.message || err)
  }
  return out
}
