import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DIR = dirname(fileURLToPath(import.meta.url));
const whalePath = readFileSync(join(DIR, 'whale-path.txt'), 'utf8').trim();
const APP_ICON = '../../icon.svg';
const APP_ICON_SMALL = '../../assets/mark-small.svg';

const ICONS = {
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5"/><path d="M14 11v5"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
  plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01"/><path d="M7 16.5h.01"/><path d="M11 7.5h6"/><path d="M11 16.5h6"/>',
  branch: '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  sliders: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
  cube: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 0 8 9 5 9-5V8"/><path d="M12 13v8"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 3V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>',
  more: '<circle cx="5" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.25" fill="currentColor" stroke="none"/>',
  activity: '<path d="M22 12h-4l-3 8L9 4l-3 8H2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  agents: '<path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>',
  skill: '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
};

function icon(name, size = 16) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}
function whale(size = 24) {
  return `<svg class="whale" width="${size}" height="${(size * 17.04 / 23.16).toFixed(2)}" viewBox="0 0 23.16 17.04" fill="none" aria-hidden="true"><path d="${whalePath}" fill="currentColor"/></svg>`;
}
function jmark(size = 16) {
  return `<img class="jmark" src="${size <= 20 ? APP_ICON_SMALL : APP_ICON}" width="${size}" height="${size}" alt="">`;
}

function backdrop() {
  return `
  <div class="backdrop" aria-hidden="true">
    <aside class="bg-side">
      <div class="bg-brand">${whale(23)}<span>DeepSeek Harness</span></div>
      <div class="bg-new"><span class="bg-new-box">${icon('plus', 14)}</span><span>新会话</span><kbd>⌘ K</kbd></div>
      <div class="bg-label">工作区</div>
      <div class="bg-folder">${icon('folder', 15)}<span>Aurora</span>${icon('chevronDown', 12)}</div>
      <div class="bg-sessions">
        <div class="bg-session active"><span>${icon('message', 15)}</span><span>Jenkins 发布流水线</span><em>刚刚</em></div>
        <div class="bg-session"><span>${icon('message', 15)}</span><span>检查自动构建标记</span><em>昨天</em></div>
        <div class="bg-session"><span>${icon('message', 15)}</span><span>整理发布说明</span><em>12-18</em></div>
      </div>
      <div class="bg-side-foot"><span>${icon('cube', 15)}</span><span>插件</span><span class="bg-foot-gap">${icon('sliders', 15)}</span><span>设置</span></div>
    </aside>
    <main class="bg-main">
      <div class="bg-main-head"><span>${icon('message', 15)} Jenkins 发布流水线</span><div><span class="bg-entry">${jmark(20)}<i class="bg-entry-count">1</i></span><span>${icon('more', 18)}</span><span>${icon('panel', 17)}</span></div></div>
      <div class="bg-chat">
        <div class="bg-user-bubble">用 Jenkins 发布当前流水线，等待完成并告诉我结果。</div>
        <div class="bg-assistant"><span class="bg-assistant-mark">${whale(18)}</span><div><p>正在等待 Jenkins 完成：</p><div class="bg-running-card"><span class="bg-run-orb">${jmark(20)}</span><div><strong>Jenkins 正在发布 <i>RUNNING</i></strong><small>Aurora 发布平台-Web · aurora-web/main · #17</small><span class="bg-run-chip">DSH 自动发布 · 已运行 01:12</span><span class="bg-run-bar"></span></div></div></div></div>
      </div>
      <div class="bg-composer"><span>给 DeepSeek Harness 发消息…</span><span class="bg-composer-arrow">↑</span></div>
    </main>
    <aside class="bg-right">
      <div class="bg-right-tabs"><span class="bg-tab active">${jmark(15)} Jenkins ×</span><span class="bg-tab-plus">+</span><span class="bg-tab-tools">${icon('panel', 16)}</span></div>
      <div class="bg-right-title">${jmark(24)}<span>Jenkins 构建</span></div>
      <div class="bg-right-project">${jmark(16)} Aurora 发布平台-Web <span class="bg-right-dot"></span> 已连接</div>
      <div class="bg-right-section">进行中</div>
      <div class="bg-right-run"><div>${icon('refresh', 18)}</div><div><strong>#17 构建中 <i>DSH 自动发布</i></strong><small>已运行 01:12</small><span class="bg-run-bar"></span></div></div>
      <div class="bg-right-section">历史构建</div>
      <div class="bg-right-row"><span class="bg-right-check">${icon('check', 13)}</span><div><strong>#16 成功 <i>DSH 自动发布</i></strong><small>1 分 0 秒 · 11:09</small></div></div>
      <div class="bg-right-row"><span class="bg-right-check">${icon('check', 13)}</span><div><strong>#15 成功 <i>DSH 自动发布</i></strong><small>1 分 34 秒 · 16:06</small></div></div>
    </aside>
  </div>
  <div class="mask" aria-hidden="true"></div>`;
}

