import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = dirname(fileURLToPath(import.meta.url));
const MARK = '../../assets/mark-small.svg';

const ICON = {
  menu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  dots: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
  dsh: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/></svg>',
  chevron: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  chevronSmall: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  pulse: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 8L9 4l-3 8H2"/></svg>',
  check: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3.2 8.4 3 3 6.6-6.8"/></svg>',
  unlink: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="m18.8 13.7 1.9 1.8a4 4 0 0 1-5.7 5.8l-2.2-1.8M5.2 10.3l-1.9-1.8a4 4 0 0 1 5.7-5.8l2.2 1.8M8.5 15.5l7-7"/></svg>',
  refresh: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
  branch: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>',
  enter: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 5v7a4 4 0 0 1-4 4H5"/><path d="m9 12-4 4 4 4"/></svg>',
};

const CSS = `
* { box-sizing: border-box; }
html, body { margin: 0; width: 1600px; height: 1010px; overflow: hidden; }
body {
  font-family: var(--dsh-font-family-text-default); color: var(--dsw-alias-label-primary);
  background:
    radial-gradient(880px 600px at 8% 0%, #ffffff 0%, rgba(255,255,255,0) 68%),
    radial-gradient(820px 620px at 97% 96%, #dce7f7 0%, rgba(255,255,255,0) 64%),
    linear-gradient(135deg, #e9eef7 0%, #f4f5f8 48%, #e7eef7 100%);
}
.viewport { position: relative; width: 1600px; height: 1010px; padding: 40px 64px 26px; }
.tophead { display: flex; align-items: flex-start; justify-content: space-between; gap: 30px; margin-bottom: 20px; }
.eyebrow { display: flex; align-items: center; gap: 9px; margin-bottom: 10px; font-size: 11px; line-height: 1; letter-spacing: .13em; font-weight: 700; color: #63758c; }
.eyebrow img { width: 20px; height: 20px; display: block; }
h1 { margin: 0; font-size: 33px; line-height: 1.2; letter-spacing: -.035em; font-weight: 700; color: #142033; }
.lead { margin: 10px 0 0; max-width: 1040px; font-size: 14.5px; line-height: 1.55; color: #5b6a7e; letter-spacing: .003em; }
.lead b { color: #334b66; font-weight: 650; }
.verdict { display: inline-flex; align-items: center; flex: none; gap: 9px; height: 33px; margin-top: 3px; padding: 0 13px; border: 1px solid rgba(102,128,164,.28); border-radius: 999px; background: rgba(255,255,255,.68); color: #46617f; font-size: 10.5px; line-height: 1; font-weight: 700; letter-spacing: .045em; white-space: nowrap; box-shadow: 0 5px 16px rgba(31,53,96,.06); }
.verdict i { width: 7px; height: 7px; border-radius: 50%; background: #E95546; box-shadow: 0 0 0 3px rgba(233,85,70,.12); }
.card { border: 1px solid rgba(25,42,70,.09); background: var(--dsw-alias-bg-layer-1); box-shadow: 0 18px 44px rgba(31,53,96,.10), 0 3px 9px rgba(31,53,96,.04); }

/* topbar specimen */
.stage { position: relative; min-height: 160px; padding: 26px 36px 51px; border-radius: 22px; overflow: hidden; }
.stage::after { content: ''; position: absolute; right: 0; top: 0; bottom: 0; width: 34%; pointer-events: none; background: linear-gradient(90deg, rgba(248,251,255,0), rgba(244,249,255,.9)); }
.topbar-demo { position: relative; z-index: 2; display: flex; align-items: center; gap: 10px; height: 44px; width: max-content; margin-left: 22px; }
.tb-icon { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; color: #667486; flex: none; }
.tb-dots { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; color: #576677; flex: none; }
.tb-dsh { width: 35px; height: 35px; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px; color: #2f4053; background: #eef1f5; flex: none; }
.stage-call { position: absolute; z-index: 3; display: flex; align-items: center; gap: 5px; font-size: 10.5px; line-height: 1; color: #526a85; font-weight: 600; white-space: nowrap; }
.stage-call .num { display: inline-flex; width: 15px; height: 15px; align-items: center; justify-content: center; border-radius: 50%; background: #e8f1ff; color: #2464b5; font-size: 9px; font-weight: 750; }
.stage-call .line { position: absolute; bottom: 100%; left: 7px; width: 1px; height: 15px; background: linear-gradient(#b8cdea, rgba(184,205,234,0)); }
.width-pill { position: absolute; z-index: 3; right: 30px; top: 29px; display: flex; align-items: center; gap: 7px; padding: 8px 11px; border-radius: 10px; background: #f1f7ff; border: 1px solid #d6e6fb; color: #3e5874; font-size: 10.5px; line-height: 1.3; font-weight: 600; white-space: nowrap; }
.width-pill b { color: #1e5ca6; font-weight: 750; }
.width-pill s { color: #8a9bb0; text-decoration-color: #c06d63; text-decoration-thickness: 1.5px; font-weight: 600; }
.width-pill .arrow { color: #7b93ad; }

/* state cards */
.section-head { display: flex; align-items: baseline; gap: 13px; margin: 21px 4px 11px; }
.section-head h2 { margin: 0; font-size: 15.5px; line-height: 1.2; letter-spacing: -.01em; font-weight: 650; color: #203149; }
.section-head span { font-size: 10px; letter-spacing: .12em; font-weight: 700; color: #8493a5; }
.section-head .rule { flex: 1; height: 1px; background: linear-gradient(90deg, rgba(45,68,100,.12), rgba(45,68,100,0)); margin-left: 8px; }
.states { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.state { height: 354px; border-radius: 19px; overflow: hidden; display: flex; flex-direction: column; }
.state-head { display: flex; align-items: center; gap: 7px; padding: 15px 16px 0; }
.state-head .idx { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 7px; background: #eef4fc; color: #366499; font-size: 9.5px; font-weight: 750; }
.state-head h3 { margin: 0; font-size: 11.5px; font-weight: 650; letter-spacing: -.005em; color: #26384f; white-space: nowrap; }
.state-head .sub { margin-left: auto; font-size: 9px; color: #91a0b1; letter-spacing: .03em; white-space: nowrap; }
.state-stage { position: relative; flex: 1; display: flex; align-items: flex-start; justify-content: center; padding: 25px 12px 0; margin: 11px 12px 0; border-radius: 13px; background: linear-gradient(180deg, #f8fafd 0%, #f3f6fa 100%); border: 1px solid rgba(32,53,84,.055); overflow: hidden; }
.state-stage .toolbar { display: flex; align-items: center; gap: 9px; }
.state-stage .toolbar .tb-icon { width: 28px; height: 28px; }
.state-stage .toolbar .tb-dots { width: 28px; height: 28px; }
.state-stage .toolbar .tb-dsh { width: 30px; height: 30px; border-radius: 9px; background: #e9eef5; }
.state-copy { padding: 10px 16px 14px; font-size: 10.5px; line-height: 1.56; color: #6c7d91; }
.state-copy strong { color: #3f536b; font-weight: 650; }
.state-copy em { font-style: normal; color: #b25b50; font-weight: 600; }

/* shared badges and tooltips */
.count-badge { position: absolute; top: -6px; right: -6px; display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 5px; border: 2px solid var(--dsw-alias-bg-layer-1); border-radius: 999px; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); font-size: 10px; line-height: 1; font-weight: 700; font-style: normal; pointer-events: none; }
.alert-badge { position: absolute; top: -6px; right: -6px; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border: 2px solid #ffffff; border-radius: 999px; background: #E95546; color: #ffffff; font-size: 11px; line-height: 1; font-weight: 800; font-style: normal; pointer-events: none; }
.tip { position: absolute; top: calc(100% + 11px); left: 50%; transform: translateX(-50%); z-index: 20; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; width: max-content; max-width: 230px; padding: 9px 11px 10px; border-radius: 10px; background: #202b39; color: #f5f8fc; box-shadow: 0 12px 26px rgba(18,31,50,.24), 0 0 0 1px rgba(255,255,255,.06); text-align: left; white-space: nowrap; pointer-events: none; }
.tip::before { content: ''; position: absolute; top: -4px; left: 50%; width: 8px; height: 8px; border-radius: 2px; background: #202b39; transform: translateX(-50%) rotate(45deg); }
.tip .tt-title { font-size: 11px; line-height: 1.25; font-weight: 600; letter-spacing: .005em; }
.tip .tt-meta { color: #c2cedf; font-size: 9.5px; line-height: 1.3; font-weight: 450; }
.tip .tt-status { display: inline-flex; align-items: center; gap: 5px; color: #b7c5d7; font-size: 9.5px; line-height: 1.25; font-weight: 500; }
.tip .tt-status i { width: 5px; height: 5px; flex: none; border-radius: 50%; background: #ff8476; box-shadow: 0 0 0 2px rgba(255,132,118,.16); }
.tip.left { left: auto; right: -1px; transform: none; }
.tip.left::before { left: auto; right: 12px; transform: rotate(45deg); }

/* Option A: icon capsule */
.a-cap { display: inline-flex; align-items: stretch; height: 32px; flex: none; border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 13%, var(--dsw-alias-border-l2)); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.a-cap .cap-brand { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 35px; flex: none; border-radius: 9px 0 0 9px; }
.a-cap .cap-brand img { width: 20px; height: 20px; display: block; }
.a-cap .cap-caret { display: inline-flex; align-items: center; justify-content: center; width: 26px; flex: none; border-left: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 11%, transparent); border-radius: 0 9px 9px 0; color: var(--dsw-alias-label-tertiary); }
.a-cap .cap-brand.hover, .a-cap .cap-caret.hover { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 82%, var(--dsw-alias-label-primary)); }
.a-cap .cap-brand.focus { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; z-index: 2; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); border-radius: 9px; }
.a-cap.is-open { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 44%, var(--dsw-alias-border-l2)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); }
.a-cap.is-open .cap-caret { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 82%, var(--dsw-alias-label-primary)); }
.a-cap.is-unbound { border-style: dashed; border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 42%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 3%, var(--dsw-alias-bg-layer-1)); }
.a-cap.is-unbound .cap-brand img { filter: grayscale(1); opacity: .42; }
.a-cap.is-unbound .cap-caret.unbound-cta { width: auto; gap: 5px; padding: 0 10px 0 9px; border-left: 0; color: var(--dsw-alias-state-business-primary); font-size: 12px; font-weight: 600; white-space: nowrap; }

/* Option B/C: single brand button */
.brandbtn { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex: none; border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, var(--dsw-alias-border-l2)); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.brandbtn img { width: 20px; height: 20px; display: block; }
.brandbtn.hover { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, var(--dsw-alias-border-l2)); }
.brandbtn.focus { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, var(--dsw-alias-border-l2)); }
.brandbtn.is-unbound { border-style: dashed; border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 52%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 4%, var(--dsw-alias-bg-layer-1)); }
.brandbtn.is-unbound img { filter: grayscale(1); opacity: .42; }
.brandbtn .alert-badge { top: -5px; right: -5px; }
.unbound-wrap { display: inline-flex; align-items: center; gap: 7px; }
.unbound-pill { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 7px 0 9px; border-radius: 8px; background: #fff1ee; color: #b54b40; font-size: 11px; line-height: 1; font-weight: 650; white-space: nowrap; }
.unbound-pill b { color: #c1574b; font-size: 11px; font-weight: 750; }

/* compact menu preview for A and C */
.menu-demo { position: absolute; z-index: 5; top: 74px; left: 12px; right: 12px; padding: 5px; border: 1px solid rgba(24,38,62,.11); border-radius: 13px; background: #ffffff; box-shadow: 0 14px 30px rgba(31,53,96,.17), 0 3px 8px rgba(31,53,96,.07); font-size: 10px; text-align: left; }
.menu-top { display: flex; justify-content: space-between; align-items: center; padding: 6px 8px 5px; }
.menu-top b { font-size: 9px; letter-spacing: .045em; color: #62748a; font-weight: 700; }
.menu-top span { font-size: 9px; color: #93a0af; }
.menu-row { display: flex; align-items: center; gap: 6px; padding: 6px 7px; border-radius: 8px; }
.menu-row.sel { background: #f2f7ff; }
.menu-row .dot { width: 6px; height: 6px; border-radius: 50%; background: #c7d2df; margin: 0 3px; flex: none; }
.menu-row.sel .dot { background: #4176e6; }
.menu-row .nm { flex: 1; min-width: 0; font-weight: 600; color: #26384e; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.menu-row .meta { color: #8b99a9; font-size: 8.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 98px; }
.menu-row .check { color: #4176e6; flex: none; }
.menu-sep { height: 1px; background: #eef1f5; margin: 3px 7px; }
.menu-unlink { display: flex; align-items: center; gap: 6px; padding: 6px 7px 4px; color: #9a4a43; font-size: 9px; font-weight: 600; }

/* Option B: panel preview */
.mini-panel { position: absolute; top: 67px; left: 15px; right: 15px; padding: 12px 12px 11px; border: 1px solid rgba(24,38,62,.1); border-radius: 14px; background: #ffffff; box-shadow: 0 14px 30px rgba(31,53,96,.15), 0 3px 8px rgba(31,53,96,.06); text-align: left; }
.mp-head { display: flex; align-items: center; gap: 6px; font-size: 10px; color: #64768b; font-weight: 600; }
.mp-head img { width: 15px; height: 15px; display: block; margin-left: -2px; }
.mp-head .mp-refresh { margin-left: auto; color: #90a0b2; display: inline-flex; }
.mp-project-label { margin-top: 9px; font-size: 8.5px; font-weight: 700; letter-spacing: .07em; color: #8b9aab; }
.mp-project { margin-top: 4px; display: flex; align-items: center; justify-content: space-between; gap: 6px; height: 31px; padding: 0 7px 0 9px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 38%, var(--dsw-alias-border-l2)); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, var(--dsw-alias-bg-layer-1)); color: #1d4f8d; font-size: 11px; font-weight: 600; white-space: nowrap; }
.mp-project .mp-chev { color: #3c6fae; display: inline-flex; flex: none; }
.mp-sub { display: flex; align-items: center; gap: 4px; margin-top: 6px; font-size: 9px; color: #728499; white-space: nowrap; }
.mp-sub .mp-dot { width: 4px; height: 4px; border-radius: 50%; background: #9fb0c3; }
.mp-hint { margin-top: 8px; padding-top: 7px; border-top: 1px solid #edf1f6; font-size: 9px; line-height: 1.45; color: #7e90a5; }

/* Option C: unified sheet */
.sheet { position: absolute; z-index: 6; top: 73px; left: 11px; right: 11px; padding: 5px; border: 1px solid rgba(24,38,62,.11); border-radius: 14px; background: #ffffff; box-shadow: 0 16px 32px rgba(31,53,96,.18), 0 3px 8px rgba(31,53,96,.07); font-size: 10px; text-align: left; }
.sheet-action { display: flex; align-items: center; gap: 8px; padding: 8px 8px 8px 7px; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); color: #1e518e; }
.sheet-action .sa-icon { display: inline-flex; align-items: center; justify-content: center; width: 25px; height: 25px; flex: none; border-radius: 7px; background: #ffffff; color: #2464b5; box-shadow: 0 1px 2px rgba(25,55,100,.08); }
.sheet-action .sa-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.sheet-action .sa-title { font-size: 10.5px; font-weight: 650; line-height: 1.25; color: #1d467a; }
.sheet-action .sa-meta { font-size: 8.5px; color: #748ca6; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sheet-action .sa-key { display: inline-flex; align-items: center; justify-content: center; width: 19px; height: 19px; flex: none; border: 1px solid #c8d9ed; border-radius: 5px; background: #ffffff; color: #6385aa; }
.sheet .menu-top { padding-top: 7px; }
.sheet .menu-row { padding-top: 5px; padding-bottom: 5px; }
.sheet .menu-unlink { padding-bottom: 3px; }

/* bottom take */
.takeaway { display: flex; align-items: center; gap: 12px; margin-top: 16px; padding: 12px 18px; border-radius: 14px; background: rgba(255,255,255,.70); border: 1px solid rgba(31,53,96,.08); box-shadow: 0 6px 18px rgba(31,53,96,.045); font-size: 10.5px; line-height: 1.55; color: #63778e; }
.takeaway .tk-label { display: inline-flex; align-items: center; height: 21px; padding: 0 8px; border-radius: 6px; background: #e9f2ff; color: #2c64a4; font-size: 9.5px; font-weight: 700; letter-spacing: .04em; white-space: nowrap; flex: none; }
.takeaway b { color: #334c66; font-weight: 650; }
.takeaway em { font-style: normal; color: #b25b50; font-weight: 650; }
.takeaway .sep { color: #a8b8c9; }
`;

