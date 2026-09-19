window.__ModuleLoader__.load({ id: "dsh-chat-prompt-nav", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;

/* dsh-chat-prompt-nav — 提示词导航（纯 DOM）
   列表面板：当前会话全部用户输入，点击定位；元数据行用 history-tree 格式
   （时间 · 用时 · 首 token · tok/s），数据来自 turn-tail 文本解析 + host 补充。 */

var PLUGIN_ID = 'dsh-chat-prompt-nav';
var FALLBACK_MS = 2500;

var CSS = [
  '.dshcpn-root{position:fixed;right:14px;top:58px;bottom:auto;width:288px;min-width:160px;max-width:460px;',
  'display:flex;flex-direction:column;z-index:5000;overflow:hidden;',
  'background:var(--dsw-alias-bg-base,#ffffff);color:var(--dsw-alias-label-primary,#1f2328);',
  'border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));border-radius:14px;',
  'box-shadow:0 12px 40px rgba(0,0,0,.18);font-size:13px;opacity:.97;user-select:none}',
  '.dshcpn-root.dshcpn-hidden{display:none}',
  '.dshcpn-head{display:flex;align-items:center;gap:8px;padding:10px 12px;flex:none;font-weight:600;',
  'border-bottom:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));cursor:move}',
  '.dshcpn-count{font-weight:400;font-size:12px;color:var(--dsw-alias-label-tertiary,#8a8f98)}',
  '.dshcpn-head .dshcpn-spacer{flex:1}',
  '.dshcpn-btn{border:none;background:transparent;color:inherit;cursor:pointer;padding:4px 6px;',
  'border-radius:6px;font-size:13px;line-height:1}',
  '.dshcpn-btn:hover{background:rgba(127,127,127,.15)}',
  '.dshcpn-btn-export{border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.15));background:var(--dsw-alias-bg-base,#fff);',
  'color:var(--dsw-alias-label-primary,#1f2328);cursor:pointer;padding:3px 10px;margin-right:6px;',
  'border-radius:999px;font-size:12px;font-weight:600;line-height:1.5;white-space:nowrap}',
  '.dshcpn-btn-export:hover{border-color:var(--dsh-alias-state-business-primary,#4c7dff);',
  'color:var(--dsw-alias-state-business-primary,#4c7dff)}',
  '.dshcpn-btn-round{border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.15));background:var(--dsw-alias-bg-base,#fff);',
  'color:var(--dsw-alias-label-primary,#1f2328);cursor:pointer;width:24px;height:24px;padding:0;',
  'border-radius:50%;font-size:12px;line-height:1;display:flex;align-items:center;justify-content:center;flex:none}',
  '.dshcpn-btn-round:hover{border-color:var(--dsw-alias-state-business-primary,#4c7dff);',
  'color:var(--dsw-alias-state-business-primary,#4c7dff)}',
  '.dshcpn-btn-pill{border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.15));background:var(--dsw-alias-bg-base,#fff);',
  'color:var(--dsw-alias-label-primary,#1f2328);cursor:pointer;padding:3px 12px;border-radius:999px;',
  'font-size:11.5px;font-weight:600;line-height:1.5;white-space:nowrap}',
  '.dshcpn-btn-pill:hover{border-color:var(--dsw-alias-state-business-primary,#4c7dff);',
  'color:var(--dsw-alias-state-business-primary,#4c7dff)}',
  /* ⋯ 设置菜单（靠右、宽度适中） */
  '.dshcpn-menu{display:none;position:absolute;top:44px;right:10px;z-index:6000;width:150px;max-width:calc(100% - 20px);box-sizing:border-box;',
  'background:var(--dsw-alias-bg-base,#fff);border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));',
  'border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.15);padding:4px}',
  '.dshcpn-menu.dshcpn-open{display:block}',
  '.dshcpn-menu-item{padding:7px 10px;border-radius:7px;font-size:12.5px;color:var(--dsw-alias-label-primary,#1f2328);cursor:pointer;',
  'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.dshcpn-menu-item:hover{background:rgba(127,127,127,.12)}',
  /* 会话统计详情块 */
  '.dshcpn-stats{display:none;border-top:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));',
  'margin-top:4px;padding:6px 8px;font-size:11.5px;line-height:1.4}',
  '.dshcpn-stats.dshcpn-open{display:block}',
  '.dshcpn-stats-row{display:flex;justify-content:space-between;gap:8px;padding:2px 0;',
  'color:var(--dsw-alias-label-secondary,#61666b)}',
  '.dshcpn-stats-row b{color:var(--dsw-alias-label-primary,#1f2328);font-variant-numeric:tabular-nums;text-align:right}',
  /* 窄面板：隐藏条数、收紧头部间距，保证右侧按钮不被挤出 */
  '.dshcpn-root.dshcpn-narrow .dshcpn-count{display:none}',
  '.dshcpn-root.dshcpn-narrow .dshcpn-head{gap:5px;padding:10px 10px}',
  '.dshcpn-filter{margin:8px 10px 2px;padding:6px 10px;flex:none;font-size:12px;outline:none;',
  'border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));border-radius:8px;',
  'background:transparent;color:inherit}',
  '.dshcpn-filter::placeholder{color:var(--dsw-alias-label-tertiary,#8a8f98)}',
  '.dshcpn-list{position:relative;flex:1;min-height:0;overflow-y:auto;padding:6px 6px 10px;scrollbar-gutter:stable;user-select:text}',
  '.dshcpn-item{display:flex;gap:8px;align-items:flex-start;padding:7px 8px;border-radius:8px;cursor:pointer;line-height:1.45}',
  /* 淡七彩色循环背景（顺序：蓝·青·紫·黄·粉·绿·橙，相邻色相错开） */
  '.dshcpn-item:nth-child(7n+1){background:hsla(215,90%,55%,.1)}',
  '.dshcpn-item:nth-child(7n+2){background:hsla(190,90%,50%,.1)}',
  '.dshcpn-item:nth-child(7n+3){background:hsla(275,85%,60%,.1)}',
  '.dshcpn-item:nth-child(7n+4){background:hsla(50,95%,55%,.12)}',
  '.dshcpn-item:nth-child(7n+5){background:hsla(330,90%,62%,.1)}',
  '.dshcpn-item:nth-child(7n+6){background:hsla(140,80%,50%,.1)}',
  '.dshcpn-item:nth-child(7n+7){background:hsla(25,95%,55%,.1)}',
  'body[data-ds-dark-theme] .dshcpn-item:nth-child(7n+1){background:hsla(215,90%,62%,.22)}',
  'body[data-ds-dark-theme] .dshcpn-item:nth-child(7n+2){background:hsla(190,85%,55%,.22)}',
  'body[data-ds-dark-theme] .dshcpn-item:nth-child(7n+3){background:hsla(275,80%,65%,.22)}',
  'body[data-ds-dark-theme] .dshcpn-item:nth-child(7n+4){background:hsla(50,90%,58%,.22)}',
  'body[data-ds-dark-theme] .dshcpn-item:nth-child(7n+5){background:hsla(330,80%,68%,.22)}',
  'body[data-ds-dark-theme] .dshcpn-item:nth-child(7n+6){background:hsla(140,70%,58%,.22)}',
  'body[data-ds-dark-theme] .dshcpn-item:nth-child(7n+7){background:hsla(25,85%,60%,.22)}',
  '.dshcpn-item:hover{box-shadow:inset 0 0 0 1px rgba(127,127,127,.35)}',
  '.dshcpn-item.dshcpn-active{box-shadow:inset 3px 0 0 var(--dsw-alias-state-business-primary,#4c7dff)}',
  '.dshcpn-idx{flex:none;min-width:20px;text-align:right;padding-top:1px;font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary,#8a8f98)}',
  '.dshcpn-main{flex:1;min-width:0}',
  '.dshcpn-txt{word-break:break-word;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
  '.dshcpn-item.dshcpn-active .dshcpn-txt{color:var(--dsw-alias-state-business-primary,#4c7dff)}',
  '.dshcpn-meta{display:flex;flex-wrap:wrap;gap:3px 8px;margin-top:3px;font-size:11px;color:var(--dsw-alias-label-tertiary,#8a8f98);font-variant-numeric:tabular-nums}',
  '.dshcpn-copy{flex:none;align-self:center;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));',
  'background:transparent;color:var(--dsw-alias-label-secondary,#5c6370);cursor:pointer;',
  'border-radius:999px;padding:3px 10px;font-size:11px;line-height:1.4;opacity:0;transition:opacity .12s}',
  '.dshcpn-item:hover .dshcpn-copy,.dshcpn-copy:focus{opacity:1}',
  '.dshcpn-copy:hover{background:rgba(127,127,127,.15);color:inherit}',
  '.dshcpn-ops{flex:none;align-self:center;display:flex;flex-direction:column;gap:4px;align-items:stretch}',
  '.dshcpn-foot{flex:none;display:flex;gap:6px;justify-content:space-between;padding:6px 10px;',
  'border-top:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08))}',
  '.dshcpn-empty{padding:18px 14px;font-size:12px;line-height:1.7;color:var(--dsw-alias-label-tertiary,#8a8f98)}',
  '.dshcpn-fab{position:fixed;right:14px;top:14px;width:44px;height:44px;z-index:5000;display:flex;',
  'align-items:center;justify-content:center;cursor:pointer;font-size:18px;',
  'border:none;border-radius:50%;background:var(--dsw-alias-state-business-primary,#4c7dff);color:#ffffff;',
  'box-shadow:0 6px 20px rgba(76,125,255,.45);user-select:none;touch-action:none}',
  '.dshcpn-fab:hover{filter:brightness(1.12)}',
  '.dshcpn-fab.dshcpn-hidden{display:none}',
  '.dshcpn-flash{box-shadow:0 0 0 2px var(--dsw-alias-state-business-primary,#4c7dff)!important;border-radius:12px}',
  '.dshcpn-resize-v{flex:none;height:10px;width:120px;align-self:center;margin-bottom:2px;cursor:ns-resize;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px;padding:2px 0 3px}',
  '.dshcpn-resize-v i{display:block;width:36px;height:3px;border-radius:2px;background:var(--dsw-alias-border-l3,rgba(0,0,0,.18))}',
  '.dshcpn-resize-v:hover i{background:var(--dsw-alias-state-business-primary,#4c7dff)}',
  /* 宽度手柄：右缘灰色竖杠（与高度手柄同款样式） */
  '.dshcpn-resize-h{position:absolute;right:0;top:0;bottom:0;width:6px;cursor:ew-resize;z-index:20;',
  'display:flex;align-items:center;justify-content:center}',
  '.dshcpn-resize-h i{display:block;width:3px;height:36px;border-radius:2px;background:var(--dsw-alias-border-l3,rgba(0,0,0,.18))}',
  '.dshcpn-resize-h:hover i,.dshcpn-resize-h.dshcpn-hdrag i{background:var(--dsw-alias-state-business-primary,#4c7dff)}',
  /* 窄面板：隐藏元数据行 */
  '.dshcpn-root.dshcpn-narrow .dshcpn-meta{display:none}',
  /* 头部防挤压：按钮不缩、标题截断 */
  '.dshcpn-btn-round,.dshcpn-btn-export,.dshcpn-btn-pill{flex-shrink:0}',
  '.dshcpn-head > span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
  '.dshcpn-count{flex-shrink:0;white-space:nowrap}',
  '[data-chat-flow] [data-chat-flow-kind]{scroll-margin-top:72px;scroll-margin-bottom:140px}'
].join('');

/* ---------- 元数据桥 ---------- */
var bridge = { items: [], rev: 0, totals: null };
var bridgeRev = -1;

// dsh 0.1.5 起已无 slots / client-runtime 服务与包：不声明硬注入，
// 需要的会话服务一律用 ctx.get('sessions') 可选读取（拿到就用，拿不到降级）。
exports.inject = [];

exports.apply = function apply(ctx) {
  var disposed = false, booted = false, tries = 0;
  var wrapper = null, root = null, fab = null, listEl = null, filterEl = null, countEl = null;
  var items = [], rowByKey = new Map(), lastSig = '', lastColumn = null, activeKey = null, rafPending = false;
  var lastFetchAt = 0; // 最近一次拉元数据的时间（节流用，见 rebuild 尾部）
  var mo = null, scanTimer = 0, flashTimer = 0;
  var collapsed = false;
  var sessionsSvc = null;
  try { sessionsSvc = ctx.get ? ctx.get('sessions') : null; } catch (eS) { sessionsSvc = null; }
  try { collapsed = localStorage.getItem(PLUGIN_ID + ':collapsed') === '1'; } catch (e) {}

  // 幂等启动：清扫热重载残留的旧实例 DOM（面板/悬浮球/样式），防止叠加
  try {
    document.querySelectorAll('[data-plugin="' + PLUGIN_ID + '"]').forEach(function (n) { n.remove(); });
    document.querySelectorAll('style[data-plugin="' + PLUGIN_ID + '"]').forEach(function (n) { n.remove(); });
  } catch (eClean) { /* noop */ }

  // 统一管理 document/window 级监听器，dispose 时一次性解除
  var listenersAC = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  function on(target, type, fn, opts) {
    var o = opts || {};
    if (listenersAC) o.signal = listenersAC.signal;
    target.addEventListener(type, fn, o);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function findColumn() {
    var cols = document.querySelectorAll('[data-chat-flow]');
    var best = null, bestCount = -1;
    for (var i = 0; i < cols.length; i++) {
      var n = cols[i].querySelectorAll('[data-chat-flow-key]').length;
      if (n >= bestCount) { best = cols[i]; bestCount = n; }
    }
    return best;
  }

  function findScroller() {
    var n = lastColumn;
    while (n && n !== document.documentElement) {
      var s = getComputedStyle(n);
      if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && n.scrollHeight > n.clientHeight + 4) return n;
      n = n.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  }

  function scrollChatBottom() {
    var sc = findScroller();
    try { sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); } catch (e) { sc.scrollTop = sc.scrollHeight; }
  }

  /* ===== 加载更早消息（照抄 history-tree 的探测方式） ===== */
  // App 把长对话的历史分页渲染：加载更早 = 点 App 的"加载更早"按钮。
  // 该按钮只在 hasMore 时渲染（EvIC1a_older > button，disabled=loadingOlder），
  // 类名带哈希，故用 [class*="older"] 匹配。
  //
  // 注意：不要用 ctx.get('conversation').loadOlder() 代替——该服务是"按会话作用域寻址"的，
  // 在 root 上下文调用会抛错；若把它放在前面并直接 return true，会导致按钮永远点不到
  //（表现为"已加载 N 批"但列表无变化）。故这里只走按钮路径。
  function loadOlderOnce() {
    var olderBtn = document.querySelector('[class*="older"] button');
    if (!olderBtn) return false;
    if (olderBtn.disabled) return false; // 正在加载中，等下一轮
    olderBtn.click();
    return true;
  }

  // 循环点击直到没有更多（把整个会话历史全部加载进 DOM）
  var loadingAll = false;
  function loadAllMessages(onProgress, onDone) {
    if (loadingAll) return;
    loadingAll = true;
    var rounds = 0;
    var lastCount = -1;
    var stuck = 0; // 连续多少轮没有增长（防止按钮存在但点击无效时空转）
    var step = function () {
      if (!loadingAll) return; // 外部中止
      var curCount = items.length;
      if (lastCount >= 0 && curCount <= lastCount) {
        stuck++;
        if (stuck >= 3) { loadingAll = false; if (onDone) onDone(rounds); return; }
      } else {
        stuck = 0;
      }
      lastCount = curCount;
      var hit = loadOlderOnce();
      if (!hit) { loadingAll = false; if (onDone) onDone(rounds); return; }
      rounds++;
      if (onProgress) onProgress(rounds);
      setTimeout(step, 700); // 等 App 渲染完一批再点下一批
    };
    step();
  }
  function stopLoadAll() { loadingAll = false; }

  function extractText(itemEl) {
    var bubble = itemEl.querySelector('[class*="bubble"]');
    return ((bubble || itemEl).textContent || '').replace(/\s+/g, ' ').trim();
  }

  // 从 turn-tail 节点文本解析元数据（history-tree 同款逻辑）
  function extractTailMeta(tailEl, t) {
    if (!tailEl || !t) return;
    var txt = tailEl.innerText || '';
    if (!t.timeStr) {
      var timeEl = tailEl.querySelector('time, [class*="time"], [class*="clock"]');
      if (timeEl && timeEl.textContent) t.timeStr = timeEl.textContent.trim();
    }
    if (!t.timeStr) {
      var tm = txt.match(/(\d{1,2}月\d{1,2}日\s*\d{1,2}:\d{2})|(\d{1,2}:\d{2})/);
      if (tm) t.timeStr = tm[0].replace(/\s+/g, ' ');
    }
    if (!t.durStr) {
      var dm = txt.match(/用时\s*([0-9\u4e00-\u9fa5\.\s]+)/) || txt.match(/(\d+分钟\s*\d+秒|\d+秒|\d+ms|\d+\.\d+s)/);
      if (dm) t.durStr = dm[1].trim();
    }
    if (!t.ttftStr) {
      var ftm = txt.match(/首\s*(?:token|字|token)?\s*([0-9.]+s)/i) || txt.match(/首\s*token\s*([0-9.]+s)/i);
      if (!ftm) ftm = txt.match(/首字\s*([0-9.]+s)/);
      if (ftm) t.ttftStr = ftm[1];
    }
    if (!t.tpsStr) {
      var tpm = txt.match(/([\d.]+)\s*tok\/s/);
      if (tpm) t.tpsStr = tpm[1] + ' tok/s';
    }
    if (!t.tokensStr) {
      var tkm = txt.match(/([\d,]+)\s*\/\s*([\d,]+)\s*tok/) || txt.match(/([\d,]+)\s*tok\b/);
      if (tkm) t.tokensStr = (tkm[1] + '/' + (tkm[2] || '?')) + ' tok';
    }
    if (!t.statusStr) {
      var stm = txt.match(/(已完成|进行中|出错|已中断|已中止|达上限|已阻塞|失败)/);
      if (stm) t.statusStr = stm[1];
    }
  }

  // 扫描会话 DOM：user/steering 开启一轮，turn-tail 把元数据并入当前轮
  function scanTurns(column) {
    var turns = [], current = null, keys = [];
    var all = column.querySelectorAll('[data-chat-flow-kind]');
    for (var i = 0; i < all.length; i++) {
      var node = all[i];
      if (node.closest('[data-chat-flow]') !== column) continue;
      var flowKind = node.getAttribute('data-chat-flow-kind') || '';
      var key = node.getAttribute('data-chat-flow-key') || '';
      if (flowKind === 'user' || flowKind === 'steering' || flowKind === 'turn-tail' ||
          flowKind === 'deliverables' || flowKind === 'workflow-run') {
        if (key) keys.push(key);
      }
      if (flowKind === 'turn-tail' || flowKind === 'deliverables' || flowKind === 'workflow-run') {
        if (current) {
          extractTailMeta(node, current);
          // 元数据一定以时间开头（HH:mm 或 X月X日 HH:mm）——定位时间子串，从那里截取，
          // 去掉 turn-tail 里混入的前置文字（如"本次产出 client.js"这类交付物提示）
          var raw = (node.innerText || '').replace(/\s+/g, ' ').trim();
          var tmIdx = raw.search(/(\d{1,2}月\d{1,2}日\s*)?\d{1,2}:\d{2}/);
          if (tmIdx > 0) raw = raw.slice(tmIdx);
          current.tailText = raw;
        }
        continue;
      }
      if (flowKind === 'user' || flowKind === 'steering') {
        if (current) turns.push(current);
        current = {
          el: node,
          key: key || ('#' + turns.length),
          kind: flowKind,
          text: extractText(node),
          tailText: '',
          seq: null,
          timeStr: null, durStr: null, ttftStr: null, tpsStr: null,
          tokensStr: null, modelStr: null, statusStr: null
        };
      }
    }
    if (current) turns.push(current);
    return { turns: turns, sig: keys.join('|') };
  }

  function refresh() {
    if (disposed || !listEl) return;
    enforceBounds();
    var column = findColumn();
    if (!column) { renderEmpty('未检测到对话区域——请先进入某个会话。'); return; }
    // 切换会话（对话区容器被替换）时自动收起面板：避免在别的会话里还占着展开态
    if (lastColumn && column !== lastColumn && !collapsed) setCollapsed(true);
    var scan = scanTurns(column);
    if (!scan.turns.length) { renderEmpty('当前会话还没有你的输入。'); return; }
    if (scan.sig === lastSig && column === lastColumn) return;
    rebuild(column, scan.turns, scan.sig);
  }

  // history-tree 格式的元数据行：时间 · 用时 · 首 token · tok/s
  // 灰色元数据行：优先保留 App 原文（tailText），缺失的用时/用量/模型用 host 数据补在后面
  // 去掉文本里重复出现的时间（App 的 turn-tail 有时同时带 <time> 元素与文本时间，
  // 直接拼接会出现"9月16日 18:14 · 用时 7分27秒 9月16日 18:14"这种两个时间）
  function dedupeTime(s) {
    if (!s) return s;
    var seen = {};
    var out = s.replace(/(\d{1,2}月\d{1,2}日\s*)?\d{1,2}:\d{2}/g, function (m) {
      var k = m.replace(/\s+/g, '');
      if (seen[k]) return '\u0000'; // 重复时间 → 占位，稍后清掉
      seen[k] = 1;
      return m;
    });
    return out.replace(/\u0000/g, '').replace(/\s*·\s*(?=·)/g, ' · ')
      .replace(/·\s*·/g, '·').replace(/\s{2,}/g, ' ').replace(/\s*·\s*$/, '').trim();
  }

  function metaTextOf(it) {
    var base = dedupeTime(it.tailText || '');
    if (!base) return metaLine(it).join(' · ');
    var extra = [];
    if (it.durStr && base.indexOf('用时') < 0) extra.push('用时 ' + it.durStr);
    if (base.indexOf('tok') < 0) {
      var usage = usageTextOf(it);
      if (usage) extra.push(usage);
    }
    if (it.modelStr && base.indexOf(it.modelStr) < 0) extra.push(it.modelStr);
    return extra.length ? (base + ' · ' + extra.join(' · ')) : base;
  }

  // 官方口径的用量文本：优先"合计"缩写（如 3.9M tok，含缓存读），退化到 输入/输出 明细
  function usageTextOf(it) {
    if (typeof it.usageTotal === 'number' && it.usageTotal > 0) return '用量 ' + fmtTokCompact(it.usageTotal) + ' tok';
    if (it.tokensStr) return '用量 ' + it.tokensStr;
    return null;
  }

  function metaLine(it) {
    var parts = [];
    if (it.timeStr) parts.push(it.timeStr);
    if (it.durStr) parts.push('用时 ' + it.durStr);
    if (it.ttftStr) parts.push('首 token ' + it.ttftStr);
    if (it.tpsStr) parts.push(it.tpsStr);
    var usage = usageTextOf(it);
    if (usage) parts.push(usage);
    if (it.modelStr) parts.push(it.modelStr);
    if (it.statusStr && it.statusStr !== '已完成') parts.push(it.statusStr);
    return parts;
  }

  function rebuild(column, turns, sig) {
    // 记录重建前的规模与首条 key，用于判断本次是"末尾新增"还是"开头插入更早历史"
    var prevLen = items.length;
    var prevFirstKey = items.length ? items[0].key : null;
    lastColumn = column;
    items = turns;
    lastSig = sig;
    activeKey = null;
    listEl.textContent = '';
    rowByKey.clear();
    items.forEach(function (it, i) {
      var row = el('div', 'dshcpn-item');
      var main = el('div', 'dshcpn-main');
      main.append(el('div', 'dshcpn-txt', (it.kind === 'steering' ? '⚡ ' : '') + (it.text || '（图片/附件消息）')));
      // 元数据行：直接用 turn-tail 原文（与 App 显示完全一致），无原文时才用解析拼接
      var metaText = metaTextOf(it);
      if (metaText) {
        var meta = el('div', 'dshcpn-meta');
        meta.appendChild(el('span', null, metaText));
        main.append(meta);
      }
      var ops = el('div', 'dshcpn-ops');
      var copy = el('button', 'dshcpn-copy', '复制');
      copy.title = '复制整条提示词';
      copy.addEventListener('click', function (ev) {
        ev.stopPropagation();
        copyText(it.text || '', copy);
      });
      var forkBtn = el('button', 'dshcpn-copy', 'Fork');
      forkBtn.title = '功能';
      forkBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        forkFrom(it, forkBtn);
      });
      ops.append(copy, forkBtn);
      row.append(el('span', 'dshcpn-idx', String(i + 1)), main, ops);
      if (it.text) row.title = it.text;
      row.addEventListener('click', function () { locate(it); });
      listEl.appendChild(row);
      rowByKey.set(it.key, row);
    });
    applyFilter();
    // 只在"末尾追加了新消息"时滚到底；若本次是加载更早（新条目加在开头）则保持用户当前位置，
    // 否则用户刚往上翻就被拽回底部，看不到刚加载出来的历史提示词。
    var grewAtTail = items.length > prevLen && prevLen > 0 && prevFirstKey !== null && items[0] && items[0].key === prevFirstKey;
    if (!prevLen || grewAtTail) listEl.scrollTop = listEl.scrollHeight;
    if (pendingFetch) { pendingFetch = false; setTimeout(fetchStats, 0); }
    // 列表刚重建：当前条目的元数据可能还是上一轮的快照（表现为"用量要过一会儿才出现"），
    // 立即补拉一次，让用量/模型尽快就位；节流避免连续重建时打爆接口。
    var nowMs = Date.now();
    if (nowMs - lastFetchAt > 800) { lastFetchAt = nowMs; setTimeout(fetchStats, 60); }
  }

  // 从某条提示词 fork 新会话（照抄 milestone：sessions.fork + sessions.open）
  function forkFrom(it, btn) {
    var b = btn || (it && it.el ? null : null);
    try {
      var sid = currentSessionId();
      if (!sid) { forkFeedback(b, '无会话'); return; }
      if (it.seq === null || it.seq === undefined) {
        // 立即补拉元数据，拿到 seq 后自动继续 fork（不再让用户"过好一会儿"）
        forkFeedback(b, '定位中…');
        fetchStats(function () {
          if (it.seq === null || it.seq === undefined) { forkFeedback(b, '无法定位'); return; }
          doFork(it, b);
        });
        return;
      }
      doFork(it, b);
    } catch (e) { /* noop */ }
  }

  function doFork(it, btn) {
    try {
      var sid = currentSessionId();
      var sess = sessionsNow();
      if (!sid || !sess || typeof sess.fork !== 'function') { forkFeedback(btn, '不支持'); return; }
      forkFeedback(btn, 'fork中…');
      // 与官方 0.1.5 实现完全一致（dsh-client-ui-chat 的 forkAt）：
      //   sessions.fork({ sessionId, atSeq, increaseTitle: true }) → sessions.open(childId)
      // 注意：increaseTitle 由客户端 sessions 服务本地消费（用于给子会话标题加 "(1)" 后缀），
      // 只有内层 remote 调用才走严格 schema { sessionId, atSeq }，因此这里必须传。
      Promise.resolve(sess.fork({ sessionId: sid, atSeq: it.seq, increaseTitle: true })).then(function (child) {
        var cid = (child && (child.sessionId || child.id)) || child;
        try { console.log('[dshcpn] forked ->', cid); } catch (e1) { /* noop */ }
        try { if (sess.open) sess.open(cid); } catch (e2) { /* noop */ }
        // 分叉点上下文过大提示：fork 会继承至该点的全部上下文，长会话分叉后可能直接超模型窗口
        var head = String(it.tokensStr || '').split('/')[0].trim();
        var mult = /k$/i.test(head) ? 1000 : (/m$/i.test(head) ? 1000000 : 1);
        var n = parseFloat(head) * mult;
        var big = isFinite(n) && n >= 100000;
        forkFeedback(btn, big ? ('已分叉 ✓（上下文 ' + Math.round(n / 1000) + 'k）') : '已分叉 ✓');
      }).catch(function (err) {
        forkFeedback(btn, 'fork失败');
        try { console.error('[dshcpn] fork failed', err); } catch (e3) { /* noop */ }
      });
    } catch (e) { /* noop */ }
  }

  // 按钮反馈：文字临时变化后恢复
  function forkFeedback(btn, text) {
    if (!btn) return;
    var old = btn.textContent;
    btn.textContent = text;
    setTimeout(function () { if (btn.isConnected) b_restore(btn, old); }, 1500);
  }
  function b_restore(btn, old) { if (btn.isConnected) btn.textContent = old; }

  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = '已复制';
      setTimeout(function () { if (btn.isConnected) btn.textContent = old; }, 1200);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
      } else { fallbackCopy(text); done(); }
    } catch (e) { fallbackCopy(text); done(); }
  }

  function fallbackCopy(text) {
    var ta = el('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;left:-999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* noop */ }
    ta.remove();
  }

  function renderEmpty(message) {
    if (!listEl) return;
    items = []; rowByKey.clear(); activeKey = null; lastSig = '';
    listEl.textContent = '';
    listEl.appendChild(el('div', 'dshcpn-empty', message));
    countEl.textContent = '';
  }

  function applyFilter() {
    if (!filterEl || !countEl) return;
    var kw = (filterEl.value || '').trim().toLowerCase();
    var shown = 0;
    for (var i = 0; i < items.length; i++) {
      var row = rowByKey.get(items[i].key);
      if (!row) continue;
      var hit = !kw || items[i].text.toLowerCase().indexOf(kw) >= 0;
      row.style.display = hit ? '' : 'none';
      if (hit) shown++;
    }
    updateCount(kw ? shown : undefined);
  }

  // token 数压缩显示（支持 k / M）
  function fmtTokCompact(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '?';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'k';
    return String(Math.round(n));
  }

  function fmtHumanMs(ms) {
    if (typeof ms !== 'number' || !isFinite(ms) || ms < 0) return '?';
    if (ms < 1000) return Math.round(ms) + 'ms';
    if (ms < 60000) return (ms / 1000).toFixed(1) + ' 秒';
    return Math.floor(ms / 60000) + ' 分 ' + Math.round((ms % 60000) / 1000) + ' 秒';
  }

  // 头部计数（会话统计已按需求移除）
  function updateCount(shown) {
    if (!countEl) return;
    countEl.textContent = (shown === undefined) ? items.length + ' 条' : shown + '/' + items.length + ' 条';
    countEl.title = '';
  }

  // 点击定位后的滚动跟随锁定：平滑滚动期间不让 updateActive 覆盖点击选中
  var jumpLock = false, jumpLockTimer = 0, lastLocatedKey = null;

  function locate(it) {
    if (!it.el || !it.el.isConnected) { refresh(); return; }
    try { it.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    catch (e) { it.el.scrollIntoView(true); }
    it.el.classList.add('dshcpn-flash');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { if (it.el.isConnected) it.el.classList.remove('dshcpn-flash'); }, 1800);
    lastLocatedKey = it.key;
    setActive(it.key);
    jumpLock = true;
    clearTimeout(jumpLockTimer);
    jumpLockTimer = setTimeout(function () { jumpLock = false; setActive(lastLocatedKey); }, 1200);
  }

  function setActive(key) {
    if (activeKey === key || !listEl) return;
    activeKey = key;
    rowByKey.forEach(function (row, k) { row.classList.toggle('dshcpn-active', k === key); });
    if (!key) return;
    var row = rowByKey.get(key);
    if (row) {
      var top = row.offsetTop - listEl.clientHeight / 2 + row.offsetHeight / 2;
      try { listEl.scrollTo({ top: top, behavior: 'smooth' }); } catch (e) { listEl.scrollTop = top; }
    }
  }

  function onScroll() {
    maybeLoadOlder();
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(updateActive);
  }

  // 上翻到顶时自动触发 App 的"加载更早消息"（时间节流，避免连点）
  var lastOlderAt = 0;
  function maybeLoadOlder() {
    if (collapsed) return;
    var now = Date.now();
    if (now - lastOlderAt < 1500) return;
    var nearTop = false;
    try {
      var sc = findScroller();
      if (sc && sc.scrollTop <= 120) nearTop = true;
      // 面板列表自己滚到顶（且确实有溢出）也算
      if (listEl && listEl.scrollTop <= 8 && listEl.scrollHeight > listEl.clientHeight + 20) nearTop = true;
    } catch (e) { /* noop */ }
    if (!nearTop) return;
    if (loadOlderOnce()) {
      lastOlderAt = now;
      try { console.log('[dshcpn] auto load older'); } catch (e2) { /* noop */ }
    }
  }

  function updateActive() {
    rafPending = false;
    if (jumpLock || collapsed || !items.length || !listEl) return;
    var current = null;
    for (var i = 0; i < items.length; i++) {
      if (!items[i].el.isConnected) continue;
      if (items[i].el.getBoundingClientRect().top <= 140) current = items[i].key;
      else break;
    }
    setActive(current);
  }

  function schedule() {
    if (scanTimer) return;
    scanTimer = setTimeout(function () { scanTimer = 0; refresh(); }, 200);
  }

  // 强制把面板钳制在视口内（兜底：无论谁改了 height/width 都不会超出屏幕）
  function enforceBounds() {
    if (!root || collapsed || disposed) return;
    applyNarrow();
    var r = root.getBoundingClientRect();
    var maxH = Math.max(240, window.innerHeight - r.top - 50);
    root.style.maxHeight = maxH + 'px';
    if (r.height > maxH) root.style.height = maxH + 'px';
    // 宽度上限 = min(设计上限 460, 视口可用宽)：这里设的是内联 maxWidth，
    // 若只按视口算（旧写法），会覆盖 CSS 的 460 限制，导致面板可被拉到横跨整屏。
    var maxW = Math.max(160, Math.min(460, window.innerWidth - r.left - 8));
    root.style.maxWidth = maxW + 'px';
    // 当前宽度若已超上限（历史保存的大宽度），当场收回来
    if (r.width > maxW) root.style.width = maxW + 'px';
  }

  // 窄面板（<210px）自动隐藏元数据行，提示词更干净
  function applyNarrow() {
    if (!root) return;
    root.classList.toggle('dshcpn-narrow', root.offsetWidth < 210);
  }

  // host 数据（sid 锁定的会话事件流）按归一化文本键匹配补充模型/tokens——模型追加到元数据行尾。
  // nkey 归一化（去 [图片] 标记/空白/大小写）让带图片的消息也能匹配上，与竞品结构化取数等效。
  function normKey(s) {
    return (s || '').replace(/\[图片\]/g, '').replace(/\s+/g, '').toLowerCase();
  }
  function applyMeta() {
    if (!listEl || !items.length || !bridge.items.length) return;
    // 有序一对一匹配：同一文本重复出现时，各条 DOM 各自绑定不同的 host 条目。
    // （旧的 byKey 字典会被后者覆盖，导致早期重复条目拿到后面消息的 seq，fork 分叉错位）
    var used = [];
    var pointer = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var nk = normKey(it.text);
      if (!nk) continue;
      var b = null, hit = -1;
      for (var k = pointer; k < bridge.items.length; k++) {
        var cand = bridge.items[k];
        if (!cand || used[k] || cand.nkey !== nk) continue;
        b = cand; hit = k; break;
      }
      if (!b) { // 兜底：host 顺序与 DOM 顺序轻微不一致时全表回扫
        for (var k2 = 0; k2 < bridge.items.length; k2++) {
          var cand2 = bridge.items[k2];
          if (!cand2 || used[k2] || cand2.nkey !== nk) continue;
          b = cand2; hit = k2; break;
        }
      }
      if (!b) continue;
      used[hit] = true;
      if (hit >= pointer) pointer = hit + 1;

      var changed = false;
      if ((it.seq === null || it.seq === undefined) && b.seq !== null && b.seq !== undefined) { it.seq = b.seq; changed = true; }
      if (!it.modelStr && b.model) { it.modelStr = b.model; changed = true; }
      if (!it.tokensStr && (b.inTok !== null || b.outTok !== null)) {
        it.tokensStr = (b.inTok === null ? '?' : b.inTok) + '/' + (b.outTok === null ? '?' : b.outTok) + ' tok';
        changed = true;
      }
      // 官方"本轮用量"合计（输入+输出+缓存读+缓存写），面板按其缩写显示
      if (!it.usageTotal && typeof b.consumed === 'number' && b.consumed > 0) { it.usageTotal = b.consumed; changed = true; }
      if (!it.usageDetail && (typeof b.inTok === 'number' || typeof b.outTok === 'number')) {
        it.usageDetail = '输入 ' + (typeof b.inTok === 'number' ? b.inTok : '?')
          + ' · 输出 ' + (typeof b.outTok === 'number' ? b.outTok : '?')
          + ' · 缓存读 ' + (typeof b.cacheRead === 'number' ? b.cacheRead : 0)
          + (typeof b.cacheWrite === 'number' && b.cacheWrite > 0 ? ' · 缓存写 ' + b.cacheWrite : '');
      }
      if (typeof b.turn === 'number' && (it.turn === null || it.turn === undefined)) { it.turn = b.turn; changed = true; }
      // 用时 / 首 token / 速度：App 原文没给时用 host 事件流算出的值补齐（官方同口径）
      if (!it.durStr && typeof b.startMs === 'number' && typeof b.endMs === 'number' && b.endMs > b.startMs) {
        it.durStr = fmtHumanMs(b.endMs - b.startMs); changed = true;
      }
      if (!it.ttftStr && typeof b.ttftMs === 'number' && b.ttftMs >= 0 && b.ttftMs < 600000) {
        it.ttftStr = fmtHumanMs(b.ttftMs); changed = true;
      }
      if (!it.tpsStr && typeof b.tps === 'number' && b.tps > 0) { it.tpsStr = b.tps.toFixed(1) + ' tok/s'; changed = true; }
      if (changed) refreshRowMeta(it);
    }
  }

  // 元数据就地刷新：只改 .dshcpn-meta 的文本，不动列表结构、不丢滚动位置
  function refreshRowMeta(it) {
    var row = rowByKey.get(it.key);
    if (!row) return;
    var main = row.querySelector('.dshcpn-main');
    if (!main) return;
    var text = metaTextOf(it);
    if (!text) return;
    var meta = row.querySelector('.dshcpn-meta');
    if (!meta) {
      meta = el('div', 'dshcpn-meta');
      main.appendChild(meta);
    }
    meta.textContent = '';
    meta.appendChild(el('span', null, text));
    // 悬停显示用量明细（面板按官方口径只显示合计缩写）
    if (it.usageDetail) row.title = (it.text || '') + '\n' + it.usageDetail;
  }

  /* ===== 位置：悬浮球锚点 + 拖动 ===== */
  var fabPos = null; // 悬浮球最近已知位置 {left, top}（展开面板时球会隐藏，rect 读不到，必须用状态）

  function clampFab(left, top) {
    var vw = window.innerWidth - 52, vh = window.innerHeight - 52;
    return { left: Math.min(Math.max(4, left), vw), top: Math.min(Math.max(4, top), vh) };
  }
  function applyFabPos(left, top) {
    var c = clampFab(left, top);
    fab.style.left = c.left + 'px';
    fab.style.top = c.top + 'px';
    fab.style.right = 'auto';
    fabPos = { left: c.left, top: c.top };
  }
  function restoreFabPos() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(PLUGIN_ID + ':fabPos') || 'null'); } catch (e) {}
    if (saved && typeof saved.left === 'number') { fabPos = { left: saved.left, top: saved.top }; applyFabPos(saved.left, saved.top); }
  }
  function anchorBelowFab() {
    if (!root) return;
    // 恢复用户保存的宽度：必须同时受"设计上限 460"与"视口可用宽"约束，
    // 否则历史保存过的大宽度（旧版无上限时存下的）会让面板横跨整个屏幕。
    var savedW = null;
    try { savedW = parseFloat(localStorage.getItem(PLUGIN_ID + ':width')); } catch (eW) {}
    if (savedW && !isNaN(savedW)) {
      var cap = Math.max(160, Math.min(460, window.innerWidth - 32));
      root.style.width = Math.min(Math.max(160, savedW), cap) + 'px';
    }
    applyNarrow();
    // 面板锚定在悬浮球正下方：优先用 fabPos 状态（球隐藏后 rect 读不到）
    var fx = null, fy = null;
    if (fabPos && typeof fabPos.left === 'number') {
      fx = fabPos.left; fy = fabPos.top;
    } else {
      var fr = fab ? fab.getBoundingClientRect() : null;
      if (fr && fr.width > 0) { fx = fr.left; fy = fr.top; }
    }
    if (fx === null) {
      // 无任何已知球位置：退回右上角默认
      var w0 = root.offsetWidth || 288;
      root.style.left = Math.max(8, window.innerWidth - w0 - 14) + 'px';
      root.style.top = '58px';
      root.style.bottom = 'auto';
      return;
    }
    var w = root.offsetWidth || 288;
    var left = Math.round(fx);
    var top = Math.round(fy + 54); // 球高 44 + 间距 10
    if (left + w > window.innerWidth - 8) left = Math.max(8, window.innerWidth - w - 8);
    if (top + 240 > window.innerHeight - 8) top = Math.max(8, window.innerHeight - 240 - 8);
    if (top < 8) top = 8;
    root.style.left = left + 'px';
    root.style.top = top + 'px';
    root.style.bottom = 'auto';
    var savedH = null;
    try { savedH = parseFloat(localStorage.getItem(PLUGIN_ID + ':height')); } catch (eH) {}
    if (savedH && !isNaN(savedH)) root.style.height = Math.min(savedH, Math.max(240, window.innerHeight - top - 50)) + 'px';
    else root.style.height = '';
    root.style.maxHeight = Math.max(240, window.innerHeight - top - 50) + 'px';
  }
  function enableFabDrag() {
    var sx = 0, sy = 0, ol = 0, ot = 0, dragging = false, moved = false;
    fab.addEventListener('mousedown', function (e) {
      dragging = true; moved = false;
      sx = e.clientX; sy = e.clientY;
      var r = fab.getBoundingClientRect();
      ol = r.left; ot = r.top;
      e.preventDefault();
    });
    on(document, 'mousemove', function (e) {
      if (!dragging) return;
      moved = true;
      applyFabPos(ol + e.clientX - sx, ot + e.clientY - sy);
    });
    on(document, 'mouseup', function () {
      if (!dragging) return;
      dragging = false;
      if (!moved) { setCollapsed(false); anchorBelowFab(); return; }
      try {
        var r = fab.getBoundingClientRect();
        localStorage.setItem(PLUGIN_ID + ':fabPos', JSON.stringify({ left: Math.round(r.left), top: Math.round(r.top) }));
      } catch (e) { /* noop */ }
    });
  }
  function enableDrag() {
    var headEl = root.querySelector('.dshcpn-head');
    if (!headEl) return;
    var sx = 0, sy = 0, ol = 0, ot = 0, dragging = false;
    headEl.addEventListener('mousedown', function (e) {
      if (e.target.closest('button')) return;
      dragging = true;
      sx = e.clientX; sy = e.clientY;
      var r = root.getBoundingClientRect();
      ol = r.left; ot = r.top;
      root.style.bottom = 'auto';
      e.preventDefault();
    });
    on(document, 'mousemove', function (e) {
      if (!dragging) return;
      root.style.left = Math.max(4, ol + e.clientX - sx) + 'px';
      root.style.top = Math.max(4, ot + e.clientY - sy) + 'px';
    });
    on(document, 'mouseup', function () {
      dragging = false;
      var r = root.getBoundingClientRect();
      root.style.maxHeight = Math.max(240, window.innerHeight - r.top - 50) + 'px';
    });
  }

  function xmlEsc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  function xlsCell(v) {
    return '<Cell><Data ss:Type="String">' + xmlEsc(v) + '</Data></Cell>';
  }
  // 导出真正的 Excel 文件（SpreadsheetML 2003 XML，零依赖，Excel/WPS 直接打开）
  function exportCsv() {
    if (!items.length) { try { alert('当前会话没有可导出的提示词'); } catch (e) {} return; }
    var head = ['序号', '发送时间', '状态', '用时', '首 token', '速度', '模型', '用量(总)', '输入/输出 tokens', '提示词内容'];
    var xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<?mso-application progid="Excel.Sheet"?>\n' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
      '<Worksheet ss:Name="提示词"><Table>';
    xml += '<Row>' + head.map(function (h) { return xlsCell(h); }).join('') + '</Row>';
    items.forEach(function (it, i) {
      xml += '<Row>' + [
        i + 1,
        it.timeStr || '', it.statusStr || '', it.durStr || '', it.ttftStr || '', it.tpsStr || '',
        it.modelStr || '',
        (typeof it.usageTotal === 'number' && it.usageTotal > 0 ? fmtTokCompact(it.usageTotal) + ' tok' : ''),
        it.tokensStr || '', it.text || ''
      ].map(function (v) { return xlsCell(v); }).join('') + '</Row>';
    });
    // 全会话 token 合计行（host 事件流全量口径）
    var t = bridge.totals;
    if (t && typeof t.inTok === 'number') {
      var consumedAll = (t.inTok || 0) + (t.outTok || 0) + (t.cacheRead || 0) + (t.cacheWrite || 0);
      xml += '<Row>' + [
        '合计（全会话 ' + t.turns + ' 轮）', '', '', '', '', '',
        '', fmtTokCompact(consumedAll) + ' tok',
        '入 ' + t.inTok + ' / 出 ' + t.outTok + ' / 缓存读 ' + (t.cacheRead || 0),
        '注：用量合计含缓存读，与 App 底部"用量"同口径'
      ].map(function (v) { return xlsCell(v); }).join('') + '</Row>';
    }
    xml += '</Table></Worksheet></Workbook>';
    var blob = new Blob(['\uFEFF' + xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    var a = el('a');
    a.href = URL.createObjectURL(blob);
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    a.download = 'prompts-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.xls';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  function setCollapsed(v) {
    collapsed = v;
    try { localStorage.setItem(PLUGIN_ID + ':collapsed', v ? '1' : '0'); } catch (e) {}
    if (root && fab) {
      root.classList.toggle('dshcpn-hidden', v);
      fab.classList.toggle('dshcpn-hidden', !v);
      if (!v) anchorBelowFab();
    }
  }

  function buildUi() {
    if (wrapper) return wrapper;
    root = el('div', 'dshcpn-root' + (collapsed ? ' dshcpn-hidden' : ''));

    var head = el('div', 'dshcpn-head');
    head.append(el('span', null, '提示词导航'));
    countEl = el('span', 'dshcpn-count');
    var spacer = el('span', 'dshcpn-spacer');
    var btnMore = el('button', 'dshcpn-btn-round', '⋯'); btnMore.title = '功能';
    var btnBottom = el('button', 'dshcpn-btn-round', '↓'); btnBottom.title = '回到底部';
    var btnClose = el('button', 'dshcpn-btn-round', '—'); btnClose.title = '收起面板';
    head.append(countEl, spacer, btnMore, btnBottom, btnClose);

    filterEl = el('input', 'dshcpn-filter');
    filterEl.placeholder = '筛选提示词…';

    listEl = el('div', 'dshcpn-list');

    var foot = el('div', 'dshcpn-foot');
    var footTip = el('span', null, '点击条目定位到消息');
    footTip.style.cssText = 'font-size:11px;color:var(--dsw-alias-label-tertiary,#8a8f98)';
    var btnFootBottom = el('button', 'dshcpn-btn-round', '↓'); btnFootBottom.title = '回到底部';
    var footBtn = el('button', 'dshcpn-btn-pill', '收起');
    var footRight = el('span');
    footRight.style.cssText = 'display:flex;gap:6px;align-items:center';
    footRight.append(btnFootBottom, footBtn);
    foot.append(footTip, footRight);

    var rz = el('div', 'dshcpn-resize-v');
    rz.title = '上下拖动调整高度，双击恢复自动';
    rz.append(el('i'));

    // 宽度手柄：右缘灰色竖杠，横向拖动调宽度（持久化）
    var rh = el('div', 'dshcpn-resize-h');
    rh.title = '左右拖动调整宽度';
    rh.append(el('i'));

    // ⋯ 设置菜单（后续可加别的设置项）
    var menu = el('div', 'dshcpn-menu');
    var miExport = el('div', 'dshcpn-menu-item', '下载 Excel');
    miExport.title = '下载全部提示词';
    var miOlder = el('div', 'dshcpn-menu-item', '加载更早消息');
    miOlder.title = '向历史方向多加载一批消息';
    var miAll = el('div', 'dshcpn-menu-item', '加载全部消息');
    miAll.title = '自动循环加载，直到本会话的全部历史进入列表';
    var miStats = el('div', 'dshcpn-menu-item', '会话统计');
    miStats.title = '查看全会话 token/耗时/缓存统计';
    var statsBox = el('div', 'dshcpn-stats');
    menu.append(miExport, miOlder, miAll, miStats, statsBox);

    root.append(head, filterEl, listEl, foot, rz, rh, menu);

    // 宽度拖拽（拖右缘竖杠：向左拖变窄、向右拖变宽）
    // 上限 = min(设计上限 460, 视口可用宽)，避免面板被拉得横跨整个屏幕
    var MAX_W = 460, MIN_W = 160;
    function widthCap() {
      var avail = window.innerWidth - root.getBoundingClientRect().left - 8;
      return Math.max(MIN_W, Math.min(MAX_W, avail));
    }
    var wDrag = false, wx0 = 0, ww0 = 0;
    rh.addEventListener('mousedown', function (e) {
      wDrag = true; wx0 = e.clientX;
      ww0 = root.offsetWidth;
      rh.classList.add('dshcpn-hdrag');
      e.preventDefault();
    });
    on(document, 'mousemove', function (e) {
      if (!wDrag) return;
      root.style.width = Math.min(Math.max(MIN_W, ww0 + (e.clientX - wx0)), widthCap()) + 'px';
      applyNarrow();
    });
    on(document, 'mouseup', function () {
      if (!wDrag) return;
      wDrag = false;
      rh.classList.remove('dshcpn-hdrag');
      try { localStorage.setItem(PLUGIN_ID + ':width', String(root.offsetWidth)); } catch (e) { /* noop */ }
    });

    // 高度手柄：拖动调高度（持久化），双击恢复自动高度
    var hDrag = false, hy0 = 0, hh0 = 0;
    rz.addEventListener('mousedown', function (e) {
      hDrag = true; hy0 = e.clientY;
      hh0 = root.getBoundingClientRect().height;
      e.preventDefault();
    });
    on(document, 'mousemove', function (e) {
      if (!hDrag) return;
      var h = Math.round(hh0 + (e.clientY - hy0));
      var maxH = Math.max(240, window.innerHeight - root.getBoundingClientRect().top - 50);
      root.style.height = Math.min(Math.max(240, h), maxH) + 'px';
    });
    on(document, 'mouseup', function () {
      if (!hDrag) return;
      hDrag = false;
      try { localStorage.setItem(PLUGIN_ID + ':height', String(root.getBoundingClientRect().height)); } catch (e) { /* noop */ }
    });
    rz.addEventListener('dblclick', function () {
      root.style.height = '';
      try { localStorage.removeItem(PLUGIN_ID + ':height'); } catch (e) { /* noop */ }
    });

    fab = el('button', 'dshcpn-fab' + (collapsed ? '' : ' dshcpn-hidden'), '☰');
    fab.title = '打开提示词导航';

    btnClose.addEventListener('click', function () { setCollapsed(true); });
    footBtn.addEventListener('click', function () { setCollapsed(true); });
    btnMore.addEventListener('click', function (e) {
      e.stopPropagation();
      menu.classList.toggle('dshcpn-open');
    });
    miExport.addEventListener('click', function () {
      menu.classList.remove('dshcpn-open');
      exportCsv();
    });
    // 加载更早消息：点一次加载一批
    miOlder.addEventListener('click', function () {
      var hit = loadOlderOnce();
      if (!hit) {
        miOlder.textContent = '没有更早的消息了';
        setTimeout(function () { miOlder.textContent = '加载更早消息'; }, 1500);
      } else {
        miOlder.textContent = '已加载一批 ✓';
        setTimeout(function () { miOlder.textContent = '加载更早消息'; }, 1200);
      }
    });
    // 加载全部消息：循环加载直到没有更多（过程中菜单项显示进度，可再点一次中止）
    miAll.addEventListener('click', function () {
      if (loadingAll) { stopLoadAll(); miAll.textContent = '已中止'; setTimeout(function () { resetMenuItems(); }, 1200); return; }
      var rounds = 0;
      miAll.textContent = '加载中…';
      miOlder.textContent = '— 加载中 —';
      loadAllMessages(function (n) {
        rounds = n;
        miAll.textContent = '加载中… 已加载 ' + n + ' 批';
      }, function (n) {
        loadingAll = false;
        miAll.textContent = '完成，共 ' + n + ' 批';
        setTimeout(resetMenuItems, 1800);
      });
    });
    function resetMenuItems() {
      miAll.textContent = '加载全部消息';
      miOlder.textContent = '加载更早消息';
    }
    // 会话统计：在菜单内展开/收起详情块
    miStats.addEventListener('click', function () {
      var t = bridge.totals;
      if (statsBox.classList.contains('dshcpn-open')) { statsBox.classList.remove('dshcpn-open'); return; }
      if (!t) {
        statsBox.textContent = '暂无统计数据——等面板拉取一次后重试';
        statsBox.classList.add('dshcpn-open');
        return;
      }
      // 命中率 = 缓存读 / (缓存读 + 新写输入)。inTok 是未命中部分，二者之和才是总输入。
      var hitPct = (t.cacheRead > 0 && (t.cacheRead + t.inTok) > 0) ? Math.round(t.cacheRead / (t.cacheRead + t.inTok) * 100) : null;
      function row(label, val) {
        var r = el('div', 'dshcpn-stats-row');
        r.append(el('span', null, label));
        r.append(el('b', null, val));
        return r;
      }
      statsBox.textContent = '';
      statsBox.append(row('总轮次', t.turns + '（完成 ' + t.completed + ' · 异常 ' + t.errored + '）'));
      if (typeof t.inTok === 'number') statsBox.append(row('输入合计', fmtTokCompact(t.inTok) + ' tok'));
      if (typeof t.outTok === 'number') statsBox.append(row('输出合计', fmtTokCompact(t.outTok) + ' tok'));
      if (t.cacheRead) statsBox.append(row('缓存读', fmtTokCompact(t.cacheRead) + ' tok'));
      if (t.cacheWrite) statsBox.append(row('缓存写', fmtTokCompact(t.cacheWrite) + ' tok'));
      if (hitPct !== null) statsBox.append(row('缓存命中', '约 ' + hitPct + '%'));
      if (t.reasoning) statsBox.append(row('推理 token', fmtTokCompact(t.reasoning) + ' tok'));
      if (t.avgTtftMs !== null) statsBox.append(row('平均首 token', fmtHumanMs(t.avgTtftMs)));
      if (t.avgDurMs !== null) statsBox.append(row('平均用时', fmtHumanMs(t.avgDurMs)));
      if (t.avgTps !== null) statsBox.append(row('平均速度', t.avgTps + ' tok/s'));
      statsBox.classList.add('dshcpn-open');
    });
    on(document, 'click', function (e) {
      if (!menu.classList.contains('dshcpn-open')) return;
      if (menu.contains(e.target) || btnMore.contains(e.target)) return;
      menu.classList.remove('dshcpn-open');
    });
    btnBottom.addEventListener('click', scrollChatBottom);
    btnFootBottom.addEventListener('click', scrollChatBottom);
    filterEl.addEventListener('input', applyFilter);

    wrapper = el('div');
    wrapper.dataset.plugin = PLUGIN_ID;
    wrapper.append(root, fab);
    return wrapper;
  }

  function ensureStyle() {
    if (styleEl || !document.head) return;
    styleEl = el('style');
    styleEl.dataset.plugin = PLUGIN_ID;
    styleEl.dataset.pluginCss = PLUGIN_ID + '/panel.css';
    styleEl.textContent = CSS;
    document.head.appendChild(styleEl);
  }

  // host API 会话锁定：sessions 服务当前会话 id（sid），否则文本尾部指纹（q）
  function sessionsNow() {
    try {
      if (ctx && ctx.get) {
        var s = ctx.get('sessions');
        if (s) sessionsSvc = s;
      }
    } catch (e) { /* noop */ }
    return sessionsSvc;
  }
  function currentSessionId() {
    try {
      var svc = sessionsNow();
      if (!svc || !svc.list) return null;
      var inst = svc.list;
      if (inst && typeof inst.selected === 'string' && inst.selected) return inst.selected;
      var snap = inst.getSnapshot ? inst.getSnapshot() : null;
      if (snap) {
        var cand = snap.selectedId || snap.selected || snap.activeId || snap.active || snap.currentId || snap.current;
        if (typeof cand === 'string' && cand) return cand;
        if (cand && typeof cand.id === 'string') return cand.id;
        if (Array.isArray(snap.order) && snap.order.length && typeof snap.order[0] === 'string') return snap.order[0];
      }
    } catch (e) { /* noop */ }
    return null;
  }
  var pendingFetch = false;
  function fetchStats(cb) {
    try {
      var sid = currentSessionId();
      var segs = [];
      if (!sid) {
        for (var k = items.length - 1; k >= 0 && segs.length < 3; k--) {
          var tx = (items[k] && items[k].text || '').replace(/\|/g, '').trim();
          if (tx) segs.push(tx.slice(0, 60));
        }
        if (!segs.length) { pendingFetch = true; return; }
      }
      var url = '/dshcpn/api/stats?' + (sid ? 'sid=' + encodeURIComponent(sid) : 'q=' + encodeURIComponent(segs.join('|')));
      fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || !Array.isArray(j.items)) return;
        bridge.items = j.items;
        bridge.totals = j.totals || null;
        bridge.rev++;
        if (!items.length) refresh();
        else applyMeta();
        updateCount();
        if (typeof cb === 'function') cb();
      }).catch(function (e) { /* host API 未就绪时静默 */ });
    } catch (e) { /* noop */ }
  }

  function boot() {
    if (booted || disposed) return;
    buildUi();
    ensureStyle();
    restoreFabPos();
    enableFabDrag();
    enableDrag();
    try {
      if (wrapper && !wrapper.isConnected && document.body) document.body.appendChild(wrapper);
    } catch (e0) { /* body 未就绪走回退定时器 */ }
    if (!collapsed) { anchorBelowFab(); enforceBounds(); }
    try { console.log('[dshcpn] v10 booted'); } catch (eLog) { /* noop */ }
    if (!mo) {
      mo = new MutationObserver(schedule);
      mo.observe(document, { childList: true, subtree: true });
    }
    on(document, 'scroll', onScroll, { capture: true, passive: true });
    on(window, 'resize', function () {
      if (!collapsed && root) { anchorBelowFab(); enforceBounds(); }
    });
    setTimeout(refresh, 300);
    setTimeout(refresh, 1200);
    fetchStats();
    setInterval(fetchStats, 30000);
    booted = true;
  }

  function bootSafe() {
    if (booted || disposed) return;
    tries++;
    try { boot(); }
    catch (err) {
      if (tries < 20) setTimeout(bootSafe, 400);
      else { try { console.error('[dshcpn] boot failed', err); } catch (e2) {} }
    }
  }

  var styleEl = null;
  var fallbackTimer = 0;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { bootSafe(); }, { once: true });
    fallbackTimer = setTimeout(bootSafe, 800);
  } else {
    bootSafe();
  }
  setTimeout(function () { ensureStyle(); }, 1500);

  ctx.effect(function () {
    return function () {
      disposed = true;
      clearTimeout(scanTimer); clearTimeout(flashTimer); clearTimeout(fallbackTimer); clearTimeout(jumpLockTimer);
      if (listenersAC) listenersAC.abort();
      if (mo) mo.disconnect();
      if (wrapper) wrapper.remove();
      if (styleEl) styleEl.remove();
    };
  }, PLUGIN_ID + ':lifecycle');
};

return module.exports; } });