function nav() {
  const items = [
    ['user', '账号与余额', ''],
    ['sliders', '通用设置', ''],
    ['cube', '模型', ''],
    ['agents', 'Agent 预设', ''],
    ['skill', 'Skill 管理', ''],
    ['', 'Jenkins 自动化', 'active'],
  ];
  return `<aside class="rail">
    <div class="rail-title">设置</div>
    <nav class="nav-list" aria-label="设置导航">
      ${items.map(([glyph, label, active]) => `<div class="nav-item ${active}">${glyph === '' ? jmark(16) : icon(glyph, 16)}<span>${label}</span></div>`).join('\n      ')}
    </nav>
  </aside>`;
}

function status(kind, label) {
  return `<span class="status ${kind}"><i class="status-dot"></i>${label}</span>`;
}

function row({ glyph, title, sub, statusKind = 'ok', statusText = '已配置', dirty = false, hover = false }) {
  return `<div class="row collapsed${dirty ? ' dirty' : ''}${hover ? ' is-hover' : ''}">
    <button type="button" class="row-toggle" aria-expanded="false">
      <span class="row-chev">${icon('chevronRight', 16)}</span>
      <span class="row-glyph">${glyph === 'server' ? icon('server', 17) : icon(glyph, 17)}</span>
      <span class="row-text"><span class="row-title">${dirty ? '<i class="dirty-dot"></i>' : ''}${title}</span><span class="row-sub">${sub}</span></span>
    </button>
    ${status(statusKind, statusText)}
    ${dirty ? `<button type="button" class="icon-action save-action is-solid" title="保存${title}" aria-label="保存${title}">${icon('save', 15)}</button>` : ''}
    <button type="button" class="icon-action trash-action" title="删除${title}" aria-label="删除${title}">${icon('trash', 16)}</button>
  </div>`;
}

function sectionHead(title, count, description) {
  return `<div class="section-head">
    <h3 class="section-title">${title}<span class="count">${count}</span></h3>
    <button type="button" class="icon-action add-action" title="添加${title}" aria-label="添加${title}">${icon('plus', 18)}</button>
  </div>
  <p class="section-desc">${description}</p>`;
}

function cleanHeader(statusKind, text) {
  return `<header class="plugin-head">
    <div class="plugin-heading">
      ${jmark(42)}
      <div>
        <h2>Jenkins 自动化</h2>
        <p>连接 Jenkins，让对话直接触发打包、等待结果并部署。</p>
      </div>
    </div>
    <span class="save-state ${statusKind}"><i></i>${text}</span>
  </header>`;
}

function collapsedPage() {
  const connections = [
    { glyph: 'server', title: 'Aurora 生产', sub: 'ci.aurora.example · alice' },
    { glyph: 'server', title: 'Nimbus 预发', sub: 'ci.nimbus.example · deploy-bot' },
  ];
  const projects = [
    { glyph: 'branch', title: 'Aurora 发布平台-Web', sub: 'Aurora 生产 · aurora-web/main' },
    { glyph: 'branch', title: 'Aurora 管理后台', sub: 'Aurora 生产 · aurora-admin/main' },
    { glyph: 'branch', title: 'Nimbus API', sub: 'Nimbus 预发 · nimbus-api/main' },
  ];
  return `
    ${cleanHeader('clean', '全部更改已保存')}
    <section class="group connections">
      ${sectionHead('连接', connections.length, '服务器与凭据；多个项目可以共用一条连接。')}
      <div class="rows">${connections.map((rowData, index) => row({ ...rowData, hover: index === 1 })).join('')}</div>
    </section>
    <section class="group projects">
      ${sectionHead('项目', projects.length, '绑定连接与发布流水线；每个对话使用自己的项目。')}
      <div class="rows">${projects.map((rowData) => row(rowData)).join('')}</div>
    </section>`;
}