function topbar(content) {
  return `<div class="topbar-demo">
    <span class="tb-icon">${ICON.menu}</span>
    ${content}
    <span class="tb-dots">${ICON.dots}</span>
    <span class="tb-dsh">${ICON.dsh}</span>
  </div>`;
}

function page({ title, eyebrow, lead, verdict, body }) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="settings-theme.css"><style>${CSS}</style></head>
<body><div class="viewport">
  <div class="tophead">
    <div>
      <div class="eyebrow"><img src="${MARK}" alt="">${eyebrow}</div>
      <h1>${title}</h1>
      <p class="lead">${lead}</p>
    </div>
    <div class="verdict"><i></i>${verdict}</div>
  </div>
  ${body}
</div></body></html>`;
}

function sectionHead() {
  return `<div class="section-head"><h2>交互状态</h2><span>STATES</span><div class="rule"></div></div>`;
}

/* ==================== Option A ==================== */

function capA({ unbound = false, badge = false, hoverBrand = false, focusBrand = false, open = false, tip = '' } = {}) {
  if (unbound) {
    return `<span class="a-cap is-unbound">
      <span class="cap-brand"><img src="${MARK}" alt=""></span>
      <span class="cap-caret unbound-cta">选择项目${ICON.chevron}</span>
    </span>`;
  }
  const brandCls = `cap-brand${hoverBrand ? ' hover' : ''}${focusBrand ? ' focus' : ''}`;
  return `<span class="a-cap${open ? ' is-open' : ''}">
    <span class="${brandCls}"><img src="${MARK}" alt="">${badge ? '<i class="count-badge">1</i>' : ''}${tip}</span>
    <span class="cap-caret${open ? ' is-open' : ''}">${ICON.chevron}</span>
  </span>`;
}

function tipA() {
  return `<span class="tip left"><span class="tt-title">打开 Jenkins 构建面板</span><span class="tt-meta">当前项目 · Aurora 发布平台-Web</span><span class="tt-status"><i></i>1 个构建正在进行</span></span>`;
}

const menuSmall = `<div class="menu-demo">
  <div class="menu-top"><b>JENKINS 项目</b><span>此对话</span></div>
  <div class="menu-row sel"><span class="dot"></span><span class="nm">Aurora 发布平台-Web</span><span class="meta">主站 · job/main</span><span class="check">${ICON.check}</span></div>
  <div class="menu-row"><span class="dot"></span><span class="nm">Aurora 预览站</span><span class="meta">预发 · job/preview</span></div>
  <div class="menu-sep"></div>
  <div class="menu-unlink">${ICON.unlink}解除当前项目绑定</div>
