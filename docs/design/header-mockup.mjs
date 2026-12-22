import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DIR = dirname(fileURLToPath(import.meta.url));
const whalePath = readFileSync(join(DIR, 'whale-path.txt'), 'utf8').trim();
const APP_ICON = '../../icon.svg';
const APP_ICON_SMALL = '../../assets/mark-small.svg';

const ICONS = {
  menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  unlink: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 0 1 4.3 7.5"/><path d="M8 12h8"/><path d="M3 3l18 18"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 3V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  cube: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 0 8 9 5 9-5V8"/><path d="M12 13v8"/>',
  sliders: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  branch: '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bolt: '<path d="M13 2 4.5 13H11l-1 9 9.5-12H13l0-8Z"/>',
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

function compactEntry({ variant = 'short', open = false } = {}) {
  const state = {
    short: { label: 'Canvas 主站', count: 0, unbound: false },
    long: { label: 'AI漫剧工作流-Canvas 前端生产发布', count: 0, unbound: false },
    active: { label: 'Canvas 管理端', count: 2, unbound: false },
    unbound: { label: '选择项目', count: 0, unbound: true },
  }[variant === 'confirm' ? 'short' : variant];
  return `<div class="jk-control-wrap">
    <div class="jk-control">
      <button type="button" class="jk-trigger${state.unbound ? ' is-unbound' : ''}${open ? ' is-open' : ''}" title="${state.unbound ? '选择 Jenkins 项目' : `Jenkins · ${state.label}`}" aria-label="${state.unbound ? '选择 Jenkins 项目' : `Jenkins · ${state.label}`}" aria-haspopup="menu" aria-expanded="${open}">
        <span class="jk-mark">${jmark(18)}</span>
        <span class="jk-label">${state.label}</span>
        ${state.count > 0 ? `<span class="jk-count">${state.count}</span>` : ''}
        <span class="jk-caret">${icon('chevronDown', 12)}</span>
      </button>
      <button type="button" class="jk-panel-button" title="打开 Jenkins 构建面板" aria-label="打开 Jenkins 构建面板">${icon('panel', 15)}</button>
    </div>
    ${open ? projectMenu(variant) : ''}
  </div>`;
}

const projectRows = [
  { name: 'Canvas 主站', meta: 'Canvas 生产 · AI漫剧工作流-Canvas/main', selected: true },
  { name: 'Canvas 管理端', meta: 'Canvas 生产 · AI漫剧工作流-Admin/main', selected: false, hover: true },
  { name: 'Billing Web', meta: 'Billing 生产 · billing-web/main', selected: false },
];

function projectMenu(variant) {
  const confirm = variant === 'confirm';
  return `<div class="jk-menu" role="menu" aria-label="选择 Jenkins 项目">
    <div class="jk-menu-head"><span class="jk-menu-title">Jenkins 项目</span><span class="jk-menu-context">当前对话</span></div>
    <div class="jk-menu-list">
      ${projectRows.map((row) => `<button type="button" role="menuitemradio" aria-checked="${row.selected}" class="jk-menu-item${row.selected ? ' is-selected' : ''}${row.hover ? ' is-hover' : ''}">
        <span class="jk-menu-copy"><span class="jk-menu-name">${row.name}</span><span class="jk-menu-meta">${row.meta}</span></span>
        ${row.selected ? `<span class="jk-menu-check">${icon('check', 13)}</span>` : ''}
      </button>`).join('')}
    </div>
    ${confirm ? `<div class="jk-confirm" role="alertdialog" aria-labelledby="jk-confirm-title">
      <div class="jk-confirm-title" id="jk-confirm-title">解除当前对话的关联？</div>
      <p class="jk-confirm-copy">本对话的 Jenkins 工具将不可用。不会删除项目配置，也不会取消 Jenkins 上已开始的构建。</p>
      <div class="jk-confirm-actions">
        <button type="button" class="jk-btn is-ghost">取消</button>
        <button type="button" class="jk-btn is-danger">${icon('unlink', 14)}<span>解除关联</span></button>
      </div>
    </div>` : `<div class="jk-menu-foot">
      <button type="button" class="jk-unlink-button">
        <span class="jk-unlink-icon">${icon('unlink', 15)}</span>
        <span class="jk-unlink-copy"><span class="jk-unlink-title">解除此对话的关联</span><span class="jk-unlink-note">仅影响当前对话，不会删除项目配置。</span></span>
      </button>
    </div>`}
  </div>`;
}

function topbar(variant = 'short', open = false) {
  return `<header class="app-topbar">
    <div class="app-topbar-left">
      <span class="app-menu-icon">${icon('menu', 16)}</span>
      <span class="app-topbar-divider"></span>
      <span class="app-conversation-title">Jenkins 发布流水线</span>
    </div>
    <div class="app-topbar-right">
      ${compactEntry({ variant, open })}
    </div>
  </header>`;
}

function appBackdrop() {
  return `<div class="app-body" aria-hidden="true">
    <aside class="app-side">
      <div class="app-brand">${whale(22)}<span>DeepSeek Harness</span></div>
      <div class="app-new"><span class="app-new-plus">${icon('plus', 13)}</span><span>新会话</span><kbd>⌘ K</kbd></div>
      <div class="app-side-label">工作区</div>
      <div class="app-folder">${icon('folder', 15)}<span>Canvas</span>${icon('chevronDown', 12)}</div>
      <div class="app-sessions">
        <div class="app-session is-active"><span>${icon('message', 14)}</span><span>Jenkins 发布流水线</span><em>刚刚</em></div>
        <div class="app-session"><span>${icon('message', 14)}</span><span>检查自动构建标记</span><em>昨天</em></div>
        <div class="app-session"><span>${icon('message', 14)}</span><span>整理发布说明</span><em>12-18</em></div>
      </div>
      <div class="app-side-foot"><span>${icon('cube', 14)}</span><span>插件</span><span class="grow"></span><span>${icon('sliders', 14)}</span><span>设置</span></div>
    </aside>
    <main class="app-main">
      <div class="app-chat">
        <div class="app-user-bubble">用 Jenkins 发布当前项目流水线，等它完成并告诉我结果。</div>
        <div class="app-assistant">
          <span class="app-assistant-mark">${whale(17)}</span>
          <div class="app-assistant-copy">
            <p>正在等待 Jenkins 完成：</p>
            <div class="app-result-card">
              <span class="app-result-icon">${jmark(22)}</span>
              <div class="app-result-main">
                <div class="app-result-title">#16 构建成功 <span class="app-result-tag">DSH 自动发布</span></div>
                <div class="app-result-sub">Canvas 主站 · AI漫剧工作流-Canvas/main · 1 分 0 秒</div>
                <div class="app-result-actions"><span>查看 Jenkins</span><span>展开日志</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="app-composer"><span>给 DeepSeek Harness 发消息…</span><span class="app-send">↑</span></div>
    </main>
  </div>`;
}

const CSS = `
html, body { margin: 0; width: 1600px; height: 1000px; overflow: hidden; }
body { font-family: var(--dsh-font-family-text-default); color: var(--dsw-alias-label-primary); }
* { box-sizing: border-box; }
button { font: inherit; }
.viewport { position: relative; width: 1600px; height: 1000px; overflow: hidden;
  background:
    radial-gradient(900px 680px at 10% 8%, #ffffff 0%, rgba(255,255,255,0) 68%),
    radial-gradient(900px 740px at 96% 96%, #dbe5f6 0%, rgba(255,255,255,0) 62%),
    linear-gradient(135deg, #e8edf6 0%, #f2f4f7 49%, #e5ecf6 100%); }

/* ---------- app window / header ---------- */
.app-window { position: absolute; border-radius: 24px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 34px 84px rgba(31, 53, 96, 0.2), 0 10px 28px rgba(31, 53, 96, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.06); }
.app-window.is-app { left: 40px; top: 34px; width: 1520px; height: 906px; }
.app-window.is-board { left: 40px; top: 38px; width: 1520px; height: 530px; overflow: hidden; }
.app-topbar { display: flex; align-items: center; justify-content: space-between; height: 58px; padding: 0 16px 0 18px; border-bottom: 1px solid var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 96%, transparent); border-radius: 24px 24px 0 0; }
.app-topbar-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.app-menu-icon { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 9px; color: var(--dsw-alias-label-tertiary); }
.app-topbar-divider { width: 1px; height: 16px; background: var(--dsw-alias-border-l3); }
.app-conversation-title { font-size: 13px; font-weight: 600; letter-spacing: -0.005em; color: var(--dsw-alias-label-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.app-topbar-right { display: flex; align-items: center; gap: 8px; flex: none; position: relative; }

/* ---------- compact Jenkins project entry ---------- */
.jk-control-wrap { position: relative; display: inline-flex; flex: none; }
.jk-control { display: inline-flex; align-items: center; gap: 4px; height: 30px; }
.jk-trigger { display: inline-flex; align-items: center; gap: 6px; height: 30px; max-width: 196px; padding: 0 7px 0 7px; flex: none; border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, var(--dsw-alias-border-l2)); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); box-shadow: 0 1px 2px rgba(28, 42, 71, 0.04); font-size: 12px; line-height: 1; font-weight: 600; white-space: nowrap; cursor: pointer; }
.jk-trigger:hover { background: var(--dsw-alias-interactive-bg-hover); border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 18%, var(--dsw-alias-border-l2)); }
.jk-trigger.is-open { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 48%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, var(--dsw-alias-bg-layer-1)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); color: var(--dsw-alias-label-primary); }
.jk-trigger.is-unbound { border-color: var(--dsw-alias-border-l3); background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 80%, transparent); color: var(--dsw-alias-label-secondary); font-weight: 500; }
.jk-mark { display: inline-flex; flex: none; }
.jmark { display: block; border-radius: 4px; }
.jk-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 0 1 auto; }
.jk-count { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px; padding: 0 4px; flex: none; border-radius: 999px; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); font-size: 10px; line-height: 1; font-weight: 700; }
.jk-caret { display: inline-flex; flex: none; color: var(--dsw-alias-label-tertiary); margin-left: 1px; }
.jk-trigger.is-open .jk-caret { color: var(--dsw-alias-state-business-primary); }
.jk-panel-button { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; flex: none; padding: 0; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
.jk-panel-button:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }

/* ---------- project picker popover ---------- */
.jk-menu { position: absolute; top: calc(100% + 8px); right: 0; z-index: 20; width: 372px; padding: 6px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 22px 60px rgba(26, 42, 74, 0.2), 0 5px 16px rgba(26, 42, 74, 0.1), 0 0 0 1px rgba(26, 42, 74, 0.03); }
.jk-menu-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 10px 8px; }
.jk-menu-title { color: var(--dsw-alias-label-secondary); font-size: 12.5px; font-weight: 600; line-height: 18px; letter-spacing: 0.005em; }
.jk-menu-context { display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border-radius: 999px; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-tertiary); font-size: 10.5px; font-weight: 500; line-height: 1; }
.jk-menu-list { display: flex; flex-direction: column; gap: 2px; }
.jk-menu-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 54px; padding: 8px 10px; border: 0; border-radius: 11px; background: transparent; color: inherit; text-align: left; cursor: pointer; }
.jk-menu-item.is-selected { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-bg-layer-1)); }
.jk-menu-item.is-hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, var(--dsw-alias-bg-layer-1)); }
.jk-menu-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.jk-menu-name { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; line-height: 19px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.jk-menu-meta { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.jk-menu-check { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); }
.jk-menu-foot { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--dsw-alias-border-l2); }
.jk-unlink-button { display: flex; align-items: flex-start; gap: 9px; width: 100%; padding: 9px 10px 8px; border: 0; border-radius: 10px; background: transparent; color: var(--dsw-alias-label-primary); text-align: left; cursor: pointer; }
.jk-unlink-button:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 6%, var(--dsw-alias-bg-layer-1)); }
.jk-unlink-icon { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; flex: none; color: var(--dsw-alias-label-tertiary); margin-top: 0; }
.jk-unlink-button:hover .jk-unlink-icon { color: var(--dsw-alias-state-error-primary); }
.jk-unlink-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.jk-unlink-title { font-size: 12.5px; font-weight: 550; line-height: 19px; color: var(--dsw-alias-label-primary); }
.jk-unlink-note { font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); }

/* ---------- inline unbind confirmation ---------- */
.jk-confirm { margin-top: 6px; padding: 11px 10px 9px; border-top: 1px solid var(--dsw-alias-border-l2); }
.jk-confirm-title { font-size: 12.5px; font-weight: 600; line-height: 19px; }
.jk-confirm-copy { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.65; }
.jk-confirm-actions { display: flex; justify-content: flex-end; align-items: center; gap: 7px; margin-top: 10px; }
.jk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; padding: 0 11px; border: 1px solid transparent; border-radius: 9px; font-size: 12px; font-weight: 550; line-height: 1; cursor: pointer; white-space: nowrap; }
.jk-btn.is-ghost { background: transparent; color: var(--dsw-alias-label-primary); }
.jk-btn.is-ghost:hover { background: var(--dsw-alias-interactive-bg-hover); }
.jk-btn.is-danger { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-error-primary); }
.jk-btn.is-danger:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, var(--dsw-alias-bg-layer-1)); }

/* ---------- backdrop app content for real-context shots ---------- */
.app-body { display: grid; grid-template-columns: 252px minmax(0, 1fr); height: 848px; overflow: hidden; border-radius: 0 0 24px 24px; background: var(--dsw-alias-bg-layer-1); }
.app-side { display: flex; flex-direction: column; padding: 18px 12px 14px; background: var(--dsw-static-neutral-bluish-50); border-right: 1px solid var(--dsw-alias-border-l2); }
.app-brand { display: flex; align-items: center; gap: 8px; padding: 0 8px 16px; font-size: 15px; font-weight: 650; letter-spacing: -0.01em; }
.app-brand .whale { color: var(--dsw-static-neutral-bluish-1000); }
.app-new { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 8px; border: 1px solid var(--dsw-alias-border-l3); border-radius: 11px; font-size: 12.5px; }
.app-new-plus { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 7px; background: var(--dsw-alias-bg-module-platform); }
.app-new kbd { margin-left: auto; font: inherit; font-size: 10px; color: var(--dsw-alias-label-tertiary); }
.app-side-label { padding: 20px 8px 8px; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.app-folder { display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 8px; font-size: 12.5px; font-weight: 550; }
.app-folder .icon:last-child { margin-left: auto; }
.app-sessions { margin-top: 4px; display: flex; flex-direction: column; gap: 2px; }
.app-session { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 8px; border-radius: 9px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.app-session.is-active { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); font-weight: 550; }
.app-session em { margin-left: auto; font-style: normal; font-size: 10px; color: var(--dsw-alias-label-tertiary); }
.app-side-foot { margin-top: auto; border-top: 1px solid var(--dsw-alias-border-l2); padding-top: 12px; display: flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.grow { flex: 1; }
.app-main { position: relative; display: flex; flex-direction: column; min-width: 0; }
.app-chat { width: 700px; max-width: calc(100% - 80px); margin: 0 auto; padding-top: 110px; display: flex; flex-direction: column; gap: 16px; }
.app-user-bubble { align-self: flex-end; padding: 10px 15px; border-radius: 16px 16px 4px 16px; background: var(--dsw-static-neutral-bluish-100); font-size: 13px; line-height: 1.55; }
.app-assistant { display: flex; align-items: flex-start; gap: 10px; font-size: 13px; }
.app-assistant-mark { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; flex: none; border-radius: 8px; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); }
.app-assistant-copy { flex: 1; min-width: 0; }
.app-assistant-copy p { margin: 1px 0 10px; line-height: 1.55; }
.app-result-card { display: flex; gap: 11px; align-items: flex-start; width: 520px; max-width: 100%; padding: 14px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 28%, var(--dsw-alias-border-l2)); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 4px 14px rgba(24, 40, 74, 0.05); }
.app-result-icon { width: 30px; height: 30px; flex: none; display: inline-flex; align-items: center; justify-content: center; }
.app-result-main { min-width: 0; }
.app-result-title { font-size: 13px; font-weight: 600; line-height: 20px; }
.app-result-tag { margin-left: 5px; padding: 2px 6px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-success-primary); font-size: 10px; font-weight: 550; }
.app-result-sub { margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 17px; }
.app-result-actions { display: flex; gap: 14px; margin-top: 8px; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.app-result-actions span:first-child { color: var(--dsw-alias-state-business-primary); }
.app-composer { display: flex; align-items: center; justify-content: space-between; width: 700px; max-width: calc(100% - 80px); height: 62px; margin: 46px auto 0; padding: 0 14px 0 16px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 18px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-tertiary); font-size: 13px; box-shadow: 0 8px 24px rgba(28, 42, 71, 0.06); }
.app-send { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 50%; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); font-size: 16px; }

/* ---------- design sheet for entry states ---------- */
.board { padding: 30px 40px 38px; }
.board-eyebrow { display: flex; align-items: center; gap: 8px; color: var(--dsw-alias-state-business-primary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.12em; text-transform: uppercase; }
.board-eyebrow::before { content: ''; width: 18px; height: 1px; background: currentColor; opacity: .55; }
.board h2 { margin: 8px 0 0; font-size: 23px; line-height: 31px; font-weight: 600; letter-spacing: -0.025em; }
.board-lead { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }
.state-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-top: 24px; }
.state-card { min-width: 0; padding: 0 0 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.state-sample { display: flex; align-items: center; justify-content: center; height: 88px; border-bottom: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-static-neutral-bluish-50); }
.state-index { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 50%; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-tertiary); font-size: 9.5px; font-weight: 650; }
.state-meta { padding: 13px 14px 0; }
.state-title { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; line-height: 19px; }
.state-desc { margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.55; }
.board-notes { display: flex; align-items: center; gap: 22px; margin-top: 22px; padding-top: 17px; border-top: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }
.board-note { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
.board-note .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-business-primary); }
.board-note strong { color: var(--dsw-alias-label-primary); font-weight: 550; }
.board-rule { margin-left: auto; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; letter-spacing: 0.015em; white-space: nowrap; }

/* ---------- external annotation labels ---------- */
.callout { position: absolute; display: inline-flex; align-items: center; gap: 7px; height: 24px; padding: 0 9px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, transparent); color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1; font-weight: 500; box-shadow: 0 2px 5px rgba(24, 40, 74, 0.05); }
.callout i { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-business-primary); }

/* ---------- presentation caption ---------- */
.canvas-caption { position: absolute; left: 55px; right: 55px; bottom: 13px; display: flex; align-items: center; gap: 9px; color: #5f6d7f; font-size: 11px; font-weight: 500; letter-spacing: 0.01em; }
.cap-num { font-weight: 650; font-variant-numeric: tabular-nums; letter-spacing: 0.04em; }
.cap-dot { width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .55; }
.cap-spacer { flex: 1; }
.cap-tag { font-size: 10px; letter-spacing: .09em; opacity: .72; }
`;

function caption(number, text) {
  return `<div class="canvas-caption"><span class="cap-num">${number}</span><span class="cap-dot"></span><span>${text}</span><span class="cap-spacer"></span><span class="cap-tag">高保真设计预览 · 示例数据</span></div>`;
}

function page({ title, number, caption: captionText, body }) {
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
<body><div class="viewport">${body}${caption(number, captionText)}</div></body></html>`;
}

function entryBoard() {
  return `<div class="app-window is-board">
    ${topbar('short', false)}
    <div class="board">
      <div class="board-eyebrow">JENKINS HEADER ENTRY · COMPACT</div>
      <h2>把项目切换做小，但让当前项目仍然明确</h2>
      <p class="board-lead">Jenkins 的品牌已经由图标表达，入口只保留最重要的信息：当前项目。触发器有宽度上限，不再被长名称撑开。</p>
      <div class="state-grid">
        <div class="state-card"><div class="state-sample">${compactEntry({ variant: 'short' })}</div><div class="state-meta"><div class="state-title"><span class="state-index">1</span>已选择项目</div><p class="state-desc">图标 + 项目名，不再复述“Jenkins ·”。紧凑、安静，但仍一眼知道当前项目。</p></div></div>
        <div class="state-card"><div class="state-sample">${compactEntry({ variant: 'long' })}</div><div class="state-meta"><div class="state-title"><span class="state-index">2</span>长项目名</div><p class="state-desc">触发器上限 <strong>196 px</strong>，超出后尾部省略；在菜单和悬停提示中可看全名。</p></div></div>
        <div class="state-card"><div class="state-sample">${compactEntry({ variant: 'active' })}</div><div class="state-meta"><div class="state-title"><span class="state-index">3</span>有进行中构建</div><p class="state-desc">保留数字角标，运行中的构建数量仍然清楚；角标不会把项目名挤到不可读。</p></div></div>
        <div class="state-card"><div class="state-sample">${compactEntry({ variant: 'unbound' })}</div><div class="state-meta"><div class="state-title"><span class="state-index">4</span>未关联项目</div><p class="state-desc">不显示“Jenkins · 选择项目”，只用一个简短动作“选择项目”；点击后仍然打开同一个项目菜单。</p></div></div>
      </div>
      <div class="board-notes">
        <span class="board-note"><span class="dot"></span><strong>宽度固定上限</strong>，不随项目名增长</span>
        <span class="board-note"><span class="dot"></span>面板入口独立成一个图标按钮</span>
        <span class="board-note"><span class="dot"></span>完整名称在菜单中展示</span>
        <span class="board-rule">入口触发器 ≤ 196 px · 面板按钮 30 px · 间距 4 px</span>
      </div>
    </div>
  </div>`;
}

function appPage({ variant, open = false, callouts = [] }) {
  return `<div class="app-window is-app">
    ${topbar(variant, open)}
    ${appBackdrop()}
    ${callouts.map((c) => `<div class="callout" style="left:${c.left};top:${c.top}"><i></i>${c.text}</div>`).join('')}
  </div>`;
}

const files = [
  {
    file: '07-jenkins-header-compact.html', title: 'Jenkins 顶栏入口 · 紧凑方案', number: '07',
    caption: '顶栏入口重设计 · 触发器宽度有上限，项目名省略时完整内容仍在菜单与提示中',
    body: entryBoard(),
  },
  {
    file: '08-jenkins-project-picker.html', title: 'Jenkins 项目菜单 · 切换与解除关联', number: '08',
    caption: '项目菜单 · 列出当前对话可选项目；底部“解除此对话的关联”仅影响当前对话，不删除全局配置',
    body: appPage({ variant: 'short', open: true }),
  },
  {
    file: '09-jenkins-unbind-confirm.html', title: '解除当前对话关联 · 就地确认', number: '09',
    caption: '解除确认态 · 在原菜单底部就地问一句；明确不会删除项目配置，也不会取消 Jenkins 已开始的构建',
    body: appPage({ variant: 'confirm', open: true }),
  },
];

for (const { file, ...data } of files) {
  writeFileSync(join(DIR, file), page(data));
  console.log('wrote ' + file);
}