function field(label, value, { placeholder = '', hint = '' } = {}) {
  return `<label class="field"><span class="field-label">${label}</span><input class="text-input" type="text" value="${value}" placeholder="${placeholder}" spellcheck="false"></label>${hint ? `<p class="field-hint">${hint}</p>` : ''}`;
}

function expandedConnection({ existing = true } = {}) {
  const title = existing ? 'Aurora 生产' : '';
  const baseUrl = existing ? 'https://ci.aurora.example' : '';
  const username = existing ? 'alice' : '';
  return `<article class="row expanded dirty">
    <div class="row-head">
      <span class="row-chev is-open">${icon('chevronDown', 16)}</span>
      <input class="name-input" type="text" value="${title}" placeholder="新建连接" aria-label="连接名称" spellcheck="false" ${existing ? '' : 'data-empty="true"'}>
      <button type="button" class="icon-action save-action is-solid" title="保存连接" aria-label="保存连接">${icon('save', 15)}</button>
      <button type="button" class="icon-action trash-action" title="取消新建" aria-label="取消新建">${icon('trash', 16)}</button>
    </div>
    <div class="edit-body">
      ${field('服务器地址', baseUrl, { placeholder: 'https://ci.example.com', hint: '' })}
      <div class="edit-grid">
        <label class="field"><span class="field-label">用户名</span><input class="text-input" type="text" value="${username}" placeholder="Jenkins 用户 ID" spellcheck="false"></label>
        <label class="field"><span class="field-label">API Token <span class="field-state"><i></i>${existing ? '已保存' : '未配置'}</span></span><input class="text-input" type="password" value="" placeholder="${existing ? '留空表示保持不变' : '粘贴 API Token'}" autocomplete="new-password"></label>
      </div>
      <div class="edit-foot">
        <span class="microcopy">${existing ? 'API Token 仅保存在 DSH 凭据库，不会显示在配置中。' : '在 Jenkins 个人设置 → API Token 中生成。'}</span>
        <button type="button" class="test-btn">${icon('plug', 14)}<span>测试连接</span></button>
      </div>
    </div>
  </article>`;
}

function editingPage() {
  const projects = [
    { glyph: 'branch', title: 'Aurora 发布平台-Web', sub: 'Aurora 生产 · aurora-web/main', dirty: true },
    { glyph: 'branch', title: 'Nimbus API', sub: 'Nimbus 预发 · nimbus-api/main' },
  ];
  return `
    ${cleanHeader('dirty', '2 项未保存')}
    <section class="group connections">
      ${sectionHead('连接', 2, '服务器与凭据；多个项目可以共用一条连接。')}
      <div class="rows">
        ${expandedConnection({ existing: true })}
        ${row({ glyph: 'server', title: 'Nimbus 预发', sub: 'ci.nimbus.example · deploy-bot' })}
      </div>
    </section>
    <section class="group projects">
      ${sectionHead('项目', projects.length, '绑定连接与发布流水线；每个对话使用自己的项目。')}
      <div class="rows">${projects.map((rowData) => row(rowData)).join('')}</div>
    </section>`;
}

function newPage() {
  const projects = [
    { glyph: 'branch', title: 'Aurora 发布平台-Web', sub: 'Aurora 生产 · aurora-web/main' },
  ];
  return `
    ${cleanHeader('dirty', '1 项未保存')}
    <section class="group connections">
      ${sectionHead('连接', 2, '服务器与凭据；多个项目可以共用一条连接。')}
      <div class="rows">
        ${row({ glyph: 'server', title: 'Aurora 生产', sub: 'ci.aurora.example · alice' })}
        ${expandedConnection({ existing: false })}
      </div>
    </section>
    <section class="group projects">
      ${sectionHead('项目', projects.length, '绑定连接与发布流水线；每个对话使用自己的项目。')}
      <div class="rows">${projects.map((rowData) => row(rowData)).join('')}</div>
    </section>
`;
}