</div>`;

const optionA = page({
  title: '双图标微胶囊：一键开面板，一键选项目',
  eyebrow: 'OPTION A · ICON CAPSULE · SAFE CHOICE',
  lead: '把现有长胶囊压成<b>两个图标</b>，保留与其他顶栏控件一致的小圆角外框。绑定态完全无文字、约 61 px；只有未绑定时才展开成带「选择项目」的引导态，不再把未绑定伪装成已绑定。',
  verdict: '保守首选 · 保留顶栏菜单时最平衡',
  body: `
  <section class="card stage">
    ${topbar(capA({ badge: true }))}
    <div class="stage-call" style="left:86px; bottom:15px;"><span class="line"></span><span class="num">1</span>点 LAP：打开 Jenkins 面板</div>
    <div class="stage-call" style="left:312px; bottom:15px;"><span class="line"></span><span class="num">2</span>点箭头：切换项目</div>
    <div class="width-pill"><s>约 268 px</s><span class="arrow">→</span><b>约 61 px</b><span>· 绑定态含角标</span></div>
  </section>
  ${sectionHead()}
  <section class="states">
    <article class="card state">
      <div class="state-head"><span class="idx">01</span><h3>绑定 · 空闲</h3><span class="sub">BOUND</span></div>
      <div class="state-stage"><div class="toolbar">${capA({})}</div></div>
      <div class="state-copy"><strong>纯图标，无文字。</strong>外框、高度与 DSH 的图标按钮同一套语言；项目名收进 tooltip。LAP 是品牌与面板入口，小箭头是项目菜单。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">02</span><h3>运行中 · 悬停 LAP</h3><span class="sub">HOVER · FOCUS</span></div>
      <div class="state-stage"><div class="toolbar">${capA({ badge: true, focusBrand: true, tip: tipA() })}</div></div>
      <div class="state-copy"><strong>计数角标挂在 LAP 右上角</strong>，空闲时自动隐藏、宽度不变。悬停或聚焦显示动作、当前项目名与运行状态。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">03</span><h3>未绑定 · 一眼可见</h3><span class="sub">UNBOUND</span></div>
      <div class="state-stage"><div class="toolbar">${capA({ unbound: true })}</div></div>
      <div class="state-copy"><strong>仅未绑定时展开为「选择项目」</strong>：虚线外框、去色 Logo、蓝色文字三重提示。选定后收拢回双图标，不会让用户误以为已绑定。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">04</span><h3>点击箭头 · 项目菜单</h3><span class="sub">PICKER OPEN</span></div>
      <div class="state-stage"><div class="toolbar">${capA({ badge: true, open: true })}</div>${menuSmall}</div>
      <div class="state-copy"><strong>只有箭头段亮起</strong>，LAP 保持一键直达面板。菜单、切换、解除关联都留在最方便的位置。</div>
    </article>
  </section>
  <div class="takeaway"><span class="tk-label">取舍</span><span><b>保守首选理由：</b>长度从约 268 px 收到约 61 px，绑定态彻底图标化；<b>未绑定时主动展开文字 CTA</b>，状态一眼可见；面板与菜单都保留一键操作。<em>代价：</em>项目名不再常驻可见，需悬停/聚焦查看。</span></div>
  `,
});

/* ==================== Option B ==================== */

function brandB({ badge = false, hover = false, focus = false, unbound = false, alert = false, tip = '' } = {}) {
  return `<span class="brandbtn${hover ? ' hover' : ''}${focus ? ' focus' : ''}${unbound ? ' is-unbound' : ''}"><img src="${MARK}" alt="">${badge ? '<i class="count-badge">1</i>' : ''}${alert ? '<i class="alert-badge">!</i>' : ''}${tip}</span>`;
}

function tipB(title = '打开 Jenkins 构建面板') {
  return `<span class="tip"><span class="tt-title">${title}</span><span class="tt-meta">当前项目 · Aurora 发布平台-Web</span><span class="tt-status"><i></i>1 个构建正在进行</span></span>`;
}

const miniPanel = `<div class="mini-panel">
  <div class="mp-head"><img src="${MARK}" alt=""><span>Jenkins 构建</span><span class="mp-refresh">${ICON.refresh}</span></div>
  <div class="mp-project-label">当前对话项目</div>
  <div class="mp-project"><span>Aurora 发布平台-Web</span><span class="mp-chev">${ICON.chevronSmall}</span></div>
  <div class="mp-sub"><span>${ICON.branch}</span><span>Aurora 发布平台-Web · job/main</span></div>
  <div class="mp-hint">在面板内切换项目，也可解除当前对话绑定。</div>
