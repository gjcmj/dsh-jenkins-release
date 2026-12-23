import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DIR = dirname(fileURLToPath(import.meta.url));
const whalePath = readFileSync(join(DIR, 'whale-path.txt'), 'utf8').trim();
const APP_ICON = '../../icon.svg';
const APP_ICON_SMALL = '../../assets/mark-small.svg';

const ICONS = {
  check: '<path d="m20 6-11 11-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  alert: '<path d="M10.3 3.7 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>',
  activity: '<path d="M22 12h-4l-3 8L9 4l-3 8H2"/>',
  split: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  more: '<circle cx="5" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.25" fill="currentColor" stroke="none"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 3V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  sliders: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  branch: '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>',
  paperclip: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 3V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
};

function icon(name, size = 16) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

function spinner(size = 20) {
  return `<svg class="spinner-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="var(--spinner-track)" stroke-width="2.4"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

function whale(size = 24) {
  return `<svg class="whale" width="${size}" height="${(size * 17.04 / 23.16).toFixed(2)}" viewBox="0 0 23.16 17.04" fill="none" aria-hidden="true"><path d="${whalePath}" fill="currentColor"/></svg>`;
}

function jmark(size = 16) {
  return `<img class="j-mark" src="${size <= 20 ? APP_ICON_SMALL : APP_ICON}" width="${size}" height="${size}" alt="">`;
}

function sourceChip(text, kind = 'auto') {
  return `<span class="source-chip${kind === 'auto' ? '' : ' ' + kind}">${text}</span>`;
}

function sidebar(active = 'Jenkins 发布流水线') {
  const sessions = [
    ['Jenkins 发布流水线', '刚刚'],
    ['检查自动构建标记', '昨天'],
    ['整理发布说明', '12-18'],
    ['周报与计划', '12-17'],
  ];
  return `
    <aside class="sidebar">
      <div class="brand">${whale(24)}<span class="brand-word">DeepSeek Harness</span></div>
      <div class="new-chat"><span class="plus-box">${icon('plus', 15)}</span><span>新会话</span><span class="shortcut">⌘ K</span></div>
      <div class="side-section-label">工作区</div>
      <div class="workspace-row">${icon('folder', 15)}<span>default-workspace</span><span class="caret">${icon('chevronDown', 13)}</span></div>
      <div class="session-list">
        ${sessions.map(([title, time]) => `<div class="session${title === active ? ' active' : ''}">${icon('message', 15)}<span class="session-title">${title}</span><span class="time">${time}</span></div>`).join('\n        ')}
      </div>
      <div class="side-spacer"></div>
      <div class="side-footer">
        <div class="side-footer-row">${icon('grid', 15)}<span>插件</span></div>
        <div class="side-footer-row">${icon('sliders', 15)}<span>设置</span></div>
      </div>
    </aside>`;
}

function chatHeader(badge = false) {
  return `
    <header class="chat-header">
      <div class="chat-title">${icon('message', 15)}<span>Jenkins 发布流水线</span></div>
      <div class="chat-tools">
        <span class="entry-split">
          <span class="entry-project">${jmark(18)}<span class="entry-name">AI漫剧工作流-Canvas</span>${icon('chevronDown', 12)}</span>
          <span class="entry-build">${icon('activity', 15)}<span>构建</span>${badge ? '<i class="count">1</i>' : ''}</span>
        </span>
        <span class="icon-btn">${icon('search', 16)}</span>
        <span class="icon-btn">${icon('more', 17)}</span>
        <span class="icon-btn active">${icon('panel', 17)}</span>
      </div>
    </header>`;
}

function assistantMark() {
  return `<div class="assistant-mark">${whale(16)}</div>`;
}

function composer() {
  return `
    <div class="composer-area">
      <div class="composer">
        <div class="composer-placeholder">给 DeepSeek Harness 发消息…</div>
        <div class="composer-row">
          <div class="composer-left">
            <span class="composer-btn">${icon('paperclip', 16)}</span>
            <span class="model-chip"><span>DeepSeek V4.1 Flash</span><span class="caret">${icon('chevronDown', 12)}</span></span>
          </div>
          <div class="composer-right">
            <span>Enter 发送</span>
            <span class="send-btn">${icon('arrowUp', 17)}</span>
          </div>
        </div>
      </div>
    </div>`;
}

function rightTabs() {
  return `
    <div class="rightbar-tabs">
      <span class="tab active">${jmark(16)}<span>Jenkins</span><span class="tab-x">${icon('x', 11)}</span></span>
      <span class="tab-plus">${icon('plus', 16)}</span>
      <span class="tabs-spacer"></span>
      <span class="tab-tool dim">${icon('split', 16)}</span>
      <span class="tab-tool">${icon('maximize', 15)}</span>
      <span class="tab-tool active">${icon('panel', 16)}</span>
    </div>`;
}

function toolSuccessCard() {
  return `
    <div class="tool-card success">
      <div class="tool-top">
        <span class="tool-orb">${icon('check', 18)}</span>
        <div class="tool-main">
          <div class="tool-title-line"><span class="tool-title">Jenkins 发布成功</span><span class="state-chip">SUCCESS</span></div>
          <div class="tool-sub">AI漫剧工作流-Canvas/main · 构建 #24</div>
        </div>
      </div>
      <div class="tool-meta-row">
        ${sourceChip('[DSH 自动发布]')}<span class="meta-dot"></span><span>用时 <span class="duration">1 分 45 秒</span></span><span class="meta-dot"></span><span class="time">18:05</span>
      </div>
      <div class="tool-divider"></div>
      <div class="tool-actions">
        <span class="btn-primary">${icon('panel', 15)}<span>在 Jenkins 面板查看 #24</span></span>
        <span class="link-subtle">展开详情 ${icon('chevronDown', 14)}</span>
      </div>
    </div>`;
}

function toolRunningCard() {
  return `
    <div class="tool-card running">
      <div class="tool-top">
        <span class="tool-orb">${spinner(19)}</span>
        <div class="tool-main">
          <div class="tool-title-line"><span class="tool-title">Jenkins 正在发布</span><span class="state-chip">RUNNING</span></div>
          <div class="tool-sub">AI漫剧工作流-Canvas/main · 构建 #25</div>
        </div>
      </div>
      <div class="tool-meta-row">
        ${sourceChip('[DSH 自动发布]')}<span class="meta-dot"></span><span>已运行 <span class="duration">01:24</span></span>
      </div>
      <div class="tool-progress">
        <div class="progress"><div class="progress-fill"></div></div>
        <span class="progress-note">实时更新</span>
      </div>
      <div class="tool-divider"></div>
      <div class="tool-actions">
        <span class="btn-primary">${icon('panel', 15)}<span>在 Jenkins 面板查看 #25</span></span>
        <span class="link-subtle">展开详情 ${icon('chevronDown', 14)}</span>
      </div>
    </div>`;
}

function chatLight() {
  return `
    <main class="chat">
      ${chatHeader(false)}
      <div class="chat-body">
        <div class="stream">
          <div class="user-row"><div class="user-bubble">用 Jenkins 发布当前流水线，等待完成并告诉我结果。</div></div>
          <div class="turn">
            <div class="assistant-row">
              ${assistantMark()}
              <div class="assistant-stack">
                <div class="assistant-text">已触发并等待完成，构建成功：</div>
                ${toolSuccessCard()}
                <div class="assistant-text after">构建 #24 已成功完成，部署由该流水线自身完成。</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      ${composer()}
    </main>`;
}

function chatDarkRunning() {
  return `
    <main class="chat">
      ${chatHeader(true)}
      <div class="chat-body">
        <div class="stream">
          <div class="user-row"><div class="user-bubble">用 Jenkins 发布当前流水线，等待完成并告诉我结果。</div></div>
          <div class="turn">
            <div class="assistant-row">
              ${assistantMark()}
              <div class="assistant-stack">
                <div class="assistant-text">正在等待 Jenkins 完成：</div>
                ${toolRunningCard()}
                <div class="assistant-text after">构建 #25 已开始，右侧栏会同步显示实时进度。</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      ${composer()}
    </main>`;
}

function buildCard({ number, status, result, source, sourceKind = 'auto', duration, time, selected = false }) {
  const orbIcon = { success: 'check', failure: 'x', unstable: 'alert', aborted: 'ban' }[status];
  return `
    <div class="build-card${selected ? ' selected' : ''}">
      <span class="status-orb ${status}">${icon(orbIcon, 14)}</span>
      <div class="build-main">
        <div class="build-line">
          <span class="build-number">#${number}</span>
          <span class="build-result result-text ${status}">${result}</span>
          ${sourceChip(source, sourceKind)}
        </div>
        <div class="build-sub"><span class="duration">${duration}</span><span class="meta-dot"></span><span class="time">${time}</span></div>
      </div>
      <div class="row-actions">
        <span class="row-action" title="在 Jenkins 打开 #${number}">${icon('external', 14)}</span>
        <span class="row-action">${icon('chevronRight', 15)}</span>
      </div>
    </div>`;
}

function runningCard() {
  return `
    <div class="build-card running">
      <span class="spinner-box">${spinner(22)}</span>
      <div class="build-main">
        <div class="build-line">
          <span class="build-number">#25</span>
          <span class="build-result result-text running">构建中</span>
          ${sourceChip('[DSH 自动发布]')}
        </div>
        <div class="build-sub">已运行 01:24</div>
        <div class="build-progress"><div class="build-progress-fill"></div></div>
      </div>
      <div class="row-actions">
        <span class="row-action" title="在 Jenkins 打开 #25">${icon('external', 14)}</span>
      </div>
    </div>`;
}

function historyCards(selected = false, count = 8) {
  const items = [
    buildCard({ number: 24, status: 'success', result: '成功', source: '[DSH 自动发布]', duration: '1 分 45 秒', time: '18:05', selected }),
    buildCard({ number: 23, status: 'failure', result: '失败', source: '人工触发', sourceKind: 'manual', duration: '2 分 10 秒', time: '16:02' }),
    buildCard({ number: 22, status: 'unstable', result: '不稳定', source: '定时触发', sourceKind: 'manual', duration: '3 分 02 秒', time: '14:40' }),
    buildCard({ number: 21, status: 'aborted', result: '已中止', source: '人工触发', sourceKind: 'manual', duration: '0 分 42 秒', time: '13:58' }),
    buildCard({ number: 20, status: 'success', result: '成功', source: '[DSH 自动构建]', duration: '1 分 38 秒', time: '11:24' }),
    buildCard({ number: 19, status: 'failure', result: '失败', source: '人工触发', sourceKind: 'manual', duration: '4 分 03 秒', time: '10:07' }),
    buildCard({ number: 18, status: 'success', result: '成功', source: '[DSH 自动构建]', duration: '1 分 38 秒', time: '09:41' }),
    buildCard({ number: 17, status: 'aborted', result: '已中止', source: '其他触发', sourceKind: 'manual', duration: '0 分 28 秒', time: '09:03' }),
  ];
  return items.slice(0, count).join('\n');
}

function listContent({ running = false, historyCount = 8 } = {}) {
  return `
    <div class="jenkins-panel">
      <div class="panel-head">
        <div class="panel-heading">${jmark(24)}<h1 class="panel-title">Jenkins 构建</h1></div>
        <span class="refresh-button" title="刷新">${icon('refresh', 15)}</span>
      </div>
      <div class="job-line">
        <span class="branch-icon">${icon('branch', 15)}</span>
        <span class="job-name">AI漫剧工作流-Canvas/main</span>
        <span class="connected"><span class="connected-dot"></span>已连接</span>
      </div>
      ${running ? `
      <div class="section-head">
        <span class="section-label">进行中</span>
        <span class="live-note"><span class="live-dot"></span>实时更新 · 每 3 秒</span>
      </div>
      ${runningCard()}` : ''}
      <div class="section-head">
        <span class="section-label">${running ? '历史构建' : '历史构建'}</span>
        <span class="section-note">最新在前</span>
      </div>
      <div class="build-list">
        ${historyCards(running === false, historyCount)}
      </div>
      <div class="load-more">加载更多</div>
      <div class="feed-foot">
        <span>最近 20 条</span>
        <span class="feed-link">更早记录在 Jenkins 查看 ${icon('external', 12)}</span>
      </div>
    </div>`;
}

function detailContent() {
  return `
    <div class="jenkins-panel">
      <div class="detail-topbar">
        <span class="back-link">${icon('arrowLeft', 16)}<span>构建历史</span></span>
        <span class="detail-more">${icon('more', 17)}</span>
      </div>
      <div class="detail-hero">
        <span class="hero-orb">${icon('check', 23)}</span>
        <div class="hero-main">
          <div class="hero-line"><span class="hero-number">#24</span><span class="status-pill">${icon('check', 11)}<span>成功</span></span></div>
          <div class="hero-job">AI漫剧工作流-Canvas/main</div>
        </div>
      </div>
      <div class="detail-badges">
        ${sourceChip('[DSH 自动发布]')}<span class="neutral-pill">单 Job 自部署</span>
      </div>
      <div class="remote-actions">
        <span class="btn-primary wide">${icon('external', 16)}<span>在 Jenkins 打开构建</span></span>
        <span class="square-button" title="复制远端地址">${icon('copy', 16)}</span>
      </div>
      <div class="detail-section">
        <span class="section-label">构建信息</span>
        <div class="info-card">
          <div class="info-row">
            <span class="info-key">状态</span>
            <span class="info-val"><span class="result-text success">成功</span><span class="muted">· SUCCESS</span></span>
          </div>
          <div class="info-row">
            <span class="info-key">开始时间</span>
            <span class="info-val">2026-12-20 18:05:32</span>
          </div>
          <div class="info-row">
            <span class="info-key">运行耗时</span>
            <span class="info-val">1 分 45 秒</span>
          </div>
          <div class="info-row">
            <span class="info-key">触发来源</span>
            <span class="info-val">${sourceChip('[DSH 自动发布]')}<span class="muted">单 Job 自部署</span></span>
          </div>
          <div class="info-row">
            <span class="info-key">自动标记</span>
            <span class="info-val"><span class="mini-success">${icon('check', 13)}<span>已写入构建描述</span></span></span>
          </div>
          <div class="info-row">
            <span class="info-key">远端地址</span>
            <span class="info-val url"><span class="url-line">http://jenkins.uc.le.com/job/</span><span class="url-line">AI漫剧工作流-Canvas/job/main/24/</span></span>
            <span class="mini-copy" title="复制远端地址">${icon('copy', 13)}</span>
          </div>
        </div>
      </div>
      <div class="description-card">
        <span class="section-label">JENKINS 构建描述</span>
        <p class="description-text">[DSH 自动发布] 由 DeepSeek Harness 自动触发（打包 + 部署，非人工操作）</p>
      </div>
      <div class="detail-foot">
        <span class="sync"><span class="sync-dot"></span>最后同步 18:07:10</span>
        <span class="jenkins-link">jenkins.uc.le.com ${icon('external', 12)}</span>
      </div>
    </div>`;
}

function doc({ title, theme, number, caption, chat, list }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=1600, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="./mock.css">
</head>
<body class="${theme}">
  <div class="viewport">
    <div class="window">
      ${sidebar()}
      ${chat}
      <aside class="rightbar">
        ${rightTabs()}
        <div class="rightbar-body">
          ${list}
        </div>
      </aside>
    </div>
    <div class="canvas-caption">
      <span class="cap-num">${number}</span><span class="cap-dot"></span><span>${caption}</span>
      <span class="cap-spacer"></span><span class="cap-tag">高保真设计预览 · 示例数据</span>
    </div>
  </div>
</body>
</html>
`;
}