const CSS = `
html, body { margin: 0; width: 1600px; height: 1000px; overflow: hidden; }
body { font-family: var(--dsh-font-family-text-default); color: var(--dsw-alias-label-primary); }
.viewport { position: relative; width: 1600px; height: 1000px; overflow: hidden;
  background:
    radial-gradient(900px 680px at 10% 8%, #ffffff 0%, rgba(255,255,255,0) 68%),
    radial-gradient(900px 740px at 96% 96%, #dbe5f6 0%, rgba(255,255,255,0) 62%),
    linear-gradient(135deg, #e8edf6 0%, #f2f4f7 49%, #e5ecf6 100%); }
* { box-sizing: border-box; }
button, input { font: inherit; }
button { cursor: pointer; }

/* ---------- app behind the settings modal ---------- */
.backdrop { position: absolute; inset: 0; display: grid; grid-template-columns: 252px minmax(0, 1fr) 420px; background: var(--dsw-alias-bg-layer-1); filter: blur(0.35px); }
.bg-side { display: flex; flex-direction: column; padding: 20px 12px 14px; background: var(--dsw-static-neutral-bluish-50); border-right: 1px solid var(--dsw-alias-border-l2); }
.bg-brand { display: flex; align-items: center; gap: 8px; padding: 0 8px 18px; font-size: 15px; font-weight: 650; letter-spacing: -0.01em; }
.bg-brand .whale { color: var(--dsw-static-neutral-bluish-1000); }
.bg-new { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 8px; border: 1px solid var(--dsw-alias-border-l3); border-radius: 12px; font-size: 13px; }
.bg-new-box { display: inline-flex; width: 22px; height: 22px; align-items: center; justify-content: center; border-radius: 7px; background: var(--dsw-alias-bg-module-platform); }
.bg-new kbd { margin-left: auto; font: inherit; font-size: 10px; color: var(--dsw-alias-label-tertiary); }
.bg-label { padding: 20px 8px 8px; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.bg-folder { display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 8px; font-size: 12.5px; font-weight: 550; }
.bg-folder .icon:last-child { margin-left: auto; }
.bg-sessions { margin-top: 4px; display: flex; flex-direction: column; gap: 2px; }
.bg-session { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 8px; border-radius: 9px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.bg-session.active { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); font-weight: 550; }
.bg-session em { margin-left: auto; font-style: normal; font-size: 10px; color: var(--dsw-alias-label-tertiary); }
.bg-side-foot { margin-top: auto; border-top: 1px solid var(--dsw-alias-border-l2); padding-top: 12px; display: flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.bg-foot-gap { margin-left: 8px; }
.bg-main { position: relative; display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-1); }
.bg-main-head { height: 54px; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; border-bottom: 1px solid var(--dsw-alias-border-l2); font-size: 13px; font-weight: 600; }
.bg-main-head > div { display: flex; align-items: center; gap: 14px; color: var(--dsw-alias-label-secondary); }
.bg-entry { position: relative; width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--dsw-alias-border-l3); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
.bg-entry .jmark { display: block; width: 20px; height: 20px; }
.bg-entry-count { position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; display: inline-flex; align-items: center; justify-content: center; border: 2px solid var(--dsw-alias-bg-layer-1); border-radius: 999px; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); font-size: 10px; line-height: 1; font-weight: 700; font-style: normal; }
.bg-chat { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 76px 60px 0; gap: 14px; }
.bg-user-bubble { align-self: flex-end; margin-right: 70px; padding: 10px 15px; border-radius: 16px 16px 4px 16px; background: var(--dsw-static-neutral-bluish-100); font-size: 13px; }
.bg-assistant { display: flex; gap: 10px; align-items: flex-start; width: 620px; font-size: 13px; }
.bg-assistant-mark { width: 26px; height: 26px; flex: none; border-radius: 8px; background: var(--dsw-alias-state-business-primary); color: #fff; display: inline-flex; align-items: center; justify-content: center; }
.bg-assistant p { margin: 1px 0 10px; }
.bg-running-card { display: flex; gap: 10px; align-items: flex-start; width: 480px; padding: 14px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, var(--dsw-alias-border-l2)); border-radius: 14px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, var(--dsw-alias-bg-layer-1)); }
.bg-run-orb { width: 28px; height: 28px; flex: none; display: inline-flex; align-items: center; justify-content: center; }
.bg-running-card strong { display: block; font-size: 13px; }
.bg-running-card i, .bg-right-run i, .bg-right-row i { font-style: normal; font-size: 10px; padding: 2px 6px; border-radius: 999px; margin-left: 5px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-business-primary); }
.bg-running-card small, .bg-right-run small, .bg-right-row small { display: block; margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.bg-run-chip { display: inline-block; margin-top: 6px; font-size: 10px; color: var(--dsw-alias-state-business-primary); }
.bg-run-bar { display: block; height: 4px; width: 100%; margin-top: 9px; border-radius: 999px; background: linear-gradient(90deg, transparent, var(--dsw-alias-state-business-primary), transparent); opacity: .5; }
.bg-composer { margin: 0 auto 40px; width: 620px; height: 64px; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; border: 1px solid var(--dsw-alias-border-l2); border-radius: 18px; background: #fff; color: var(--dsw-alias-label-tertiary); font-size: 13px; box-shadow: 0 8px 24px rgba(28, 42, 71, .07); }
.bg-composer-arrow { width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: var(--dsw-alias-state-business-primary); color: #fff; font-size: 16px; }
.bg-right { background: var(--dsw-static-neutral-bluish-50); border-left: 1px solid var(--dsw-alias-border-l2); padding: 0 16px; }
.bg-right-tabs { height: 50px; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--dsw-alias-border-l2); font-size: 12px; }
.bg-tab { display: inline-flex; align-items: center; gap: 7px; height: 31px; padding: 0 10px; border-radius: 9px; background: var(--dsw-static-neutral-bluish-100); color: var(--dsw-alias-state-business-primary); font-weight: 550; }
.bg-tab-plus { font-size: 18px; color: var(--dsw-alias-label-tertiary); }
.bg-tab-tools { margin-left: auto; color: var(--dsw-alias-label-secondary); }
.bg-right-title { margin-top: 20px; display: flex; align-items: center; gap: 8px; font-size: 17px; font-weight: 600; }
.bg-right-project { display: flex; align-items: center; gap: 7px; margin-top: 18px; font-size: 12px; }
.bg-right-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); margin-left: auto; }
.bg-right-section { margin-top: 25px; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.bg-right-run { display: flex; gap: 10px; margin-top: 10px; padding: 14px 12px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, var(--dsw-alias-border-l2)); border-radius: 14px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-bg-layer-1)); font-size: 12px; }
.bg-right-run .icon { color: var(--dsw-alias-state-business-primary); margin-top: 2px; }
.bg-right-run > div:last-child { flex: 1; }
.bg-right-row { display: flex; gap: 10px; margin-top: 10px; padding: 11px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 13px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; }
.bg-right-check { width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; flex: none; border-radius: 50%; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-success-primary); }
.bg-right-row i { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-success-primary); }
.mask { position: absolute; inset: 0; background: var(--dsw-alias-bg-mask-1); backdrop-filter: blur(1.5px); }

/* ---------- real settings dialog geometry (824 × 800) ---------- */
.settings-panel { position: absolute; left: 50%; top: 50%; width: 824px; height: 800px; transform: translate(-50%, -50%); display: grid; grid-template-columns: 212px minmax(0, 1fr); grid-template-rows: 54px minmax(0, 1fr); border-radius: var(--dsw-radius-panel); overflow: hidden; background: var(--dsw-alias-bg-layer-2); box-shadow: 0 30px 90px rgba(24, 40, 74, 0.26), 0 10px 28px rgba(24, 40, 74, 0.14), 0 0 0 1px rgba(24, 40, 74, 0.08); }
.rail { grid-column: 1; grid-row: 1 / span 2; display: flex; flex-direction: column; min-height: 0; }
.rail-title { padding: 22px 12px 8px 24px; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.nav-list { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px 16px; }
.nav-item { display: flex; align-items: center; gap: 8px; height: 40px; padding: 9px 16px 9px 12px; border-radius: var(--dsw-radius-md); color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 22px; white-space: nowrap; }
.nav-item .icon { flex: none; color: var(--dsw-alias-label-secondary); }
.nav-item.active { background: var(--dsw-specific-sidebar-nav-item-active); font-weight: 500; }
.nav-item .jmark { width: 16px; height: 16px; border-radius: 3px; }
.modal-head { grid-column: 2; grid-row: 1; display: flex; justify-content: flex-end; align-items: flex-start; padding: 20px 14px 8px 10px; }
.modal-close { display: inline-flex; width: 28px; height: 28px; align-items: center; justify-content: center; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-primary); }
.options { grid-column: 2; grid-row: 2; min-height: 0; padding: 0 24px 24px; overflow: hidden; }
.options-scroll { height: 100%; overflow: hidden; padding-right: 1px; }

/* ---------- plugin settings ---------- */
.plugin-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; padding-bottom: 18px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
.plugin-heading { min-width: 0; display: flex; align-items: center; gap: 12px; }
.plugin-heading > div { min-width: 0; }
.plugin-heading .jmark { flex: none; display: block; }
.plugin-heading h2 { margin: 0; font-size: 20px; font-weight: 600; line-height: 28px; letter-spacing: -0.012em; }
.plugin-heading p { margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }
.save-state { display: inline-flex; align-items: center; gap: 6px; flex: none; height: 24px; margin-top: 2px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; font-size: 11.5px; font-weight: 500; line-height: 1; white-space: nowrap; }
.save-state i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex: none; }
.save-state.clean { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 75%, var(--dsw-alias-label-primary)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 7%, var(--dsw-alias-bg-layer-2)); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, var(--dsw-alias-border-l2)); }
.save-state.dirty { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 72%, var(--dsw-alias-label-primary)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, var(--dsw-alias-bg-layer-2)); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, var(--dsw-alias-border-l2)); }
.group { padding-top: 21px; }
.group.projects { margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--dsw-alias-border-l2); }
.section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.section-title { margin: 0; display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; line-height: 22px; }
.count { display: inline-flex; align-items: center; justify-content: center; min-width: 21px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 550; line-height: 1; }
.section-desc { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.icon-action { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; flex: none; padding: 0; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--dsw-alias-label-tertiary); }
.icon-action .icon { display: block; }
.add-action { width: 31px; height: 31px; border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-state-business-primary); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.rows { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.row { position: relative; display: flex; align-items: center; min-width: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.row.collapsed { min-height: 60px; }
.row.collapsed:hover, .row.collapsed.is-hover { border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 16%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-label-primary) 2.2%, var(--dsw-alias-bg-layer-1)); }
.row.dirty { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 26%, var(--dsw-alias-border-l2)); }
.row-toggle { flex: 1; min-width: 0; height: 60px; display: flex; align-items: center; gap: 9px; padding: 8px 6px 8px 10px; border: 0; border-radius: 14px; background: transparent; color: inherit; text-align: left; }
.row-chev { display: inline-flex; flex: none; color: var(--dsw-alias-label-tertiary); }
.row-glyph { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; flex: none; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 82%, var(--dsw-alias-label-primary)); }
.row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.row-title { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--dsw-alias-label-primary); font-size: 13.5px; font-weight: 600; line-height: 19px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row-sub { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dirty-dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-warn-primary); }
.status { display: inline-flex; align-items: center; gap: 5px; margin-left: 8px; flex: none; color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 500; white-space: nowrap; }
.status-dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-success-primary); }
.status.good { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 72%, var(--dsw-alias-label-primary)); }
.trash-action { margin-right: 6px; }
.trash-action:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); color: var(--dsw-alias-state-error-primary); }
.save-action { margin-right: 2px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-business-primary); }
.save-action.is-solid { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 35%, transparent); background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); box-shadow: 0 2px 4px color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent); }
.add-action:hover { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 13%, var(--dsw-alias-bg-layer-2)); }

/* ---------- expanded editor ---------- */
.row.expanded { display: block; min-height: 0; overflow: hidden; border-radius: 16px; border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, var(--dsw-alias-border-l2)); background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-state-business-primary) 4%, var(--dsw-alias-bg-layer-1)) 0%, var(--dsw-alias-bg-layer-1) 100%); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent), 0 5px 16px color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, transparent); }
.row-head { display: flex; align-items: center; gap: 3px; height: 52px; padding: 8px 8px 8px 10px; border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 13%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 3%, var(--dsw-alias-bg-layer-1)); }
.row-chev.is-open { display: inline-flex; margin-right: 4px; color: var(--dsw-alias-state-business-primary); }
.name-input { flex: 1; min-width: 0; height: 34px; padding: 0 8px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 34px; font-weight: 600; outline: none; }
.name-input:focus, .name-input[data-empty="true"] { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, transparent); background: var(--dsw-alias-bg-layer-1); }
.name-input[data-empty="true"] { color: var(--dsw-alias-label-primary); font-weight: 500; box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, transparent); }
.name-input::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 1; }
.edit-body { padding: 10px 14px 12px 38px; }
.edit-grid { display: grid; grid-template-columns: 0.82fr 1.36fr; gap: 12px; margin-top: 10px; }
.field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.field-label { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 16px; font-weight: 500; }
.field-state { display: inline-flex; align-items: center; gap: 4px; color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 74%, var(--dsw-alias-label-primary)); font-size: 10.5px; font-weight: 500; }
.field-state i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.text-input { width: 100%; height: 35px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l3); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 12.5px; line-height: 1.4; outline: none; }
.text-input::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 1; }
.field:first-child .text-input { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, var(--dsw-alias-border-l3)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, transparent); }
.edit-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 11px; }
.microcopy { color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 16px; }
.test-btn { display: inline-flex; align-items: center; gap: 6px; height: 29px; padding: 0 10px; flex: none; border: 1px solid var(--dsw-alias-border-l3); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 500; line-height: 1; box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); }
.test-btn .icon { color: var(--dsw-alias-label-secondary); }
.draft-note { display: flex; align-items: center; gap: 7px; margin-top: 11px; padding: 8px 10px; border: 1px dashed color-mix(in srgb, var(--dsw-alias-label-tertiary) 30%, var(--dsw-alias-border-l2)); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 1.6%, var(--dsw-alias-bg-layer-2)); }
.draft-note .icon { flex: none; color: var(--dsw-alias-label-tertiary); }

/* ---------- presentation caption ---------- */
.canvas-caption { position: absolute; left: 55px; right: 55px; bottom: 13px; display: flex; align-items: center; gap: 9px; color: #5f6d7f; font-size: 11px; font-weight: 500; letter-spacing: 0.01em; }
.cap-num { font-weight: 650; font-variant-numeric: tabular-nums; letter-spacing: 0.04em; }
.cap-dot { width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .55; }
.cap-spacer { flex: 1; }
.cap-tag { font-size: 10px; letter-spacing: .09em; opacity: .72; }
`;

