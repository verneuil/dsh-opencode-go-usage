window.__ModuleLoader__.load({ id: '@verneuil/dsh-opencode-go-usage', factory: (require) => {
  var module = { exports: {} };
  var React = require('react');

  // 配置表单的 ns = 本插件 patch 行的 id（宿主侧 settings.describe() 按 entry id 投影）
  var NS = 'opencode-go-usage';
  // 读取时按 schema 认出本插件，仅在 id 被改名时兜底（写入仍用实际识别到的 ns）
  var nsRef = NS;

  // 悬浮窗（挂在 shell.overlay：官方「Frame-wide floating layer」，replaceRisk none）。
  // 视觉：主题实色底 + 1px 细边框，只用 --dsw-alias-* 主题令牌；胶囊本体无阴影无模糊
  // （只有刷新反馈的边框光芒带外发光，那层不参与布局）。
  // 形态：常态 = 单行迷你胶囊（DeepSeek 余额 + OCG 三组「标签 + 圆环 + 环心百分比」）；
  // 点击 / 自动刷新 = 同一套反馈：**边框光芒**（更新中 2px 双彗尾光带流转 → 完成整圈爆闪 → 3 秒淡出），
  // 浮窗长宽恒定不变。完整明细在设置页。

  // 设置导航图标用的 CSS mask（16×16 单色：量程环 + 中心点）——官方导航图标是单色随主题着色，
  // 所以这里画成纯黑 mask，可见颜色由 currentColor 给。
  var NAV_MASK = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">' +
    '<path d="M8 2.4a5.6 5.6 0 1 1-3.96 1.64" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round"/>' +
    '<circle cx="8" cy="8" r="1.8" fill="#000"/></svg>');

  // 0.2.2+：设置导航新增官方 settings.section.icon 槽位；注册成功后宿主自己渲染图标，
  // 我们只标记 DOM（data-ocgu-icon）让 CSS 关掉旧的 ::before 画法。旧宿主不声明该槽位 → 保持 false。
  var navIconViaSlot = false;

  var CSS =
    // 胶囊高度 26px → 30px（行高 16 → 18、上下内边距 4 → 5）：环盒 16 → 20、视觉环 18 → 24，
    // 两位数百分比在环心不拥挤；长宽恒定，任何状态下都不变。
    // 四边净空一致：环视觉 24px（环盒 20px，四向各溢出 2px），padding 4px ⇒ 环到边框处处 2px。
    // border-radius:999px 不是随手写的：胶囊端头是半径 15px 的圆弧，圆心与圆环同心
    // （内缘半径 14px vs 环外缘 12px），所以圆角与圆环弧度平行、整圈间隙均匀 —— 换小圆角反而会啃掉环的净空
    '.ocgu-float{position:fixed;right:24px;bottom:24px;z-index:999;pointer-events:auto;display:inline-flex;align-items:center;gap:0;padding:3px;border-radius:999px;font-size:10.5px;line-height:16px;color:var(--dsw-alias-label-primary);user-select:none;-webkit-user-select:none;touch-action:none;cursor:pointer;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);transition:border-color .2s ease}' +
    // Windows 桌面端顶部 caption 是 Electron 拖窗区（按几何命中，无视 z-index）。浮窗和绝对定位的悬停浮层
    // 都要显式标成 no-drag，否则拖进顶部后鼠标事件会被窗口拖动吞掉：悬停不出、点击不响应、也不能再拖。
    '.ocgu-float,.ocgu-tip{-webkit-app-region:no-drag;app-region:no-drag}' +
    // 悬停提亮不用 --dsw-alias-border-l3（同样不在官方令牌表里），由 border-l2 掺二级文字色派生
    '.ocgu-float:hover{border-color:color-mix(in srgb,var(--dsw-alias-border-l2) 40%,var(--dsw-alias-label-secondary))}' +
    '.ocgu-float[data-dragging="true"]{cursor:grabbing;border-color:var(--dsw-alias-brand-primary)}' +
    '.ocgu-float[data-warn="true"]{border-color:var(--dsw-alias-state-warn-primary)}' +
    // ---------- 更新反馈：细光轨已移除 ----------
    // 早先是「SVG 描边光带沿胶囊周长跑」的跑马灯（含彗尾分层、封环、冻结相位等一整套几何与动画）。
    // 但胶囊是「圆角 + 1px 边框」，描边路径与真实边框在圆角处必然有偏差，很难处处对齐；
    // 现改为直接闪边框本身（见下方 .ocgu-float[data-state] 的动画），路径即边框，零对齐问题。
    '.ocgu-glow{--ocgu-glow:var(--dsw-alias-state-success-primary);position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;background-color:transparent;transition:opacity .38s ease}' +
    // 结果相位：内壁极轻染色（边框本身的闪烁由 .ocgu-float[data-state] 的动画负责）
    '.ocgu-glow[data-phase="ok"]{opacity:1;background-color:color-mix(in srgb,var(--ocgu-glow) 6%,transparent)}' +
    '.ocgu-glow[data-phase="error"]{--ocgu-glow:var(--dsw-alias-state-error-primary);opacity:1;background-color:color-mix(in srgb,var(--ocgu-glow) 6%,transparent)}' +
    // ---------- 更新反馈：直接闪浮窗自己的边框 ----------
    // 早先的「跑马灯光点」是沿 SVG 描边路径跑的光带，但胶囊是「圆角 + 1px 边框」，
    // 描边路径与真实边框很难处处对齐（圆角处的偏差尤其明显）。改成直接闪边框：路径就是边框本身，零对齐问题。
    '.ocgu-float[data-state="loading"]{animation:ocgu-blink 1s ease-in-out infinite}' +
    '.ocgu-float[data-state="ok"]{animation:ocgu-flash-ok 2.8s ease-out 1}' +
    '.ocgu-float[data-state="error"]{animation:ocgu-flash-err .5s ease-out 3}' +
    '@keyframes ocgu-blink{0%,100%{border-color:var(--dsw-alias-border-l2)}50%{border-color:var(--dsw-alias-state-success-primary)}}' +
    '@keyframes ocgu-flash-ok{0%{border-color:var(--dsw-alias-state-success-primary)}65%{border-color:var(--dsw-alias-state-success-primary)}100%{border-color:var(--dsw-alias-border-l2)}}' +
    '@keyframes ocgu-flash-err{0%,100%{border-color:var(--dsw-alias-border-l2)}50%{border-color:var(--dsw-alias-state-error-primary)}}' +
    // 切换动效：形态切换（极简 ↔ 常规、余额显隐）时内容淡入并轻微放大；数字变化时淡入，避免生硬跳变
    '@keyframes ocgu-swap{from{opacity:0;transform:scale(.86)}to{opacity:1;transform:scale(1)}}' +
    '@keyframes ocgu-num{from{opacity:.2;transform:translate(-50%,-50%) scale(.78)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}' +
    '@keyframes ocgu-fade{from{opacity:.25}to{opacity:1}}' +
    // 系统开了「减少动态效果」：不闪，直接给出静态结果色
    '@media (prefers-reduced-motion:reduce){.ocgu-float[data-state="loading"]{animation:none;border-color:var(--dsw-alias-state-success-primary)}.ocgu-float[data-state="ok"]{animation:none;border-color:var(--dsw-alias-state-success-primary)}.ocgu-float[data-state="error"]{animation:none;border-color:var(--dsw-alias-state-error-primary)}}' +
    // 余额：跟胶囊行高对齐（11px / 18px），不参与顶高
    '.ocgu-bal{font-size:10.5px;line-height:16px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:.2px;white-space:nowrap;margin-right:3px;animation:ocgu-swap .3s cubic-bezier(.22,.9,.28,1)}' +
    // 余额只在「余额自己」出错时才转黄：用量侧的失败不该把健康的余额也染黄（两路互相独立）
    '.ocgu-bal[data-balwarn="true"]{color:var(--dsw-alias-state-warn-primary)}' +
    '.ocgu-sep{flex:none;width:1px;height:13px;background:var(--dsw-alias-border-l2);margin-right:3px}' +
    // 悬停临时浮层：余额 + 三条进度（窗口名与重置倒计时同一行、左名右时）；百分比做成贴在进度位置的圆形数字钮
    '.ocgu-tip{position:absolute;left:0;z-index:6;pointer-events:auto;display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:14px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);font-size:11.5px;line-height:1.3;white-space:nowrap;width:232px;animation:ocgu-tip-in .12s ease-out}' +
    '.ocgu-tip[data-pos="down"]{top:calc(100% + 8px)}' +
    '.ocgu-tip[data-pos="up"]{bottom:calc(100% + 8px)}' +
    // 水平方向：默认与浮窗左对齐、向右展开；浮窗靠近窗口右缘时改为右对齐、向左展开，
    // 否则 232px 宽的浮层会被视口右缘裁掉（与悬停时的 setTipRight 判定对应）。
    '.ocgu-tip[data-align="right"]{left:auto;right:0}' +
    '@keyframes ocgu-tip-in{from{opacity:0}to{opacity:1}}' +
    '.ocgu-tip[data-state="loading"]{animation:ocgu-tip-in .12s ease-out,ocgu-blink 1s ease-in-out infinite}' +
    '.ocgu-tip[data-state="ok"]{animation:ocgu-tip-in .12s ease-out,ocgu-flash-ok 2.8s ease-out 1}' +
    '.ocgu-tip[data-state="error"]{animation:ocgu-tip-in .12s ease-out,ocgu-flash-err .5s ease-out 3}' +
    // 仅浮层：余额行与「OCG配额剩余」行同款（12px，整行常规字重，金额单独加粗）
    // 标签在左、金额在右（金额右端与下方重置时间、进度条右端严格对齐）
    '.ocgu-tip-bal{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:12px;font-weight:400;font-variant-numeric:tabular-nums}' +
    '.ocgu-tip-lb{font-weight:400}' +
    '.ocgu-tip-amt{font-weight:600}' +
    // 下拉多选（悬停浮层余额数据）：details + summary，原生无状态，点面板外再点一次收起
    '.ocgu-dd{position:relative;display:inline-block;min-width:158px}' +
    '.ocgu-dd>summary{list-style:none;cursor:pointer;box-sizing:border-box;height:26px;line-height:24px;padding:0 24px 0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ocgu-dd>summary::-webkit-details-marker{display:none}' +
    // 摘要可能有多段（DS余额 + OCG配额剩余 + 用量预估走势）：限宽省略，避免把右侧控件撑太宽
    '.ocgu-dd>summary{max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ocgu-dd>summary::after{content:"";position:absolute;right:9px;top:10px;width:6px;height:6px;border-right:1.5px solid var(--dsw-alias-label-tertiary);border-bottom:1.5px solid var(--dsw-alias-label-tertiary);transform:rotate(45deg)}' +
    '.ocgu-dd[open]>summary{border-color:var(--dsw-alias-state-business-primary)}' +
    '.ocgu-dd-panel{position:absolute;right:0;top:calc(100% + 4px);z-index:30;min-width:100%;padding:4px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-base);box-shadow:0 8px 24px rgba(0,0,0,.16)}' +
    '.ocgu-dd-item{display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:6px;font-size:12px;color:var(--dsw-alias-label-primary);cursor:pointer;white-space:nowrap}' +
    '.ocgu-dd-item:hover{background:var(--dsw-alias-interactive-bg-hover)}' +
    '.ocgu-dd-item[data-disabled="1"]{opacity:.45;cursor:not-allowed}' +
    // 配额四行：标题用深色（primary），其余三行用浅色（secondary）；设置页那版字号更大
    '.ocgu-quota{display:flex;flex-direction:column;gap:1px;font-size:10.5px;font-weight:600;line-height:1.45;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}' +
    '.ocgu-quota-h{color:var(--dsw-alias-label-primary)}' +
    '.ocgu-quota-sub{font-weight:400}' +
    // 配额剩余标题下方的多模型明细：左名称、右剩余金额；行间用极淡短线分隔
    '.ocgu-quota-line{position:relative;display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:10.5px;font-weight:400;line-height:1.45;font-variant-numeric:tabular-nums}' +
    '.ocgu-quota-line+.ocgu-quota-line{padding-top:4px}' +
    '.ocgu-quota .ocgu-quota-h+.ocgu-quota-line{margin-top:3px}' +
    '.ocgu-quota-line+.ocgu-quota-line::before{content:"";position:absolute;left:2px;right:2px;top:1px;height:1px;background:color-mix(in srgb,var(--dsw-alias-border-l2) 60%,transparent);pointer-events:none}' +
    '.ocgu-quota-name{color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ocgu-quota-val{color:var(--dsw-alias-label-primary);font-weight:600;white-space:nowrap}' +
    // 设置页配额块：标题用字段标题样式（照搬），下面两行用小字样式并居中（由渲染层加 textAlign）
    '.ocgu-qset{display:flex;flex-direction:column;gap:5px;margin-top:10px}' +
    // 多模型配额：四列按各列最长内容 + 2 个字符间距对齐，整块仍居左（不用表格、不拉满整行）
    '.ocgu-qset-grid{display:grid;grid-template-columns:repeat(4,max-content);column-gap:2ch;row-gap:3px;align-items:baseline;justify-content:start;max-width:100%;overflow-x:auto;font-size:11.5px;line-height:1.45;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}' +
    '.ocgu-qset-row{display:contents}' +
    '.ocgu-qset-cell{white-space:nowrap}' +
    '.ocgu-qset-lb{color:var(--dsw-alias-label-tertiary)}' +
    // 行间短线：只在内容宽度内、左右各留 4px，不拉到卡片边缘
    '.ocgu-qset-sep{grid-column:1/-1;height:1px;margin:0 4px;background:color-mix(in srgb,var(--dsw-alias-border-l2) 60%,transparent);pointer-events:none}' +
    // 抓取失败点名报错：单行出品，浮层底部与设置页共用
    '.ocgu-errline{display:flex;align-items:baseline;gap:6px;font-size:9.5px;line-height:1.45;color:var(--dsw-alias-state-error-primary)}' +
    '.ocgu-errline svg{flex:none;transform:translateY(1px)}' +
    // 说明：金额显示计价币种 / 浮窗左侧余额数据 两个控件现在直接用标准 .ocgu-seg，
    // 与用量卡片里的「已使用 / 剩余」严格同高（同一套 padding 与字号）。
    // 配额参考模型下拉框
    '.ocgu-select{box-sizing:border-box;height:26px;padding:0 6px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:12px;cursor:pointer;max-width:260px}' +
    '.ocgu-select:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}' +
    // 余额与下方用量之间的区隔：通栏细线（负边距抵消浮层左右内边距）+ 用量小标题
    '.ocgu-tip-sep{height:1px;margin:0 -14px;background:var(--dsw-alias-border-l2)}' +
    '.ocgu-tip-row{display:flex;flex-direction:column;gap:4px}' +
    // 窗口名与重置时间同一行：名字左对齐、倒计时右对齐；不再占左侧字母列，进度条得以整幅拉长
    '.ocgu-tip-meta{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:10px}' +
    '.ocgu-tip-win{color:var(--dsw-alias-label-secondary)}' +
    // 进度条：240×10，宽度即浮层内容宽（左右留白＝浮层内边距，与边框等距）；数字钮绝对定位不被裁掉
    // 进度条不再定宽：随浮层（= 上半部分最长那行文本 + 左右等宽内边距）自适应；
    // 窗口名与倒计时在同一行 100% 宽里左右对齐，于是与进度条两端严格齐平。
    '.ocgu-tip-line{position:relative;display:flex;align-items:center;width:100%;height:18px}' +
    '.ocgu-tip-track{position:relative;flex:none;width:100%;height:12px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 22%,transparent);overflow:hidden}' +
    '.ocgu-tip-fill{position:absolute;left:0;top:0;bottom:0;overflow:hidden;border-radius:999px;background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));transition:width .45s cubic-bezier(.22,.9,.28,1)}' +
    '.ocgu-tip-fill[data-level="warn"]{background:var(--ocgu-c-bar-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-tip-fill[data-level="danger"]{background:var(--ocgu-c-bar-danger,var(--dsw-alias-state-error-primary))}' +
    '.ocgu-tip-fill[data-level="empty"]{background:var(--dsw-alias-label-tertiary)}' +
    // 流动高光：一点点动效（系统开了「减少动态效果」时自动关闭）
    // 光带宽度按「整条轨道」算（--ocgu-pct 是本条百分比），故三条扫过的距离与速度一致；
    // 早先用 inset:0 时宽度=已填充部分，7% 的短条只扫一小段，看起来像卡住。
    // 光带宽度按「整条轨道」算（--ocgu-pct 是本条百分比），故三条扫过的距离与速度一致；
    // 早先用 inset:0 时宽度=已填充部分，7% 的短条只扫一小段，看起来像卡住。
    '.ocgu-tip-fill::after{content:"";position:absolute;top:0;bottom:0;left:0;width:calc(100% * 100 / var(--ocgu-pct,100));background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--dsw-alias-label-primary-foreground) 40%,transparent),transparent);transform:translateX(-100%);animation:ocgu-shine 2.8s ease-in-out infinite}' +
    '@keyframes ocgu-shine{0%{transform:translateX(-100%)}55%,100%{transform:translateX(220%)}}' +
    // 圆形数字钮：贴住进度当前位置；轻薄质感 —— 半透明底 + 细描边 + 极轻投影，
    // 数字用主题前景色（浅色主题即黑色，深色主题自动变浅），不再随危险等级变色（等级由进度条本身表达）
    '.ocgu-tip-knob{position:absolute;top:50%;transform:translate(-50%,-50%);display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;font-size:8.5px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.2px;color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 86%,transparent);border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 72%,transparent);box-shadow:0 .5px 1.5px color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent);transition:left .45s cubic-bezier(.22,.9,.28,1);animation:ocgu-knob 3.6s ease-in-out infinite}' +
    '@keyframes ocgu-knob{0%,100%{box-shadow:0 .5px 1.5px color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent)}50%{box-shadow:0 1px 3px color-mix(in srgb,var(--dsw-alias-label-primary) 15%,transparent)}}' +
    '.ocgu-tip-cd{font-size:10px;color:var(--dsw-alias-label-tertiary)}' +
    '@media (prefers-reduced-motion:reduce){.ocgu-tip-fill::after,.ocgu-tip-knob{animation:none}.ocgu-tip[data-state="loading"],.ocgu-tip[data-state="ok"]{animation:none;border-color:var(--dsw-alias-state-success-primary)}.ocgu-tip[data-state="error"]{animation:none;border-color:var(--dsw-alias-state-error-primary)}}' +
    // 极简模式：三环嵌套（外 M / 中 W / 内 R），只比常规三环略大；余额取整后显示在环旁
    '.ocgu-nest{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;animation:ocgu-swap .3s cubic-bezier(.22,.9,.28,1)}' +
    '.ocgu-nest svg{position:absolute;inset:0;width:26px;height:26px;overflow:visible}' +
    '.ocgu-nest-track{fill:none;stroke-width:2.6;stroke:color-mix(in srgb,var(--ocgu-ring,var(--dsw-alias-label-tertiary)) 32%,transparent);transition:stroke .2s ease}' +
    '.ocgu-nest-track[data-level="ok"]{--ocgu-ring:var(--ocgu-c-ring,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-nest-track[data-level="warn"]{--ocgu-ring:var(--ocgu-c-ring-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-nest-track[data-level="danger"]{--ocgu-ring:var(--ocgu-c-ring-danger,var(--dsw-alias-state-error-primary))}' +
    '.ocgu-nest-track[data-level="empty"]{--ocgu-ring:color-mix(in srgb,var(--dsw-alias-label-secondary) 78%,transparent)}' +
    '.ocgu-nest-arc{fill:none;stroke-width:2.6;stroke-linecap:round;stroke:var(--ocgu-c-ring,var(--dsw-alias-state-success-primary));transition:stroke-dashoffset .35s cubic-bezier(.22,.9,.28,1),stroke .2s ease}' +
    '.ocgu-nest-arc[data-level="warn"]{stroke:var(--ocgu-c-ring-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-nest-arc[data-level="danger"]{stroke:var(--ocgu-c-ring-danger,var(--dsw-alias-state-error-primary))}' +
    '.ocgu-nest-arc[data-level="empty"]{stroke:var(--dsw-alias-label-tertiary)}' +
    '.ocgu-rmap-wrap{display:flex;align-items:center;gap:28px;flex-wrap:wrap}' +
    '.ocgu-rmap-segs{display:flex;flex-direction:column;gap:10px}' +
    '.ocgu-rmap-segrow{display:flex;align-items:center;gap:10px}' +
    '.ocgu-rmap-seglabel{flex:none;min-width:38px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}' +
    '.ocgu-rmap-preview{display:flex;flex-direction:column;gap:8px;align-items:flex-start}' +
    '.ocgu-rmap-cap{font-size:11px;letter-spacing:.3px;color:var(--dsw-alias-label-tertiary)}' +
    '.ocgu-rmap{display:flex;align-items:center;gap:18px}' +
    '.ocgu-rmap svg{display:block;overflow:visible}' +
    '.ocgu-rmap-legend{display:grid;grid-template-columns:11px auto 52px;column-gap:7px;row-gap:5px;align-items:center}' +
    '.ocgu-rmap-row{display:contents;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}' +
    '.ocgu-rmap-dot{width:7px;height:7px;border-radius:50%;display:block;justify-self:center}' +
    '.ocgu-rmap-row em{font-style:normal;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);text-align:right}' +
    // 浮窗大小拖动条
    '.ocgu-scale{display:flex;align-items:flex-start;gap:14px;flex:1 1 auto;min-width:220px;max-width:460px}' +
    '.ocgu-scale-track{position:relative;flex:1 1 auto;min-width:180px;padding:0 0 15px}' +
    '.ocgu-scale-input{width:100%;margin:0;height:16px;background:transparent;cursor:pointer;-webkit-appearance:none;appearance:none}' +
    '.ocgu-scale-input::-webkit-slider-runnable-track{height:4px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 34%,transparent)}' +
    '.ocgu-scale-input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:14px;height:14px;margin-top:-5px;border-radius:50%;background:var(--dsw-alias-brand-primary);box-shadow:0 1px 3px rgba(0,0,0,.35)}' +
    '.ocgu-scale-ticks{position:absolute;left:7px;right:7px;bottom:0;height:12px}' +
    '.ocgu-scale-tick{position:absolute;transform:translateX(-50%);font-size:10px;line-height:12px;white-space:nowrap;color:var(--dsw-alias-label-tertiary)}' +
    '.ocgu-scale-tick[data-on="1"]{color:var(--dsw-alias-label-primary)}' +
    '.ocgu-scale-tick::before{content:"";position:absolute;left:50%;top:-5px;width:1px;height:3px;background:currentColor;opacity:.5;transform:translateX(-50%)}' +
    '.ocgu-scale-val{flex:none;min-width:44px;text-align:right;font-size:12px;line-height:16px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}' +
    // 设置导航图标（两代宿主，同一字形）：
    // · 0.2.1 及更早：官方 settings.section 契约只投影 id/order/label，第三方分区一律戴默认齿轮，
    //   且齿轮是行内直接子 <svg> → 隐藏它，用 ::before + mask 画自己的「缺口环 + 中心点」。
    // · 0.2.2 起：宿主新增 settings.section.icon 槽位，默认图标被包进 <span class="…navIcon">；
    //   注册官方图标后宿主用我们的 svg 替换默认齿轮 → 此时只留宿主那份，不能再画 ::before（否则双图标）。
    '[data-ocgu-nav] > svg{display:none}' + // 旧宿主：默认齿轮是直接子 svg
    '[data-ocgu-nav]:not([data-ocgu-icon]) > span:first-child > svg{display:none}' + // 新宿主但图标槽位不可用：兜底隐藏包裹层里的默认齿轮
    '[data-ocgu-nav][data-ocgu-icon]::before{display:none}' + // 已注册官方图标：关掉旧的 mask 画法
    '[data-ocgu-nav]::before{content:"";flex:none;width:16px;height:16px;background-color:currentColor;-webkit-mask-image:url("' + NAV_MASK + '");mask-image:url("' + NAV_MASK + '");-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;-webkit-mask-size:16px 16px;mask-size:16px 16px}' +
    // OCG 三组迷你圆环：环盒 20px（视觉环 24px，上下各溢出 2px，落在 5px 内边距里）、环心数字 9.5px ——
    // 两位数百分比在环心也不拥挤；环外不再单列 R/W/M 标签（省掉三个字母位，浮窗更短）。
    // 完整口径仍在 aria-label / title / 设置页。
    '.ocgu-mini-group{display:inline-flex;align-items:center;margin-right:3px;animation:ocgu-swap .3s cubic-bezier(.22,.9,.28,1)}' +
    '.ocgu-mini-group:last-child{margin-right:0}' +
    '.ocgu-mini-ring{position:relative;flex:none;display:inline-flex;width:18px;height:18px}' +
    '.ocgu-mini-ring svg{position:absolute;left:50%;top:50%;width:21px;height:21px;transform:translate(-50%,-50%);overflow:visible}' +
    '.ocgu-mini-ring-track{fill:none;stroke:color-mix(in srgb,var(--ocgu-ring) 32%,transparent);stroke-width:3.2;transition:stroke .2s ease}' +
    '.ocgu-mini-ring-arc{fill:none;stroke:var(--ocgu-ring);stroke-width:3.2;stroke-linecap:round;transition:stroke-dashoffset .35s cubic-bezier(.22,.9,.28,1),stroke .2s ease}' +
    // 环心数字：绝对定位不参与行高；tabular-nums 让数值变化时不抖；颜色跟环同色（一眼成套）。
    // 9.5px/-.3px 是环内径(≈17.8px)的上限，两位数百分比正好放得下
    '.ocgu-mini-ring-val{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:8.5px;line-height:1;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.3px;white-space:nowrap;color:var(--ocgu-ring);animation:ocgu-num .28s ease}' +
    // 用量分级配色（红绿灯，一色两用）：剩余 >20% 绿、<=20% 琥珀、<=5% 红。
    // 剩余弧 = 该色满不透明；底盘（已消耗部分）= 同色 32% 透明。
    '.ocgu-mini-ring[data-level="ok"]{--ocgu-ring:var(--ocgu-c-ring,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-mini-ring[data-level="warn"]{--ocgu-ring:var(--ocgu-c-ring-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-mini-ring[data-level="danger"]{--ocgu-ring:var(--ocgu-c-ring-danger,var(--dsw-alias-state-error-primary))}' +
    '.ocgu-mini-ring[data-level="empty"]{--ocgu-ring:color-mix(in srgb,var(--dsw-alias-label-secondary) 78%,transparent)}' +
    // 设置页的横向进度条继续用 .ocgu-fill（同一套分级配色）
    '.ocgu-fill[data-level="ok"]{background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-fill[data-level="warn"]{background:var(--ocgu-c-bar-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-fill[data-level="danger"]{background:var(--ocgu-c-bar-danger,var(--dsw-alias-state-error-primary))}' +
    // ---------- 配色（3.5.0）----------
    // 选择器：一排圆点（正常 / 警告 / 危险），点圆点直接打开浏览器原生取色面板，改色即时生效；
    // 预览区三种形态共用同一组 CSS 变量（--ocgu-c-ring* / --ocgu-c-bar*），改色即时可见。
    '.ocgu-color-dots{display:flex;align-items:flex-start;gap:18px}' +
    '.ocgu-color-dotitem{display:flex;flex-direction:column;align-items:center;gap:6px}' +
    '.ocgu-color-chip{box-sizing:border-box;position:relative;display:inline-flex;width:24px;height:24px;flex:none;border-radius:50%;corner-shape:round;border:1px solid var(--dsw-alias-border-l2);cursor:pointer;overflow:hidden}' +
    '.ocgu-color-chip:focus-within{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}' +
    // 原生取色器铺满整个圆点且完全透明：点圆点就等于点它，弹出浏览器自带的取色面板
    '.ocgu-color-native{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;opacity:0;cursor:pointer}' +
    '.ocgu-color-cap{font-size:11px;line-height:14px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}' +
    '.ocgu-color-cap[data-on="1"]{color:var(--dsw-alias-label-secondary)}' +
    '.ocgu-cprev{display:flex;align-items:flex-start;gap:26px;flex-wrap:wrap}' +
    '.ocgu-cprev-item{display:flex;flex-direction:column;align-items:center;gap:7px}' +
    // 等高容器：三种形态的图形在 64px 内垂直居中，于是三张图的水平中线严格一致
    '.ocgu-cprev-figure{display:flex;align-items:center;justify-content:center;height:64px}' +
    '.ocgu-cprev-inline{display:flex;align-items:center;gap:7px;height:30px}' +
    '.ocgu-cprev-cap{font-size:11px;color:var(--dsw-alias-label-tertiary)}' +
    '.ocgu-cprev-card{display:flex;align-items:center;gap:7px;height:30px;padding:0 10px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1)}' +
    // 条状进度条缩短到 120px：这一行还要放得下走势图预览（四图并排不拥挤）
    '.ocgu-cprev-bars{display:flex;flex-direction:column;gap:6px;width:120px}' +
    // 走势图预览：实际段跟随条状正常色、预计段固定橙，与真实图表同源
    '.ocgu-cprev-pace{position:relative;width:124px;height:54px}' +
    '.ocgu-cprev-pace>svg{position:absolute;left:0;right:0;top:0;bottom:0;width:100%;height:100%;display:block;overflow:visible}' +
    '.ocgu-cprev-pace-line{fill:none;stroke-width:1.6;vector-effect:non-scaling-stroke}' +
    '.ocgu-cprev-pace-line[data-kind="actual"]{stroke:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-cprev-pace-line[data-kind="forecast"]{stroke:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-cprev-pace-area[data-kind="actual"]{fill:color-mix(in srgb,var(--ocgu-c-bar,var(--dsw-alias-state-success-primary)) 12%,transparent)}' +
    '.ocgu-cprev-pace-area[data-kind="forecast"]{fill:color-mix(in srgb,var(--ocgu-c-bar,var(--dsw-alias-state-success-primary)) 12%,transparent)}' +
    '.ocgu-cprev-pace-limit{position:absolute;left:0;right:0;top:0;border-top:1px dashed color-mix(in srgb,var(--dsw-alias-label-tertiary) 55%,transparent)}' +
    '.ocgu-cprev-pace-dot{position:absolute;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-2)}' +
    '.ocgu-cprev-pace-dot[data-kind="forecast"]{background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-cprev-track{height:8px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 22%,transparent);overflow:hidden}' +
    '.ocgu-cprev-fill{height:100%;border-radius:999px;background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-cprev-ring{fill:none;stroke:var(--ocgu-c-ring,var(--dsw-alias-state-success-primary));stroke-linecap:round}' +
    '.ocgu-cprev-ring-track{fill:none;stroke:color-mix(in srgb,var(--ocgu-cprev,var(--dsw-alias-label-tertiary)) 32%,transparent)}' +
    '.ocgu-cprev-ring-track[data-level="normal"]{--ocgu-cprev:var(--ocgu-c-ring,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-cprev-ring-track[data-level="warn"]{--ocgu-cprev:var(--ocgu-c-ring-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-cprev-ring-track[data-level="danger"]{--ocgu-cprev:var(--ocgu-c-ring-danger,var(--dsw-alias-state-error-primary))}' +
    '.ocgu-cprev-num{font-size:8px;font-weight:600;fill:var(--ocgu-c-ring,var(--dsw-alias-state-success-primary))}' +
    // 预览里三档颜色与实际一致：正常 / 警告 / 危险
    '.ocgu-cprev-fill[data-level="warn"]{background:var(--ocgu-c-bar-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-cprev-fill[data-level="danger"]{background:var(--ocgu-c-bar-danger,var(--dsw-alias-state-error-primary))}' +
    '.ocgu-cprev-ring[data-level="warn"]{stroke:var(--ocgu-c-ring-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-cprev-ring[data-level="danger"]{stroke:var(--ocgu-c-ring-danger,var(--dsw-alias-state-error-primary))}' +
    '.ocgu-cprev-num[data-level="warn"]{fill:var(--ocgu-c-ring-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-cprev-num[data-level="danger"]{fill:var(--ocgu-c-ring-danger,var(--dsw-alias-state-error-primary))}' +
    // ---------- 本期订阅预计用量走势（3.6.0）----------
    // 结构：标题 / 绘图区（SVG 折线 + 100% 虚线 + 今天竖线 + 两个圆点）/ 日期轴；
    // 左侧留 30px 给 0% / 100% 刻度，横轴全部用百分比定位，设置页与悬停浮层共用同一套样式。
    '.ocgu-pace{display:flex;flex-direction:column;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}' +
    // 浮层里的走势图是独立模块：与上方进度条用统一的 .ocgu-tip-sep 分隔，自身不再画顶边
    '.ocgu-pace[data-compact="1"]{gap:10px;margin-top:0;padding-top:0;border-top:0}' +
    '.ocgu-pace-head{display:flex;align-items:baseline;gap:0;flex-wrap:wrap}' +
    '.ocgu-pace-title{font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary)}' +
    '.ocgu-pace-renews{font-size:11px;line-height:16px;margin-left:4px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}' +
    // 浮层里与上方两行余额完全同字号/同颜色/同字重（12px / label-primary / 400）
    '.ocgu-pace[data-compact="1"] .ocgu-pace-title{font-size:12px;line-height:16px;font-weight:400;color:var(--dsw-alias-label-primary)}' +
    '.ocgu-pace[data-compact="1"] .ocgu-pace-renews{font-size:12px;line-height:16px;font-weight:400}' +
    '.ocgu-pace-plot{position:relative;margin-left:30px}' +
    '.ocgu-pace[data-compact="1"] .ocgu-pace-plot{margin-left:24px}' +
    // 裁剪到绘图区内：折线/面积的半宽描边不会越过外框，边框永远压在走势图之上
    '.ocgu-pace-svg{position:absolute;left:0;right:0;top:0;bottom:0;width:100%;height:100%;display:block;overflow:hidden}' +
    '.ocgu-pace-line{fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}' +
    // 实际段跟随用户配色（正常档 = 条状进度色），预计段固定橙色（暂不开放自定义，与官方一致）
    // 两段同色（= 条状进度 / 走势图配色），预计段用虚线区分；
    // pathLength=100 让虚线密度按百分比走，不会随容器宽度忽长忽短。
    '.ocgu-pace-line[data-kind="actual"]{stroke:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary))}' +
    '.ocgu-pace-line[data-kind="forecast"]{stroke:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary))}' +
    // 虚线端头改平头：圆头会把 1.6px 的线加长 1.6px，gap 小于 stroke 宽度时虚线会糊成实线
    '.ocgu-pace-line[data-kind="forecast"]{stroke-linecap:butt}' +
    '.ocgu-pace-area[data-kind="actual"]{fill:color-mix(in srgb,var(--ocgu-c-bar,var(--dsw-alias-state-success-primary)) 12%,transparent)}' +
    '.ocgu-pace-area[data-kind="forecast"]{fill:color-mix(in srgb,var(--ocgu-c-bar,var(--dsw-alias-state-success-primary)) 12%,transparent)}' +
    '.ocgu-pace-limit{position:absolute;left:0;right:0;border-top:1px dashed color-mix(in srgb,var(--dsw-alias-label-tertiary) 55%,transparent);z-index:2}' +
    // 横坐标实线：把斜线起点与浅色面积「兜住」，否则小图里视觉上会显得整张图是歪的
    // 横坐标实线：把斜线起点与浅色面积「兜住」，否则小图里视觉上会显得整张图是歪的。
    // 注意不要用 border-l2（只有 ~9% 黑，白底几乎看不见）；用 tertiary 文字色混 55%，
    // 深浅主题下都是清晰但不过分抢眼的一条基准线。
    '.ocgu-pace-xaxis{position:absolute;left:0;right:0;height:0;border-top:1px solid color-mix(in srgb,var(--dsw-alias-label-tertiary) 55%,transparent);z-index:2}' +
    // 左右两条竖实线：与底边同色，把图表区域闭合起来
    '.ocgu-pace-vaxis{position:absolute;top:0;bottom:0;width:0;border-left:1px solid color-mix(in srgb,var(--dsw-alias-label-tertiary) 55%,transparent);z-index:2}' +
    '.ocgu-pace-today{position:absolute;top:0;bottom:0;border-left:1px dashed color-mix(in srgb,var(--dsw-alias-label-tertiary) 45%,transparent)}' +
    '.ocgu-pace-tick{position:absolute;left:-30px;width:26px;text-align:right;font-size:9px;line-height:10px;color:var(--dsw-alias-label-tertiary);transform:translateY(-50%);font-variant-numeric:tabular-nums}' +
    '.ocgu-pace[data-compact="1"] .ocgu-pace-tick{left:-24px;width:21px}' +
    '.ocgu-pace-dot{position:absolute;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-2)}' +
    '.ocgu-pace-fc{position:absolute;right:0;font-size:11px;line-height:12px;font-weight:600;color:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));transform:translateY(-100%);font-variant-numeric:tabular-nums;white-space:nowrap}' +
    // 超额时标签从「百分比」变成「耗尽日期」，字号略小
    '.ocgu-pace-fc[data-kind="date"]{font-size:10px;font-weight:500}' +
    '.ocgu-pace[data-compact="1"] .ocgu-pace-fc{font-size:10px}' +
    '.ocgu-pace-axis{position:relative;height:13px;margin-left:30px;font-size:9.5px;line-height:13px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}' +
    '.ocgu-pace[data-compact="1"] .ocgu-pace-axis{margin-left:24px;font-size:9px}' +
    '.ocgu-pace-date{position:absolute;top:0;white-space:nowrap}' +
    // 预留区：正常时百分比放在图表右侧一列，超额时耗尽日期放在图表上方一行，避免压住图线或跑出外框
    '.ocgu-pace-body{display:flex;align-items:flex-start}' +
    '.ocgu-pace-body>.ocgu-pace-plot{flex:1;min-width:0}' +
    '.ocgu-pace-side{position:relative;flex:none;width:38px;align-self:flex-start}' +
    '.ocgu-pace-sideval{position:absolute;left:auto;right:6px;font-size:11px;line-height:12px;font-weight:600;color:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right;transform:translateY(-50%)}' +
    // 紧凑版（悬停浮层）：同样的预留行/列，只是字号与间距缩小
    '.ocgu-pace[data-compact="1"] .ocgu-pace-sideval{font-size:10px;line-height:11px}' +
    '.ocgu-pace[data-compact="1"] .ocgu-pace-toprow{height:13px;margin:0 0 1px 24px}' +
    '.ocgu-pace[data-compact="1"] .ocgu-pace-topdate{font-size:9.5px;line-height:13px}' +
    '.ocgu-pace[data-side="1"] .ocgu-pace-axis{margin-right:38px}' +
    '.ocgu-pace-toprow{position:relative;height:15px;margin:0 0 2px 30px}' +
    '.ocgu-pace-topdate{position:absolute;top:0;font-size:10.5px;line-height:15px;font-weight:600;color:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));white-space:nowrap;transform:translateX(-100%)}' +
    // 悬停：竖向参考线 + 折线上的黄点 + 按天预估浮窗（只挂在设置页版本上，浮窗里的紧凑版不启用）
    '.ocgu-pace-plot[data-interactive="1"]{cursor:crosshair}' +
    '.ocgu-pace-hoverline{position:absolute;top:0;bottom:0;border-left:1px dashed color-mix(in srgb,var(--dsw-alias-label-tertiary) 55%,transparent);pointer-events:none}' +
    '.ocgu-pace-hoverdot{position:absolute;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-2);pointer-events:none}' +
    '.ocgu-pace-tip{position:absolute;z-index:3;display:flex;flex-direction:column;gap:6px;min-width:172px;padding:9px 11px;border-radius:12px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);box-shadow:0 6px 20px rgba(0,0,0,.16);pointer-events:none;white-space:nowrap}' +
    '.ocgu-pace-tip-h{font-size:11px;line-height:15px;color:var(--dsw-alias-label-secondary)}' +
    '.ocgu-pace-tip-row{display:flex;align-items:center;gap:8px;font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-primary)}' +
    '.ocgu-pace-tip-ico{width:3px;height:11px;border-radius:2px;background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));flex:none}' +
    '.ocgu-pace-tip-lb{flex:1}' +
    '.ocgu-pace-tip-val{font-weight:600;font-variant-numeric:tabular-nums}' +
    // ---------- 设置页：用量行 ----------
    '.ocgu-row{display:flex;flex-direction:column;gap:6px}' +
    '.ocgu-row-top{display:flex;align-items:baseline;gap:10px}' +
    '.ocgu-row-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}' +
    // 百分比定宽右对齐 + tabular-nums：三行的数字成列
    '.ocgu-row-pct{flex:none;min-width:38px;text-align:right;font-size:13px;line-height:18px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);animation:ocgu-fade .26s ease}' +
    // 进度槽 6 → 8px：槽底比纯 border-l1 更有「槽」感，又不抢眼
    '.ocgu-row-track{position:relative;height:8px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-border-l1) 82%,var(--dsw-alias-bg-base));overflow:hidden}' +
    // 设置页进度条：与浮层同款（绿色填充 + 常驻光带，一直循环）
    '.ocgu-row-fill{position:absolute;left:0;top:0;bottom:0;overflow:hidden;border-radius:999px;background:var(--ocgu-c-bar,var(--dsw-alias-state-success-primary));transition:width .45s cubic-bezier(.22,.9,.28,1)}' +
    '.ocgu-row-fill[data-level="warn"]{background:var(--ocgu-c-bar-warn,var(--dsw-alias-state-warn-primary))}' +
    '.ocgu-row-fill[data-level="danger"]{background:var(--ocgu-c-bar-danger,var(--dsw-alias-state-error-primary))}' +
    '.ocgu-row-fill[data-level="empty"]{background:var(--dsw-alias-label-tertiary)}' +
    '.ocgu-row-fill::after{content:"";position:absolute;top:0;bottom:0;left:0;width:calc(100% * 100 / var(--ocgu-pct,100));background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--dsw-alias-label-primary-foreground) 40%,transparent),transparent);transform:translateX(-100%);animation:ocgu-shine 2.8s ease-in-out infinite}' +
    // 倒计时在标题行、百分比左侧：不换行、随标签挤压让位
    '.ocgu-row-reset{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}' +
    // ---------- 设置页：开关 —— 逐行照抄宿主控件 ----------
    // DSH 官方对插件的指引原文：插件自绘控件应「copy markup, CSS, and behavior from the primitive」，
    // 类名换成自己的前缀、只保留 --dsw-alias-* 令牌，并保留 role="switch" + aria-checked 等行为。
    // 开关尺寸与配色只能取宿主的这几个令牌：brand-primary 是高对比中性色（浅色＝近黑 / 深色＝近白），
    // 若拿它当 OFF 轨道、再把手柄写死成白色，深色主题下就是白底白柄（手柄隐形）。正解是：
    //   ON  轨道 = brand-primary（浅色＝近黑 / 深色＝近白），手柄 = label-primary-foreground（与轨道反色）
    //   OFF 轨道 = border-l3（浅色 #0000001f / 深色 #ffffff29），手柄 = switch-thumb
    '.ocgu-switch{box-sizing:border-box;position:relative;flex:0 0 auto;width:36px;height:20px;padding:2px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l3);cursor:pointer;-webkit-appearance:none;appearance:none}' +
    '.ocgu-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary)}' +
    '.ocgu-switch:disabled{cursor:default;opacity:.5}' +
    '.ocgu-switch:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}' +
    '.ocgu-thumb{display:block;width:16px;height:16px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-label-primary-foreground);transition:transform .12s ease}' +
    '.ocgu-switch[aria-checked="false"] .ocgu-thumb{background:var(--dsw-alias-switch-thumb)}' +
    '.ocgu-switch[aria-checked="true"] .ocgu-thumb{transform:translate(16px)}' +
    // ---------- 设置页：字段 / 控件（逐个照抄宿主 CSS-module 原文，类名前缀换成 ocgu-）----------
    // 字段版式：**左侧 = 「标题(+徽章) + 描述」紧凑块（标题→描述仅 2px）**，**右侧 = 控件贴右**，
    // 整行用 align-items:center 让左右两块垂直居中对齐 —— 一行就是一行。
    // 提示放在右侧组里、控件之前：行高由控件(28px)决定，提示(18px)不改变行高 → 零位移。
    // 窄面板（右侧组放不下）时右侧组整体换行，margin-left:auto 仍保持贴右。
    '.ocgu-field{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px;padding:12px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}' +
    '.ocgu-field-main{display:flex;flex-direction:column;gap:2px;flex:1 1 220px;min-width:0}' +
    '.ocgu-field-titlerow{display:flex;align-items:center;gap:8px;min-width:0}' +
    '.ocgu-field-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;line-height:1.5;color:var(--dsw-alias-label-primary)}' +
    '.ocgu-field-right{display:flex;align-items:center;gap:10px;flex:none;margin-left:auto}' +
    // 分段控件（二选一 / 多选一）：所有实例共用一块「滑动滑块」——由 <Seg> 组件量出选中项后写 transform/width
    '.ocgu-seg{position:relative;display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:9px;background:var(--dsw-alias-interactive-bg-hover)}' +
    '.ocgu-seg-ind{position:absolute;top:2px;left:0;width:0;height:calc(100% - 4px);border-radius:7px;background:var(--dsw-alias-bg-base);box-shadow:0 1px 2px rgba(0,0,0,.10);opacity:0;z-index:0;pointer-events:none;will-change:transform,width;transition:transform .24s cubic-bezier(.22,.61,.36,1),width .24s cubic-bezier(.22,.61,.36,1),opacity .12s linear}' +
    '.ocgu-seg-item{position:relative;z-index:1;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:1;padding:5px 10px;border-radius:7px;cursor:pointer;transition:color .18s ease}' +
    '.ocgu-seg-item[data-on="1"]{color:var(--dsw-alias-label-primary);font-weight:500}' +
    '.ocgu-field-control{display:flex;align-items:center;flex-wrap:wrap;gap:8px}' +
    // 块布局（两把 Key 用）：标题/描述独占一行，控件行**通栏** —— 输入框左到头、右到按钮（自己撑满）
    '.ocgu-field[data-layout="block"] .ocgu-field-main{flex:1 1 100%}' +
    '.ocgu-field[data-layout="block"] .ocgu-field-right{flex:1 1 100%;margin-left:0}' +
    '.ocgu-field[data-layout="block"] .ocgu-field-control{flex:1 1 auto;min-width:0}' +
    '.ocgu-field[data-layout="block"] .ocgu-input{flex:1 1 auto;min-width:120px}' +
    // 分组标题行（标题在左；右侧 = 时间/提示 + 操作按钮，如「OpenCode Go 用量详情」那一行）
    '.ocgu-subrow{display:flex;align-items:center;gap:12px;margin:24px 0 2px}' +
    '.ocgu-subrow .ocgu-sub{margin:0;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.ocgu-subrow-right{display:flex;align-items:center;gap:10px;flex:none}' +
    '.ocgu-subrow-right .ocgu-msg{max-width:none}' +
    // 标签栏：左侧三个标签（复用 .ocgu-seg 分段控件），右侧常驻「恢复默认设置」+ 结果提示
    '.ocgu-tabs{display:flex;align-items:center;gap:12px;margin:22px 0 16px}' +
    // 防横向溢出：flex 子项默认 min-width:auto，英文长文案会把整行撑出容器
    '.ocgu-field,.ocgu-field-main,.ocgu-field-right,.ocgu-field-control,.ocgu-tabs,.ocgu-seg{min-width:0}' +
    '.ocgu-field[data-layout="inline"]>.ocgu-field-main{flex:1 1 auto}' +
    // 说明文字过长时：主列变窄并自动换行，右侧控件留在同一行（不再整行折行把行撑高）
    '.ocgu-field[data-layout="inline"]{flex-wrap:nowrap}' +
    '.ocgu-field[data-layout="inline"] .ocgu-hint{white-space:normal;overflow-wrap:anywhere}' +
    '.ocgu-field[data-layout="inline"]>.ocgu-field-right{flex:0 0 auto;margin-left:auto}' +
    '.ocgu-field[data-layout="inline"] .ocgu-field-title{white-space:normal}' +
    '.ocgu-tabs .ocgu-seg{flex:0 0 auto;gap:4px;padding:2px}' +
    // 嵌入插件管理器的 Bundle 设置页签时：去掉外层标题，标签与字段在窄栏内允许换行
    '.ocgu-embedded{width:100%;min-width:0}' +
    '.ocgu-embedded>.ocgu-tabs{flex-wrap:wrap;margin-top:0}' +
    '.ocgu-embedded .ocgu-field[data-layout="inline"]{flex-wrap:wrap}' +
    // 标签：更宽、高度压到与「恢复默认设置」按钮等高（按钮 28px = 24px 标签 + 上下各 2px 容器内边距）
    '.ocgu-tabs .ocgu-seg-item{height:24px;padding:0 22px;font-size:13px;line-height:1;border-radius:7px}' +
    '.ocgu-tabs .ocgu-msg{margin-left:auto}' +
    // ── 切换动效 ──
    // ① 标签文字略加粗（底色由通用 .ocgu-seg-ind 滑块承担）
    '.ocgu-tabs .ocgu-seg-item[data-on="1"]{font-weight:600}' +
    // ② 面板内容入场：淡入 + 轻微上移（仅切换时挂载，因此每次切换都会播一次）
    '.ocgu-tabpane{animation:ocgu-tab-in .22s cubic-bezier(.22,.61,.36,1) both}' +
    '@keyframes ocgu-tab-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    // ③ 尊重系统「减少动态效果」
    '@media (prefers-reduced-motion: reduce){.ocgu-seg-ind{transition:none}.ocgu-tabpane{animation:none}}' +    // 侧栏入口开关：位于三个标签与「恢复默认设置」之间，靠左紧凑排布
    '.ocgu-tabs-toggle{display:inline-flex;align-items:center;gap:8px;margin-left:4px}' +
    '.ocgu-tabs-label{font-size:12.5px;line-height:1;color:var(--dsw-alias-label-secondary);white-space:nowrap}' +
    // 侧栏入口打开后的整页面板：居中单列、与设置页同宽
    // 整页容器：逐条对齐宿主官方页面骨架（asar 内 .V7pFBG_page / .pageHead）：
    //   官方 = 外层 flex 列 + align-items:center + 左右 padding clamp(24px,4vw,48px)，子项 width:100%/max-width:960px，
    //   页头 padding-top:28px。这样侧栏页与其他官方页（插件 / 自动化任务）左右边界、留白完全一致。
    '.ocgu-page{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;width:100%;padding:28px clamp(24px,4vw,48px) 48px;overflow:auto}' +
    '.ocgu-page>*{box-sizing:border-box;width:100%;max-width:960px;min-width:0}' +
    // 标题行（标题 + 右侧图标按钮）
    '.ocgu-title-row{display:flex;align-items:center;gap:10px}' +
    // 标题右侧的版本号小字
    '.ocgu-ver{font-size:10.5px;font-weight:400;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;letter-spacing:.2px}' +
    // 无边框图标按钮（标题右侧）：默认透明无框，hover 只给一点底色
    '.ocgu-iconbtn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:6px;transition:background-color .18s ease,color .18s ease}' +
    '.ocgu-iconbtn:hover{background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 12%,transparent);color:var(--dsw-alias-label-primary)}' +
    '.ocgu-iconbtn svg{display:block}' +
    // 悬浮窗总开关关闭时：下辖条目整行变灰且不可操作
    '.ocgu-field[data-disabled="1"]{opacity:.45}' +
    '.ocgu-field[data-disabled="1"] .ocgu-field-control{pointer-events:none}' +
    // 宿主 checkbox 模块原文：checkbox{inline-flex;gap:6px;cursor:pointer}
    //   input{flex:0 0 auto;width:16px;height:16px;margin:0;accent-color:brand-primary}
    //   input:focus-visible{outline:focus-ring;outline-offset:2px}  :has(input:disabled){opacity:.5}
    //   （字号跟本行控件对齐用 12px，其余照抄）
    '.ocgu-check{display:inline-flex;align-items:center;gap:6px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);cursor:pointer;white-space:nowrap}' +
    '.ocgu-check input{flex:0 0 auto;width:16px;height:16px;margin:0;accent-color:var(--dsw-alias-brand-primary);cursor:inherit}' +
    '.ocgu-check input:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}' +
    '.ocgu-check:has(input:disabled){cursor:default;opacity:.5}' +
    // 宿主 button 模块原文：base{gap:4px;border:none;border-radius:radius-md;font-size:14px;line-height:22px;padding:0 14px}
    //   sm{height:28px;font-size:12px;line-height:18px;padding:0 10px;border-radius:radius-sm}
    //   primary{background:button-primary-fill;color:label-primary-foreground} outline{border:.5px solid border-l3}
    //   ghost:hover{background:interactive-bg-hover}     （设置页用 sm 尺寸）
    '.ocgu-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:28px;padding:0 10px;border:none;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:12px;line-height:18px;font-weight:500;white-space:nowrap;cursor:pointer;transition:background-color .12s ease,opacity .12s ease}' +
    '.ocgu-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}' +
    '.ocgu-btn:disabled{opacity:.5;cursor:default}' +
    '.ocgu-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}' +
    '.ocgu-btn[data-kind="primary"]{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}' +
    '.ocgu-btn[data-kind="primary"]:hover:not(:disabled){background:var(--dsw-alias-button-primary-fill);opacity:.9}' +
    '.ocgu-btn[data-kind="outline"]{border:.5px solid var(--dsw-alias-border-l3)}' +
    // 宿主把「清空 / 重置」这类次要动作做成无边框小字（原文：_reset_{border:none;background:none;padding:0;font-size:12px;color:label-secondary}）
    '.ocgu-btn[data-kind="link"]{height:auto;padding:0;border:none;background:none;font-size:12px;color:var(--dsw-alias-label-secondary)}' +
    '.ocgu-btn[data-kind="link"]:hover:not(:disabled){background:none;color:var(--dsw-alias-label-primary)}' +
    // 用量页的「手动刷新」：链接样式 + 重点色（品牌蓝，与进度条同色；带兜底值防令牌缺失）
    '.ocgu-btn[data-kind="link"][data-accent="1"]{color:var(--dsw-alias-brand-primary,#4d6bfe);font-weight:500}' +
    '.ocgu-btn[data-kind="link"][data-accent="1"]:hover:not(:disabled){color:var(--dsw-alias-brand-primary,#4d6bfe);opacity:.82;text-decoration:underline}' +
    '.ocgu-btn[data-kind="link"][data-accent="1"]:disabled{opacity:.5}' +
    // 导出配置确认弹窗（fixed 覆盖整个视口；面板用宿主层级底色）
    '.ocgu-modal-mask{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.42)}' +
    '.ocgu-modal{box-sizing:border-box;width:min(440px,100%);padding:18px 20px 16px;border-radius:14px;border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);box-shadow:0 18px 48px rgba(0,0,0,.28)}' +
    '.ocgu-modal-title{font-size:14px;line-height:22px;font-weight:600;margin-bottom:8px}' +
    '.ocgu-modal-body{font-size:12.5px;line-height:1.75;color:var(--dsw-alias-label-secondary);margin-bottom:16px}' +
    '.ocgu-modal-p{margin:0 0 6px;padding:0}' +
    '.ocgu-modal-p:last-child{margin-bottom:0}' +
    '.ocgu-modal-p[data-em="1"]{font-weight:600;color:var(--dsw-alias-label-primary)}' +
    '.ocgu-modal-actions{display:flex;justify-content:flex-end;gap:8px}' +
    '.ocgu-input{box-sizing:border-box;height:28px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;line-height:1.5;outline:none;transition:border-color .12s ease}' +
    '.ocgu-input::placeholder{color:var(--dsw-alias-label-tertiary)}' +
    '.ocgu-input:focus{border-color:var(--dsw-alias-border-l3);outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}' +
    // 结果提示：单行、超长省略号截断（不换行、不挤压控件），出现时轻微淡入
    '.ocgu-msg{flex:0 1 auto;min-width:0;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:1.5;color:var(--dsw-alias-state-success-primary);animation:ocgu-msg-in .22s ease-out}' +
    '.ocgu-msg[data-tone="error"]{color:var(--dsw-alias-state-error-primary)}' +
    '.ocgu-msg[data-tone="muted"]{color:var(--dsw-alias-label-tertiary)}' +
    '@keyframes ocgu-msg-in{from{opacity:0}to{opacity:1}}' +
    '.ocgu-err{margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-state-error-primary)}' +
    '.ocgu-hint{margin:0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary)}' +
    // 页面标题：对齐官方「Agent 预设」那页的标题层级（大字号 + 加粗）
    '.ocgu-sec{font-size:20px;line-height:28px;font-weight:600;color:var(--dsw-alias-label-primary)}' +
    // 分组小标题（「OpenCode Go 用量详情」「设置」）：比字段标题(13/500)明显大一档且加粗
    '.ocgu-sub{font-size:15px;line-height:24px;font-weight:600;color:var(--dsw-alias-label-primary);margin:24px 0 2px}' +
    '.ocgu-card{border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);padding:14px 16px;background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-2))}' +
    // 宿主胶囊原文：_pill_{height:24px;padding:0 8px;border:none;border-radius:999px;corner-shape:round;font-size:12px;line-height:18px;color:label-secondary;background:bg-layer-2}
    '.ocgu-badge{display:inline-flex;align-items:center;flex:none;height:24px;padding:0 8px;border:none;border-radius:999px;corner-shape:round;font-size:12px;line-height:18px;white-space:nowrap;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2)}' +
    '.ocgu-badge[data-tone="ok"]{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,var(--dsw-alias-bg-layer-2))}' +
    '.ocgu-badge[data-tone="warn"]{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,var(--dsw-alias-bg-layer-2))}';

  // ---------- 通用工具 ----------
  // 读取本插件在 Loader 里的配置投影（宿主写入的派生快照也在这里）
  // Remote result compatibility: 0.2.x wraps calls in { ok, value, error };
  // 0.3.x generated Remote methods return the value directly and throw on failure.
  function remoteResult(res) {
    if (res && typeof res === 'object' && typeof res.ok === 'boolean') {
      return { ok: res.ok, value: res.value, error: res.error };
    }
    return { ok: true, value: res, error: null };
  }
  function readNs(remote) {
    if (!remote || !remote.settings) return Promise.resolve(null);
    return remote.settings.describe().then(function (res) {
      var out = remoteResult(res);
      if (!out.ok) return null;
      var value = out.value;
      var nss = (value && value.namespaces) || [];
      var i;
      for (i = 0; i < nss.length; i++) {
        if (nss[i] && nss[i].ns === NS) { nsRef = NS; return nss[i]; }
      }
      // 兜底：patch 行 id 与本文件声明不一致时，按 schema 特征认出自己
      for (i = 0; i < nss.length; i++) {
        var sc = nss[i] && nss[i].schema;
        var props = sc && sc.properties;
        if (props && props.usage && props.balance && props.keyStatus) {
          nsRef = nss[i].ns;
          return nss[i];
        }
      }
      return null;
    });
  }
  function nsValue(view) {
    return view && view.value && typeof view.value === 'object' ? view.value : {};
  }
  function updateNs(remote, view, patch, cb) {
    var rev = view && view.revision;
    var retryAfterConflict = function (msg) {
      readNs(remote).then(function (nv) {
        if (!nv) { cb(msg, null); return; }
        remote.settings.update(nsRef, patch, nv.revision).then(function (res2) {
          var out2 = remoteResult(res2);
          if (out2.ok) cb(null, out2.value);
          else cb((out2.error && out2.error.message) || '', null);
        }).catch(function (e2) { cb(String((e2 && e2.message) || e2), null); });
      }).catch(function () { cb(msg, null); });
    };
    remote.settings.update(nsRef, patch, rev).then(function (res) {
      var out = remoteResult(res);
      if (out.ok) { cb(null, out.value); return; }
      var msg = (out.error && out.error.message) || '';
      if (/revision|conflict/i.test(msg)) { retryAfterConflict(msg); return; }
      cb(msg, null);
    }).catch(function (e) {
      var msg = String((e && e.message) || e);
      // 0.3.x Remote 可能直接抛 revision/conflict，而不是返回 { ok:false }。
      if (/revision|conflict/i.test(msg)) { retryAfterConflict(msg); return; }
      cb(msg, null);
    });
  }
  function fmtTime(iso) {
    if (!iso) return '';
    // 语言无关的固定格式（与原先 zh-CN 数值格式一致），避免硬编码语言
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' '
      + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  function fmtRelative(iso, t) {
    t = t || tZh;
    if (!iso) return '--';
    var ts = Date.parse(iso);
    if (!isFinite(ts)) return t('rel.justNow');
    var diff = Date.now() - ts;
    if (diff < 60000) return t('rel.justNow');
    var mins = Math.floor(diff / 60000);
    if (mins < 60) return t('rel.min', { n: mins });
    var hours = Math.floor(mins / 60);
    if (hours < 24) return t('rel.hour', { n: hours });
    return t('rel.day', { n: Math.floor(hours / 24) });
  }
  // 各窗口的理论最长时长（分钟）：5 小时窗口尚未开始时，rolling.resetsAt 返回
  // “当前时刻 + 5 小时”（窗口开始后才固定）；服务端时间与客户端时钟的微小偏差
  // 可能让剩余时间略超上限，按窗口长度封顶，避免显示成「5 小时 1 分钟」或「7 天 1 小时」。
  var WINDOW_MAX_MINUTES = { rolling: 5 * 60, weekly: 7 * 24 * 60 };
  // 重置倒计时：由 resetsAt 现算，不依赖宿主再刷新。
  // 向上取整到分钟（而不是向下取整）：5 小时窗口尚未开始时，滚动 resetsAt 为
  // 「当前时间 + 5 小时」，会随刷新及服务端/客户端时钟偏差在 5 小时上下浮动；
  // 向下取整会在 5 小时与 4 小时 59 分钟之间反复横跳。向上取整并封顶后，
  // 只要剩余时间超过 4 小时 59 分，就稳定显示「5 小时」，
  // 整个第一分钟都不会再跳回 4 小时 59 分钟。
  function fmtCountdown(iso, t, kind) {
    t = t || tZh;
    if (!iso) return '';
    var ts = Date.parse(iso);
    if (!isFinite(ts)) return '';
    var ms = ts - Date.now();
    if (ms <= 0) return t('cd.soon');
    var mins = Math.ceil(ms / 60000);
    var maxMins = WINDOW_MAX_MINUTES[kind] || 0;
    if (maxMins > 0 && mins > maxMins) mins = maxMins;
    // 还剩不足 1 分钟时仍显示「1 分钟」，不显示「0 分钟后重置」。
    if (mins < 1) mins = 1;
    if (mins < 60) return t('cd.min', { n: mins });
    var hours = Math.floor(mins / 60);
    if (hours < 24) {
      return mins % 60 ? t('cd.hourMin', { h: hours, m: mins % 60 }) : t('cd.hour', { h: hours });
    }
    var days = Math.floor(hours / 24);
    return hours % 24 ? t('cd.dayHour', { d: days, h: hours % 24 }) : t('cd.day', { d: days });
  }
  function clampNum(v, min, max) {
    if (!isFinite(v)) return min;
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }
  // 进度口径（设置页可切换）：left = 剩余（默认），used = 已使用。
  // 内部数据始终是「已用」，这里只在显示层换算成当前口径的值与风险等级。
  function modeOf(value) {
    return value && value.percentMode === 'used' ? 'used' : 'left';
  }
  function dispOf(used, mode) {
    var u = clampNum(Number(used), 0, 100);
    if (mode === 'used') {
      return { value: Math.round(u), level: u >= 95 ? 'danger' : (u >= 80 ? 'warn' : 'ok') };
    }
    var l = Math.round(100 - u);
    return { value: l, level: l <= 5 ? 'danger' : (l <= 20 ? 'warn' : 'ok') };
  }

  // ---------- 配额参考 / 计价币种（浮层与设置页共用） ----------
  // 当前界面语言：用插件自己的字典反查（中文字典的取值含汉字），不依赖宿主暴露 locale id，
  // 也不绑定具体文案（改名不会踩坑）。
  function isZhLocale(t) {
    try { return /[\u4e00-\u9fa5]/.test(String(t('tab.usage'))); } catch (e) { return true; }
  }
  // 计价币种：auto = 中文 ¥ / 英文 ＄；cny / usd 为强制
  function currencyOf(value, t) {
    var m = String((value && value.currencyMode) || 'auto');
    if (m === 'cny' || m === 'usd') return m;
    return isZhLocale(t) ? 'cny' : 'usd';
  }
  function fxRateOf(value) {
    var r = Number(value && value.fxUsdCny);
    return r > 0 ? r : 6.69;
  }
  // 美元金额 → 当前显示币种文本
  function usdText(value, t, usd) {
    if (!isFinite(usd)) return '--';
    var cur = currencyOf(value, t);
    var n = cur === 'cny' ? usd * fxRateOf(value) : usd;
    return (cur === 'cny' ? '¥' : '$') + n.toFixed(2);
  }
  // 人民币金额 → 当前显示币种文本
  function cnyText(value, t, cny) {
    if (!isFinite(cny)) return '--';
    var cur = currencyOf(value, t);
    var n = cur === 'usd' ? cny / fxRateOf(value) : cny;
    return (cur === 'cny' ? '¥' : '$') + n.toFixed(2);
  }
  // 余额文本：接口给的是 ¥，按显示币种换算（非 CNY 币种原样显示，避免二次换算）
  function curBalanceText(value, t) {
    var b = (value && value.balance) || {};
    var n = Number(b.totalBalance);
    var cur = String(b.currency || 'CNY').toUpperCase();
    if (cur !== 'CNY') return currencySymbol(b.currency || 'CNY') + (isFinite(n) ? n : '--');
    return isFinite(n) ? cnyText(value, t, n) : '¥--';
  }
  function goModelList(value) {
    var list = value && Array.isArray(value.goModels) ? value.goModels : [];
    return list.filter(function (m) { return m && m.id; });
  }
  // 月度「已使用」百分比：官方接口的 percent 恒为「已用」（进度口径只影响面板显示，不改数据）
  function monthlyUsedPct(value) {
    var u = (value && value.usage && value.usage.monthly) || {};
    var pct = Number(u.percent);
    if (!isFinite(pct)) pct = 0;
    return clampNum(pct, 0, 100);
  }
  // 配额折算：Go 档月度配额（美元）× 月度已用百分比
  var QUOTA_MAX_MODELS = 5;
  var DEFAULT_QUOTA_MODEL_ID = 'deepseek-v4.1-flash';
  // 选中的参考模型 id 列表：优先 quotaRefModels，其次旧单值 quotaRefModel，最后默认 DS V4.1 Flash
  function quotaModelIds(value) {
    var out = [];
    var arr = value && Array.isArray(value.quotaRefModels) ? value.quotaRefModels : [];
    for (var i = 0; i < arr.length && out.length < QUOTA_MAX_MODELS; i++) {
      var id = String(arr[i] || '');
      if (id && out.indexOf(id) < 0) out.push(id);
    }
    if (out.length) return out;
    return [String((value && value.quotaRefModel) || DEFAULT_QUOTA_MODEL_ID)];
  }
  function quotaModels(value) {
    var list = goModelList(value);
    var byId = {};
    for (var i = 0; i < list.length; i++) byId[list[i].id] = list[i];
    var ids = quotaModelIds(value), out = [];
    for (var j = 0; j < ids.length; j++) if (byId[ids[j]]) out.push(byId[ids[j]]);
    // 未选中任何模型 / 选中的 id 全部失效：优先回退到默认 DS V4.1 Flash，其次列表第一个
    if (!out.length && list.length) {
      var def = null;
      for (var k = 0; k < list.length; k++) if (list[k].id === DEFAULT_QUOTA_MODEL_ID) { def = list[k]; break; }
      out.push(def || list[0]);
    }
    return out.slice(0, QUOTA_MAX_MODELS);
  }
  function quotaForModel(value, model) {
    var q = model ? Number(model.go) : NaN;
    var used = monthlyUsedPct(value);
    var hasQuota = isFinite(q) && q > 0;
    return {
      model: model, id: model ? model.id : '', quota: q, usedPct: used, hasQuota: hasQuota,
      used: hasQuota ? q * used / 100 : NaN,
      left: hasQuota ? q * (1 - used / 100) : NaN
    };
  }
  // 浮窗左侧配额剩余：只显示用户单选的那个模型；失效/未选时回退到第一个已选模型
  function pillQuotaModelOf(value) {
    var models = quotaModels(value);
    var want = String((value && value.pillQuotaModel) || '');
    for (var i = 0; i < models.length; i++) if (models[i].id === want) return models[i];
    return models[0] || null;
  }
  // 抓取失败清单：点名到具体数据源（用量 / 余额 / 汇率 / 模型表）
  function fetchErrors(value, t) {
    var out = [];
    if (!value) return out;
    if (value.usageError) out.push(t('err.usage'));
    if (value.balanceError) out.push(t('err.balance'));
    if (value.fxError) out.push(t('err.fx'));
    if (value.goModelsError) out.push(t('err.models'));
    return out;
  }
  // 数据来源说明（用于 tooltip）：实时值 / 内置快照 + 时间
  function quotaSrcHint(value, t) {
    var live = String((value && value.goModelsSource) || '') === 'live';
    var at = String((value && value.goModelsAt) || '');
    var shown = at ? (live ? fmtTime(at) : at) : '';
    var m = live ? t('quota.srcLive') : t('quota.srcSnapshot', { date: shown });
    var fxLive = String((value && value.fxSource) || '') === 'live';
    var rd = String((value && value.fxRateDate) || '');
    var fx = (fxLive ? t('quota.srcLive') : t('quota.srcSnapshot', { date: shown }))
      + (rd ? (isZhLocale(t) ? '，' : ', ') + t('quota.fxRateDate', { d: rd }) : '');
    return t('quota.monthSrc', { models: m, fx: fx, rate: fxRateOf(value).toFixed(4) });
  }
  // 配额四行文本（浮层与设置页共用同一份内容）：标题 / 参考模型 / 月配额 / 已消耗·剩余
  // 短时间戳：26/10/22 17:03:45（设置页小字用）
  function fmtStampShort(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return String(d.getFullYear()).slice(2) + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate())
      + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  // 抓取状态后缀：成功 / 失败（沿用兜底）
  function srcStatus(value, which, t) {
    var live = String((which === 'models' ? value.goModelsSource : value.fxSource) || '') === 'live';
    if (live) return t('quota.ok');
    return t(which === 'models' ? 'quota.staleModels' : 'quota.staleFx');
  }
  // 模型表 / 汇率小字（各自只讲自己，带更新时间与刷新结果）
  function quotaModelHint(value, t) {
    var at = String((value && value.goModelsAt) || '');
    if (!at) return t('quota.loading');
    return t('quota.hintModels', { t: fmtStampShort(at), rel: fmtRelative(at, t), status: srcStatus(value, 'models', t) });
  }
  function fxHint(value, t) {
    var at = String((value && value.fxAt) || '');
    return t('quota.hintFx', {
      rate: fxRateOf(value).toFixed(4),
      t: at ? fmtStampShort(at) : '--',
      rel: at ? fmtRelative(at, t) : '',
      status: at ? srcStatus(value, 'fx', t) : ''
    });
  }
  // 单个模型的金额三态：正常 / 免费 / 无限制
  function quotaTextsFor(value, t, model) {
    var q = quotaForModel(value, model);
    var usable = isFinite(q.quota) && q.quota > 0;
    var quotaStr = q.quota === -1 ? t('quota.unlimited') : (q.quota === 0 ? t('quota.free') : usdText(value, t, q.quota));
    return {
      q: q,
      quota: quotaStr,
      used: usable ? usdText(value, t, q.used) : '--',
      left: usable ? usdText(value, t, q.left) : '--'
    };
  }
  // 设置页配额：每个选中的参考模型一行，字段拆成四列供网格对齐
  function quotaSetRows(value, t) {
    if (!goModelList(value).length) return [];
    return quotaModels(value).map(function (m) {
      var a = quotaTextsFor(value, t, m);
      return { key: m.id, name: (m.name || m.id), quota: a.quota, used: a.used, left: a.left };
    });
  }
  // 浮层配额：每个选中的参考模型一行（左名称、右剩余金额）
  function quotaTipRows(value, t) {
    if (!goModelList(value).length) return [];
    return quotaModels(value).map(function (m) {
      var a = quotaTextsFor(value, t, m);
      return { key: m.id, name: (m.name || m.id), left: a.left };
    });
  }
  function currencySymbol(cur) {
    if (!cur || cur === 'CNY') return '¥';
    if (cur === 'USD') return '$';
    return cur + ' ';
  }
  // 手动刷新：递增 refreshRequest 触发宿主重新拉取（余额 + 用量同轮），
  // 然后轮询等待 lastUpdated 变化
  function requestRefresh(remote, view, opts) {
    var getRemote = (opts && typeof opts.getRemote === 'function') ? opts.getRemote : function () { return remote; };
    var currentRemote = function () {
      var r = null;
      try { r = getRemote(); } catch (e) { r = null; }
      return r || remote;
    };
    var finished = false;
    var pollTimer = null;
    var timeoutTimer = null;
    var finish = function (ok, msg, nv) {
      if (finished) return;
      finished = true;
      if (pollTimer !== null) clearInterval(pollTimer);
      if (timeoutTimer !== null) clearTimeout(timeoutTimer);
      if (nv && opts.onView) opts.onView(nv);
      if (opts.onDone) opts.onDone(ok, msg, nv);
    };
    if (opts.onStart) opts.onStart();
    // 手动刷新整体等待上限 20 秒（包含读取最新配置、写入 refreshRequest 与等待 lastUpdated）。
    timeoutTimer = setTimeout(function () {
      finish(false, ERR_TIMEOUT, null);
    }, 20000);
    readNs(currentRemote()).then(function (cur) {
      if (finished) return;
      var r = currentRemote();
      var base = cur || view || {};
      var before = nsValue(base).lastUpdated || '';
      var nextReq = (nsValue(base).refreshRequest || 0) + 1;
      updateNs(r, base, { refreshRequest: nextReq }, function (err, newView) {
        if (finished) return;
        if (err || !newView) {
          finish(false, err || '', null);
          return;
        }
        if (opts.onView) opts.onView(newView);
        pollTimer = setInterval(function () {
          readNs(currentRemote()).then(function (nv) {
            if (finished) return;
            // readNs 暂时拿不到快照时继续等，由整体 20 秒 timeoutTimer 收尾。
            if (!nv) return;
            var val = nsValue(nv);
            if (val.lastUpdated && val.lastUpdated !== before) {
              finish(!(val.usageError || val.balanceError), val.usageError || val.balanceError || '', nv);
            }
          }).catch(function () {});
        }, 600);
      });
    }).catch(function (e) {
      finish(false, String((e && e.message) || e), null);
    });
  }

  // ---------- 位置锚定引擎 ----------
  // 不记绝对坐标。松手时比较浮窗四边到各候选锚线的距离，取最近者，只记「锚线 + 偏移」；
  // 窗口或输入框尺寸变化时按锚线重算像素位置。
  // 水平锚线：输入框卡片左/右边（官方 InputBar 的 data-composer-card）、窗口左/右边
  // 垂直锚线：输入框卡片上/下边、窗口顶/底边
  function findComposerCard() {
    try {
      var el = document.querySelector('[data-composer-card]');
      if (!el || !el.getBoundingClientRect) return null;
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return r;
    } catch (e) { /* 查询失败则视为无卡片，退化为视口锚定 */ }
    return null;
  }
  // 拖放专用：只允许视口锚线。
  // 为什么不用卡片锚线：card-* 的偏移是相对「输入框卡片实时 rect」存的，而卡片的
  // 高度/位置会随聚焦、草稿行、提示行变化 → 松手后浮窗会被反算到别处（看起来像自己跳开）。
  // 视口边沿在一次会话里几乎不变 → 视口锚线才能做到「放哪儿就是哪儿」。
  // 旧配置里已存下的 card-* 仍由 resolvePos 正常渲染（向后兼容），只是不再产生新的。
  function pickViewAnchors(rect, vw, vh) {
    var xs = [
      { a: 'view-left', d: Math.abs(rect.left), o: rect.left },
      { a: 'view-right', d: Math.abs(vw - rect.right), o: rect.right - vw }
    ];
    var ys = [
      { a: 'view-top', d: Math.abs(rect.top), o: rect.top },
      { a: 'view-bottom', d: Math.abs(vh - rect.bottom), o: rect.bottom - vh }
    ];
    var bx = xs[0], by = ys[0], i;
    for (i = 1; i < xs.length; i++) if (xs[i].d < bx.d) bx = xs[i];
    for (i = 1; i < ys.length; i++) if (ys[i].d < by.d) by = ys[i];
    // 0.1px 精度：整数化会在松手后引入最多 0.5px 的位移（放大后可见的"抖一下"）
    var r1 = function (v) { return Math.round(v * 10) / 10; };
    return { widgetAnchorX: bx.a, widgetOffsetX: r1(bx.o), widgetAnchorY: by.a, widgetOffsetY: r1(by.o) };
  }
  function resolvePos(cfg, cardRect, node) {
    var vw = window.innerWidth || 0;
    var vh = window.innerHeight || 0;
    // 尺寸取「视觉尺寸」：缩放档位用 transform 实现，offsetWidth 不含变换，会算错右/下锚线
    var rect = (node && typeof node.getBoundingClientRect === 'function') ? node.getBoundingClientRect() : null;
    var w = rect ? rect.width : 0;
    var h = rect ? rect.height : 0;
    var ax = cfg.widgetAnchorX, ox = cfg.widgetOffsetX;
    var ay = cfg.widgetAnchorY, oy = cfg.widgetOffsetY;
    var x, y;
    // 卡片缺失（非会话面板）时退化为同名视口边缘
    if (ax === 'card-left') x = (cardRect ? cardRect.left : 0) + ox;
    else if (ax === 'card-right') x = (cardRect ? cardRect.right : vw) + ox - w;
    else if (ax === 'view-left') x = ox;
    else x = vw + ox - w;
    if (ay === 'card-top') y = (cardRect ? cardRect.top : 0) + oy - h;
    else if (ay === 'card-bottom') y = (cardRect ? cardRect.bottom : vh) + oy;
    else if (ay === 'view-top') y = oy;
    else y = vh + oy - h;
    return {
      x: clampNum(x, 4, Math.max(4, vw - w - 4)),
      y: clampNum(y, 4, Math.max(4, vh - h - 4))
    };
  }
  function anchorLabel(ax, ay, t) {
    t = t || tZh;
    var x = t('anchor.' + (typeof ax === 'string' && ax ? ax : 'view-right'));
    var y = t('anchor.' + (typeof ay === 'string' && ay ? ay : 'view-bottom'));
    return x + ' · ' + y;
  }
  // 默认位置 = 窗口左下角（贴左边 7px、距底 9.2px，即用户日常使用的位置）；
  // 「重置位置」与「恢复默认设置」都回到这里，resetAll 的 patch 直接复用本对象。
  var DEFAULT_ANCHORS = { widgetAnchorX: 'view-left', widgetOffsetX: 7, widgetAnchorY: 'view-bottom', widgetOffsetY: -9.2 };
  var REVEAL_MS = 3000;
  // 刷新超时的哨兵值：文案交给界面层按语言生成，helper 里不放中文（否则英文界面会中英混排）
  var ERR_TIMEOUT = '@timeout';
  // 设置页行内提示的停留时长：3 秒后自动消失（不留着占位、也不用用户手动清）
  var MSG_MS = 3000;
  // 自动刷新「更新中」相位的兜底时长：宿主单请求超时 20s（两个请求并行），超过这个时间说明
  // 这一轮不会回结果了（宿主提前返回 / 连接挂起），把流光收回，不能让一直转。
  var AUTO_LOADING_MAX_MS = 25000;
  // 迷你圆环几何：viewBox 24×24、r=10（描边 2.2 → 外径 22.2），周长即 dash 总长；
  // 弧长按剩余百分比取：strokeDashoffset = C × (1 - left/100)，剩余 0% 时偏移全长 = 不画。
  // （原 viewBox 18×18、r=8：环小、环心 8px 数字放两位数很挤，故整体放大）
  // 浮窗缩放档位：默认 1；小 0.9 / 大 1.1 / 更大 1.2 / 最大 1.3。
  // 用 CSS transform 对浮窗根元素整体缩放 —— 余额、三环、悬停浮层一起等比变化，无需改任何尺寸常量。
  // 档位（从左到右）：减小 20% / 减小 10% / 默认 / +15% / +30% / +50% / +75% / +100%
  var SCALE_STEPS = [0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2];
  var SCALE_DEFAULT_INDEX = 2;
  function scaleIndexOf(value) {
    var n = Number(value && value.widgetScale);
    if (!isFinite(n)) return SCALE_DEFAULT_INDEX;
    var best = SCALE_DEFAULT_INDEX, bestD = Infinity;
    for (var i = 0; i < SCALE_STEPS.length; i++) {
      var d = Math.abs(SCALE_STEPS[i] - n);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }
  function scaleOf(value) { return SCALE_STEPS[scaleIndexOf(value)]; }
  var RING_BOX = 24;
  var RING_MID = RING_BOX / 2;
  var RING_R = 10;
  var RING_C = 2 * Math.PI * RING_R;
  // 三个窗口的展示口径：浮窗只放得下 1 个字符的短标签（R = Rolling / 5 小时、W = 本周、M = 本月），
  // 完整口径在 aria-label / 浮窗 title / 设置页标题里
  // 浮窗只在环心显示剩余百分比（不再在环外单列 R/W/M 标签，浮窗更短）
  var WINDOWS = [
    { key: 'rolling', mini: 'R' },
    { key: 'weekly', mini: 'W' },
    { key: 'monthly', mini: 'M' }
  ];

  // ---------- 文案（中英双语）----------
  // 官方「外部客户端插件」写法：注册 slot 时带 locale: NS，组件即从框架拿到 t 席位；
  // 字典用 ctx.locale.register(NS, localeId, dict) 注册（挂载时做，见 apply 末尾）；
  // label 用 () => locale.bind(NS)(key) 以便跟随语言切换重新求值。
  var LOCALE_NS = 'opencode-go-usage';
  var I18N = {
    zh: {
      'win.rolling': '5 小时',
      'win.weekly': '本周',
      'win.monthly': '本月',
      'unit.minute': '分钟',
      'btn.save': '保存',
      'btn.clear': '清空',
      'btn.resetPos': '重置位置',
      'btn.atDefault': '已在默认位置',
      'title.resetPos': '把浮窗放回默认位置（窗口左下角）',
      'btn.resetAll': '恢复默认设置',
      'title.resetAll': '一键恢复：已使用 / 5 分钟 / 极简模式 / 不显示余额 / 左下角默认位置',
      'aria.widget': '显示浮窗',
      'label.minimal': '极简模式',
      'title.minimal': '三环嵌套（R / W / M），余额取整显示在环旁',
      'tip.balanceLabel': 'DeepSeek账户余额：',
      // ── 配额参考（按 Go 档月度配额 × 月度已用百分比折算）──
      'msg.keyTooLong': 'Key 过长（最多 512 个字符）',
      'quota.title': 'OpenCode Go 套餐配额',
      'usage.barsTitle': '用量进度条',
      'quota.colModel': '模型：',
      'quota.colQuota': '总配额：',
      'quota.colUsed': '消耗换算：',
      'quota.colLeft': '剩余换算：',
      'quota.tipLeftLabel': 'OpenCode Go配额剩余换算：',
      'quota.unlimited': '无限制',
      'quota.free': '免费',
      'quota.loading': '配额数据获取中…',
      'quota.pick': '配额参考模型选择（最多 5 个）',
      'quota.hintModels': '模型表更新时间：{t}（{rel}）{status}',
      'quota.hintFx': '1 USD = {rate} CNY，{t}（{rel}）{status}',
      'quota.ok': '，刷新成功',
      'quota.staleModels': '，刷新失败（沿用内置快照）',
      'quota.staleFx': '，刷新失败（沿用内置汇率）',
      'quota.srcLive': '实时数据',
      'quota.srcSnapshot': '内置快照 {date}',
      'quota.monthSrc': '模型表：{models}；汇率：{fx}（1 USD = {rate} CNY）',
      'quota.fxRateDate': '汇率数据日期 {d}',
      'field.currency': '金额显示计价币种',
      'cur.auto': '自动',
      'cur.cny': '¥ 人民币',
      'cur.usd': '$ 美元',
      'cur.autoHint': '自动：中文界面 ¥ / 英文界面 ＄',
      // ── 抓取失败点名报错（浮层底部 / 设置页手动刷新左侧）──
      'err.prefix': '数据获取失败：',
      'err.usage': 'OCG 用量',
      'err.balance': 'DeepSeek 官方余额',
      'err.fx': '汇率（已用内置汇率）',
      'err.models': '模型列表及配额（已用内置快照）',
      'float.groupTitle': 'OpenCode Go · {win}（{mini}）',
      'float.ring': 'OpenCode Go {win} {mode} {pct}%',
      'float.ringEmpty': 'OpenCode Go {win}（暂无数据）',
      'float.noKey': '未配置 API Key：可在设置 → OCG 余量查询 里填写，或写入 DSH 凭据库（点击刷新，拖动可移动位置）',
      'float.failed': '刷新失败：{err}（点击重试，拖动可移动位置）',
      'rel.justNow': '刚刚更新',
      'rel.min': '{n} 分钟前',
      'rel.hour': '{n} 小时前',
      'rel.day': '{n} 天前',
      'cd.soon': '即将重置',
      'cd.min': '{n} 分钟后重置',
      'cd.hour': '{h} 小时后重置',
      'cd.hourMin': '{h} 小时 {m} 分后重置',
      'cd.day': '{d} 天后重置',
      'cd.dayHour': '{d} 天 {h} 小时后重置',
      'cd.unknown': '重置时间未知',
      'cd.status': ' · 状态：{s}',
      'anchor.card-left': '输入框左侧',
      'anchor.card-right': '输入框右侧',
      'anchor.view-left': '窗口左边',
      'anchor.view-right': '窗口右边',
      'anchor.card-top': '输入框上方',
      'anchor.card-bottom': '输入框下方',
      'anchor.view-top': '窗口顶部',
      'anchor.view-bottom': '窗口底部',
      'settings.title': 'OCG 余量查询',
      'settings.intro': 'OpenCode Go 的 5 小时 / 本周 / 本月用量。点击浮窗即刷新，拖动可移动位置。',
      'tab.usage': '用量数据',
      'tab.widget': '浮窗管理',
      'tab.color': '配色设置',
      'tab.general': '通用设置',
      'sec.apiKey': 'API Key',
      'sec.settings': '设置',
      'field.sidebarEntry.hint': '开启后插件设置菜单会出现在 DSH 侧边栏上，默认关闭',
      'field.restoreDefaults': '恢复默认设置',
      'field.restoreDefaults.hint': '恢复所有设置为默认状态',
      'field.exportConfig': '导出配置',
      'field.exportConfig.hint': '把当前全部设置保存为 JSON 文件；文件不包含任何 API Key',
      'btn.export': '导出',
      'field.importConfig': '导入配置',
      'field.importConfig.hint': '选择之前导出的 JSON，一次性恢复全部设置；API Key 不会被导入',
      'btn.import': '选择文件',
      'dlg.export.title': '导出前请注意',
      'dlg.export.body1': '导出的文件只包含界面设置，不包含任何 API Key ——',
      'dlg.export.body2': '即使你手动填写过覆盖用的 Key，也不会被导出，请自己做好备份！',
      'dlg.export.body3': '导入后 Key 需要重新填写，或自动调用 DSH 凭据库里的那份。',
      'dlg.export.confirm': '仍要导出',
      'dlg.cancel': '取消',
      'msg.exportDone': '配置已导出',
      'msg.importDone': '已导入 {n} 项设置',
      'msg.importEmpty': '文件里没有可导入的设置项',
      'msg.importFailed': '导入失败：{err}',
      'msg.importTooLarge': '文件过大（上限 512 KB）',
      'msg.importBadShape': '文件格式不对：需要本插件导出的 JSON（settings 对象）',
      'aria.tabs': '设置分组',
      'title.console': '打开 OpenCode 账户页（opencode.ai/console）',      'field.widget.master': '浮窗总开关',
      'field.scale': '浮窗大小',
      'field.scale.hint': '拖动调整整体大小（默认 100%）；余额、三环与悬停浮层同比例缩放',
      'scale.default': '默认',
      'field.pillBalance': '在浮窗左侧显示余额',
      'field.pillBalance.hint': '在浮窗胶囊左侧显示一行余额；关闭后下一项一并收起',
      'field.pillBalanceSrc': '浮窗左侧余额数据',
      'field.pillBalanceSrc.hint': 'DS余额包含赠金',
      'field.pillQuotaModel': '左侧显示的配额模型',
      'field.pillQuotaModel.hint': '从已勾选的参考模型里单选一个；浮窗左侧立即切换',
      'field.ringMap': '三环显示数据',
      'field.ringMap.hint': '分别指定极简模式下外 / 中 / 内三环显示哪个窗口',
      'ring.outer': '外环',
      'ring.middle': '中环',
      'ring.inner': '内环',
      'ring.preview': '实时预览',
      'ring.none': '暂无数据',
      'ring.w.rolling': '5 小时',
      'ring.w.weekly': '本周',
      'ring.w.monthly': '本月',
      // 配色（3.5.0）
      'sec.color': '配色',
      'field.colorUnified': '统一配色',
      'field.colorUnified.hint': '开启时用一个颜色同时覆盖环状与条状进度；关闭后可分别设置',
      'field.colorAll': '自定义颜色',
      'field.colorRing': '环状进度颜色',
      'field.colorBar': '条状进度与走势图颜色',
      'field.colorReset': '恢复默认配色',
      'field.colorReset.hint': '把三个位置的颜色全部恢复为默认绿',
      'btn.colorReset': '恢复默认',
      'field.colorPreview': '配色预览',
      'field.colorPreview.hint': '下面四种形态随上面的选择即时变化',
      'color.rowHint': '自定义色只替换正常档；越过阈值仍按橙 / 红提示',
      'color.preview.normal': '非极简浮窗',
      'color.preview.minimal': '极简模式',
      'color.preview.bar': '条状进度',
      'color.preview.pace': '预计用量走势',
      'color.defaultValue': '默认绿',
      'color.useDefault': '用默认绿',
      'color.invalid': '颜色格式无效：支持 #RGB / #RRGGBB / rgb() / hsl()',
      'color.placeholder': '#22C55E 或 rgb(34,197,94) 或 hsl(142,71%,45%)',
      'color.open': '选择颜色',
      'color.presets': '常用颜色',
      'color.native': '打开系统取色器',
      'color.input': '颜色值输入',
      'color.hint': '支持 HEX / rgb() / hsl()；点色卡或系统取色器都能选',
      'msg.colorSet': '配色已更新',
      'msg.colorDefault': '已恢复该位置的默认绿',
      'msg.colorReset': '配色已全部恢复默认',
      'msg.colorUnifiedOn': '已开启统一配色',
      'msg.colorUnifiedOff': '已关闭统一配色（可分别设置两处颜色）',
      'color.normal': '正常',
      'color.warn': '警告',
      'color.danger': '危险',
      'field.colorDots': '进度颜色',
      'field.colorDots.hint': '三档颜色：正常 / 警告 / 危险；点色点打开取色面板',
      'field.colorOps': '配色操作',
      'field.colorOps.hint': '恢复默认，或让正常档跟随宿主主题色（警告 / 危险保持默认橙红）',
      'btn.followHost': '跟随宿主配色',
      'btn.following': '已跟随宿主',
      'msg.colorFollowOn': '正常档已跟随宿主主题色',
      'msg.colorFollowOff': '已取消跟随宿主主题色',
      'pill.srcDeepseek': 'DS余额',
      'pill.srcQuota': 'OCG配额剩余换算',
      'field.tipBalanceSrc': '鼠标悬停浮层数据控制',
      'field.tipBalanceSrc.hint': '全都不勾选时，浮层只显示三条进度条',
      'tip.chkDeepseek': 'DS余额',
      'tip.chkQuota': 'OCG配额剩余换算',
      'tip.chkPace': '预计用量走势',
      'tip.ddNone': '都不显示',
      'msg.pillSrcDeepseek': '浮窗左侧已显示 DS 余额',
      'msg.pillSrcQuota': '浮窗左侧已显示 OCG 配额剩余换算',
      'msg.pillQuotaModel': '浮窗左侧配额模型：{name}',
      'msg.tipData': '浮层数据：{list}',
      'msg.tipDataNone': '浮层数据：无（只显示进度条）',
      'field.minimal': '极简模式',
      'field.pos': '重置浮窗位置',
      'msg.minimalOn': '已开启极简模式',
      'msg.minimalOff': '已关闭极简模式',
      'aria.github': '打开 GitHub 项目主页',
      'settings.usageTitle': 'OpenCode Go 用量详情',
      'settings.lastUpdated': '上次更新：{time}（{rel}）',
      'settings.lastUpdatedEmpty': '上次更新：--',
      'settings.manualRefresh': '手动刷新',
      'settings.refreshTitle': '立即刷新余额与用量',
      'settings.refreshing': '刷新中…',
      'settings.updated': '已更新（{time}）',
      'settings.failed': '刷新失败：{err}',
      'settings.cardHint': '百分比为「剩余」：进度条 ≤20% 转警告色、≤5% 转危险色。',
      'settings.cardHintUsed': '百分比为「已使用」：进度条 ≥80% 转警告色、≥95% 转危险色。',
      'pace.title': '预计用量走势',
      'pace.renews': '（续费日期 {date}）',
      'pace.aria': '预计用量走势：已用 {used}%，按当前速度预计 {pct}%',
      'pace.ariaOver': '预计用量走势：已用 {used}%，预计 {date} 用满',
      'pace.tagForecast': '预计',
      'pace.tipForecast': '预计用量',
      'pace.tipDaily': '日均增长',
      'mode.used': '已使用',
      'mode.left': '剩余',
      'aria.mode': '用量进度口径',
      'settings.section': '设置',
      'field.interval': '自动刷新',
      'field.interval.hint': '自动刷新间隔（当前 {n} 分钟，0.5 ~ 1440）；手动刷新不受此限。',
      'field.interval.aria': '自动刷新间隔（分钟）',
      'field.widget.shown': '显示中（{anchor}）',
      'field.widget.hidden': '已隐藏（后台仍按间隔刷新）',
      'field.dsKey': 'DeepSeek API Key（可选覆盖）',
      'field.dsKey.hint': '留空 = 使用 DSH 凭据库的 DEEPSEEK_API_KEY · 当前 {mask}',
      'field.ocgKey': 'OpenCode Go API Key（可选覆盖）',
      'field.ocgKey.hint': '留空 = 使用 DSH 凭据库的 OPENCODE_GO_API_KEY · 当前 {mask}',
      'ph.key': 'sk-...（留空则不覆盖）',
      'msg.saveFailed': '保存失败：{err}',
      'msg.unknownErr': '未知错误',
      'msg.needKey': '请输入 Key 后再保存',
      'msg.keySaved': '{which} Key 已保存',
      'msg.cleared': '已清空，改用 DSH 凭据库',
      'msg.invalidMinutes': '请输入有效的分钟数（0.5 ~ 1440）',
      'msg.timeout': '刷新超时',
      'msg.intervalSet': '自动刷新间隔已设为 {n} 分钟',
      'msg.widgetShown': '浮窗已显示',
      'msg.widgetHidden': '浮窗已隐藏',
      'msg.balanceShown': '浮窗已显示余额',
      'msg.balanceHidden': '浮窗已隐藏余额',
      'msg.posReset': '浮窗已回到默认位置',
      'msg.resetAllDone': '已恢复默认设置',
      'field.sidebarEntry': '侧栏入口',
      'title.sidebarEntry': '在侧栏加一个入口，点它直接打开本插件的设置页（等同 dshmarket 的做法）',
      'msg.sidebarOn': '侧栏入口已开启',
      'msg.sidebarOff': '侧栏入口已关闭',
      'status.auto': '已自动读取',
      'status.manual': '手动配置',
      'status.loading': '检测中',
      'status.missing': '未配置',
      'label.float': 'OCG 余量浮窗'
    },
    en: {
      'win.rolling': 'Rolling',
      'win.weekly': 'Weekly',
      'win.monthly': 'Monthly',
      'unit.minute': 'min',
      'btn.save': 'Save',
      'btn.clear': 'Clear',
      'btn.resetPos': 'Reset position',
      'btn.atDefault': 'At default',
      'title.resetPos': 'Move the pill back to its default position (bottom-left of the window)',
      'btn.resetAll': 'Restore defaults',
      'title.resetAll': 'One-click defaults: Used / 5 min / Minimal / no balance / default bottom-left position',
      'aria.widget': 'Show floating pill',
      'label.minimal': 'Minimal',
      'title.minimal': 'Nested rings (R / W / M) with the rounded balance beside them',
      'tip.balanceLabel': 'DeepSeek account balance: ',
      // ── Quota reference (Go-tier monthly quota × monthly used percentage) ──
      'msg.keyTooLong': 'Key too long (512 characters max)',
      'quota.title': 'OpenCode Go plan quota',
      'usage.barsTitle': 'Usage progress bars',
      'quota.colModel': 'Model: ',
      'quota.colQuota': 'Total: ',
      'quota.colUsed': 'Used (converted): ',
      'quota.colLeft': 'Left (converted): ',
      'quota.tipLeftLabel': 'OpenCode Go quota left (converted): ',
      'quota.unlimited': 'Unlimited',
      'quota.free': 'Free',
      'quota.loading': 'Loading quota data…',
      'quota.pick': 'Quota reference models (up to 5)',
      'quota.hintModels': 'Model table updated: {t} ({rel}){status}',
      'quota.hintFx': '1 USD = {rate} CNY, {t} ({rel}){status}',
      'quota.ok': ', refresh ok',
      'quota.staleModels': ', refresh failed (bundled snapshot in use)',
      'quota.staleFx': ', refresh failed (bundled rate in use)',
      'quota.srcLive': 'live data',
      'quota.srcSnapshot': 'bundled snapshot {date}',
      'quota.monthSrc': 'Model table: {models}; rate: {fx} (1 USD = {rate} CNY)',
      'quota.fxRateDate': 'FX data date {d}',
      'field.currency': 'Amount display currency',
      'cur.auto': 'Auto',
      'cur.cny': '¥ CNY',
      'cur.usd': '$ USD',
      'cur.autoHint': 'Auto: ¥ in Chinese, $ in English',
      // ── Per-source fetch failures (popover footer / left of the manual refresh button) ──
      'err.prefix': 'Fetch failed: ',
      'err.usage': 'OCG usage',
      'err.balance': 'DeepSeek balance',
      'err.fx': 'exchange rate (bundled rate in use)',
      'err.models': 'model list & quota (bundled snapshot in use)',
      'float.groupTitle': 'OpenCode Go · {win} ({mini})',
      'float.ring': 'OpenCode Go {win} {mode} {pct}%',
      'float.ringEmpty': 'OpenCode Go {win} (no data)',
      'float.noKey': 'No API key configured: add one in Settings → OCG Usage, or put it in the DSH credential store (click to refresh, drag to move)',
      'float.failed': 'Refresh failed: {err} (click to retry, drag to move)',
      'rel.justNow': 'just now',
      'rel.min': '{n} min ago',
      'rel.hour': '{n} h ago',
      'rel.day': '{n} d ago',
      'cd.soon': 'resets soon',
      'cd.min': 'resets in {n} min',
      'cd.hour': 'resets in {h} h',
      'cd.hourMin': 'resets in {h} h {m} min',
      'cd.day': 'resets in {d} d',
      'cd.dayHour': 'resets in {d} d {h} h',
      'cd.unknown': 'reset time unknown',
      'cd.status': ' · status: {s}',
      'anchor.card-left': 'left of the composer',
      'anchor.card-right': 'right of the composer',
      'anchor.view-left': 'window left',
      'anchor.view-right': 'window right',
      'anchor.card-top': 'above the composer',
      'anchor.card-bottom': 'below the composer',
      'anchor.view-top': 'window top',
      'anchor.view-bottom': 'window bottom',
      'settings.title': 'OCG Usage',
      'settings.intro': 'OpenCode Go usage for the Rolling, weekly and monthly windows. Click the pill to refresh; drag it to move.',
      'tab.usage': 'Usage data',
      'tab.widget': 'Floating pill',
      'tab.color': 'Colour settings',
      'tab.general': 'General',
      'sec.apiKey': 'API Key',
      'sec.settings': 'Settings',
      'field.sidebarEntry.hint': 'When enabled, the plugin also gets an entry in the DSH sidebar; off by default',
      'field.restoreDefaults': 'Restore defaults',
      'field.restoreDefaults.hint': 'Restore every setting to its default value',
      'field.exportConfig': 'Export configuration',
      'field.exportConfig.hint': 'Save all current settings as a JSON file; the file contains no API keys',
      'btn.export': 'Export',
      'field.importConfig': 'Import configuration',
      'field.importConfig.hint': 'Pick a previously exported JSON to restore every setting; API keys are never imported',
      'btn.import': 'Choose file',
      'dlg.export.title': 'Before you export',
      'dlg.export.body1': 'The exported file only contains interface settings — no API keys at all.',
      'dlg.export.body2': 'Keys you typed yourself as overrides are left out too, so back your keys up yourself!',
      'dlg.export.body3': 'After importing, keys have to be entered again, or the plugin falls back to the one in the DSH credential store automatically.',
      'dlg.export.confirm': 'Export anyway',
      'dlg.cancel': 'Cancel',
      'msg.exportDone': 'Configuration exported',
      'msg.importDone': 'Imported {n} settings',
      'msg.importEmpty': 'No importable settings found in that file',
      'msg.importFailed': 'Import failed: {err}',
      'msg.importTooLarge': 'The file is too large (512 KB limit)',
      'msg.importBadShape': 'Wrong file format: expected the JSON exported by this plugin (a settings object)',
      'aria.tabs': 'Settings groups',
      'title.console': 'Open the OpenCode account page (opencode.ai/console)',
      'field.widget.master': 'Floating pill',
      'field.scale': 'Pill size',
      'field.scale.hint': 'Drag to scale the whole pill (100% is the default); balance, rings and hover popover scale together',
      'scale.default': 'Default',
      'field.pillBalance': "Show a balance on the pill's left",
      'field.pillBalance.hint': 'One balance line on the left of the pill; turning it off also collapses the row below',
      'field.pillBalanceSrc': 'Pill left-side balance data',
      'field.pillBalanceSrc.hint': 'The DS balance includes bonus credit',
      'field.pillQuotaModel': 'Quota model shown on the pill',
      'field.pillQuotaModel.hint': 'Pick one of the selected reference models; the pill switches immediately',
      'field.ringMap': 'Ring data mapping',
      'field.ringMap.hint': 'Choose which window each outer / middle / inner ring shows in minimal mode',
      'ring.outer': 'Outer',
      'ring.middle': 'Middle',
      'ring.inner': 'Inner',
      'ring.preview': 'Live preview',
      'ring.none': 'No data',
      'ring.w.rolling': '5 hours',
      'ring.w.weekly': 'Weekly',
      'ring.w.monthly': 'Monthly',
      // Colours (3.5.0)
      'sec.color': 'Colours',
      'field.colorUnified': 'Unified colour',
      'field.colorUnified.hint': 'One colour overrides both ring and bar progress; turn it off to set them separately',
      'field.colorAll': 'Custom colour',
      'field.colorRing': 'Ring progress colour',
      'field.colorBar': 'Bar progress & forecast chart colour',
      'field.colorReset': 'Restore default colours',
      'field.colorReset.hint': 'Reset all three positions back to the default green',
      'btn.colorReset': 'Restore',
      'field.colorPreview': 'Colour preview',
      'field.colorPreview.hint': 'The four states below update live with your choice',
      'color.rowHint': 'Custom colours only replace the normal tier; thresholds still turn amber / red',
      'color.preview.normal': 'Regular pill',
      'color.preview.minimal': 'Minimal mode',
      'color.preview.bar': 'Bar progress',
      'color.preview.pace': 'Usage forecast',
      'color.defaultValue': 'Default green',
      'color.useDefault': 'Use default green',
      'color.invalid': 'Invalid colour: use #RGB / #RRGGBB / rgb() / hsl()',
      'color.placeholder': '#22C55E or rgb(34,197,94) or hsl(142,71%,45%)',
      'color.open': 'Choose a colour',
      'color.presets': 'Common colours',
      'color.native': 'Open the system colour picker',
      'color.input': 'Colour value',
      'color.hint': 'HEX / rgb() / hsl() all work; pick a swatch or use the system picker',
      'msg.colorSet': 'Colour updated',
      'msg.colorDefault': 'This position is back to the default green',
      'msg.colorReset': 'All colours restored to default',
      'msg.colorUnifiedOn': 'Unified colour on',
      'msg.colorUnifiedOff': 'Unified colour off — ring and bar can now differ',
      'color.normal': 'Normal',
      'color.warn': 'Warning',
      'color.danger': 'Danger',
      'field.colorDots': 'Progress colours',
      'field.colorDots.hint': 'Three tiers: normal / warning / danger — click a dot to open the picker',
      'field.colorOps': 'Colour actions',
      'field.colorOps.hint': 'Restore defaults, or let the normal tier follow the host accent (warning / danger keep their default amber / red)',
      'btn.followHost': 'Follow host colours',
      'btn.following': 'Following host',
      'msg.colorFollowOn': 'Normal tier now follows the host accent',
      'msg.colorFollowOff': 'Stopped following the host accent',
      'pill.srcDeepseek': 'DS balance',
      'pill.srcQuota': 'OCG quota left (converted)',
      'field.tipBalanceSrc': 'Hover popover data control',
      'field.tipBalanceSrc.hint': 'With nothing ticked the popover shows only the three progress bars',
      'tip.chkDeepseek': 'DS balance',
      'tip.chkQuota': 'OCG quota',
      'tip.chkPace': 'Usage forecast',
      'tip.ddNone': 'None',
      'msg.pillSrcDeepseek': 'Pill left now shows the DS balance',
      'msg.pillSrcQuota': 'Pill left now shows the converted OCG quota left',
      'msg.pillQuotaModel': 'Pill quota model: {name}',
      'msg.tipData': 'Popover data: {list}',
      'msg.tipDataNone': 'Popover data: none (progress bars only)',
      'field.minimal': 'Minimal mode',
      'field.pos': 'Reset the pill position',
      'msg.minimalOn': 'Minimal mode on',
      'msg.minimalOff': 'Minimal mode off',
      'aria.github': 'Open the GitHub project page',
      'settings.usageTitle': 'OpenCode Go usage details',
      'settings.lastUpdated': 'Last updated: {time} ({rel})',
      'settings.lastUpdatedEmpty': 'Last updated: --',
      'settings.manualRefresh': 'Refresh now',
      'settings.refreshTitle': 'Refresh balance and usage now',
      'settings.refreshing': 'Refreshing…',
      'settings.updated': 'Updated ({time})',
      'settings.failed': 'Refresh failed: {err}',
      'settings.cardHint': 'Percentages are “left”: the bar turns warning colour at ≤20% and danger colour at ≤5%.',
      'settings.cardHintUsed': 'Percentages are “used”: the bar turns warning colour at ≥80% and danger colour at ≥95%.',
      'pace.title': 'Usage forecast',
      'pace.renews': '(Renews {date})',
      'pace.aria': 'Usage forecast: {used}% used, on pace for {pct}%',
      'pace.ariaOver': 'Usage forecast: {used}% used, projected to hit 100% on {date}',
      'pace.tagForecast': 'Forecast',
      'pace.tipForecast': 'Forecast',
      'pace.tipDaily': 'Daily average',
      'mode.used': 'Used',
      'mode.left': 'Left',
      'aria.mode': 'Usage progress basis',
      'settings.section': 'Settings',
      'field.interval': 'Auto-refresh',
      'field.interval.hint': 'Auto-refresh interval (currently {n} min, 0.5–1440); manual refresh is not limited by this.',
      'field.interval.aria': 'Auto-refresh interval (minutes)',
      'field.widget.shown': 'Shown ({anchor})',
      'field.widget.hidden': 'Hidden (still refreshing on schedule)',
      'field.dsKey': 'DeepSeek API key (optional override)',
      'field.dsKey.hint': 'Empty = use DEEPSEEK_API_KEY from the DSH credential store · current {mask}',
      'field.ocgKey': 'OpenCode Go API key (optional override)',
      'field.ocgKey.hint': 'Empty = use OPENCODE_GO_API_KEY from the DSH credential store · current {mask}',
      'ph.key': 'sk-... (empty = keep current)',
      'msg.saveFailed': 'Save failed: {err}',
      'msg.unknownErr': 'unknown error',
      'msg.needKey': 'Enter a key before saving',
      'msg.keySaved': '{which} key saved',
      'msg.cleared': 'Cleared — using the DSH credential store',
      'msg.invalidMinutes': 'Enter a valid number of minutes (0.5–1440)',
      'msg.timeout': 'refresh timed out',
      'msg.intervalSet': 'Auto-refresh interval set to {n} min',
      'msg.widgetShown': 'Floating pill shown',
      'msg.widgetHidden': 'Floating pill hidden',
      'msg.balanceShown': 'Balance shown on the pill',
      'msg.balanceHidden': 'Balance hidden from the pill',
      'msg.posReset': 'Pill moved back to its default position',
      'msg.resetAllDone': 'Defaults restored',
      'field.sidebarEntry': 'Sidebar entry',
      'title.sidebarEntry': 'Add a row to the sidebar that opens this plugin\'s settings page directly',
      'msg.sidebarOn': 'Sidebar entry enabled',
      'msg.sidebarOff': 'Sidebar entry disabled',
      'status.auto': 'Read automatically',
      'status.manual': 'Set manually',
      'status.loading': 'Checking',
      'status.missing': 'Not configured',
      'label.float': 'OCG usage pill'
    }
  };
  // 极简模板翻译：{name} 占位；取不到键时回落中文，再取不到就返回键名
  function makeT(dict) {
    return function (key, params) {
      var s = dict[key];
      if (s === undefined) s = I18N.zh[key];
      if (s === undefined) return key;
      if (params) {
        s = s.replace(/\{(\w+)\}/g, function (m, k) {
          return params[k] === undefined || params[k] === null ? m : String(params[k]);
        });
      }
      return s;
    };
  }
  var tZh = makeT(I18N.zh);
  function winName(w, t) { return t('win.' + w.key); }
  var EMPTY_WINDOW = { status: '', percent: 0, resetsAt: '' };
  function windowOf(usage, key) {
    var w = usage && typeof usage === 'object' ? usage[key] : null;
    if (!w || typeof w !== 'object') return EMPTY_WINDOW;
    return {
      status: typeof w.status === 'string' ? w.status : '',
      percent: isFinite(w.percent) ? Math.min(100, Math.max(0, w.percent)) : 0,
      resetsAt: typeof w.resetsAt === 'string' ? w.resetsAt : ''
    };
  }
  // ---------- 本期订阅预计用量走势（3.6.0）----------
  // 官方控制台「Go usage · Renews … · On pace for N%」的取数逻辑：续费日 = monthly.resetsAt
  // （实测该字段就是控制台显示的续费瞬间），本期起始 = 续费日往前推一个月；
  // 按「(0,0) → (今天, 当前已用%)」直线外推到续费日即得预计用量，不需要历史每日数据。
  function paceOf(usage) {
    var m = windowOf(usage, 'monthly');
    var end = Date.parse(m.resetsAt || '');
    if (!isFinite(end)) return null;
    var endD = new Date(end);
    var startD = new Date(end);
    var day = startD.getDate();
    startD.setDate(1);
    startD.setMonth(startD.getMonth() - 1);
    // 月末回退：3/31 往前一个月没有 2/31，取该月最后一天
    var dim = new Date(startD.getFullYear(), startD.getMonth() + 1, 0).getDate();
    startD.setDate(Math.min(day, dim));
    var start = startD.getTime();
    var span = end - start;
    if (!(span > 0)) return null;
    var now = Math.min(Math.max(Date.now(), start), end);
    var frac = (now - start) / span;
    var used = clampNum(Number(m.percent), 0, 100);
    // 本期刚开端时分母极小，外推会放大成离谱数字：<1% 进度不显示预计段
    if (frac < 0.01) {
      return { start: startD, end: endD, now: now, frac: frac, used: used, forecast: null, overshoot: false, xEnd: 1, labelDate: null };
    }
    var rawF = used / frac; // 未取整的预计百分比（用于判断是否会在续费日前用满）
    var overshoot = false, xEnd = 1, labelDate = null;
    if (used >= 99.5) {
      // 已经被限流（用满）：直接视为今天耗尽
      overshoot = true;
      xEnd = frac;
      labelDate = new Date(now);
    } else if (rawF > 100.4) {
      // 按当前速度会在续费日前用满：延长线打到 100% 虚线即止，端点标「耗尽日期」
      overshoot = true;
      xEnd = 100 / rawF;
      labelDate = new Date(start + span * xEnd);
    }
    return {
      start: startD, end: endD, now: now, frac: frac, used: used,
      forecast: overshoot ? 100 : Math.round(rawF),
      rawForecast: rawF, overshoot: overshoot, xEnd: xEnd, labelDate: labelDate
    };
  }
  // 横轴日期：中文「10月25日」，英文「Oct 25」（与官方控制台一致，不写年份）
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtMonthDay(d, t) {
    if (!d) return '';
    if (isZhLocale(t)) return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    return MONTHS_EN[d.getMonth()] + ' ' + d.getDate();
  }
  function floatWarn(value) {
    return value.keyStatus === 'missing' || value.balanceKeyStatus === 'missing'
      || !!value.usageError || !!value.balanceError;
  }
  // ---------- 极简模式三环映射（外 / 中 / 内 各显示哪个窗口） ----------
  // 三个值必须互不相同；非法或冲突的配置一律回退默认（外 M / 中 W / 内 R），保证渲染永远拿到合法三元组。
  var RING_ROLES = ['outer', 'middle', 'inner'];
  var RING_FIELDS = { outer: 'ringOuter', middle: 'ringMiddle', inner: 'ringInner' };
  var RING_DEFAULT = { outer: 'monthly', middle: 'weekly', inner: 'rolling' };
  function windowByKey(key) {
    for (var i = 0; i < WINDOWS.length; i++) if (WINDOWS[i].key === key) return WINDOWS[i];
    return null;
  }
  function ringKeysOf(value) {
    var out = {};
    var used = [];
    var i, j;
    for (i = 0; i < RING_ROLES.length; i++) {
      var role = RING_ROLES[i];
      var raw = value ? value[RING_FIELDS[role]] : '';
      if (!windowByKey(raw) || used.indexOf(raw) >= 0) { out[role] = ''; continue; }
      out[role] = raw;
      used.push(raw);
    }
    for (i = 0; i < RING_ROLES.length; i++) {
      var r = RING_ROLES[i];
      if (out[r]) continue;
      var cand = RING_DEFAULT[r];
      if (used.indexOf(cand) >= 0) {
        for (j = 0; j < WINDOWS.length; j++) if (used.indexOf(WINDOWS[j].key) < 0) { cand = WINDOWS[j].key; break; }
      }
      out[r] = cand;
      used.push(cand);
    }
    return out;
  }
  // 浮窗左侧那一行余额：按「浮窗左侧余额数据」取 DeepSeek 余额或 OCG 配额剩余
  // 两路都先换算成当前「金额显示计价币种」；rounded = true 用于极简模式（去掉小数）
  function pillBalanceText(value, t, rounded) {
    var s = String((value && value.pillBalanceSource) || 'deepseek') === 'quota'
      ? quotaTextsFor(value, t, pillQuotaModelOf(value)).left  // 只显示用户单选的模型，金额跟随全局币种
      : curBalanceText(value, t);          // DeepSeek 余额（接口给的是 ¥，按币种换算）
    if (s === '--') return s;
    return rounded ? s.replace(/\.\d+$/, '') : s;
  }
  // 浮窗左侧余额的告警态：跟着当前来源走
  function pillBalanceWarn(value) {
    if (String((value && value.pillBalanceSource) || 'deepseek') === 'quota') return !!value.goModelsError;
    return !!(value.balanceError || value.balanceKeyStatus === 'missing');
  }

  // ---------- 悬浮窗（余额 + OCG 用量 + 刷新状态提示） ----------
  // 单行胶囊：点击 = 原位刷新 + 左侧滑出状态提示，出结果后再停留 3 秒收回。
  // 自动刷新同款反馈：宿主开始拉取前先写 refreshTick，客户端据此点亮「更新中」流光，
  // 出结果后转全绿/全红并 3 秒淡出（最长 25 秒兜底收回）—— 每次更新都看得见。
  // ---------- 配色（3.5.0）----------
  // 三个颜色槽：all（统一配色）/ ring（环状进度）/ bar（条状进度）。
  // 每一处进度条都有三档颜色：正常 / 警告 / 危险；空字符串 = 该档主题默认色。
  // 统一配色开启时环 / 条共用 colorAll* 那一套；跟随宿主只影响正常档（改用宿主强调色）。
  var COLOR_SLOTS = { all: 'colorAll', ring: 'colorRing', bar: 'colorBar' };
  var COLOR_KIND_SUFFIX = { normal: '', warn: 'Warn', danger: 'Danger' };
  var DEFAULT_SUCCESS = 'var(--dsw-alias-state-success-primary)';
  var DEFAULT_WARN = 'var(--dsw-alias-state-warn-primary)';
  var DEFAULT_DANGER = 'var(--dsw-alias-state-error-primary)';
  var HOST_ACCENT = 'var(--dsw-alias-brand-primary)';

  // 字段名 = 槽位字段 + 档位后缀（colorRing + Warn → colorRingWarn）
  function colorField(slot, kind) {
    return (COLOR_SLOTS[slot] || 'colorAll') + (COLOR_KIND_SUFFIX[kind] || '');
  }

  // 把用户输入的颜色规范化成可安全写进 CSS 的字符串；非法返回 ''。
  // 支持：#RGB / #RRGGBB / #RRGGBBAA / rgb() / rgba() / hsl() / hsla()
  function normalizeColor(raw) {
    if (typeof raw !== 'string') return '';
    var s = raw.trim();
    if (!s || s.length > 64) return '';
    var m = /^#([0-9a-f]{3})$/i.exec(s);
    if (m) return ('#' + m[1][0] + m[1][0] + m[1][1] + m[1][1] + m[1][2] + m[1][2]).toUpperCase();
    if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s.toUpperCase();
    m = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*(0|1|0?\.\d+)\s*)?\)$/i.exec(s);
    if (m) {
      var rgb = [Number(m[1]), Number(m[2]), Number(m[3])];
      for (var i = 0; i < 3; i++) if (!(rgb[i] >= 0 && rgb[i] <= 255)) return '';
      var a = m[4] === undefined ? 1 : Number(m[4]);
      if (!(a >= 0 && a <= 1)) return '';
      return 'rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + a + ')';
    }
    m = /^hsla?\(\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)%\s*,\s*(\d{1,3}(?:\.\d+)?)%\s*(?:,\s*(0|1|0?\.\d+)\s*)?\)$/i.exec(s);
    if (m) {
      var hh = ((Number(m[1]) % 360) + 360) % 360;
      var ss = Number(m[2]), ll = Number(m[3]);
      if (!(ss >= 0 && ss <= 100 && ll >= 0 && ll <= 100)) return '';
      var aa = m[4] === undefined ? 1 : Number(m[4]);
      if (!(aa >= 0 && aa <= 1)) return '';
      return 'hsla(' + hh + ', ' + ss + '%, ' + ll + '%, ' + aa + ')';
    }
    return '';
  }

  // 把任意支持的颜色折算成 #rrggbb（原生取色器只认这种格式）；无法折算返回 ''
  function hex6Of(raw) {
    var s = normalizeColor(raw);
    if (!s) return '';
    var m = /^#([0-9a-f]{6})$/i.exec(s);
    if (m) return '#' + m[1].toLowerCase();
    m = /^#([0-9a-f]{8})$/i.exec(s);
    if (m) return '#' + m[1].slice(0, 6).toLowerCase();
    m = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(s);
    if (!m) return '';
    var to2 = function (n) {
      var h = Number(n).toString(16);
      return h.length < 2 ? '0' + h : h;
    };
    return '#' + to2(m[1]) + to2(m[2]) + to2(m[3]);
  }

  // 取某个槽某个档位当前配置的自定义颜色（'' = 用该档默认色）
  // · 统一配色开启时环 / 条共用 colorAll* 那一套
  // · 跟随宿主只影响「正常」档，且由 CSS 变量表达（不写进自定义色）
  function colorOf(value, slot, kind) {
    if (!value) return '';
    kind = kind || 'normal';
    if (kind === 'normal') {
      if (value.colorFollowHost === true) return '';
      if (value.colorUnified !== false) return normalizeColor(value.colorAll);
      return normalizeColor(slot === 'ring' ? value.colorRing : value.colorBar);
    }
    if (value.colorUnified !== false) return normalizeColor(value[colorField('all', kind)]);
    return normalizeColor(value[colorField(slot === 'ring' ? 'ring' : 'bar', kind)]);
  }

  // 把三档配色折算成一组 CSS 变量，写到**各组件根元素**的 inline style 上。
  // 注意：不能写 :root —— 宿主主题令牌可能定义在 body / #root 等更内层作用域，
  // 在 :root 上保存 var(--dsw-alias-…) 引用会解析失败（"跟随宿主不生效、仍是绿色"就是这个原因）；
  // 写在组件根上时 var 引用在宿主令牌作用域内解析，且宿主换主题时自动跟着变。
  function colorVarStyle(value) {
    var follow = !!value && value.colorFollowHost === true;
    var normalFallback = follow ? HOST_ACCENT : DEFAULT_SUCCESS;
    return {
      '--ocgu-c-ring': colorOf(value, 'ring', 'normal') || normalFallback,
      '--ocgu-c-bar': colorOf(value, 'bar', 'normal') || normalFallback,
      '--ocgu-c-ring-warn': colorOf(value, 'ring', 'warn') || DEFAULT_WARN,
      '--ocgu-c-ring-danger': colorOf(value, 'ring', 'danger') || DEFAULT_DANGER,
      '--ocgu-c-bar-warn': colorOf(value, 'bar', 'warn') || DEFAULT_WARN,
      '--ocgu-c-bar-danger': colorOf(value, 'bar', 'danger') || DEFAULT_DANGER
    };
  }

  // 单个色点：透明原生取色器盖在圆点上，点一下弹系统取色面板（取色笔 / RGB·HSL·HEX 多格式输入）；
  // 拖动即生效（150ms 防抖），关掉面板（失焦）立刻落盘；没有额外的「保存」按钮。
  function ColorDot(props) {
    var timerRef = React.useRef(null);
    var pendingRef = React.useRef(null);
    React.useEffect(function () {
      return function () { if (timerRef.current) clearTimeout(timerRef.current); };
    }, []);
    var flush = function () {
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
      var hex = pendingRef.current;
      pendingRef.current = null;
      if (hex && props.onPick) props.onPick(hex);
    };
    var queue = function (raw) {
      var norm = normalizeColor(raw);
      if (!norm) return;
      pendingRef.current = norm;
      if (props.onPreview) props.onPreview(norm); // 拖动过程中先实时改 CSS 变量，立刻可见
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(flush, 150);
    };
    return React.createElement('div', { className: 'ocgu-color-dotitem' },
      React.createElement('label', {
        className: 'ocgu-color-chip',
        style: { background: props.display },
        title: props.title || props.label
      },
        React.createElement('input', {
          type: 'color', className: 'ocgu-color-native', value: props.pickerValue,
          'aria-label': props.label,
          onChange: function (e) { queue(e.target.value); },
          onBlur: flush
        })),
      React.createElement('span', {
        className: 'ocgu-color-cap', 'data-on': props.custom ? '1' : '0'
      }, props.label));
  }

  // 一行三档色点：正常 / 警告 / 危险（点色点即弹原生取色器）
  function ColorControl(props) {
    var t = props.t || tZh;
    var slot = props.slot || 'all';
    var value = props.value || {};
    var follow = value.colorFollowHost === true;
    var normalRaw = colorOf(value, slot, 'normal');
    var warnRaw = colorOf(value, slot, 'warn');
    var dangerRaw = colorOf(value, slot, 'danger');
    var dots = [
      {
        kind: 'normal', label: t('color.normal'), custom: !!normalRaw,
        display: follow ? HOST_ACCENT : (normalRaw || DEFAULT_SUCCESS),
        pickerValue: hex6Of(normalRaw) || '#22C55E'
      },
      {
        kind: 'warn', label: t('color.warn'), custom: !!warnRaw,
        display: warnRaw || DEFAULT_WARN,
        pickerValue: hex6Of(warnRaw) || '#F59E0B'
      },
      {
        kind: 'danger', label: t('color.danger'), custom: !!dangerRaw,
        display: dangerRaw || DEFAULT_DANGER,
        pickerValue: hex6Of(dangerRaw) || '#EF4444'
      }
    ];
    return React.createElement('div', { className: 'ocgu-color-dots' },
      dots.map(function (d) {
        return React.createElement(ColorDot, {
          key: d.kind, label: d.label, display: d.display, pickerValue: d.pickerValue,
          custom: d.custom, title: d.label + ' · ' + d.display,
          onPick: function (hex) { if (props.onChange) props.onChange(d.kind, hex); },
          onPreview: function (hex) { if (props.onPreview) props.onPreview(d.kind, hex); }
        });
      }));
  }

  function UsageFloat(props) {
    var t = props.t || tZh;
    var remote = null;
    try { if (typeof props.getRemote === 'function') remote = props.getRemote(); } catch (e) { remote = null; }
    if (!remote) remote = props.remote;
    var getRemote = (typeof props.getRemote === 'function') ? props.getRemote : function () { return remote; };
    var currentRemote = function () {
      var r = null;
      try { r = getRemote(); } catch (e2) { r = null; }
      return r || remote;
    };
    var viewState = React.useState(null);
    var view = viewState[0];
    var setView = viewState[1];
    var rsState = React.useState('idle');
    var refreshState = rsState[0];
    var setRefreshState = rsState[1];
    var setRefreshMinutes = React.useState(5)[1];
    var tickState = React.useState(0);
    var setTick = tickState[1];
    // 悬停临时浮层（余额 + 三条精简进度）：hovering 控制显隐，tipUp 决定向上/向下展开
    var hoverState = React.useState(false);
    var hovering = hoverState[0];
    var setHovering = hoverState[1];
    // 悬停意图：指针离开浮窗后延迟 220ms 再关浮层 —— 浮层与浮窗之间有 8px 间隙，
    // 期间指针既不在浮窗也不在浮层，立即关闭会让「移到浮层上」根本走不到。
    var hoverTimerRef = React.useRef(null);
    function holdHover() {
      if (hoverTimerRef.current !== null) { clearTimeout(hoverTimerRef.current); hoverTimerRef.current = null; }
      setHovering(true);
    }
    function releaseHover() {
      if (hoverTimerRef.current !== null) clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = setTimeout(function () {
        hoverTimerRef.current = null;
        setHovering(false);
      }, 220);
    }
    React.useEffect(function () {
      return function () { if (hoverTimerRef.current !== null) clearTimeout(hoverTimerRef.current); };
    }, []);
    var tipUpState = React.useState(false);
    var tipUp = tipUpState[0];
    var setTipUp = tipUpState[1];
    // 浮层水平展开方向：true = 右对齐向左展开（浮窗贴近窗口右侧时使用）
    var tipRightState = React.useState(false);
    var tipRight = tipRightState[0];
    var setTipRight = tipRightState[1];
    var TIP_W = 232; // 与 CSS 中 .ocgu-tip 的 width 保持一致

    var rootRef = React.useRef(null);
    var dragRef = React.useRef(null);
    var viewRef = React.useRef(null);
    var revertRef = React.useRef(null);
    var hideTimerRef = React.useRef(null);
    var loadingTimerRef = React.useRef(null);
    var manualBusyRef = React.useRef(false);
    var revealRef = React.useRef(null);
    var cardElRef = React.useRef(null);
    var cfgRef = React.useRef(DEFAULT_ANCHORS);
    // 刷新反馈：跟踪宿主写入的 lastUpdated（出结果）/ refreshRequest（手动触发）/ refreshTick（开始拉取）
    var seenUpdatedRef = React.useRef(null);
    var seenRequestRef = React.useRef(null);
    var seenTickRef = React.useRef(null);
    var autoRevealRef = React.useRef(null);
    var autoLoadingRef = React.useRef(null);

    var bump = function () { setTick(function (n) { return n + 1; }); };

    // 自动刷新的「更新中」相位：宿主拉取前自增 refreshTick，客户端见到变化就点亮与手动点击
    // 同一套边框流光；出结果时由 autoReveal 接手（转全绿/全红 + 3 秒淡出）。
    var stopAutoLoading = function () {
      if (loadingTimerRef.current) { clearTimeout(loadingTimerRef.current); loadingTimerRef.current = null; }
    };
    var autoLoading = function () {
      if (dragRef.current) return; // 拖动中不打扰（与 autoReveal 同规矩）
      if (hideTimerRef.current) { clearTimeout(hideTimerRef.current); hideTimerRef.current = null; }
      stopAutoLoading();
      setRefreshState('loading');
      // 兜底收回：只在仍处于 loading 时归零，别把已经亮起的结果色盖掉
      loadingTimerRef.current = setTimeout(function () {
        loadingTimerRef.current = null;
        setRefreshState(function (prev) { return prev === 'loading' ? 'idle' : prev; });
      }, AUTO_LOADING_MAX_MS);
    };
    autoLoadingRef.current = autoLoading;

    // 数据：事件订阅 + 启动阶梯补读 + 30s 稳定轮询（describe 为本地 RPC，不触碰官方接口）
    React.useEffect(function () {
      var alive = true;
      var offRemote = null;
      var applyView = function (nv) {
        if (!alive || !nv) return;
        var v = nsValue(nv);
        var upd = v.lastUpdated || '';
        var req = typeof v.refreshRequest === 'number' ? v.refreshRequest : 0;
        var tick = typeof v.refreshTick === 'number' ? v.refreshTick : 0;
        if (seenUpdatedRef.current === null) {
          // 首次读取只建基线：刷新页面时安静显示，不弹提示
          seenUpdatedRef.current = upd;
          seenRequestRef.current = req;
          seenTickRef.current = tick;
        } else {
          // lastUpdated 变了 = 刚出结果；refreshTick 变了 = 宿主刚开始拉取（自动刷新也有流光）；
          // req 变了 = 是我们点击触发的（已由点击流程反馈）
          var updChanged = !!upd && upd !== seenUpdatedRef.current;
          var tickChanged = tick !== seenTickRef.current;
          var manual = req !== seenRequestRef.current;
          seenUpdatedRef.current = upd;
          seenRequestRef.current = req;
          seenTickRef.current = tick;
          if (updChanged) {
            // 「开始」与「结果」两次异步读可能并进同一份快照：此时按结果优先，不进流光
            // 未配置 Key 时的重试阶梯会连续刷新，不重复弹提示打扰
            var keyGone = v.keyStatus === 'missing' || v.balanceKeyStatus === 'missing';
            if (!manual && !keyGone && autoRevealRef.current) {
              autoRevealRef.current(!!(v.usageError || v.balanceError));
            }
          } else if (tickChanged && !manual && autoLoadingRef.current) {
            autoLoadingRef.current();
          }
        }
        setView(nv);
        viewRef.current = nv;
        if (v.refreshMinutes) setRefreshMinutes(v.refreshMinutes);
      };
      var liveRemote = currentRemote();
      if (liveRemote) {
        offRemote = liveRemote.$on('settings/document-updated', function (ns) {
          if (ns !== nsRef) return;
          readNs(currentRemote()).then(applyView).catch(function () {});
        });
      }
      // 启动快速补读：宿主可能在组合后期才解析到 Key，按阶梯重读直到拿到快照
      var ladder = [2000, 5000, 10000, 20000, 40000];
      var ladderTimer = null;
      var readCatchUp = function () {
        var retryLater = function () {
          if (alive && ladder.length) ladderTimer = setTimeout(readCatchUp, ladder.shift());
        };
        readNs(currentRemote()).then(function (nv) {
          if (!alive || !nv) return;
          applyView(nv);
          var v = nsValue(nv);
          var ready = v.keyStatus !== 'missing' && v.keyStatus !== 'loading' && !!v.lastUpdated;
          if (!ready) retryLater();
        }).catch(function () {
          // 页面刚加载时 RPC 可能尚未就绪：失败不能吞掉后停摆
          retryLater();
        });
      };
      readCatchUp();
      var iv = setInterval(function () {
        readNs(currentRemote()).then(applyView).catch(function () {});
      }, 30000);
      return function () {
        alive = false;
        if (offRemote) offRemote();
        if (ladderTimer) clearTimeout(ladderTimer);
        clearInterval(iv);
      };
    }, []);

    var value = nsValue(view);
    var usage = value.usage && typeof value.usage === 'object' ? value.usage : {};
    cfgRef.current = {
      widgetAnchorX: typeof value.widgetAnchorX === 'string' ? value.widgetAnchorX : DEFAULT_ANCHORS.widgetAnchorX,
      widgetOffsetX: typeof value.widgetOffsetX === 'number' ? value.widgetOffsetX : DEFAULT_ANCHORS.widgetOffsetX,
      widgetAnchorY: typeof value.widgetAnchorY === 'string' ? value.widgetAnchorY : DEFAULT_ANCHORS.widgetAnchorY,
      widgetOffsetY: typeof value.widgetOffsetY === 'number' ? value.widgetOffsetY : DEFAULT_ANCHORS.widgetOffsetY
    };

    // 位置声明式解析：配置、提示滑出/收回、视口与卡片尺寸任一变化都重算（无依赖数组 =
    // 每次渲染都重算；开销仅一次 rect 读取 + 两次样式写入）
    React.useLayoutEffect(function () {
      var node = rootRef.current;
      if (!node) return;
      if (dragRef.current) return; // 拖动中由 pointermove 直接控制，勿覆盖
      var p = resolvePos(cfgRef.current, findComposerCard(), node);
      node.style.left = p.x + 'px';
      node.style.top = p.y + 'px';
      node.style.right = 'auto';
      node.style.bottom = 'auto';
    });

    // 视口尺寸 / 输入框卡片尺寸变化 → 重算（右侧栏开合、对话宽度调整都会改卡片宽度）
    React.useEffect(function () {
      var onResize = function () { bump(); };
      window.addEventListener('resize', onResize);
      var ro = null;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(function () {
          var el = document.querySelector('[data-composer-card]');
          if (el && el !== cardElRef.current) {
            cardElRef.current = el;
            try { ro.disconnect(); ro.observe(el); } catch (e) { /* 忽略 */ }
          }
          bump();
        });
        var initial = document.querySelector('[data-composer-card]');
        cardElRef.current = initial || null;
        try { ro.observe(initial || document.body); } catch (e) { /* 忽略 */ }
      }
      return function () {
        window.removeEventListener('resize', onResize);
        if (ro) { try { ro.disconnect(); } catch (e) { /* 忽略 */ } }
      };
    }, []);

    React.useEffect(function () {
      return function () {
        if (revertRef.current) clearTimeout(revertRef.current);
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        if (loadingTimerRef.current) clearTimeout(loadingTimerRef.current);
      };
    }, []);

    var refresh = function () {
      // 防连点只拦「手动刷新还在飞」这一种情况：自动刷新的流光期间也必须能点
      // （按 refreshState==='loading' 拦会把流光那 1~2 秒里的点击一起吞掉）
      if (manualBusyRef.current) return;
      manualBusyRef.current = true;
      // 看门狗：宿主 settings.update 若既不 resolve 也不 reject（极端挂起），等过刷新等待窗口再解锁，
      // 否则「手动刷新」会永久点不动；不能早于 requestRefresh 的 20 秒等待上限。
      var busyWatchdog = setTimeout(function () { manualBusyRef.current = false; }, 22000);
      stopAutoLoading();
      if (revertRef.current) { clearTimeout(revertRef.current); revertRef.current = null; }
      requestRefresh(currentRemote(), viewRef.current, {
        getRemote: currentRemote,
        onStart: function () { setRefreshState('loading'); },
        onView: function (nv) {
          setView(nv);
          viewRef.current = nv;
          var v = nsValue(nv);
          if (v.refreshMinutes) setRefreshMinutes(v.refreshMinutes);
        },
        onDone: function (ok) {
          clearTimeout(busyWatchdog);
          manualBusyRef.current = false;
          stopAutoLoading();
          setRefreshState(ok ? 'ok' : 'error');
          // 全绿（或全红）后再停留 3 秒淡出（刷新耗时不计入，慢网络下也一定看得到结果）
          if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
          hideTimerRef.current = setTimeout(function () {
            setRefreshState('idle');
          }, REVEAL_MS);
        }
      });
    };

    // 点击：亮起边框光芒（loading 态）+ 立即刷新。重复点击会重新计时并再刷一次。
    var reveal = function () {
      if (hideTimerRef.current) { clearTimeout(hideTimerRef.current); hideTimerRef.current = null; }
      refresh();
    };
    revealRef.current = reveal;

    // 宿主刷新出结果后的可见反馈：先由 refreshTick 点亮「更新中」流光（见 autoLoading），
    // 这里接手收尾 —— 全绿（或全红）+ 3 秒淡出。
    var autoReveal = function (failed) {
      if (dragRef.current) return; // 拖动中不打扰
      stopAutoLoading();
      if (hideTimerRef.current) { clearTimeout(hideTimerRef.current); hideTimerRef.current = null; }
      setRefreshState(failed ? 'error' : 'ok');
      hideTimerRef.current = setTimeout(function () {
        setRefreshState('idle');
      }, REVEAL_MS);
    };
    autoRevealRef.current = autoReveal;

    // 拖动：pointerdown 记起点，document 级 move/up 区分「拖动」与「点击」。
    // 拖动过程直接写 DOM 样式（零重渲染零 RPC），落点才判定锚线并持久化一次。
    React.useEffect(function () {
      var onMove = function (e) {
        var d = dragRef.current;
        if (!d) return;
        var node = rootRef.current;
        if (!node) return;
        var dx = e.clientX - d.startX;
        var dy = e.clientY - d.startY;
        if (!d.moved) {
          if (Math.abs(dx) + Math.abs(dy) < 4) return;
          d.moved = true;
          node.setAttribute('data-dragging', 'true');
        }
        var nx = clampNum(e.clientX - d.offsetX, 4, Math.max(4, window.innerWidth - d.width - 4));
        var ny = clampNum(e.clientY - d.offsetY, 4, Math.max(4, window.innerHeight - d.height - 4));
        node.style.left = nx + 'px';
        node.style.top = ny + 'px';
        node.style.right = 'auto';
        node.style.bottom = 'auto';
      };
      var onUp = function () {
        var d = dragRef.current;
        if (!d) return;
        dragRef.current = null;
        var node = rootRef.current;
        if (d.moved) {
          if (node) node.setAttribute('data-dragging', 'false');
          if (!node) return;
          // 落点只按视口锚线记账：松手即最终位置，不会被输入框卡片的变化反算走
          var anchors = pickViewAnchors(
            node.getBoundingClientRect(),
            window.innerWidth || 0,
            window.innerHeight || 0
          );
          updateNs(currentRemote(), viewRef.current, anchors, function (err, nv) {
            if (!err && nv) { setView(nv); viewRef.current = nv; }
            bump();
          });
          return;
        }
        // 未位移 = 点击：滑出提示并立即刷新
        if (revealRef.current) revealRef.current();
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
      return function () {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
      };
    }, []);

    if (value.widgetVisible === false) return null;

    var missingKey = value.keyStatus === 'missing' || value.balanceKeyStatus === 'missing';
    var warn = floatWarn(value);
    var hasData = !!value.lastUpdated;

    var onPointerDown = function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var node = rootRef.current;
      if (!node) return;
      var rect = node.getBoundingClientRect();
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
        moved: false
      };
      if (e.preventDefault) e.preventDefault();
    };

    // 更新反馈 = 绝对定位的光轨层（不占布局），phase 直接取自 refreshState。
    // 单行内容：余额 + 分隔线 + 三组迷你圆环 —— 长宽恒定，任何状态下都不改变尺寸。
    var children = [
      // 反馈层：结果相位的极轻内壁染色（边框闪烁由 .ocgu-float[data-state] 的动画负责）
      React.createElement('span', {
        key: 'glow', className: 'ocgu-glow', 'data-phase': refreshState, 'aria-hidden': 'true'
      })
    ];
    // 余额可关（设置页复选框）：关掉后连同分隔线一起去掉，浮窗自动变窄（光轨几何跟着 ResizeObserver 重算）
    var minimal = value.minimalMode === true;
    if (!minimal && value.showBalance !== false) {
      children.push(
        React.createElement('span', {
          key: 'bal',
          className: 'ocgu-bal',
          'data-balwarn': pillBalanceWarn(value) ? 'true' : 'false'
        }, pillBalanceText(value, t, false)),
        React.createElement('span', { key: 'sep', className: 'ocgu-sep' }));
    }
    var mode = modeOf(value);
    if (!minimal) WINDOWS.forEach(function (w) {
      var win = windowOf(usage, w.key);
      // 该窗口是否真有数据（宿主对缺失窗口给的是 status/resetsAt 皆空）
      var winHas = hasData && !!(win.status || win.resetsAt);
      // 弧长与环心数字按当前口径（剩余口径：满剩余 = 整圈，越用越短）
      var d = dispOf(win.percent, mode);
      var left = d.value;
      // 环心显示百分比（环外不再单列 R/W/M 标签，三颗环紧挨着，浮窗更短）
      children.push(React.createElement('span', {
        key: w.key, className: 'ocgu-mini-group', title: t('float.groupTitle', { win: winName(w, t), mini: w.mini })
      },
        React.createElement('span', {
          className: 'ocgu-mini-ring',
          'data-level': winHas ? d.level : 'empty',
          role: 'progressbar',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': winHas ? left : 0,
          'aria-label': winHas ? t('float.ring', { win: winName(w, t), mode: t(mode === 'used' ? 'mode.used' : 'mode.left'), pct: left }) : t('float.ringEmpty', { win: winName(w, t) })
        },
          React.createElement('svg', { viewBox: '0 0 ' + RING_BOX + ' ' + RING_BOX, 'aria-hidden': 'true', focusable: 'false' },
            React.createElement('circle', { className: 'ocgu-mini-ring-track', cx: RING_MID, cy: RING_MID, r: RING_R }),
            // 只旋转图形组（-90° 让进度从 12 点起走），环心文字保持正立
            React.createElement('g', { transform: 'rotate(-90 ' + RING_MID + ' ' + RING_MID + ')' },
              React.createElement('circle', {
                className: 'ocgu-mini-ring-arc', cx: RING_MID, cy: RING_MID, r: RING_R,
                style: {
                  strokeDasharray: String(RING_C),
                  strokeDashoffset: String(winHas ? RING_C * (1 - left / 100) : RING_C)
                }
              }))),
          React.createElement('span', { key: 'v' + (winHas ? left : '-'), className: 'ocgu-mini-ring-val' }, winHas ? left : '--'))));
    });

    // 极简模式：三环嵌套（外 M / 中 W / 内 R），只比常规三环略大；余额取整后显示在环旁
    if (minimal) {
      if (value.showBalance !== false) {
        children.push(
          React.createElement('span', {
            key: 'bal', className: 'ocgu-bal',
            'data-balwarn': pillBalanceWarn(value) ? 'true' : 'false'
          }, pillBalanceText(value, t, true)),
          React.createElement('span', { key: 'sep', className: 'ocgu-sep' }));
      }
      var NEST = 26, NC = NEST / 2;
      // 外 / 中 / 内 三环的窗口由设置页「三环显示数据」决定（默认 外 M / 中 W / 内 R）
      var NEST_RADII = { outer: 11.5, middle: 7.5, inner: 3.5 };
      var ringMap = ringKeysOf(value);
      var NEST_RINGS = RING_ROLES.map(function (role) {
        return { w: windowByKey(ringMap[role]) || WINDOWS[0], r: NEST_RADII[role] };
      });
      var nestKids = [];
      var nestAria = [];
      NEST_RINGS.forEach(function (rg, i) {
        var nw = windowOf(usage, rg.w.key);
        var nHas = hasData && !!(nw.status || nw.resetsAt);
        var nd = dispOf(nw.percent, mode);
        var nc = 2 * Math.PI * rg.r;
        nestKids.push(React.createElement('circle', {
          key: 't' + i, className: 'ocgu-nest-track', cx: NC, cy: NC, r: rg.r,
          'data-level': nHas ? nd.level : 'empty'
        }));
        nestKids.push(React.createElement('circle', {
          key: 'a' + i, className: 'ocgu-nest-arc', cx: NC, cy: NC, r: rg.r,
          'data-level': nHas ? nd.level : 'empty',
          transform: 'rotate(-90 ' + NC + ' ' + NC + ')',
          style: { strokeDasharray: String(nc), strokeDashoffset: String(nHas ? nc * (1 - nd.value / 100) : nc) }
        }));
        nestAria.push(t('float.ring', {
          win: winName(rg.w, t), mode: t(mode === 'used' ? 'mode.used' : 'mode.left'), pct: nHas ? nd.value : 0
        }));
      });
      children.push(React.createElement('span', {
        key: 'nest', className: 'ocgu-nest', role: 'img', 'aria-label': nestAria.join(' · ')
      }, React.createElement('svg', {
        key: 'svg', viewBox: '0 0 ' + NEST + ' ' + NEST, 'aria-hidden': 'true', focusable: 'false'
      }, nestKids)));
    }

    // 悬停浮层取代了原来的长 title（刷新间隔、更新时间、用法说明都在设置页）；只有「缺 Key / 出错」
    // 才保留原生提示 —— 那是需要立刻看到的可读错误。
    var title = missingKey
      ? t('float.noKey')
      : (value.usageError || value.balanceError)
        ? t('float.failed', { err: value.usageError || value.balanceError })
        : '';

    // 悬停临时浮层：余额 + 三条精简进度（口径跟随设置，详情在设置页）
    if (hovering) {
      var tipRows = WINDOWS.map(function (w) {
        var tw = windowOf(usage, w.key);
        var twHas = hasData && !!(tw.status || tw.resetsAt);
        var td = dispOf(tw.percent, mode);
        return React.createElement('div', { key: w.key, className: 'ocgu-tip-row' },
          React.createElement('div', { className: 'ocgu-tip-line' },
            React.createElement('span', { className: 'ocgu-tip-track' },
              React.createElement('span', {
                className: 'ocgu-tip-fill', 'data-level': twHas ? td.level : 'empty',
                style: { width: (twHas ? td.value : 0) + '%', '--ocgu-pct': Math.max(1, twHas ? td.value : 1) }
              })),
            // 圆形数字钮：贴住进度当前位置，保留 % 号（无数据时不出现）
            twHas ? React.createElement('span', {
              className: 'ocgu-tip-knob', 'data-level': td.level, style: { left: td.value + '%' }
            }, td.value + '%') : null),
          // 窗口名与重置倒计时同一行：名字左对齐、倒计时右对齐（不再占左侧字母列）
          React.createElement('div', { className: 'ocgu-tip-meta' },
            React.createElement('span', { className: 'ocgu-tip-win' }, t('win.' + w.key)),
            React.createElement('span', { className: 'ocgu-tip-cd' }, fmtCountdown(tw.resetsAt, t, w.key) || t('cd.unknown'))));
      });
      var tipQuotaRows = quotaTipRows(value, t);
      var tipPace = paceOf(usage);
      var tipBalText = curBalanceText(value, t);
      var tipErrs = fetchErrors(value, t);
      // 悬停浮层里各段都可关：全不勾选则只留进度条（分隔线也一起去掉）
      var tipShowBal = value.tipShowBalance !== false;
      var tipShowQuota = value.tipShowQuota !== false;
      var tipShowPace = value.tipShowPace !== false;
      children.push(React.createElement('div', {
        key: 'tip', className: 'ocgu-tip', 'data-pos': tipUp ? 'up' : 'down', 'data-align': tipRight ? 'right' : 'left',
        // 与浮窗同相位（loading/ok/error）：刷新时浮层边框与浮窗同步闪烁；鼠标进入浮层续命
        'data-state': refreshState,
        onMouseEnter: holdHover,
        onMouseLeave: releaseHover
      },
        // 余额行与下面「配额剩余」行用**完全相同**的类（字号/字重/颜色逐项一致），避免看起来不一致
        // ① 账户余额：独占一栏（下方跟一条分割线）；标签常规字重，金额加粗并右对齐
        tipShowBal ? React.createElement('div', { className: 'ocgu-tip-bal ocgu-quota-h' },
          React.createElement('span', { className: 'ocgu-tip-lb' }, t('tip.balanceLabel')),
          React.createElement('span', { className: 'ocgu-tip-amt' }, tipBalText)) : null,
        tipShowBal ? React.createElement('div', { className: 'ocgu-tip-sep' }) : null,
        // ② 配额剩余：标题行金额留空，下面每个选中的参考模型一行（左名称、右剩余）
        tipShowQuota ? React.createElement('div', { className: 'ocgu-quota', title: quotaSrcHint(value, t) },
          React.createElement('div', { className: 'ocgu-tip-bal ocgu-quota-h' },
            React.createElement('span', { className: 'ocgu-tip-lb' }, t('quota.tipLeftLabel'))),
          tipQuotaRows.length
            ? tipQuotaRows.map(function (row) {
              return React.createElement('div', { className: 'ocgu-quota-line', key: row.key },
                React.createElement('span', { className: 'ocgu-quota-name', title: row.name }, row.name),
                React.createElement('span', { className: 'ocgu-quota-val' }, row.left));
            })
            : React.createElement('div', { className: 'ocgu-hint', style: { fontSize: '10px' } }, t('quota.loading'))) : null,
        // 只有「配额剩余」这一段存在时，进度条上方才需要第二条分割线；
        // 仅显示余额时，余额自己那条分隔线已经够了（否则两条会叠在一起）。
        tipShowQuota ? React.createElement('div', { className: 'ocgu-tip-sep' }) : null,
        // 三条用量进度条：加一行与余额 / 配额同款的模块标题
        React.createElement('div', { key: 'usageTitle', className: 'ocgu-tip-bal ocgu-quota-h' },
          React.createElement('span', { className: 'ocgu-tip-lb' }, t('usage.barsTitle'))),
        tipRows,
        // 走势图是独立板块：先统一分割线，再放图表（关闭走势图时分割线也不渲染）
        tipShowPace && tipPace ? React.createElement('div', { key: 'paceSep', className: 'ocgu-tip-sep' }) : null,
        tipShowPace && tipPace ? React.createElement(PaceChart, { key: 'pace', pace: tipPace, t: t, compact: true }) : null,
        // 抓取失败点名报错：浮层最底部（明确是 OCG 用量 / 余额 / 汇率 / 模型表哪一项）
        tipErrs.length ? React.createElement('div', {
          className: 'ocgu-errline', role: 'status', 'aria-live': 'polite'
        }, t('err.prefix') + tipErrs.join(isZhLocale(t) ? '、' : ', ')) : null));
    }

    var pillScale = scaleOf(value);
    var floatStyle = colorVarStyle(value);
    if (pillScale !== 1) { floatStyle.transform = 'scale(' + pillScale + ')'; floatStyle.transformOrigin = 'top left'; }
    return React.createElement('div', {
      ref: rootRef,
      className: 'ocgu-float',
      // 配色变量写在本根节点上（浮窗 + 悬停浮层共用），并叠整体等比缩放（原点固定左上）
      style: floatStyle,
      'data-scale': String(pillScale),
      'data-state': refreshState,
      'data-warn': warn ? 'true' : 'false',
      'data-minimal': minimal ? 'true' : 'false',
      title: title,
      onPointerDown: onPointerDown,
      onMouseEnter: function () {
        var el = rootRef.current;
        if (el && typeof el.getBoundingClientRect === 'function') {
          var r = el.getBoundingClientRect();
          // 贴近视口底部时向上展开，避免浮层被裁掉
          setTipUp(r.bottom + 140 > (window.innerHeight || 0));
          // 浮层默认从浮窗左缘向右铺开；右侧放不下 232px 时改为右对齐向左铺开
          setTipRight(r.left + TIP_W + 8 > (window.innerWidth || 0));
        }
        holdHover();
      },
      onMouseLeave: releaseHover
    }, children);
  }

  // ---------- 侧栏入口（main 面板 + sidebar.panellist 行） ----------
  // 与 dshmarket 同样的官方契约：main 面板承载整页内容，sidebar.panellist 提供侧栏行；
  // 设置对话框的打开状态属于宿主私有，无法程序化跳转，因此这里用「整页」这一唯一官方入口。
  // 与设置菜单里的导航标记同一字形（NAV_MASK）：缺口环 + 中心点，16×16 原生尺寸，currentColor 着色
  function SidebarLogo(props) {
    var size = (props && props.size) || 16;
    return React.createElement('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
      'aria-hidden': 'true', focusable: 'false', style: { display: 'block' }
    },
      React.createElement('path', {
        d: 'M8 2.4a5.6 5.6 0 1 1-3.96 1.64', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round'
      }),
      React.createElement('circle', { cx: 8, cy: 8, r: 1.8, fill: 'currentColor' }));
  }
  // 整页面板：外层给页面留白与最大宽度，内部直接复用设置页组件（同一套 UI、零重复实现）
  function SidebarPage(props) {
    // 不再自己画标题：设置页内部已有「标题 + ⓘ + 版本号」那一行（在设置对话框里由宿主提供，
    // 独立成页时同样由它自己渲染），这里重复画就是双层标题。
    return React.createElement('div', { className: 'ocgu-page' }, React.createElement(SettingsPage, props));
  }
  // ---------- 设置页（settings.section，菜单名「OCG 余量查询」） ----------
  // 两种布局：
  // · row（默认，左右）：标题 + 短注释在左，控件在右 —— 注释一两行放得下时用（自动刷新 / 悬浮窗 / 浮窗位置）
  // · stack（上下）：标题 + 注释在上，控件在下 —— 注释较长或控件较多时用（两把 API Key：徽章 + 输入框 + 保存 + 清空）
  // 提示语气由调用方显式给出（say(id, text, tone)），不再靠关键词猜 —— 中英双语下都准确
  function FieldRow(props) {
    // 左侧 = 标题(+徽章 +结果提示) / 描述 的紧凑块；右侧 = 控件贴右；整行 align-items:center 垂直居中对齐。
    // 提示放在**标题行**里（徽章之后）：标题行高度由标题(19.5px)/徽章(24px)决定，提示只有 18px，
    // 所以出现与消失既不改变行高，也不挤占控件宽度 → 真正零位移（放右侧组会挤窄块布局的输入框）。
    var msg = props.msg
      ? React.createElement('span', {
        className: 'ocgu-msg', 'data-tone': props.tone || '',
        role: 'status', 'aria-live': 'polite', title: props.msg
      }, props.msg)
      : null;
    return React.createElement('div', {
      className: 'ocgu-field',
      'data-layout': props.layout === 'block' ? 'block' : 'inline',
      'data-disabled': props.disabled ? '1' : '0'
    },
      React.createElement('div', { className: 'ocgu-field-main' },
        React.createElement('div', { className: 'ocgu-field-titlerow' },
          React.createElement('div', { className: 'ocgu-field-title', title: props.title }, props.title),
          props.badge || null,
          msg),
        props.hint ? React.createElement('div', { className: 'ocgu-hint' }, props.hint) : null,
        props.error ? React.createElement('div', { className: 'ocgu-err' }, props.error) : null),
      React.createElement('div', { className: 'ocgu-field-right' },
        React.createElement('div', {
          className: 'ocgu-field-control',
          style: props.nowrap ? { flexWrap: 'nowrap' } : undefined
        }, props.control)));
  }

  // ---------- 本期订阅预计用量走势图（3.6.0）----------
  // 纯 SVG 折线 + 绝对定位的日期/百分比标签：横轴按百分比定位，容器多宽都能自适应；
  // 纵轴按「100% 至少占满」取整（预计 >100% 时自动放大留白），100% 画虚线。
  // 设置页版本支持悬停：鼠标滑过预计段时按「天」显示预估浮窗（浮窗里的紧凑版不启用，避免浮层套浮层）。
  var WD_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  var WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function fmtTipDate(d, t) {
    if (isZhLocale(t)) return fmtMonthDay(d, t) + ' ' + WD_ZH[d.getDay()];
    return WD_EN[d.getDay()] + ', ' + fmtMonthDay(d, t);
  }
  function PaceChart(props) {
    var hoverState = React.useState(null);
    var hover = hoverState[0], setHover = hoverState[1];
    var plotRef = React.useRef(null);
    // 右侧百分比列的宽度按标签实测宽度动态给（文字宽 + 14px 间距），不再固定让出 38px
    var paceRef = React.useRef(null);
    var sideWState = React.useState(0);
    var sideW = sideWState[0], setSideW = sideWState[1];
    var pace = props.pace;
    var t = props.t || tZh;
    var compact = !!props.compact;
    if (!pace || pace.forecast === null) return null;
    var H = compact ? 58 : 84;
    // 纵轴固定 0~100：超额的延长线打到 100% 虚线就停止，不再自动放大纵轴
    var maxY = 100;
    var yOf = function (pct) { return Math.round((H - (Math.min(pct, maxY) / maxY) * H) * 10) / 10; };
    var xT = Math.max(0, Math.min(100, pace.frac * 100));
    var xTs = Number(xT.toFixed(2));
    // 预计段终点：正常情况 = 最右侧（续费日）；超额情况 = 与 100% 虚线的交点
    var xE = Math.max(xTs, Number((pace.xEnd * 100).toFixed(2)));
    var yU = yOf(pace.used), yF = yOf(pace.forecast), y100 = yOf(100);
    // 预计段虚线：按路径长度的 4.5% / 4.5% 现算 dash，容器多宽、图多小都保持同样的虚线比例；
    // gap 必须大于 stroke-width(1.6)，否则圆头/平头都会糊成实线。
    var fcLen = Math.sqrt(Math.pow(xE - xTs, 2) + Math.pow(yF - yU, 2));
    var fcLit = Math.max(1.8, Number((fcLen * 0.045).toFixed(2)));
    var fcDash = fcLit + ' ' + fcLit;
    var aria = pace.overshoot
      ? t('pace.ariaOver', { used: Math.round(pace.used), date: fmtMonthDay(pace.labelDate, t) })
      : t('pace.aria', { used: Math.round(pace.used), pct: pace.forecast });
    // 日均增长（%/天）：官方浮窗的「Daily average」，按已用百分比 / 已过天数算
    var elapsedDays = Math.max(0.05, (pace.now - pace.start.getTime()) / 86400000);
    var dayRate = pace.used / elapsedDays;
    var interactive = !compact && props.interactive !== false;
    var onMove = function (e) {
      if (!interactive || !plotRef.current) return;
      var r = plotRef.current.getBoundingClientRect();
      if (!r.width) return;
      var fx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      // 实际段（今天及以前）不弹浮窗；超额时 100% 之后没有延长线，也不弹
      if (fx <= pace.frac + 0.004 || fx > pace.xEnd - 0.004) { if (hover) setHover(null); return; }
      var raw = pace.start.getTime() + fx * (pace.end.getTime() - pace.start.getTime());
      var d = new Date(raw);
      d.setHours(12, 0, 0, 0); // 按天吸附，避免鼠标轻微移动就重算
      var dayKey = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      if (hover && hover.dayKey === dayKey) return;
      var days = (d.getTime() - pace.start.getTime()) / 86400000;
      var total = Math.round(dayRate * days * 10) / 10;
      if (total < pace.used) total = pace.used;
      if (total > 100) total = 100;
      var fxSnap = (d.getTime() - pace.start.getTime()) / (pace.end.getTime() - pace.start.getTime());
      setHover({ dayKey: dayKey, date: d, xPct: Math.max(pace.frac * 100, Math.min(pace.xEnd * 100, fxSnap * 100)), total: total });
    };
    var onLeave = function () { if (hover) setHover(null); };
    // 右侧百分比列：宽度按标签实测宽度 + 14px 间距动态给，避免固定让出一大截空白
    React.useLayoutEffect(function () {
      var el = paceRef.current;
      if (!el) return;
      var v = el.querySelector('.ocgu-pace-sideval');
      if (!v) return;
      var w = Math.ceil(v.getBoundingClientRect().width) + 14;
      if (w !== sideW) setSideW(w);
    });
    // 悬停浮窗位置：默认贴在折线点上方，贴顶时翻到点下方；水平夹在两端留边
    var tipStyle = null, tipHy = 0, tipLeft = 0;
    if (hover) {
      var hy = yOf(hover.total);
      var hx = hover.xPct;
      tipLeft = Math.max(14, Math.min(86, hx));
      tipHy = Math.max(2, hy - 78);
      if (hy - 78 < 2) tipHy = hy + 14;
      tipStyle = { left: tipLeft + '%', top: tipHy + 'px', transform: 'translateX(-50%)' };
    }
    var svg = React.createElement('svg', {
      className: 'ocgu-pace-svg', viewBox: '0 0 100 ' + H, preserveAspectRatio: 'none',
      'aria-hidden': 'true', focusable: 'false'
    },
      React.createElement('polygon', {
        className: 'ocgu-pace-area', 'data-kind': 'actual',
        points: '0,' + H + ' ' + xTs + ',' + yU + ' ' + xTs + ',' + H
      }),
      React.createElement('polygon', {
        className: 'ocgu-pace-area', 'data-kind': 'forecast',
        points: xTs + ',' + H + ' ' + xTs + ',' + yU + ' ' + xE + ',' + yF + ' ' + xE + ',' + H
      }),
      React.createElement('polyline', {
        className: 'ocgu-pace-line', 'data-kind': 'actual', points: '0,' + H + ' ' + xTs + ',' + yU
      }),
      React.createElement('polyline', {
        className: 'ocgu-pace-line', 'data-kind': 'forecast', style: { strokeDasharray: fcDash },
        points: xTs + ',' + yU + ' ' + xE + ',' + yF
      }));
    // 端点标签：
    // · 设置页（非紧凑）：预计 <100% 时把百分比放进图表右侧预留列；超额时把耗尽日期放进图表上方预留行。
    // · 悬停浮层（紧凑）：宽度不够，沿用图内贴着端点的排法。
    var fcLabelText = pace.overshoot ? fmtMonthDay(pace.labelDate, t) : pace.forecast + '%';
    var topRow = null, sideCol = null;
    if (pace.overshoot) {
      // 超额：耗尽日期放在图表上方预留行
      topRow = React.createElement('div', { className: 'ocgu-pace-toprow' },
        React.createElement('span', { className: 'ocgu-pace-topdate', style: { left: xE + '%' } }, fcLabelText));
    } else {
      // 正常：百分比放在图表右侧预留列（宽度按文字实测，避免多让空白）
      sideCol = React.createElement('div', {
        className: 'ocgu-pace-side', style: { height: H + 'px', width: (sideW || 30) + 'px' }
      },
        React.createElement('span', { className: 'ocgu-pace-sideval', style: { top: Math.max(7, yF) + 'px' } }, fcLabelText));
    }
    return React.createElement('div', {
      ref: paceRef,
      className: 'ocgu-pace', 'data-compact': compact ? '1' : '0',
      'data-side': !pace.overshoot ? '1' : '0',
      role: 'img', 'aria-label': aria
    },
      React.createElement('div', { className: 'ocgu-pace-head' },
        React.createElement('span', { className: 'ocgu-pace-title' }, t('pace.title')),
        React.createElement('span', { className: 'ocgu-pace-renews' }, t('pace.renews', { date: fmtMonthDay(pace.end, t) }))),
      topRow,
      React.createElement('div', { className: 'ocgu-pace-body' },
        React.createElement('div', {
          ref: plotRef, className: 'ocgu-pace-plot', 'data-interactive': interactive ? '1' : '0',
          style: { height: H + 'px' }, onMouseMove: interactive ? onMove : undefined, onMouseLeave: interactive ? onLeave : undefined
        },
          svg,
          React.createElement('span', { className: 'ocgu-pace-limit', style: { top: y100 + 'px' } }),
          React.createElement('span', { className: 'ocgu-pace-limit', style: { top: yOf(50) + 'px' } }),
          React.createElement('span', { className: 'ocgu-pace-xaxis', style: { top: H + 'px' } }),
          React.createElement('span', { className: 'ocgu-pace-vaxis', style: { left: 0 } }),
          React.createElement('span', { className: 'ocgu-pace-vaxis', style: { right: 0 } }),
          React.createElement('span', { className: 'ocgu-pace-tick', style: { top: y100 + 'px' } }, '100%'),
          React.createElement('span', { className: 'ocgu-pace-tick', style: { top: yOf(50) + 'px' } }, '50%'),
          React.createElement('span', { className: 'ocgu-pace-tick', style: { top: H + 'px' } }, '0%'),
          React.createElement('span', { className: 'ocgu-pace-today', style: { left: xTs + '%' } }),
          React.createElement('span', { className: 'ocgu-pace-dot', 'data-kind': 'actual', style: { left: xTs + '%', top: yU + 'px' } }),
          React.createElement('span', { className: 'ocgu-pace-dot', 'data-kind': 'forecast', style: { left: xE + '%', top: yF + 'px' } }),
          // 悬停：竖向参考线 + 折线上的圆点 + 按天预估浮窗
          hover ? React.createElement('span', { className: 'ocgu-pace-hoverline', style: { left: hover.xPct + '%' } }) : null,
          hover ? React.createElement('span', { className: 'ocgu-pace-hoverdot', style: { left: hover.xPct + '%', top: yOf(hover.total) + 'px' } }) : null,
          hover ? React.createElement('div', { className: 'ocgu-pace-tip', style: tipStyle, role: 'status', 'aria-live': 'polite' },
            React.createElement('div', { className: 'ocgu-pace-tip-h' }, fmtTipDate(hover.date, t) + ' · ' + t('pace.tagForecast')),
            React.createElement('div', { className: 'ocgu-pace-tip-row' },
              React.createElement('span', { className: 'ocgu-pace-tip-ico' }),
              React.createElement('span', { className: 'ocgu-pace-tip-lb' }, t('pace.tipForecast')),
              React.createElement('span', { className: 'ocgu-pace-tip-val' }, hover.total.toFixed(1) + '%')),
            React.createElement('div', { className: 'ocgu-pace-tip-row' },
              React.createElement('span', { className: 'ocgu-pace-tip-lb' }, t('pace.tipDaily')),
              React.createElement('span', { className: 'ocgu-pace-tip-val' }, '+' + dayRate.toFixed(1) + '%'))) : null),
        sideCol),
      React.createElement('div', {
        className: 'ocgu-pace-axis',
        style: sideCol ? { marginRight: (sideW || 30) + 'px' } : undefined
      },
        // 横轴只保留期初 / 期末两个日期（今天已有竖虚线标记，不再重复占位）
        React.createElement('span', { className: 'ocgu-pace-date', style: { left: 0 } }, fmtMonthDay(pace.start, t)),
        React.createElement('span', { className: 'ocgu-pace-date', style: { right: 0 } }, fmtMonthDay(pace.end, t))));
  }

  function UsageRow(props) {
    var win = props.win;
    var t = props.t || tZh;
    // 无数据的窗口不显示百分比：宿主对缺失窗口给的是 status/resetsAt 皆空，
    // 若按当前口径硬算会得到误导性的 100%
    var winHas = !!(win.status || win.resetsAt);
    var d = dispOf(win.percent, props.mode);
    // 重置倒计时放在标题行、百分比左侧（不独占一行）
    return React.createElement('div', { className: 'ocgu-row', style: { marginBottom: '10px' } },
      React.createElement('div', { className: 'ocgu-row-top' },
        React.createElement('span', { className: 'ocgu-row-label' }, props.label),
        React.createElement('span', { className: 'ocgu-row-reset' },
          (fmtCountdown(win.resetsAt, t, props.winKey) || t('cd.unknown')) + (win.status && win.status !== 'ok' ? t('cd.status', { s: win.status }) : '')),
        React.createElement('span', { key: 'p' + (winHas ? d.value : '-'), className: 'ocgu-row-pct' }, winHas ? d.value + '%' : '--')),
      React.createElement('div', { className: 'ocgu-row-track' },
        React.createElement('div', { className: 'ocgu-row-fill ocgu-fill', 'data-level': winHas ? d.level : 'empty', style: { width: (winHas ? d.value : 0) + '%', '--ocgu-pct': Math.max(1, winHas ? d.value : 1) } })));
  }

  