const files = [
  {
    file: '01-jenkins-history.html',
    title: 'Jenkins 构建历史 · DSH 高保真设计 01',
    html: doc({
      title: 'Jenkins 构建历史 · DSH 高保真设计 01',
      theme: 'light',
      number: '01',
      caption: 'Jenkins 构建历史 · 从对话结果直达右侧栏中的具体打包项',
      chat: chatLight(),
      list: listContent({ running: false }),
    }),
  },
  {
    file: '02-jenkins-detail.html',
    title: 'Jenkins 构建详情 · DSH 高保真设计 02',
    html: doc({
      title: 'Jenkins 构建详情 · DSH 高保真设计 02',
      theme: 'light',
      number: '02',
      caption: '构建详情 · 远端链接、来源标记与 Jenkins 构建描述',
      chat: chatLight(),
      list: detailContent(),
    }),
  },
  {
    file: '03-jenkins-running-dark.html',
    title: 'Jenkins 实时构建 · DSH 高保真设计 03',
    html: doc({
      title: 'Jenkins 实时构建 · DSH 高保真设计 03',
      theme: 'dark',
      number: '03',
      caption: '实时构建进程 · 排队、运行状态与顶栏数量角标（Dark）',
      chat: chatDarkRunning(),
      list: listContent({ running: true, historyCount: 6 }),
    }),
  },
];

for (const { file, html } of files) {
  writeFileSync(join(DIR, file), html);
  console.log(`wrote ${file}`);
}