function page({ title, number, caption, body }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=1600, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="./settings-theme.css">
  <link rel="stylesheet" href="./settings-base.css">
  <style>${CSS}</style>
</head>
<body>
  <div class="viewport">
    ${backdrop()}
    <div class="settings-panel" role="dialog" aria-modal="true" aria-label="设置 · Jenkins">
      ${nav()}
      <div class="modal-head"><button type="button" class="modal-close" title="关闭" aria-label="关闭">${icon('close', 15)}</button></div>
      <div class="options"><div class="options-scroll">${body}</div></div>
    </div>
    <div class="canvas-caption"><span class="cap-num">${number}</span><span class="cap-dot"></span><span>${caption}</span><span class="cap-spacer"></span><span class="cap-tag">高保真设计预览 · 示例数据</span></div>
  </div>
</body>
</html>`;
}

const files = [
  {
    file: '04-jenkins-settings-collapsed.html',
    title: 'Jenkins 设置 · 折叠列表',
    number: '04',
    caption: '折叠总览 · 连接与项目默认全部收起；左侧 toggle 展开，右侧 + 新建，删除仅保留图标',
    body: collapsedPage(),
  },
  {
    file: '05-jenkins-settings-editing.html',
    title: 'Jenkins 设置 · 编辑态与按项保存',
    number: '05',
    caption: '编辑态 · 保存只在新增/修改时出现，位于名称右侧、删除左侧；无全局“保存全部更改”',
    body: editingPage(),
  },
  {
    file: '06-jenkins-settings-new.html',
    title: 'Jenkins 设置 · 新建连接草稿',
    number: '06',
    caption: '新建态 · 点击连接区的 + 后直接展开草稿，保存/取消图标就地出现，保存成功后自动收起',
    body: newPage(),
  },
];

for (const { file, ...data } of files) {
  const html = page(data);
  writeFileSync(join(DIR, file), html);
  console.log('wrote ' + file);
}