</div>`;

const optionB = page({
  title: '单一 LAP 按钮：最统一，项目切换移进面板',
  eyebrow: 'OPTION B · SINGLE BRAND · IN-PANEL SWITCH · TOP PICK',
  lead: '顶栏只保留<b>一个与其它控件等大的 LAP 图标</b>（32×32 px），点击直达 Jenkins 面板。项目选择从顶栏移入面板头部；未绑定时不硬装成纯图标，而是展开成「去色 Logo + ! + 选择项目」的明确 CTA。',
  verdict: '整体首选 · 若接受项目切换移入面板',
  body: `
  <section class="card stage">
    ${topbar(brandB({ badge: true }))}
    <div class="stage-call" style="left:103px; bottom:15px;"><span class="line"></span><span class="num">1</span>唯一入口：LAP 直接打开 Jenkins 面板</div>
    <div class="width-pill"><s>约 268 px</s><span class="arrow">→</span><b>32 px</b><span>· 与旁边图标等大</span></div>
  </section>
  ${sectionHead()}
  <section class="states">
    <article class="card state">
      <div class="state-head"><span class="idx">01</span><h3>绑定 · 运行中</h3><span class="sub">BOUND</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true })}</div></div>
      <div class="state-copy"><strong>一个图标，零文字，零多余外框。</strong>放在搜索、更多、DSH 侧栏按钮之间完全同构；运行计数在右上角。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">02</span><h3>悬停 / 聚焦 · 显示上下文</h3><span class="sub">HOVER · FOCUS</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true, focus: true, tip: tipB() })}</div></div>
      <div class="state-copy"><strong>项目名藏在 tooltip 里：</strong>动作 + 当前项目 + 运行状态一次给全。去掉常驻项目名后，悬停/聚焦提示必须可靠且清晰。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">03</span><h3>未绑定 · 展开明确 CTA</h3><span class="sub">UNBOUND</span></div>
      <div class="state-stage"><div class="toolbar"><span class="unbound-wrap">${brandB({ unbound: true, alert: true })}<span class="unbound-pill"><b>选择项目</b>${ICON.chevronSmall}</span></span></div></div>
      <div class="state-copy"><strong>一眼看出“需要先选项目”：</strong>虚线框、去色 Logo、珊瑚色 ! 角标，外加只在未绑定时出现的「选择项目」文字按钮；绑定后立刻收拢回纯图标。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">04</span><h3>切换项目 · 在面板内</h3><span class="sub">IN PANEL</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true, open: true })}</div>${miniPanel}</div>
      <div class="state-copy"><strong>顶栏不放下拉后，切换由面板头部承担。</strong>当前项目名变成可点选择器，切换与解除仍只影响当前对话；需要新增一处面板内选择器。</div>
    </article>
  </section>
  <div class="takeaway"><span class="tk-label">取舍</span><span><b>整体首选理由：</b>绑定态是唯一真正与其它 icon 完全等大、等形制的入口；长度收至 32 px；未绑定用三重提示 + 文字 CTA。<b>代价：</b>项目切换需移入面板操作；项目名要悬停才看得到。</span></div>
  `,
});

/* ==================== Option C ==================== */

const optionC = page({
  title: '单一 LAP 按钮 + 统一弹层：一个图标，两个动作',
  eyebrow: 'OPTION C · SINGLE BRAND · UNIFIED POPOVER',
  lead: '顶栏也只有一个 <b>32×32 px 的 LAP 图标</b>；但点击不会直接打开面板，而是展开一个紧凑弹层：首行「打开 Jenkins 构建面板」，下面仍是项目列表与解绑。未绑定用<b>失活 Logo + 虚线框 + ! 角标</b>区分。',
  verdict: '最克制 · 接受面板多一次点击时可选',
  body: `
  <section class="card stage">
    ${topbar(brandB({ badge: true }))}
    <div class="stage-call" style="left:103px; bottom:15px;"><span class="line"></span><span class="num">1</span>唯一入口：LAP 打开 Jenkins 快捷弹层</div>
    <div class="width-pill"><s>约 268 px</s><span class="arrow">→</span><b>32 px</b><span>· 与旁边图标等大</span></div>
  </section>
  ${sectionHead()}
  <section class="states">
    <article class="card state">
      <div class="state-head"><span class="idx">01</span><h3>绑定 · 运行中</h3><span class="sub">BOUND</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true })}</div></div>
      <div class="state-copy"><strong>绑定态与方案 B 一样只有一个 LAP。</strong>完全融入顶部 icon 行列；运行计数在右上角，空闲时消失。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">02</span><h3>悬停 / 聚焦 · 入口提示</h3><span class="sub">HOVER · FOCUS</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true, focus: true, tip: tipB('打开 Jenkins 快捷入口') })}</div></div>
      <div class="state-copy"><strong>提示文案必须准确：</strong>点击是打开快捷弹层，不是直接进面板；因此 tooltip 不能写“打开面板”，同时展示当前项目与运行状态。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">03</span><h3>未绑定 · 纯图标警示态</h3><span class="sub">UNBOUND</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ unbound: true, alert: true })}</div></div>
      <div class="state-copy"><strong>去色 Logo + 虚线红框 + ! 角标</strong>能让人看出“这个入口有问题”。但<em>纯图标读不出“未绑定项目”</em>，只能靠 tooltip 或点开弹层才明确，一眼识别弱于方案 A/B。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">04</span><h3>点击 LAP · 统一弹层</h3><span class="sub">POPOVER</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true, open: true })}</div>
        <div class="sheet">
          <div class="sheet-action"><span class="sa-icon">${ICON.pulse}</span><span class="sa-copy"><span class="sa-title">打开 Jenkins 构建面板</span><span class="sa-meta">Aurora 发布平台-Web · 1 个构建正在进行</span></span><span class="sa-key">${ICON.enter}</span></div>
          <div class="menu-top"><b>切换项目</b><span>此对话</span></div>
          <div class="menu-row sel"><span class="dot"></span><span class="nm">Aurora 发布平台-Web</span><span class="meta">主站 · job/main</span><span class="check">${ICON.check}</span></div>
          <div class="menu-row"><span class="dot"></span><span class="nm">Aurora 预览站</span><span class="meta">预发 · job/preview</span></div>
          <div class="menu-sep"></div>
          <div class="menu-unlink">${ICON.unlink}解除当前项目绑定</div>
        </div>
      </div>
      <div class="state-copy"><strong>一个图标承载两种动作</strong>，项目切换仍在顶栏下拉的延伸处。代价是面板从一键变两步（点 LAP → 点首行），高频看面板的路径变长。</div>
    </article>
  </section>
  <div class="takeaway"><span class="tk-label">取舍</span><span><b>视觉最克制：</b>一个图标 + 一个统一弹层，顶栏与 DSH 原生按钮完全同构，且不用改面板。<b>代价：</b>面板多一次点击；“打开面板”变成弹层里的动作；未绑定纯图标警示不如文字 CTA 直观。</span></div>
  `,
});

/* ==================== Option B + C hybrid ==================== */

const optionBC = page({
  title: '单一 LAP + 统一弹层：未绑定明示的综合方案',
  eyebrow: 'B + C HYBRID · SINGLE BRAND · UNIFIED POPOVER · EXPLICIT UNBOUND',
  lead: '融合 B 的状态表达与 C 的交互：绑定态只有一个 <b>32×32 px 的 LAP</b>；悬停仅显示提示；点击打开统一弹层——首行直达构建面板，下面直接切换项目或解绑；未绑定沿用 B 的<b>去色 Logo + ! +「选择项目」</b>明确 CTA。',
  verdict: 'B + C 综合 · 统一图标 / 统一入口 / 明确异常',
  body: `
  <section class="card stage">
    ${topbar(brandB({ badge: true }))}
    <div class="stage-call" style="left:103px; bottom:15px;"><span class="line"></span><span class="num">1</span>点 LAP：打开统一弹层（首行直达面板，下方切项目）</div>
    <div class="width-pill"><s>约 268 px</s><span class="arrow">→</span><b>32 px</b><span>· 与旁边图标等大</span></div>
  </section>
  ${sectionHead()}
  <section class="states">
    <article class="card state">
      <div class="state-head"><span class="idx">01</span><h3>绑定 · 运行中</h3><span class="sub">BOUND</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true })}</div></div>
      <div class="state-copy"><strong>沿用 B：绑定态只有一个 LAP。</strong>无文字、无长外框，放在顶栏其它 icon 之间完全同构；活跃构建数显示在右上角，空闲时隐藏。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">02</span><h3>悬停 / 聚焦 · 只做信息提示</h3><span class="sub">HOVER · FOCUS</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true, focus: true, tip: tipB('打开 Jenkins 快捷入口') })}</div></div>
      <div class="state-copy"><strong>沿用 B：悬停仅显示 tooltip，不是菜单。</strong>内容为动作 + 当前项目 + 运行状态。因点击 LAP 打开的是统一弹层，提示写「打开 Jenkins 快捷入口」，不写「打开面板」。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">03</span><h3>未绑定 · 展开明确 CTA</h3><span class="sub">UNBOUND</span></div>
      <div class="state-stage"><div class="toolbar"><span class="unbound-wrap">${brandB({ unbound: true, alert: true })}<span class="unbound-pill"><b>选择项目</b>${ICON.chevronSmall}</span></span></div></div>
      <div class="state-copy"><strong>沿用 B：未绑定一眼可见。</strong>虚线框、去色 Logo、珊瑚色 ! 角标，外加只在未绑定时出现的「选择项目」文字按钮。点击 LAP 或该按钮都会打开同一个弹层，选择项目后立即收拢回纯 LAP。</div>
    </article>
    <article class="card state">
      <div class="state-head"><span class="idx">04</span><h3>点击 LAP · 统一弹层</h3><span class="sub">UNIFIED POPOVER</span></div>
      <div class="state-stage"><div class="toolbar">${brandB({ badge: true, open: true })}</div>
        <div class="sheet">
          <div class="sheet-action"><span class="sa-icon">${ICON.pulse}</span><span class="sa-copy"><span class="sa-title">打开 Jenkins 构建面板</span><span class="sa-meta">Aurora 发布平台-Web · 1 个构建正在进行</span></span><span class="sa-key">${ICON.enter}</span></div>
          <div class="menu-top"><b>切换项目</b><span>此对话</span></div>
          <div class="menu-row sel"><span class="dot"></span><span class="nm">Aurora 发布平台-Web</span><span class="meta">主站 · job/main</span><span class="check">${ICON.check}</span></div>
          <div class="menu-row"><span class="dot"></span><span class="nm">Aurora 预览站</span><span class="meta">预发 · job/preview</span></div>
          <div class="menu-sep"></div>
          <div class="menu-unlink">${ICON.unlink}解除当前项目绑定</div>
        </div>
      </div>
      <div class="state-copy"><strong>沿用 C：点击 LAP 打开统一弹层。</strong>首行直达构建面板，下方切换项目与解除绑定都在同一处；不用把项目选择器搬进右侧面板。</div>
    </article>
  </section>
  <div class="takeaway"><span class="tk-label">综合取舍</span><span><b>得到：</b>32 px 纯 LAP 与其它 icon 完全同构；项目切换、解除绑定留在顶栏同一弹层；未绑定沿用 B 的明确文字 CTA。<em>代价：</em>面板从一键变两步；tooltip 必须准确写「打开 Jenkins 快捷入口」。</span></div>
  `,
});

const files = [
  ['13-jenkins-header-entry-option-a-icon-capsule.html', optionA],
  ['14-jenkins-header-entry-option-b-single-brand.html', optionB],
  ['15-jenkins-header-entry-option-c-brand-sheet.html', optionC],
  ['16-jenkins-header-entry-option-bc-hybrid.html', optionBC],
];
for (const [file, html] of files) {
  writeFileSync(join(DIR, file), html);
  console.log('wrote ' + file);
}