// ── 通用分段控件 <Seg> ──────────────────────────────────────────────
// 所有 .ocgu-seg 共用：内部渲染一块绝对定位的滑块 .ocgu-seg-ind，
// 用 getBoundingClientRect 量选中项的位置/宽度后写 transform/width（CSS 负责过渡）；
// value 变化、尺寸变化、字体加载完成时都会重新测量。
var Seg = function (props) {
  var segRef = React.useRef(null);
  var indRef = React.useRef(null);
  var place = function () {
    var seg = segRef.current, ind = indRef.current;
    if (!seg || !ind) return;
    var active = seg.querySelector('[data-on="1"]') || seg.querySelector('[aria-checked="true"]');
    if (!active) { ind.style.opacity = '0'; return; }
    var sr = seg.getBoundingClientRect(), br = active.getBoundingClientRect();
    if (!br.width) { ind.style.opacity = '0'; return; }
    ind.style.width = br.width + 'px';
    ind.style.transform = 'translateX(' + (br.left - sr.left) + 'px)';
    ind.style.opacity = '1';
  };
  React.useLayoutEffect(function () { place(); });
  React.useEffect(function () {
    place();
    var seg = segRef.current;
    var ro = null;
    if (seg && typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(function () { place(); });
      ro.observe(seg);
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) { ro.observe(b); });
    }
    window.addEventListener('resize', place);
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(place).catch(function () {}); } catch (e) { /* 老内核没有 fonts API */ }
    return function () {
      window.removeEventListener('resize', place);
      if (ro) ro.disconnect();
    };
  }, [props.value]);
  return React.createElement('span', {
    className: 'ocgu-seg' + (props.className ? ' ' + props.className : ''),
    role: props.role || 'radiogroup',
    'aria-label': props.label,
    title: props.title,
    'data-disabled': props.disabled ? '1' : undefined,
    ref: segRef
  },
    React.createElement('span', { key: 'ind', className: 'ocgu-seg-ind', 'aria-hidden': 'true', ref: indRef }),
    props.children);
};

function SettingsPage(props) {
    var remote = null;
    try { if (typeof props.getRemote === 'function') remote = props.getRemote(); } catch (e) { remote = null; }
    if (!remote) remote = props.remote;
    var t = props.t || tZh;
    var embedded = props.embedded === true;
    var getRemote = (typeof props.getRemote === 'function') ? props.getRemote : function () { return remote; };
    var currentRemote = function () {
      var r = null;
      try { r = getRemote(); } catch (e2) { r = null; }
      return r || remote;
    };
    var viewState = React.useState(null);
    var view = viewState[0];
    var setView = viewState[1];
    var loadState = React.useState(false);
    var loading = loadState[0];
    var setLoading = loadState[1];
    var dsKeyState = React.useState('');
    // 下拉多选（悬停浮层余额数据 / 参考模型）：点击其范围之外自动收起（点面板内的复选框不收起）
    var ddRef = React.useRef(null);
    var quotaDdRef = React.useRef(null);
    React.useEffect(function () {
      var onDocDown = function (e) {
        [ddRef, quotaDdRef].forEach(function (ref) {
          var el = ref.current;
          if (el && el.open && !el.contains(e.target)) el.open = false;
        });
      };
      document.addEventListener('pointerdown', onDocDown, true);
      return function () { document.removeEventListener('pointerdown', onDocDown, true); };
    }, []);
    var dsKeyDraft = dsKeyState[0];
    var setDsKeyDraft = dsKeyState[1];
    var ocgKeyState = React.useState('');
    var ocgKeyDraft = ocgKeyState[0];
    var setOcgKeyDraft = ocgKeyState[1];
    var rminState = React.useState('');
    var refreshDraft = rminState[0];
    var setRefreshDraft = rminState[1];
    // 每个操作行各自一条提示（键 = 行 id）：谁被操作，提示就出现在谁那里（不集中堆到页面顶部）；
    // 3 秒后自动消失（期间若又来新提示则重新计时，旧定时器只清掉自己那条）
    var msgState = React.useState({});
    var msgs = msgState[0];
    var setMsgs = msgState[1];
    var msgTimers = React.useRef({});
    // 配置导出 / 导入
    var fileRef = React.useRef(null);
    var exportState = React.useState(false);
    var exportOpen = exportState[0];
    var setExportOpen = exportState[1];
    var say = function (id, text, tone) {
      // 提示按 { text, tone } 存：语气由调用方显式给出，不再靠中文关键词猜
      //（否则英文提示匹配不上 /失败|超时|…/，会被当成「成功绿」）
      var entry = { text: text, tone: tone || '' };
      setMsgs(function (prev) {
        var next = {};
        for (var k in prev) { if (Object.prototype.hasOwnProperty.call(prev, k)) next[k] = prev[k]; }
        next[id] = entry;
        return next;
      });
      if (msgTimers.current[id]) clearTimeout(msgTimers.current[id]);
      msgTimers.current[id] = setTimeout(function () {
        msgTimers.current[id] = null;
        setMsgs(function (prev) {
          if (prev[id] !== entry) return prev; // 期间被新提示替换过 → 不动它
          var next = {};
          for (var k in prev) { if (Object.prototype.hasOwnProperty.call(prev, k) && k !== id) next[k] = prev[k]; }
          return next;
        });
      }, MSG_MS);
    };
    var msgOf = function (id) { return (msgs[id] && msgs[id].text) || ''; };
    var toneOf = function (id) { return (msgs[id] && msgs[id].tone) || ''; };
    var tickState = React.useState(0);
    var setTick = tickState[1];
    var viewRef = React.useRef(null);
    viewRef.current = view;

    React.useEffect(function () {
      var alive = true;
      var load = function () {
        readNs(currentRemote()).then(function (nv) {
          if (!alive || !nv) return;
          setView(nv);
          viewRef.current = nv;
          var v = nsValue(nv);
          if (v.refreshMinutes) setRefreshDraft(String(v.refreshMinutes));
        }).catch(function () {});
      };
      load();
      var iv = setInterval(load, 60000);
      var cd = setInterval(function () { setTick(function (n) { return n + 1; }); }, 20000);
      var offRemote = null;
      var liveRemote = currentRemote();
      if (liveRemote) {
        offRemote = liveRemote.$on('settings/document-updated', function (ns) {
          if (ns !== nsRef) return;
          load();
        });
      }
      return function () {
        alive = false;
        clearInterval(iv);
        clearInterval(cd);
        if (offRemote) offRemote();
        // 行内提示的自动消失定时器一并清掉（切页/卸载后不该再 setState）
        for (var k in msgTimers.current) {
          if (Object.prototype.hasOwnProperty.call(msgTimers.current, k) && msgTimers.current[k]) {
            clearTimeout(msgTimers.current[k]);
            msgTimers.current[k] = null;
          }
        }
      };
    }, []);

    var value = nsValue(view);
    var usage = value.usage && typeof value.usage === 'object' ? value.usage : {};

    var apply = function (nv) {
      setView(nv);
      viewRef.current = nv;
      var v = nsValue(nv);
      if (v.refreshMinutes) setRefreshDraft(String(v.refreshMinutes));
    };

    // ---------- 配色（3.5.0）----------
    // 三档颜色（正常 / 警告 / 危险）× 统一或分离两处 + 恢复默认 / 跟随宿主 + 四态实时预览
    var toggleColorUnified = function () {
      updateNs(remote, viewRef.current, { colorUnified: !(value.colorUnified !== false) }, function (err, nv) {
        if (err || !nv) { say('colorUnified', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('colorUnified', nsValue(nv).colorUnified !== false ? t('msg.colorUnifiedOn') : t('msg.colorUnifiedOff'));
      });
    };
    // 写入某一槽某一档颜色；手动改「正常」档时自动取消「跟随宿主」（用户自定义优先）
    var commitColor = function (slot, kind, color) {
      var patch = {};
      patch[colorField(slot, kind)] = color;
      if (kind === 'normal' && value.colorFollowHost === true) patch.colorFollowHost = false;
      updateNs(remote, viewRef.current, patch, function (err, nv) {
        if (err || !nv) { say('color', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('color', t('msg.colorSet'));
      });
    };
    // 恢复默认配色：三档 × 两处全部清空（回到主题默认绿 / 橙 / 红），并取消跟随宿主
    var resetColor = function () {
      var patch = { colorFollowHost: false };
      var keys = ['colorAll', 'colorAllWarn', 'colorAllDanger', 'colorRing', 'colorRingWarn', 'colorRingDanger', 'colorBar', 'colorBarWarn', 'colorBarDanger'];
      for (var i = 0; i < keys.length; i++) patch[keys[i]] = '';
      updateNs(remote, viewRef.current, patch, function (err, nv) {
        if (err || !nv) { say('colorOps', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('colorOps', t('msg.colorReset'));
      });
    };
    // 跟随宿主配色：正常档改用宿主强调色（随主题实时变化）；警告 / 危险不变；手动改正常档会自动退出跟随
    var toggleFollowHost = function () {
      var next = !(value.colorFollowHost === true);
      updateNs(remote, viewRef.current, { colorFollowHost: next }, function (err, nv) {
        if (err || !nv) { say('colorOps', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('colorOps', next ? t('msg.colorFollowOn') : t('msg.colorFollowOff'));
      });
    };
    var colorDotsRow = function (slot, title, hint) {
      return React.createElement(FieldRow, {
        key: 'color-' + slot,
        title: title,
        hint: hint,
        msg: msgOf('color'),
        tone: toneOf('color'),
        nowrap: true,
        control: [React.createElement(ColorControl, {
          key: 'cc', t: t, slot: slot, value: value,
          onChange: function (kind, c) { commitColor(slot, kind, c); }
        })]
      });
    };
    // 四态实时预览：极简三环 / 非极简三环 / 条状进度 / 预计用量走势（只用演示数据，不读真实用量）。
    // 四种形态都**同时显示正常 / 警告 / 危险三档**，方便一眼核对配色；预览里不显示金额（只示意颜色）。
    // 演示数据映射：5 小时 = 危险、本周 = 警告、本月 = 正常；数值跟随当前「已使用 / 剩余」口径
    // （已使用 96 / 88 / 42，剩余 4 / 12 / 58）。
    var colorPreview = function () {
      var pmode = modeOf(value);
      var DEMO_USED = { rolling: 96, weekly: 88, monthly: 42 };
      var DEMO_LEVEL = { rolling: 'danger', weekly: 'warn', monthly: 'normal' };
      var pctOf = function (key) {
        var used = DEMO_USED[key] || 0;
        return pmode === 'used' ? used : 100 - used;
      };
      var ringR = 9, ringC = 2 * Math.PI * ringR;
      var miniRing = function (key) {
        var pct = pctOf(key), level = DEMO_LEVEL[key];
        return React.createElement('svg', {
          key: 'r' + key, width: '22', height: '22', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false'
        },
          React.createElement('circle', { className: 'ocgu-cprev-ring-track', 'data-level': level, cx: 12, cy: 12, r: ringR, strokeWidth: 3.2 }),
          React.createElement('circle', {
            className: 'ocgu-cprev-ring', 'data-level': level, cx: 12, cy: 12, r: ringR, strokeWidth: 3.2,
            strokeDasharray: String(ringC), strokeDashoffset: String(ringC * (1 - pct / 100)),
            transform: 'rotate(-90 12 12)'
          }),
          React.createElement('text', {
            className: 'ocgu-cprev-num', 'data-level': level,
            x: 12, y: 12, textAnchor: 'middle', dominantBaseline: 'central'
          }, String(pct)));
      };
      // 极简模式：三环各显示哪个窗口由用户「三环显示数据」决定，颜色按该窗口在演示数据里的档位取
      var ringMap = ringKeysOf(value);
      var NEST_RADII = { outer: 11.5, middle: 7.5, inner: 3.5 };
      var nestKids = [];
      RING_ROLES.forEach(function (role) {
        var winKey = ringMap[role] || 'monthly';
        var r = NEST_RADII[role];
        var c = 2 * Math.PI * r;
        var pct = pctOf(winKey);
        nestKids.push(React.createElement('circle', {
          key: 't' + role, className: 'ocgu-cprev-ring-track', 'data-level': DEMO_LEVEL[winKey], cx: 13, cy: 13, r: r, strokeWidth: 2.6
        }));
        nestKids.push(React.createElement('circle', {
          key: 'a' + role, className: 'ocgu-cprev-ring', 'data-level': DEMO_LEVEL[winKey],
          cx: 13, cy: 13, r: r, strokeWidth: 2.6,
          strokeDasharray: String(c), strokeDashoffset: String(c * (1 - pct / 100)),
          transform: 'rotate(-90 13 13)'
        }));
      });
      var bars = WINDOWS.map(function (w) {
        return React.createElement('div', { key: 'b' + w.key, className: 'ocgu-cprev-track' },
          React.createElement('div', {
            className: 'ocgu-cprev-fill', 'data-level': DEMO_LEVEL[w.key],
            style: { width: pctOf(w.key) + '%' }
          }));
      });
      // 走势图预览：固定演示几何（已用 48%、今天在 58%、预计 83%），只示意两段颜色
      var cprevPace = function () {
        var PH = 54, pxT = 58, pyU = 28.1, pyF = 9.2;
        return React.createElement('div', { className: 'ocgu-cprev-pace' },
          React.createElement('svg', {
            viewBox: '0 0 100 ' + PH, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false'
          },
            React.createElement('polygon', {
              className: 'ocgu-cprev-pace-area', 'data-kind': 'actual', points: '0,' + PH + ' ' + pxT + ',' + pyU + ' ' + pxT + ',' + PH
            }),
            React.createElement('polygon', {
              className: 'ocgu-cprev-pace-area', 'data-kind': 'forecast', points: pxT + ',' + PH + ' ' + pxT + ',' + pyU + ' 100,' + pyF + ' 100,' + PH
            }),
            React.createElement('polyline', {
              className: 'ocgu-cprev-pace-line', 'data-kind': 'actual', points: '0,' + PH + ' ' + pxT + ',' + pyU
            }),
            React.createElement('polyline', {
              className: 'ocgu-cprev-pace-line', 'data-kind': 'forecast', style: { strokeDasharray: '2.07 2.07' },
              points: pxT + ',' + pyU + ' 100,' + pyF
            })),
          React.createElement('span', { className: 'ocgu-cprev-pace-limit' }),
          React.createElement('span', { className: 'ocgu-cprev-pace-dot', style: { left: pxT + '%', top: pyU + 'px' } }),
          React.createElement('span', { className: 'ocgu-cprev-pace-dot', 'data-kind': 'forecast', style: { left: '100%', top: pyF + 'px' } }));
      };
      // 顺序：极简模式 → 非极简浮窗 → 条状进度 → 预计用量走势；四个图各自包在等高 figure 里，水平中线严格对齐。
      // 预览不再显示金额（极简 / 非极简只留环），因此这里也不做人民币 / 美元换算。
      return React.createElement('div', { className: 'ocgu-cprev' },
        React.createElement('div', { key: 'minimal', className: 'ocgu-cprev-item' },
          React.createElement('div', { className: 'ocgu-cprev-figure' },
            // 极简模式在真实浮窗里没有外框：只有三环嵌套直接浮在胶囊里，这里同样不加卡片底 / 边框
            React.createElement('div', { className: 'ocgu-cprev-inline' },
              React.createElement('svg', {
                width: '30', height: '30', viewBox: '0 0 26 26', 'aria-hidden': 'true', focusable: 'false'
              }, nestKids))),
          React.createElement('span', { className: 'ocgu-cprev-cap' }, t('color.preview.minimal'))),
        React.createElement('div', { key: 'normal', className: 'ocgu-cprev-item' },
          React.createElement('div', { className: 'ocgu-cprev-figure' },
            React.createElement('div', { className: 'ocgu-cprev-card' },
              miniRing('monthly'), miniRing('weekly'), miniRing('rolling'))),
          React.createElement('span', { className: 'ocgu-cprev-cap' }, t('color.preview.normal'))),
        React.createElement('div', { key: 'bar', className: 'ocgu-cprev-item' },
          React.createElement('div', { className: 'ocgu-cprev-figure' },
            React.createElement('div', {
              className: 'ocgu-cprev-card', style: { height: 'auto', padding: '8px 10px', borderRadius: '12px' }
            }, React.createElement('div', { className: 'ocgu-cprev-bars' }, bars))),
          React.createElement('span', { className: 'ocgu-cprev-cap' }, t('color.preview.bar'))),
        React.createElement('div', { key: 'pace', className: 'ocgu-cprev-item' },
          React.createElement('div', { className: 'ocgu-cprev-figure' }, cprevPace()),
          React.createElement('span', { className: 'ocgu-cprev-cap' }, t('color.preview.pace'))));
    };

    var refresh = function () {
      setLoading(true);
      requestRefresh(currentRemote(), viewRef.current, {
        getRemote: currentRemote,
        onView: apply,
        onDone: function (ok, m) {
          setLoading(false);
          say('refresh',
            ok ? t('settings.updated', { time: fmtTime(nsValue(viewRef.current).lastUpdated) })
               : t('settings.failed', { err: m === ERR_TIMEOUT ? t('msg.timeout') : (m || t('msg.unknownErr')) }),
            ok ? '' : 'error');
        }
      });
    };

    var saveKey = function (which) {
      var rowId = which === 'ds' ? 'dsKey' : 'ocgKey';
      var draft = (which === 'ds' ? dsKeyDraft : ocgKeyDraft).trim();
      if (!draft) { say(rowId, t('msg.needKey'), 'error'); return; }
      // 长度护栏：API Key 不会有 512 字符以上，防止误粘贴整段文本把配置撑大
      if (draft.length > 512) { say(rowId, t('msg.keyTooLong'), 'error'); return; }
      var patch = which === 'ds' ? { deepseekApiKey: draft } : { apiKey: draft };
      updateNs(remote, viewRef.current, patch, function (err, nv) {
        if (err || !nv) { say(rowId, t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        if (which === 'ds') setDsKeyDraft(''); else setOcgKeyDraft('');
        say(rowId, t('msg.keySaved', { which: which === 'ds' ? 'DeepSeek' : 'OpenCode Go' }));
      });
    };
    var clearKey = function (which) {
      var rowId = which === 'ds' ? 'dsKey' : 'ocgKey';
      var patch = which === 'ds' ? { deepseekApiKey: '' } : { apiKey: '' };
      updateNs(remote, viewRef.current, patch, function (err, nv) {
        if (err || !nv) { say(rowId, t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say(rowId, t('msg.cleared'));
      });
    };

    var saveRefresh = function () {
      var v = Number(refreshDraft);
      if (!isFinite(v) || v <= 0) { say('interval', t('msg.invalidMinutes'), 'error'); return; }
      updateNs(remote, viewRef.current, { refreshMinutes: v }, function (err, nv) {
        if (err || !nv) { say('interval', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('interval', t('msg.intervalSet', { n: nsValue(nv).refreshMinutes }));
      });
    };

    var toggleWidget = function () {
      updateNs(remote, viewRef.current, { widgetVisible: !(!!value.widgetVisible) }, function (err, nv) {
        if (err || !nv) { say('widget', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('widget', nsValue(nv).widgetVisible ? t('msg.widgetShown') : t('msg.widgetHidden'));
      });
    };

    // 浮窗上是否显示 DeepSeek 余额（关掉后只留 OCG 三组环，浮窗变窄）
    // 侧栏入口：开关只控制「侧栏那一行」是否注册；主面板（main）常驻，隐藏行时不影响。
    // 注意：侧栏行的注册状态不跟配置自动联动，**任何改动 sidebarEntry 的路径都必须调用 syncSidebarRow**，
    // 否则「导入配置把开关打开」之后侧栏行不会出现，要手动开关一次才生效（3.4.0 修的就是这个）。
    var syncSidebarRow = function (nv) {
      if (!props.sidebarApi || typeof props.sidebarApi.apply !== 'function') return;
      try { props.sidebarApi.apply(nsValue(nv).sidebarEntry === true); } catch (e) { /* 侧栏不可用时忽略 */ }
    };
    var toggleSidebarEntry = function () {
      var next = !(value.sidebarEntry === true);
      updateNs(remote, viewRef.current, { sidebarEntry: next }, function (err, nv) {
        if (err || !nv) { say('sidebar', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        syncSidebarRow(nv);
        say('sidebar', nsValue(nv).sidebarEntry === true ? t('msg.sidebarOn') : t('msg.sidebarOff'));
      });
    };
    var toggleBalance = function () {
      updateNs(remote, viewRef.current, { showBalance: !(value.showBalance !== false) }, function (err, nv) {
        if (err || !nv) { say('balance', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('balance', nsValue(nv).showBalance === false ? t('msg.balanceHidden') : t('msg.balanceShown'));
      });
    };

    // 极简模式：三环嵌套（R/W/M）+ 环心余额；关掉即回「余额 + 三颗独立圆环」
    var toggleMinimal = function () {
      updateNs(remote, viewRef.current, { minimalMode: !(value.minimalMode === true) }, function (err, nv) {
        if (err || !nv) { say('minimal', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('minimal', nsValue(nv).minimalMode === true ? t('msg.minimalOn') : t('msg.minimalOff'));
      });
    };

    // 切换用量进度口径（已使用 / 剩余）：数字即时反转，无需刷新
    var setMode = function (m) {
      if (modeOf(value) === m) return;
      updateNs(remote, viewRef.current, { percentMode: m }, function (err, nv) {
        if (err || !nv) { say('mode', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
      });
    };

    // 切换参考模型（多选，最多 5 个；只影响折算显示，不触网）
    var setQuotaModels = function (ids) {
      var next = ids.slice(0, QUOTA_MAX_MODELS);
      if (!next.length) return;
      var cur = quotaModelIds(value);
      if (cur.join('\u0000') === next.join('\u0000')) return;
      updateNs(remote, viewRef.current, { quotaRefModels: next, quotaRefModel: next[0] }, function (err, nv) {
        if (err || !nv) { say('quota', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
      });
    };
    var toggleQuotaModel = function (id) {
      var cur = quotaModels(value).map(function (m) { return m.id; });
      var idx = cur.indexOf(id);
      if (idx >= 0) {
        if (cur.length <= 1) return; // 至少保留一个
        cur = cur.slice(0, idx).concat(cur.slice(idx + 1));
      } else {
        if (cur.length >= QUOTA_MAX_MODELS) return;
        cur = cur.concat([id]);
      }
      setQuotaModels(cur);
    };

    // 切换计价币种（auto / cny / usd）
    var setCurrency = function (m) {
      if (String(value.currencyMode || 'auto') === m) return;
      updateNs(remote, viewRef.current, { currencyMode: m }, function (err, nv) {
        if (err || !nv) { say('currency', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
      });
    };

    // 浮窗左侧余额数据来源（deepseek / quota）
    var setPillSrc = function (v) {
      if (String(value.pillBalanceSource || 'deepseek') === v) return;
      updateNs(remote, viewRef.current, { pillBalanceSource: v }, function (err, nv) {
        if (err || !nv) { say('pillSrc', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('pillSrc', v === 'quota' ? t('msg.pillSrcQuota') : t('msg.pillSrcDeepseek'));
      });
    };
    // 浮窗左侧选「OCG配额剩余」时，单选取哪个参考模型的配额
    var setPillQuotaModel = function (id) {
      var next = String(id || '');
      if (!next || String(value.pillQuotaModel || '') === next) return;
      var models = quotaModels(value), name = next;
      for (var i = 0; i < models.length; i++) if (models[i].id === next) { name = models[i].name || next; break; }
      updateNs(remote, viewRef.current, { pillQuotaModel: next }, function (err, nv) {
        if (err || !nv) { say('pillModel', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('pillModel', t('msg.pillQuotaModel', { name: name }));
      });
    };
    // 悬停浮层各段的显隐（全不勾选 = 只留进度条）
    var tipDataMsg = function (v) {
      var list = [];
      if (v.tipShowBalance !== false) list.push(t('tip.chkDeepseek'));
      if (v.tipShowQuota !== false) list.push(t('tip.chkQuota'));
      if (v.tipShowPace !== false) list.push(t('tip.chkPace'));
      return list.length ? t('msg.tipData', { list: list.join(isZhLocale(t) ? '、' : ', ') }) : t('msg.tipDataNone');
    };
    var saveTipData = function (patch) {
      updateNs(remote, viewRef.current, patch, function (err, nv) {
        if (err || !nv) { say('tipData', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('tipData', tipDataMsg(nsValue(nv)));
      });
    };
    var toggleTipBalance = function () {
      saveTipData({ tipShowBalance: !(value.tipShowBalance !== false) });
    };
    var toggleTipQuota = function () {
      saveTipData({ tipShowQuota: !(value.tipShowQuota !== false) });
    };
    var toggleTipPace = function () {
      saveTipData({ tipShowPace: !(value.tipShowPace !== false) });
    };

    var resetPos = function () {
      updateNs(remote, viewRef.current, DEFAULT_ANCHORS, function (err, nv) {
        if (err || !nv) { say('pos', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        say('pos', t('msg.posReset'));
      });
    };

    // 一键恢复默认设置（区块右下角按钮）：口径 / 间隔 / 极简 / 余额 / 位置 一次写回
    var resetAll = function () {
      var patch = {
        percentMode: 'used',
        refreshMinutes: 5,
        minimalMode: true,
        widgetScale: 1,
        ringOuter: 'monthly',
        ringMiddle: 'weekly',
        ringInner: 'rolling',
        showBalance: false,
        widgetVisible: true,
        quotaRefModel: 'deepseek-v4.1-flash',
        quotaRefModels: ['deepseek-v4.1-flash'],
        pillQuotaModel: '',
        currencyMode: 'auto',
        pillBalanceSource: 'deepseek',
        tipShowBalance: true,
        tipShowQuota: true,
        tipShowPace: true,
        widgetAnchorX: DEFAULT_ANCHORS.widgetAnchorX,
        widgetOffsetX: DEFAULT_ANCHORS.widgetOffsetX,
        widgetAnchorY: DEFAULT_ANCHORS.widgetAnchorY,
        widgetOffsetY: DEFAULT_ANCHORS.widgetOffsetY,
        // 配色一并回到默认（统一配色开、取消跟随宿主、三档 × 两处颜色留空 = 主题默认绿 / 橙 / 红）
        colorUnified: true,
        colorFollowHost: false,
        colorAll: '', colorAllWarn: '', colorAllDanger: '',
        colorRing: '', colorRingWarn: '', colorRingDanger: '',
        colorBar: '', colorBarWarn: '', colorBarDanger: ''
      };
      updateNs(remote, viewRef.current, patch, function (err, nv) {
        if (err || !nv) { say('resetAll', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
        setRefreshDraft(String(nsValue(nv).refreshMinutes || 5));
        say('resetAll', t('msg.resetAllDone'));
      });
    };

    // ── 配置导出 / 导入 ──────────────────────────────────────────────────────
    // 只导出「界面设置」白名单，API Key（apiKey / deepseekApiKey）永远不导出，即便用户手动填过覆盖值。
    var EXPORT_KEYS = [
      'refreshMinutes', 'widgetVisible', 'widgetScale', 'sidebarEntry',
      'showBalance', 'pillBalanceSource', 'tipShowBalance', 'tipShowQuota', 'tipShowPace',
      'percentMode', 'quotaRefModel', 'quotaRefModels', 'currencyMode', 'minimalMode', 'pillQuotaModel',
      'ringOuter', 'ringMiddle', 'ringInner',
      'colorUnified', 'colorFollowHost',
      'colorAll', 'colorAllWarn', 'colorAllDanger',
      'colorRing', 'colorRingWarn', 'colorRingDanger',
      'colorBar', 'colorBarWarn', 'colorBarDanger',
      'widgetAnchorX', 'widgetOffsetX', 'widgetAnchorY', 'widgetOffsetY'
    ];
    var readExportable = function () {
      var v = nsValue(viewRef.current), out = {};
      for (var i = 0; i < EXPORT_KEYS.length; i++) {
        var k = EXPORT_KEYS[i];
        if (v[k] !== undefined && v[k] !== null) out[k] = v[k];
      }
      return out;
    };
    var doExport = function () {
      try {
        var d = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
        var payload = {
          app: 'dsh-opencode-go-usage',
          kind: 'settings',
          configVersion: 1,
          pluginVersion: String(nsValue(viewRef.current).pluginVersion || ''),
          exportedAt: d.toISOString(),
          settings: readExportable()
        };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'ocg-usage-settings-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
        setExportOpen(false);
        say('exportCfg', t('msg.exportDone'));
      } catch (e) {
        setExportOpen(false);
        say('exportCfg', t('msg.importFailed', { err: (e && e.message) || e }), 'error');
      }
    };
    var IMPORT_TYPES = {
      refreshMinutes: 'number', widgetVisible: 'boolean', widgetScale: 'number', sidebarEntry: 'boolean',
      showBalance: 'boolean', pillBalanceSource: 'string', tipShowBalance: 'boolean', tipShowQuota: 'boolean', tipShowPace: 'boolean',
      percentMode: 'string', quotaRefModel: 'string', currencyMode: 'string', minimalMode: 'boolean', pillQuotaModel: 'string',
      ringOuter: 'string', ringMiddle: 'string', ringInner: 'string',
      colorUnified: 'boolean', colorFollowHost: 'boolean',
      colorAll: 'string', colorAllWarn: 'string', colorAllDanger: 'string',
      colorRing: 'string', colorRingWarn: 'string', colorRingDanger: 'string',
      colorBar: 'string', colorBarWarn: 'string', colorBarDanger: 'string',
      widgetAnchorX: 'string', widgetOffsetX: 'number', widgetAnchorY: 'string', widgetOffsetY: 'number'
    };
    var clampImport = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
    // 导入是「解析用户的任意 JSON 文件」，按不可信输入处理：
    // · 只读白名单键（IMPORT_TYPES），且只读**自有属性**，防原型链取值；
    // · 派生对象 patch 的键全部来自白名单，外部数据不可能写进原型（无原型污染面）；
    // · 字符串限长、数字限范围、枚举限值，超限/非法直接丢弃；
    // · 文件体积在 importFile 里先行限制，避免超大 JSON 卡住 UI。
    var IMPORT_MAX_BYTES = 512 * 1024;
    var IMPORT_MAX_STRING = 160;
    var sanitizeImport = function (raw) {
      var src = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.settings && typeof raw.settings === 'object' && !Array.isArray(raw.settings)
        ? raw.settings
        : raw;
      if (!src || typeof src !== 'object' || Array.isArray(src)) return { patch: {}, count: 0, badShape: true };
      var patch = {}, count = 0;
      for (var k in IMPORT_TYPES) {
        if (!Object.prototype.hasOwnProperty.call(IMPORT_TYPES, k)) continue;
        if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
        var want = IMPORT_TYPES[k], val = src[k];
        if (val === undefined || val === null) continue;
        if (want === 'number') { if (typeof val !== 'number' || !isFinite(val)) continue; }
        else if (want === 'boolean') { if (typeof val !== 'boolean') continue; }
        else {
          if (typeof val !== 'string') continue;
          if (!val || val.length > IMPORT_MAX_STRING) continue;
        }
        if (k === 'widgetScale') val = clampImport(val, 0.8, 2);
        if (k === 'refreshMinutes') val = clampImport(val, 0.5, 1440);
        if (k === 'percentMode' && val !== 'used' && val !== 'left') continue;
        if (k === 'currencyMode' && ['auto', 'cny', 'usd'].indexOf(val) < 0) continue;
        if (k === 'pillBalanceSource' && ['deepseek', 'quota'].indexOf(val) < 0) continue;
        if ((k === 'ringOuter' || k === 'ringMiddle' || k === 'ringInner') && ['rolling', 'weekly', 'monthly'].indexOf(val) < 0) continue;
        if (/^color(All|Ring|Bar)(Warn|Danger)?$/.test(k) && !normalizeColor(val)) continue;
        if (k === 'widgetAnchorX' && ['card-left', 'card-right', 'view-left', 'view-right'].indexOf(val) < 0) continue;
        if (k === 'widgetAnchorY' && ['card-top', 'card-bottom', 'view-top', 'view-bottom'].indexOf(val) < 0) continue;
        if (k === 'quotaRefModel' && !val) continue;
        patch[k] = val;
        count++;
      }
      if (Array.isArray(src.quotaRefModels)) {
        var qids = src.quotaRefModels.filter(function (x) {
          return typeof x === 'string' && x && x.length <= IMPORT_MAX_STRING;
        }).slice(0, 5);
        if (qids.length) { patch.quotaRefModels = qids; count++; }
      }
      return { patch: patch, count: count, badShape: false };
    };
    var importFile = function (file) {
      if (!file) return;
      if (typeof file.size === 'number' && file.size > IMPORT_MAX_BYTES) {
        say('importCfg', t('msg.importFailed', { err: t('msg.importTooLarge') }), 'error');
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var parsed = null;
        try { parsed = JSON.parse(String(reader.result || '')); }
        catch (e) { say('exportCfg', t('msg.importFailed', { err: (e && e.message) || e }), 'error'); return; }
        var res = sanitizeImport(parsed);
        if (res.badShape) { say('importCfg', t('msg.importFailed', { err: t('msg.importBadShape') }), 'error'); return; }
        if (!res.count) { say('importCfg', t('msg.importFailed', { err: t('msg.importEmpty') }), 'error'); return; }
        updateNs(remote, viewRef.current, res.patch, function (err, nv) {
          if (err || !nv) { say('importCfg', t('msg.importFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
          apply(nv);
          setRefreshDraft(String(nsValue(nv).refreshMinutes || 5));
          syncSidebarRow(nv);
          say('importCfg', t('msg.importDone', { n: res.count }));
        });
      };
      reader.onerror = function () { say('importCfg', t('msg.importFailed', { err: 'read error' }), 'error'); };
      reader.readAsText(file);
    };

    var statusText = function (s) {
      if (s === 'auto') return t('status.auto');
      if (s === 'manual') return t('status.manual');
      if (s === 'loading') return t('status.loading');
      return t('status.missing');
    };
    var badgeTone = function (s) { return (s === 'auto' || s === 'manual') ? 'ok' : (s === 'loading' ? '' : 'warn'); };
    var dsKeyStatus = value.balanceKeyStatus || 'loading';
    var ocgKeyStatus = value.keyStatus || 'loading';
    var hasData = !!value.lastUpdated;
    var ax = typeof value.widgetAnchorX === 'string' ? value.widgetAnchorX : DEFAULT_ANCHORS.widgetAnchorX;
    var ay = typeof value.widgetAnchorY === 'string' ? value.widgetAnchorY : DEFAULT_ANCHORS.widgetAnchorY;
    var isDefaultPos = DEFAULT_ANCHORS.widgetAnchorX === ax && DEFAULT_ANCHORS.widgetAnchorY === ay
      && value.widgetOffsetX === DEFAULT_ANCHORS.widgetOffsetX && value.widgetOffsetY === DEFAULT_ANCHORS.widgetOffsetY;
    var refreshMinutes = value.refreshMinutes || 5;
    // 当前进度口径：left（剩余，默认）/ used（已使用）
    var mode = modeOf(value);

    // keyHint 形如 "sk-****5590（DEEPSEEK_API_KEY）"，页面里只取掩码本身，避免括号套括号
    var masked = function (h) { return String(h || '').split('（')[0].trim() || t('status.missing'); };
    // 样式表在 CSS 常量里（.ocgu-btn / .ocgu-input / .ocgu-msg / .ocgu-card / .ocgu-badge …），
    // 这里只留必须按状态现算的内联项；hover / active / focus 交给 CSS（内联样式写不了伪类）。
    var refreshMsg = msgOf('refresh');
    var usagePace = paceOf(usage);
    var winList = WINDOWS.map(function (w) {
      return React.createElement(UsageRow, {
        key: w.key, label: t('float.groupTitle', { win: winName(w, t), mini: w.mini }), win: windowOf(usage, w.key), winKey: w.key, mode: mode, t: t
      });
    });

    // ── 标签页与控件助手 ──
    var tabState = React.useState('usage');
    var tab = tabState[0], setTab = tabState[1];
    var tabButton = function (id, key) {
      return React.createElement('button', {
        key: id, type: 'button', className: 'ocgu-seg-item', role: 'tab',
        'aria-selected': tab === id ? 'true' : 'false', 'data-on': tab === id ? '1' : '0',
        onClick: function () { setTab(id); }
      }, t(key));
    };
    // 开关控件（照抄宿主实现）：disabled 时按钮禁用，整行另由 data-disabled 变灰
    var sw = function (on, onToggle, label, disabled) {
      return React.createElement('button', {
        key: 'sw', type: 'button', className: 'ocgu-switch',
        role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label,
        disabled: !!disabled, onClick: disabled ? undefined : onToggle
      }, React.createElement('span', { className: 'ocgu-thumb' }));
    };
    var openConsole = function () {
      try { window.open('https://opencode.ai/console', '_blank', 'noopener'); } catch (e) { /* 打不开不影响其它功能 */ }
    };
    // 配额 / 币种：本页与浮层共用同一套计算（quotaSetRows / quotaTipRows 在模块作用域）
    var qSetRows = quotaSetRows(value, t);
    var modelList = goModelList(value);
    var selQuotaModels = quotaModels(value);
    var selQuotaIds = selQuotaModels.map(function (m) { return m.id; });
    var quotaSummary = selQuotaModels.length
      ? selQuotaModels.map(function (m) { return m.name || m.id; }).join(' + ')
      : t('quota.loading');
    var errList = fetchErrors(value, t);
    var errText = errList.length ? t('err.prefix') + errList.join(isZhLocale(t) ? '、' : ', ') : '';
    var curButton = function (m, key) {
      var on = String(value.currencyMode || 'auto') === m;
      return React.createElement('button', {
        key: m, type: 'button', className: 'ocgu-seg-item', role: 'radio',
        'aria-checked': on ? 'true' : 'false', 'data-on': on ? '1' : '0',
        onClick: function () { setCurrency(m); }
      }, t(key));
    };
    // 悬停浮层余额数据的下拉摘要（如「DS余额 + OCG配额剩余」/「都不显示」）
    var tipDataNames = [];
    if (value.tipShowBalance !== false) tipDataNames.push(t('pill.srcDeepseek'));
    if (value.tipShowQuota !== false) tipDataNames.push(t('pill.srcQuota'));
    if (value.tipShowPace !== false) tipDataNames.push(t('tip.chkPace'));
    var tipDataSummary = tipDataNames.length ? tipDataNames.join(' + ') : t('tip.ddNone');
    // 浮窗左侧余额数据来源的二选一按钮（同一套小号分段样式）
    var pillSrcButton = function (v, key) {
      var on = String(value.pillBalanceSource || 'deepseek') === v;
      return React.createElement('button', {
        key: v, type: 'button', className: 'ocgu-seg-item', role: 'radio',
        'aria-checked': on ? 'true' : 'false', 'data-on': on ? '1' : '0',
        onClick: function () { setPillSrc(v); }
      }, t(key));
    };
    // 三环映射：选到已被占用的窗口时两个环互换（保证三环数据不重复）
    var setRingRole = function (role, key) {
      var cur = ringKeysOf(value);
      if (cur[role] === key) return;
      var patch = {};
      var other = null;
      var i;
      for (i = 0; i < RING_ROLES.length; i++) {
        var r = RING_ROLES[i];
        if (r !== role && cur[r] === key) other = r;
      }
      for (i = 0; i < RING_ROLES.length; i++) patch[RING_FIELDS[RING_ROLES[i]]] = cur[RING_ROLES[i]];
      patch[RING_FIELDS[role]] = key;
      if (other) patch[RING_FIELDS[other]] = cur[role];
      updateNs(remote, viewRef.current, patch, function (err, nv) {
        if (err || !nv) { say('ringMap', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error'); return; }
        apply(nv);
      });
    };
    var ringRoleSeg = function (role) {
      var cur = ringKeysOf(value);
      var off = !value.widgetVisible || value.minimalMode !== true;
      var buttons = WINDOWS.map(function (w) {
        var on = cur[role] === w.key;
        return React.createElement('button', {
          key: w.key, type: 'button', className: 'ocgu-seg-item', role: 'radio',
          'aria-checked': on ? 'true' : 'false', 'data-on': on ? '1' : '0',
          disabled: off, title: t('win.' + w.key),
          'aria-label': t('ring.' + role) + ' ' + t('win.' + w.key),
          onClick: function () { setRingRole(role, w.key); }
        }, t('ring.w.' + w.key));
      });
      return React.createElement('div', { key: role, className: 'ocgu-rmap-segrow' },
        React.createElement('span', { className: 'ocgu-rmap-seglabel' }, t('ring.' + role)),
        React.createElement(Seg, {
          key: 'seg', label: t('ring.' + role), title: t('ring.' + role),
          value: cur[role], disabled: off
        }, buttons));
    };
    // 实时预览：按当前映射画三环，数据与口径跟浮窗一致
    var ringMapPreview = function () {
      var pmode = modeOf(value);
      var hasData = !!value.lastUpdated;
      var cur = ringKeysOf(value);
      var RAD = { outer: 34.2, middle: 22.8, inner: 11.4 };
      var CX = 40, CY = 40;
      var LEVEL_COLOR = {
        // 正常档跟随用户配色（与浮窗 / 浮层 / 设置页共用同一组 CSS 变量），阈值档保持语义色
        ok: 'var(--ocgu-c-ring,var(--dsw-alias-state-success-primary))',
        warn: 'var(--dsw-alias-state-warn-primary)',
        danger: 'var(--dsw-alias-state-error-primary)',
        empty: 'var(--dsw-alias-label-tertiary)'
      };
      var circles = [];
      var rows = [];
      RING_ROLES.forEach(function (role) {
        var key = cur[role];
        var win = windowOf(value.usage, key);
        var has = hasData && !!(win.status || win.resetsAt);
        var d = dispOf(win.percent, pmode);
        var rr = RAD[role];
        var cc = 2 * Math.PI * rr;
        circles.push(React.createElement('circle', {
          key: 't' + role, cx: CX, cy: CY, r: rr, fill: 'none',
          stroke: LEVEL_COLOR[has ? d.level : 'empty'], strokeOpacity: 0.32, strokeWidth: 5.2
        }));
        circles.push(React.createElement('circle', {
          key: 'a' + role, cx: CX, cy: CY, r: rr, fill: 'none',
          stroke: LEVEL_COLOR[has ? d.level : 'empty'], strokeWidth: 6.0, strokeLinecap: 'round',
          strokeDasharray: String(cc),
          strokeDashoffset: String(has ? cc * (1 - d.value / 100) : cc),
          transform: 'rotate(-90 ' + CX + ' ' + CY + ')'
        }));
        rows.push(React.createElement('div', { key: role, className: 'ocgu-rmap-row' },
          React.createElement('span', {
            className: 'ocgu-rmap-dot',
            style: { background: LEVEL_COLOR[has ? d.level : 'empty'] }
          }),
          React.createElement('span', null, t('ring.' + role) + ' · ' + t('ring.w.' + key)),
          React.createElement('em', null, has ? d.value + '%' : t('ring.none'))));
      });
      return React.createElement('div', { className: 'ocgu-rmap' },
        React.createElement('svg', {
          width: '80', height: '80', viewBox: '0 0 80 80', 'aria-hidden': 'true', focusable: 'false'
        }, circles),
        React.createElement('div', { className: 'ocgu-rmap-legend' }, rows));
    };
    // 浮窗大小：拖动条调档（8 档，仅默认位有文字，其余只有刻度）
    // 拖动会连续触发 onChange，若每次都立刻 updateNs，第二次起就会带着上一版的 revision 去写，
    // 被宿主的 settings 服务判为 SettingsConflictError（"settings namespace ... changed since it was read"）。
    // 因此这里做两件事：① 180ms 防抖，合并一次拖动中的多次取值；② 串行写入，前一次回来后再写下一档（用最新的 view）。
    var scaleTimer = null;
    var scalePending = null;
    var scaleBusy = false;
    var commitScale = function () {
      if (scaleBusy || scalePending === null) return;
      var s = scalePending;
      scalePending = null;
      scaleBusy = true;
      updateNs(remote, viewRef.current, { widgetScale: s }, function (err, nv) {
        scaleBusy = false;
        if (err || !nv) {
          say('scale', t('msg.saveFailed', { err: err || t('msg.unknownErr') }), 'error');
          return;
        }
        apply(nv);
        if (scalePending !== null) commitScale();
      });
    };
    var setScale = function (s) {
      scalePending = s;
      if (scaleTimer) clearTimeout(scaleTimer);
      scaleTimer = setTimeout(function () { scaleTimer = null; commitScale(); }, 180);
    };
    var scaleIdx = scaleIndexOf(value);
    var scaleSlider = React.createElement('div', { className: 'ocgu-scale' },
      React.createElement('div', { key: 'track', className: 'ocgu-scale-track' },
        React.createElement('input', {
          type: 'range', className: 'ocgu-scale-input',
          min: 0, max: SCALE_STEPS.length - 1, step: 1, value: scaleIdx,
          'aria-label': t('field.scale'),
          'aria-valuetext': Math.round(SCALE_STEPS[scaleIdx] * 100) + '%',
          onChange: function (e) {
            var i = Number(e.target.value);
            if (i >= 0 && i < SCALE_STEPS.length) setScale(SCALE_STEPS[i]);
          }
        }),
        React.createElement('div', { key: 'ticks', className: 'ocgu-scale-ticks', 'aria-hidden': 'true' },
          SCALE_STEPS.map(function (s, i) {
            return React.createElement('span', {
              key: i, className: 'ocgu-scale-tick', 'data-on': i === scaleIdx ? '1' : '0',
              style: { left: (i / (SCALE_STEPS.length - 1) * 100) + '%' }
            }, i === SCALE_DEFAULT_INDEX ? t('scale.default') : '');
          }))),
      React.createElement('span', { key: 'v', className: 'ocgu-scale-val' }, Math.round(SCALE_STEPS[scaleIdx] * 100) + '%'));
    var openRepo = function () {
      try { window.open('https://github.com/verneuil/dsh-opencode-go-usage', '_blank', 'noopener'); } catch (e) { /* 同上 */ }
    };
    // GitHub 官方 mark（16×16，用 currentColor 跟随主题）
    var githubIcon = function () {
      return React.createElement('svg', {
        width: '16', height: '16', viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false', fill: 'currentColor'
      }, React.createElement('path', {
        d: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z'
      }));
    };
    // OpenCode 官方 favicon（opencode.ai/favicon.svg，512×512 原样缩到 18×18）
    var opencodeIcon = function () {
      return React.createElement('svg', {
        width: '18', height: '18', viewBox: '0 0 512 512', 'aria-hidden': 'true', focusable: 'false'
      },
        React.createElement('rect', { width: '512', height: '512', fill: '#131010' }),
        React.createElement('path', { d: 'M320 224V352H192V224H320Z', fill: '#5A5858' }),
        React.createElement('path', {
          fillRule: 'evenodd', clipRule: 'evenodd',
          d: 'M384 416H128V96H384V416ZM320 160H192V352H320V160Z', fill: '#ffffff'
        }));
    };

    // 配色变量写在本根节点上，设置页内所有进度条 / 预览 / 三环预览都从这里继承
    return React.createElement('div', {
      className: embedded ? 'ocgu-embedded' : undefined,
      style: Object.assign({ padding: embedded ? '0 0 20px' : '4px 0 20px' }, colorVarStyle(value))
    },
      embedded ? null : React.createElement('div', { className: 'ocgu-title-row' },
        React.createElement('div', { className: 'ocgu-sec' }, t('settings.title')),
        React.createElement('button', {
          className: 'ocgu-iconbtn', onClick: openRepo,
          title: t('aria.github'), 'aria-label': t('aria.github')
        }, githubIcon()),
        // 版本号：宿主把 UA 里的版本写进配置投影，客户端只读
        value.pluginVersion
          ? React.createElement('span', { className: 'ocgu-ver', title: 'dsh-opencode-go-usage v' + value.pluginVersion },
            'v' + value.pluginVersion)
          : null),
      // 标签栏：紧跟标题，不再有说明文字与右上角常驻控件（两者已移入「通用」标签）
      React.createElement('div', { className: 'ocgu-tabs' },
        React.createElement(Seg, {
          key: 'tabs', role: 'tablist', label: t('aria.tabs'), value: tab
        },
          tabButton('usage', 'tab.usage'),
          tabButton('widget', 'tab.widget'),
          tabButton('color', 'tab.color'),
          tabButton('general', 'tab.general'))),

      // ── 标签一：用量（配额参考 + 计价币种 + 套餐配额卡片 + 自动刷新间隔）──
      tab === 'usage' ? React.createElement('div', { key: 'usage', className: 'ocgu-tabpane' },
      // 金额显示计价币种（本标签第一项）：小号分段控件 = 自动 / ¥ 人民币 / ＄ 美元
      React.createElement(FieldRow, {
        title: t('field.currency'),
        hint: fxHint(value, t),
        msg: msgOf('currency'),
        tone: toneOf('currency'),
        nowrap: true,
        control: [
          React.createElement(Seg, {
            key: 'seg', label: t('field.currency'), title: t('cur.autoHint'),
            value: String(value.currencyMode || 'auto')
          }, curButton('auto', 'cur.auto'), curButton('cny', 'cur.cny'), curButton('usd', 'cur.usd'))
        ]
      }),
      // 配额参考模型选择（紧跟在计价币种下方）
      React.createElement(FieldRow, {
        title: t('quota.pick'),
        hint: quotaModelHint(value, t),
        msg: msgOf('quota'),
        tone: toneOf('quota'),
        nowrap: true,
        control: [
          React.createElement('details', { key: 'quotaDd', className: 'ocgu-dd', ref: quotaDdRef },
            React.createElement('summary', { className: 'ocgu-dd-sum', title: quotaSummary }, quotaSummary),
            React.createElement('div', {
              className: 'ocgu-dd-panel', style: { maxHeight: '280px', overflowY: 'auto' }
            }, modelList.length
              ? modelList.map(function (m) {
                var on = selQuotaIds.indexOf(m.id) >= 0;
                var off = !on && selQuotaIds.length >= QUOTA_MAX_MODELS;
                return React.createElement('label', {
                  key: m.id, className: 'ocgu-dd-item', title: m.name || m.id,
                  'data-disabled': off ? '1' : '0'
                },
                  React.createElement('input', {
                    type: 'checkbox', checked: on, disabled: off,
                    onChange: function () { toggleQuotaModel(m.id); },
                    'aria-label': m.name || m.id
                  }),
                  m.name || m.id);
              })
              : React.createElement('div', { className: 'ocgu-dd-item', style: { color: 'var(--dsw-alias-label-tertiary)' } }, t('quota.loading'))))
        ]
      }),
      // 套餐配额：标题照搬字段标题样式；每个模型一行，四列按最长内容 + 2 字符间距对齐
      React.createElement('div', { className: 'ocgu-qset', title: quotaSrcHint(value, t) },
        React.createElement('div', { className: 'ocgu-field-title' }, t('quota.title')),
        qSetRows.length ? React.createElement('div', { className: 'ocgu-qset-grid' },
          qSetRows.map(function (row, i) {
            var cell = function (labelKey, value) {
              return React.createElement('span', { className: 'ocgu-qset-cell' },
                React.createElement('span', { className: 'ocgu-qset-lb' }, t(labelKey)), value);
            };
            var parts = [React.createElement('div', { className: 'ocgu-qset-row', key: row.key },
              cell('quota.colModel', row.name),
              cell('quota.colQuota', row.quota),
              cell('quota.colUsed', row.used),
              cell('quota.colLeft', row.left))];
            if (i < qSetRows.length - 1) {
              parts.push(React.createElement('span', {
                className: 'ocgu-qset-sep', key: row.key + '-sep', 'aria-hidden': 'true'
              }));
            }
            return parts;
          }))
          : React.createElement('div', { className: 'ocgu-hint' }, t('quota.loading'))),
      React.createElement('div', { className: 'ocgu-card', style: { marginTop: '10px' } },
        React.createElement('div', { className: 'ocgu-field-title', style: { marginBottom: '10px' } }, t('usage.barsTitle')),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' } },
          React.createElement('span', { className: 'ocgu-badge', 'data-tone': badgeTone(ocgKeyStatus) }, statusText(ocgKeyStatus)),
          React.createElement('span', { className: 'ocgu-hint' }, value.keyHint || 'OPENCODE_GO_API_KEY'),
          // 切换失败时的提示落点（隐形提示等于没有提示）
          React.createElement('span', {
            className: 'ocgu-msg', 'data-tone': msgOf('mode') ? toneOf('mode') : 'muted', role: 'status', 'aria-live': 'polite',
            title: msgOf('mode') || '', style: { marginLeft: 'auto' }
          }, msgOf('mode')),
          // 进度口径二选一（已使用 / 剩余）：贴卡片右上角
          React.createElement(Seg, {
            key: 'mode', label: t('aria.mode'), value: mode
          },
            React.createElement('button', {
              type: 'button', className: 'ocgu-seg-item', role: 'radio',
              'aria-checked': mode === 'used' ? 'true' : 'false', 'data-on': mode === 'used' ? '1' : '0',
              onClick: function () { setMode('used'); }
            }, t('mode.used')),
            React.createElement('button', {
              type: 'button', className: 'ocgu-seg-item', role: 'radio',
              'aria-checked': mode === 'left' ? 'true' : 'false', 'data-on': mode === 'left' ? '1' : '0',
              onClick: function () { setMode('left'); }
            }, t('mode.left'))),
          // 跳转 OpenCode 控制台：紧随「已使用 / 剩余」切换（原在页面标题右侧）
          React.createElement('button', {
            className: 'ocgu-iconbtn', onClick: openConsole,
            title: t('title.console'), 'aria-label': t('title.console')
          }, opencodeIcon())),
        winList,
        React.createElement('div', { className: 'ocgu-hint', style: { marginTop: '6px' } },
          t(mode === 'used' ? 'settings.cardHintUsed' : 'settings.cardHint')),
        // 三根进度条下方：本期订阅预计用量走势（续费日 + 当前已用外推，与官方控制台一致）
        usagePace ? React.createElement(PaceChart, { key: 'pace', pace: usagePace, t: t }) : null,
        value.usageError ? React.createElement('div', { className: 'ocgu-err' }, value.usageError) : null),
      // 进度条下方第一行：手动刷新 + 更新时间（时间→提示的替换规则不变：3 秒后回落到「上次更新」）
      React.createElement('div', {
        style: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }
      },
        // 抓取失败点名报错：手动刷新按钮左侧
        errText ? React.createElement('span', {
          className: 'ocgu-errline', role: 'status', 'aria-live': 'polite', title: errText
        }, errText) : null,
        React.createElement('span', {
          className: 'ocgu-msg',
          'data-tone': refreshMsg ? toneOf('refresh') : 'muted',
          role: 'status', 'aria-live': 'polite',
          title: refreshMsg || ''
        }, refreshMsg || (hasData
          ? t('settings.lastUpdated', { time: fmtTime(value.lastUpdated), rel: fmtRelative(value.lastUpdated, t) })
          : t('settings.lastUpdatedEmpty'))),
        React.createElement('button', {
          onClick: refresh, disabled: loading, className: 'ocgu-btn', 'data-kind': 'link', 'data-accent': '1',
          title: t('settings.refreshTitle')
        }, loading ? t('settings.refreshing') : t('settings.manualRefresh'))),
      // 再下面：自动刷新间隔
      React.createElement(FieldRow, {
        title: t('field.interval'),
        hint: t('field.interval.hint', { n: refreshMinutes }),
        msg: msgOf('interval'),
        tone: toneOf('interval'),
        control: [
          React.createElement('input', {
            key: 'n', type: 'number', min: '0.5', step: '0.5', className: 'ocgu-input',
            value: refreshDraft,
            onChange: function (e) { setRefreshDraft(e.target.value); },
            style: { flex: 'none', width: '96px' },
            'aria-label': t('field.interval.aria')
          }),
          React.createElement('span', { key: 'u', className: 'ocgu-hint' }, t('unit.minute')),
          React.createElement('button', {
            key: 'b', onClick: saveRefresh, className: 'ocgu-btn', 'data-kind': 'outline'
          }, t('btn.save'))
        ],
        nowrap: true
      }),

      ) : null,

      // ── 标签三：Key 管理（两把 Key）──
      tab === 'general' ? React.createElement('div', { key: 'general', className: 'ocgu-tabpane' },
      React.createElement('div', { className: 'ocgu-sub' }, t('sec.apiKey')),
      ) : null,

      // ── 标签三：悬浮窗（总开关 + 三项；总开关关闭后三项变灰且不可操作）──
      tab === 'widget' ? React.createElement('div', { key: 'widget', className: 'ocgu-tabpane' },
        React.createElement(FieldRow, {
          title: t('field.widget.master'),
          hint: value.widgetVisible
            ? t('field.widget.shown', { anchor: anchorLabel(ax, ay, t) })
            : t('field.widget.hidden'),
          msg: msgOf('widget'),
          tone: toneOf('widget'),
          nowrap: true,
          control: [sw(value.widgetVisible === true, toggleWidget, t('aria.widget'), false)]
        }),
        // ⓪ 浮窗大小：五档整体缩放（只影响浮窗自身，不影响设置页）
        React.createElement(FieldRow, {
          title: t('field.scale'),
          hint: t('field.scale.hint'),
          msg: msgOf('scale'),
          tone: toneOf('scale'),
          nowrap: true,
          disabled: !value.widgetVisible,
          control: [scaleSlider]
        }),
        // ① 浮窗左侧余额总开关：关闭后下一项一并收起
        React.createElement(FieldRow, {
          title: t('field.pillBalance'),
          hint: t('field.pillBalance.hint'),
          msg: msgOf('balance'),
          tone: toneOf('balance'),
          nowrap: true,
          disabled: !value.widgetVisible,
          control: [sw(value.showBalance !== false, toggleBalance, t('field.pillBalance'), !value.widgetVisible)]
        }),
        // ② 浮窗左侧余额数据来源（二选一，样式与「金额显示计价币种」一致）
        React.createElement(FieldRow, {
          title: t('field.pillBalanceSrc'),
          hint: t('field.pillBalanceSrc.hint'),
          msg: msgOf('pillSrc'),
          tone: toneOf('pillSrc'),
          nowrap: true,
          disabled: !value.widgetVisible || value.showBalance === false,
          control: [
            React.createElement(Seg, {
              key: 'seg', label: t('field.pillBalanceSrc'),
              value: String(value.pillBalanceSource || 'deepseek')
            }, pillSrcButton('deepseek', 'pill.srcDeepseek'), pillSrcButton('quota', 'pill.srcQuota'))
          ]
        }),
        // ②½ 左侧选「OCG配额剩余」时：从已勾选的参考模型里单选一个，浮窗左侧显示其配额剩余
        String(value.pillBalanceSource || 'deepseek') === 'quota' ? React.createElement(FieldRow, {
          title: t('field.pillQuotaModel'),
          hint: t('field.pillQuotaModel.hint'),
          msg: msgOf('pillModel'),
          tone: toneOf('pillModel'),
          nowrap: true,
          disabled: !value.widgetVisible || value.showBalance === false,
          control: [
            React.createElement('select', {
              key: 'sel', className: 'ocgu-select', value: (pillQuotaModelOf(value) || {}).id || '',
              onChange: function (e) { setPillQuotaModel(e.target.value); },
              'aria-label': t('field.pillQuotaModel')
            }, selQuotaModels.map(function (m) {
              return React.createElement('option', { key: m.id, value: m.id }, m.name || m.id);
            }))
          ]
        }) : null,
        // ③ 鼠标悬停浮层数据控制：下拉多选（全不勾则只留进度条），避免横向占位
        React.createElement(FieldRow, {
          title: t('field.tipBalanceSrc'),
          hint: t('field.tipBalanceSrc.hint'),
          msg: msgOf('tipData'),
          tone: toneOf('tipData'),
          nowrap: true,
          disabled: !value.widgetVisible,
          control: [
            React.createElement('details', { key: 'dd', className: 'ocgu-dd', ref: ddRef },
              React.createElement('summary', { className: 'ocgu-dd-sum' }, tipDataSummary),
              React.createElement('div', { className: 'ocgu-dd-panel' },
                React.createElement('label', {
                  className: 'ocgu-dd-item', title: t('pill.srcDeepseek')
                },
                  React.createElement('input', {
                    type: 'checkbox', checked: value.tipShowBalance !== false,
                    onChange: toggleTipBalance, 'aria-label': t('pill.srcDeepseek')
                  }),
                  t('pill.srcDeepseek')),
                React.createElement('label', {
                  className: 'ocgu-dd-item', title: t('pill.srcQuota')
                },
                  React.createElement('input', {
                    type: 'checkbox', checked: value.tipShowQuota !== false,
                    onChange: toggleTipQuota, 'aria-label': t('pill.srcQuota')
                  }),
                  t('pill.srcQuota')),
                React.createElement('label', {
                  className: 'ocgu-dd-item', title: t('tip.chkPace')
                },
                  React.createElement('input', {
                    type: 'checkbox', checked: value.tipShowPace !== false,
                    onChange: toggleTipPace, 'aria-label': t('tip.chkPace')
                  }),
                  t('tip.chkPace'))))
          ]
        }),
        React.createElement(FieldRow, {
          title: t('field.minimal'),
          hint: t('title.minimal'),
          msg: msgOf('minimal'),
          tone: toneOf('minimal'),
          nowrap: true,
          disabled: !value.widgetVisible,
          control: [sw(value.minimalMode === true, toggleMinimal, t('label.minimal'), !value.widgetVisible)]
        }),
        // 三环显示数据：外 / 中 / 内 各选一个窗口（仅极简模式生效），右侧实时预览
        React.createElement(FieldRow, {
          title: t('field.ringMap'),
          hint: t('field.ringMap.hint'),
          msg: msgOf('ringMap'),
          tone: toneOf('ringMap'),
          layout: 'block',
          disabled: !value.widgetVisible || value.minimalMode !== true,
          control: [
            React.createElement('div', { key: 'rmap', className: 'ocgu-rmap-wrap' },
              React.createElement('div', { className: 'ocgu-rmap-segs' },
                ringRoleSeg('outer'), ringRoleSeg('middle'), ringRoleSeg('inner')),
              React.createElement('div', { className: 'ocgu-rmap-preview' },
                React.createElement('span', { className: 'ocgu-rmap-cap' }, t('ring.preview')),
                ringMapPreview()))
          ]
        }),
        React.createElement(FieldRow, {
          title: t('field.pos'),
          hint: t('title.resetPos'),
          msg: msgOf('pos'),
          tone: toneOf('pos'),
          nowrap: true,
          disabled: !value.widgetVisible,
          control: [React.createElement('button', {
            key: 'pos', onClick: resetPos, disabled: isDefaultPos || !value.widgetVisible,
            className: 'ocgu-btn', 'data-kind': 'outline', title: t('title.resetPos')
          }, isDefaultPos ? t('btn.atDefault') : t('btn.resetPos'))]
        })) : null,

      // ── 标签三：配色（统一配色 / 三档色点 / 恢复默认 · 跟随宿主 / 四态实时预览）──
      tab === 'color' ? React.createElement('div', { key: 'color', className: 'ocgu-tabpane' },
        React.createElement(FieldRow, {
          key: 'colorUnified',
          title: t('field.colorUnified'),
          hint: t('field.colorUnified.hint'),
          msg: msgOf('colorUnified'),
          tone: toneOf('colorUnified'),
          nowrap: true,
          control: [sw(value.colorUnified !== false, toggleColorUnified, t('field.colorUnified'), false)]
        }),
        (value.colorUnified !== false)
          ? colorDotsRow('all', t('field.colorDots'), t('field.colorDots.hint'))
          : [colorDotsRow('ring', t('field.colorRing'), t('field.colorDots.hint')),
            colorDotsRow('bar', t('field.colorBar'), t('field.colorDots.hint'))],
        React.createElement(FieldRow, {
          key: 'colorOps',
          title: t('field.colorOps'),
          hint: t('field.colorOps.hint'),
          msg: msgOf('colorOps'),
          tone: toneOf('colorOps'),
          nowrap: true,
          control: [
            React.createElement('button', {
              key: 'reset', onClick: resetColor, className: 'ocgu-btn', 'data-kind': 'outline',
              title: t('field.colorOps.hint')
            }, t('btn.colorReset')),
            React.createElement('button', {
              key: 'follow', onClick: toggleFollowHost, className: 'ocgu-btn',
              'data-kind': value.colorFollowHost === true ? 'primary' : 'outline',
              'aria-pressed': value.colorFollowHost === true ? 'true' : 'false',
              title: t('field.colorOps.hint')
            }, value.colorFollowHost === true ? t('btn.following') : t('btn.followHost'))
          ]
        }),
        React.createElement(FieldRow, {
          key: 'colorPreview',
          title: t('field.colorPreview'),
          hint: t('field.colorPreview.hint'),
          layout: 'block',
          control: [colorPreview()]
        })) : null,

      // 通用标签续（两把 Key 仍属「通用」）
      tab === 'general' ? React.createElement('div', null,
      React.createElement(FieldRow, {
        layout: 'block',
        title: t('field.dsKey'),
        hint: t('field.dsKey.hint', { mask: masked(value.balanceKeyHint) }),
        error: value.balanceError || '',
        msg: msgOf('dsKey'),
        tone: toneOf('dsKey'),
        badge: React.createElement('span', {
          className: 'ocgu-badge', 'data-tone': badgeTone(dsKeyStatus)
        }, statusText(dsKeyStatus)),
        control: [
          React.createElement('input', {
            key: 'i', type: 'password', placeholder: t('ph.key'), className: 'ocgu-input',
            value: dsKeyDraft,
            onChange: function (e) { setDsKeyDraft(e.target.value); },
            'aria-label': 'DeepSeek API Key'
          }),
          React.createElement('button', {
            key: 's', onClick: function () { saveKey('ds'); }, className: 'ocgu-btn', 'data-kind': 'outline'
          }, t('btn.save')),
          React.createElement('button', {
            key: 'c', onClick: function () { clearKey('ds'); }, className: 'ocgu-btn', 'data-kind': 'link'
          }, t('btn.clear'))
        ],
        nowrap: true
      }),
      React.createElement(FieldRow, {
        layout: 'block',
        title: t('field.ocgKey'),
        hint: t('field.ocgKey.hint', { mask: masked(value.keyHint) }),
        msg: msgOf('ocgKey'),
        tone: toneOf('ocgKey'),
        badge: React.createElement('span', {
          className: 'ocgu-badge', 'data-tone': badgeTone(ocgKeyStatus)
        }, statusText(ocgKeyStatus)),
        control: [
          React.createElement('input', {
            key: 'i', type: 'password', placeholder: t('ph.key'), className: 'ocgu-input',
            value: ocgKeyDraft,
            onChange: function (e) { setOcgKeyDraft(e.target.value); },
            'aria-label': 'OpenCode Go API Key'
          }),
          React.createElement('button', {
            key: 's', onClick: function () { saveKey('ocg'); }, className: 'ocgu-btn', 'data-kind': 'outline'
          }, t('btn.save')),
          React.createElement('button', {
            key: 'c', onClick: function () { clearKey('ocg'); }, className: 'ocgu-btn', 'data-kind': 'link'
          }, t('btn.clear'))
        ],
        nowrap: true
      }),
      // ── 「设置」小节：两个全局动作（原在标题右侧常驻，现改为本标签内的普通设置项）──
      React.createElement('div', { className: 'ocgu-sub', style: { marginTop: '28px' } }, t('sec.settings')),
      props.sidebarApi && props.sidebarApi.supported ? React.createElement(FieldRow, {
        title: t('field.sidebarEntry'),
        hint: t('field.sidebarEntry.hint'),
        msg: msgOf('sidebar'),
        tone: toneOf('sidebar'),
        nowrap: true,
        control: [sw(value.sidebarEntry === true, toggleSidebarEntry, t('field.sidebarEntry'), false)]
      }) : null,
      React.createElement(FieldRow, {
        title: t('field.restoreDefaults'),
        hint: t('field.restoreDefaults.hint'),
        msg: msgOf('resetAll'),
        tone: toneOf('resetAll'),
        nowrap: true,
        control: [React.createElement('button', {
          key: 'resetAll', className: 'ocgu-btn', 'data-kind': 'outline', onClick: resetAll,
          title: t('title.resetAll')
        }, t('btn.resetAll'))]
      }),
      // ── 配置导出 / 导入（设置项，不是运行时数据；API Key 永不导出）──
      React.createElement(FieldRow, {
        title: t('field.exportConfig'),
        hint: t('field.exportConfig.hint'),
        msg: msgOf('exportCfg'),
        tone: toneOf('exportCfg'),
        nowrap: true,
        control: [React.createElement('button', {
          key: 'exp', className: 'ocgu-btn', 'data-kind': 'outline', title: t('field.exportConfig'),
          onClick: function () { setExportOpen(true); }
        }, t('btn.export'))]
      }),
      React.createElement(FieldRow, {
        title: t('field.importConfig'),
        hint: t('field.importConfig.hint'),
        msg: msgOf('importCfg'),
        tone: toneOf('importCfg'),
        nowrap: true,
        control: [
          React.createElement('button', {
            key: 'imp', className: 'ocgu-btn', 'data-kind': 'outline', title: t('field.importConfig'),
            onClick: function () { if (fileRef.current) fileRef.current.click(); }
          }, t('btn.import')),
          React.createElement('input', {
            key: 'file', ref: fileRef, type: 'file', accept: '.json,application/json',
            style: { display: 'none' },
            onChange: function (e) { var f = e.target.files && e.target.files[0]; importFile(f); e.target.value = ''; }
          })
        ]
      }),
      // 导出前的告知弹窗（必须点确认才下载；文案明确「不含 API Key，请自行备份」）
      exportOpen ? React.createElement('div', {
        className: 'ocgu-modal-mask', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('dlg.export.title')
      },
        React.createElement('div', { className: 'ocgu-modal' },
          React.createElement('div', { className: 'ocgu-modal-title' }, t('dlg.export.title')),
          React.createElement('div', { className: 'ocgu-modal-body' },
            React.createElement('p', { key: 'p1', className: 'ocgu-modal-p' }, t('dlg.export.body1')),
            React.createElement('p', { key: 'p2', className: 'ocgu-modal-p', 'data-em': '1' }, t('dlg.export.body2')),
            React.createElement('p', { key: 'p3', className: 'ocgu-modal-p' }, t('dlg.export.body3'))),
          React.createElement('div', { className: 'ocgu-modal-actions' },
            React.createElement('button', {
              key: 'cancel', className: 'ocgu-btn', 'data-kind': 'outline',
              onClick: function () { setExportOpen(false); }
            }, t('dlg.cancel')),
            React.createElement('button', {
              key: 'ok', className: 'ocgu-btn', 'data-kind': 'primary',
              onClick: doExport
            }, t('dlg.export.confirm'))
          )
        )
      ) : null
      ) : null);
  }

  // ---------- 挂载 ----------
  function apply(ctx) {
    // 装配方式遵循官方插件规范：
    // · 席位贡献用 ctx.slots.inject(ownerKey, () => ctx.slots.register(...))（见下方两处），
    //   官方原文：“Contribute through slots: ctx.slots.inject(ownerKey, () => ctx.slots.register(...))”；
    // · slots 服务由插件对象的 inject: ['slots'] 声明，宿主保证 apply 时它已就绪（官方模板同款写法）；
    // · locale（文案服务）与 remote（配置投影服务）都不声明为硬注入：它们可能晚于 apply 就绪，
    //   缺失时应保留回退与重试（中文兜底 + 阶梯重试），而不是让整条目弃权。
    var mounted = false;
    var localeSvc = null;
    var remoteOf = function () {
      var remote = null;
      var settings = null;
      try { remote = ctx.remote || ctx.get('remote'); } catch (e) { remote = null; }
      if (!remote || typeof remote !== 'object' || typeof remote.$on !== 'function') return null;
      // 关联服务键：DSH 0.4 起用 `remote:settings`，旧版是 `remote.settings`。
      // 两种键名都用 ctx.get 探测（不强制声明注入），从而同一份客户端同时兼容 0.1.7 ~ 0.4.x；
      // 只有在宿主允许属性访问（已注入对应键）时才回退读 remote.settings。
      try { settings = ctx.get('remote:settings'); } catch (e2) { settings = null; }
      if (!settings) { try { settings = ctx.get('remote.settings'); } catch (e3) { settings = null; } }
      if (!settings) {
        try { settings = remote.settings; } catch (e4) { settings = null; }
      }
      if (!settings || typeof settings !== 'object' || typeof settings.describe !== 'function' || typeof settings.update !== 'function') return null;
      return { $on: remote.$on.bind(remote), settings: settings };
    };
    // 注册中英字典 —— 官方外部客户端插件写法：ctx.locale.register(ns, localeId, dict)。
    // 🚩 语言服务必须在 inject 里声明（官方 README：`export const inject = ['locale']`）：
    // 漏声明时 ctx.get('locale') 取不到服务 → 所有文案静默退回内置中文（英文界面全变中文的根因）。
    // 官方原文：“A dictionary registered after the UI is already mounted is picked up without a remount.”
    // （所以这里早注册一次、挂载时再确认一次，两条路径都安全）
    var ensureLocale = function () {
      if (localeSvc) return localeSvc;
      var l = null;
      try { if (ctx.locale && typeof ctx.locale.register === 'function') l = ctx.locale; } catch (e) { l = null; }
      if (!l) { try { l = ctx.get('locale'); } catch (e2) { l = null; } }
      if (!l || typeof l.register !== 'function') return null;
      localeSvc = l;
      // 官方主推的对象形式一次注册两门语言；个别实现只支持逐语言三参形式，故保留回退。
      // 🚩 语言服务必须在 inject 里声明（官方 README：`export const inject = ['locale']`）：
      // 漏声明时 ctx.get('locale') 取不到服务 → 所有文案静默退回内置中文（英文界面全变中文的根因）。
      // 官方原文：“A dictionary registered after the UI is already mounted is picked up without a remount.”
      // （所以这里早注册一次、挂载时再确认一次，两条路径都安全）
      try {
        ctx.effect(function () { return l.register(LOCALE_NS, { zh: I18N.zh, en: I18N.en }); });
      } catch (e) {
        try { ctx.effect(function () { return l.register(LOCALE_NS, 'zh', I18N.zh); }); } catch (e2) { /* 已注册则忽略 */ }
        try { ctx.effect(function () { return l.register(LOCALE_NS, 'en', I18N.en); }); } catch (e3) { /* 已注册则忽略 */ }
      }
      return l;
    };
    // 翻译护栏：框架查不到词条时会「原样返回 key」，这里统一兜底到内置中文 ——
    // 覆盖「语言服务缺失」「某语言缺词条」两种情形，界面永不出现键名残留。
    var guardT = function (f) {
      if (typeof f !== 'function') return tZh;
      return function (key, params) {
        var v = null;
        try { v = f(key, params); } catch (e) { v = null; }
        if (v === null || v === undefined || v === key) return tZh(key, params);
        return v;
      };
    };
    // slot label 用函数形式，跟随语言切换重新求值
    //（官方 agent-presets 页同款写法：label: () => ctx.locale.bind(ns)('nav')）
    var navLabel = function (key) {
      var l = localeSvc;
      if (l && typeof l.bind === 'function') {
        try { return guardT(l.bind(LOCALE_NS))(key); } catch (e) { /* 取不到就回退中文 */ }
      }
      return tZh(key);
    };
    // 组件用的 t：优先用框架注入的席位（它订阅语言变化 → 切换语言立刻重渲染）；
    // 若该席位没被注入（p.t 为空），回退到我们自己 bind 出来的翻译函数（下次渲染即生效），
    // 都没有则回退内置中文 —— 三种情况下界面都不会出现键名残留。
    var currentT = function () {
      var l = localeSvc;
      if (l && typeof l.bind === 'function') {
        try { return guardT(l.bind(LOCALE_NS)); } catch (e) { /* 回退中文 */ }
      }
      return tZh;
    };
    var mount = function () {
      if (mounted) return true;
      var slots = null;
      try { slots = ctx.slots || ctx.get('slots'); } catch (e) { slots = null; }
      var remote = remoteOf();
      // slots 由 inject: ['slots'] 保证已就绪；remote 可能仍在组合后期 —— 未就绪时交给下面的
      // 阶梯重试，不要挂出一个读不到数据的空壳。
      if (!slots || !remote) return false;
      mounted = true;
      var getRemote = function () {
        var r = null;
        try { r = remoteOf(); } catch (e) { r = null; }
        return r || remote;
      };
      var locale = ensureLocale();

      ctx.effect(function () {
        var tag = document.createElement('style');
        tag.setAttribute('data-plugin', 'opencode-go-usage');
        tag.textContent = CSS;
        document.head.appendChild(tag);
        return function () { if (tag.parentNode) tag.parentNode.removeChild(tag); };
      });

      // 给设置导航里属于本插件的行打标记（CSS 据此隐藏默认齿轮并画上自己的图标）。
      // 只按导航行的文本匹配本插件的两种语言标题，匹配不到就静默跳过 —— 不影响任何功能。
      ctx.effect(function () {
        var titles = [I18N.zh['settings.title'], I18N.en['settings.title']];
        var mark = function () {
          try {
            var rows = document.querySelectorAll('[role="dialog"] nav button');
            for (var i = 0; i < rows.length; i++) {
              var el = rows[i];
              var txt = (el.textContent || '').trim();
              if (titles.indexOf(txt) < 0) continue;
              if (el.getAttribute('data-ocgu-nav') !== '1') el.setAttribute('data-ocgu-nav', '1');
              // 0.2.2+ 已注册官方图标：标记出来，CSS 据此只保留宿主渲染的那份图标
              if (navIconViaSlot) {
                if (el.getAttribute('data-ocgu-icon') !== '1') el.setAttribute('data-ocgu-icon', '1');
              } else if (el.hasAttribute('data-ocgu-icon')) {
                el.removeAttribute('data-ocgu-icon');
              }
            }
          } catch (e) { /* DOM 结构变化时忽略：图标缺失不影响功能 */ }
        };
        mark();
        if (typeof MutationObserver !== 'function') return function () { };
        var pending = false;
        var mo = new MutationObserver(function () {
          if (pending) return;
          pending = true;
          setTimeout(function () { pending = false; mark(); }, 120);
        });
        mo.observe(document.body, { childList: true, subtree: true });
        return function () { mo.disconnect(); };
      });

      // 席位元数据：locale 就绪时带上 locale: NS —— slot 会把框架注入的 t 席位交给组件；
      // 未就绪时组件用内置中文兜底（tZh），功能不受影响。
      var meta = function (name, id, order, labelKey) {
        var m = { name: name, id: id, order: order, label: function () { return navLabel(labelKey); } };
        if (locale) m.locale = LOCALE_NS;
        return m;
      };

      // 官方为浮层保留的席位：shell.overlay（Frame-wide floating layer，replaceRisk none，
      // 官方原文：“a badge, a toast stack or a status pill all belong here”）。
      // 用自有 id 注册 —— 新 id 是「加在既有条目旁边」，不会替换任何官方条目。
      slots.inject('shell.overlay', function () {
        return slots.register(
          meta('shell.overlay', 'opencode-go-usage-float', 30, 'label.float'),
          function (p) { return React.createElement(UsageFloat, Object.assign({}, p, { remote: getRemote(), getRemote: getRemote, t: guardT(p.t || currentT()) })); }
          // （remoteOf() 每次渲染重取：客户端服务在宿主热更新后会被替换，闭包捕获会读到失效实例）
        );
      });
      // 设置页：菜单名「OCG 余量查询」/「OCG Usage」
      // ── 侧栏入口（与 dshmarket 同款官方契约）：
      //    main 面板 = 整页内容（页面常驻注册）；sidebar.panellist = 侧栏那一行（受设置开关控制）。
      //    设置对话框状态属于宿主私有，无法程序化跳转，所以「整页」是唯一的官方一键入口。
      var sidebarApi = { supported: false, want: false };
      var sidebarRowOff = null;
      function sidebarSync() {
        var shouldShow = sidebarApi.supported && sidebarApi.want;
        if (shouldShow && !sidebarRowOff) {
          try {
            var rowMeta = { name: 'sidebar.panellist', id: 'opencode-go-usage', order: 31, label: function () { return navLabel('settings.title'); } };
            if (locale) rowMeta.locale = LOCALE_NS;
            var off = slots.register(rowMeta, function (owner) {
              return React.createElement(SidebarLogo, { size: (owner && owner.size) || 16 });
            });
            sidebarRowOff = (typeof off === 'function') ? off : function () { };
          } catch (e) { sidebarApi.supported = false; }
        } else if (!shouldShow && sidebarRowOff) {
          try { sidebarRowOff(); } catch (e) { /* 注销失败不影响主流程 */ }
          sidebarRowOff = null;
        }
      }
      sidebarApi.apply = function (on) { sidebarApi.want = on === true; sidebarSync(); };
      // 能力探测：宿主声明了该槽位才会回调（旧宿主不会，开关因此不出现）
      slots.inject('sidebar.panellist', function () {
        sidebarApi.supported = true;
        sidebarSync();
        return function () { sidebarApi.supported = false; sidebarSync(); };
      });
      // 整页面板：内容直接复用设置页组件（同一套 UI，零重复实现）
      slots.inject('main', function () {
        var pageMeta = { name: 'main', key: 'opencode-go-usage' };
        if (locale) pageMeta.locale = LOCALE_NS;
        return slots.register(pageMeta, function (ownerProps) {
          return React.createElement(SidebarPage, Object.assign({}, ownerProps, {
            remote: getRemote(), getRemote: getRemote, t: guardT(ownerProps.t || currentT()), sidebarApi: sidebarApi
          }));
        });
      });
      // 启动时按已保存的开关决定是否注册侧栏行（投影可能稍后就绪，短轮询几次即可）
      (function initSidebarRow() {
        var tries = 0;
        var timer = null;
        var step = function () {
          tries += 1;
          readNs(getRemote()).then(function (nv) {
            var v = nsValue(nv) || {};
            if (v.sidebarEntry !== undefined) { sidebarApi.apply(v.sidebarEntry === true); return; }
            if (tries < 40) timer = setTimeout(step, 250);
          }).catch(function () { if (tries < 40) timer = setTimeout(step, 250); });
        };
        step();
        ctx.effect(function () { return function () { if (timer !== null) clearTimeout(timer); }; });
      })();
      slots.inject('settings.section', function () {
        return slots.register(
          meta('settings.section', 'opencode-go-usage', 31, 'settings.title'),
          function (p) { return React.createElement(SettingsPage, Object.assign({}, p, { remote: getRemote(), getRemote: getRemote, t: guardT(p.t || currentT()), sidebarApi: sidebarApi })); }
        );
      });
      // DSH 0.4 起：插件管理器的 Bundle 详情「设置」页签。复用同一套设置页，只对本插件返回内容；
      // 旧宿主没有 plugins.bundle.settings 槽位时 slots.inject 不会触发，原有入口不受影响。
      slots.inject('plugins.bundle.settings', function () {
        return slots.register(
          meta('plugins.bundle.settings', 'opencode-go-usage', 31, 'settings.title'),
          function (p) {
            var subject = p && p.subject;
            if (!subject || subject.kind !== 'bundle' || !subject.pkg || subject.pkg.name !== '@verneuil/dsh-opencode-go-usage') return null;
            return React.createElement(SettingsPage, Object.assign({}, p, {
              remote: getRemote(), getRemote: getRemote,
              t: guardT((p && p.t) || currentT()), sidebarApi: sidebarApi, embedded: true
            }));
          }
        );
      });
      // 设置导航图标：0.2.2 起官方提供 settings.section.icon（id 必须等于 settings.section 的 id）。
      // 旧宿主不声明该槽位 → inject 不回调，navIconViaSlot 保持 false，自动退回 CSS mask 方案。
      slots.inject('settings.section.icon', function () {
        navIconViaSlot = true;
        var off = slots.register(
          meta('settings.section.icon', 'opencode-go-usage', 31, 'settings.title'),
          function (owner) { return React.createElement(SidebarLogo, { size: (owner && owner.size) || 16 }); }
        );
        return function () {
          navIconViaSlot = false;
          if (typeof off === 'function') off();
        };
      });
      return true;
    };
    ensureLocale();
    if (mount()) return;
    // 0.4 起远程子服务键为 remote:settings，旧版为 remote.settings；两种键都交给 Cordis 的
    // ctx.inject 监听（新版会把旧点号键规范化成冒号键），任一就绪就立刻挂载。这样不必把
    // 版本相关的键写死在静态 inject 里，也不会因为子服务晚于 apply 就绪而错过挂载窗口。
    var waitService = function (key) {
      try {
        if (typeof ctx.inject === 'function') ctx.inject([key], function () { mount(); });
      } catch (e) { /* 老内核没有 ctx.inject 时由下方轮询兜底 */ }
    };
    waitService('remote:settings');
    waitService('remote.settings');
    var tries = 0;
    var timer = null;
    var poll = function () {
      if (mount()) return;
      tries += 1;
      if (tries >= 40) return;
      timer = setTimeout(poll, 250);
    };
    poll();
    ctx.effect(function () { return function () { if (timer !== null) clearTimeout(timer); }; });
  }

  // 客户端 inject：不把 remote 子服务键写死在 inject 里 —— 0.4 起是 remote:settings，
  // 0.1.7 ~ 0.3.x 是 remote.settings；apply 内用 ctx.get 同时探测两种键，兼容新旧宿主。
  module.exports = { name: 'opencode-go-usage', inject: ['slots', 'locale', 'remote'], apply: apply };
  return module.exports;
}});
