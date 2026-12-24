import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const packageName = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).name;

function objectLiteralAfter(marker) {
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `missing marker: ${marker}`);
  const braceStart = source.indexOf('{', start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let index = braceStart; index < source.length; index += 1) {
    const character = source[index];
    if (quote !== null) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === quote) quote = null;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
    } else if (character === '{') {
      depth += 1;
    } else if (character === '}') {
      depth -= 1;
      if (depth === 0) return new Function(`return (${source.slice(braceStart, index + 1)});`)();
    }
  }
  throw new Error(`unterminated object literal after ${marker}`);
}

test('client dictionaries are complete and every error code resolves to a localized message', () => {
  const zh = objectLiteralAfter('const zh = ');
  const en = objectLiteralAfter('const en = ');
  const errorKeys = objectLiteralAfter('const ERROR_COPY_KEYS = ');
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort());
  for (const key of Object.keys(zh)) {
    assert.ok(zh[key].trim().length > 0, `zh.${key} is empty`);
    assert.ok(en[key].trim().length > 0, `en.${key} is empty`);
  }
  assert.equal(zh.ready, '已配置');
  assert.equal(en.ready, 'Configured');
  for (const key of Object.keys(errorKeys)) {
    assert.equal(typeof errorKeys[key], 'string');
    assert.ok(Object.hasOwn(zh, errorKeys[key]), `zh is missing ${errorKeys[key]} for ${key}`);
    assert.ok(Object.hasOwn(en, errorKeys[key]), `en is missing ${errorKeys[key]} for ${key}`);
  }
  for (const match of source.matchAll(/\bt\('([^']+)'/g)) {
    assert.ok(Object.hasOwn(zh, match[1]), `direct t() key missing from zh: ${match[1]}`);
    assert.ok(Object.hasOwn(en, match[1]), `direct t() key missing from en: ${match[1]}`);
  }
});

test('bundle patch registers the package identity and ships empty schema v2 defaults', () => {
  const patch = readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8');
  assert.match(patch, /schemaVersion:\s*2/);
  assert.match(patch, /connections:\s*\[\]/);
  assert.match(patch, /targets:\s*\[\]/);
  const rowId = patch.match(/^\s+- id:\s*(\S+)\s*$/m)?.[1];
  const moduleName = patch.match(/^\s+name:\s+['"]?([^'"\n]+)['"]?\s*$/m)?.[1];
  assert.equal(moduleName, packageName, 'bundle patch module name must equal package.json name');
  if (!packageName.startsWith('@')) {
    assert.equal(rowId, packageName, 'unscoped public package must use its package name as bundle row id');
  }
});

test('UI follows the host locale through complete zh/en dictionaries and bilingual plugin metadata', () => {
  assert.match(source, /ctx\.effect\(\(\) => ctx\.locale\.register\(NS, \{ zh, en \}\), 'dsh-jenkins: dictionaries'\)/);
  assert.match(source, /const t = ctx\.locale\.bind\(NS\)/);
  const zhMeta = JSON.parse(readFileSync(new URL('../locale/zh.json', import.meta.url), 'utf8'));
  const enMeta = JSON.parse(readFileSync(new URL('../locale/en.json', import.meta.url), 'utf8'));
  assert.equal(zhMeta.meta.title, 'Jenkins 自动化');
  assert.equal(enMeta.meta.title, 'Jenkins automation');
  assert.ok(zhMeta.meta.description.trim().length > 30);
  assert.ok(enMeta.meta.description.trim().length > 30);
  assert.notEqual(zhMeta.meta.description, enMeta.meta.description);
});

test('settings CSS uses only DSH theme variables and keeps required/status semantics', () => {
  const styleMatch = /const STYLE = `([\s\S]*?)`\.trim\(\);/.exec(source);
  assert.ok(styleMatch, 'STYLE template missing');
  const style = styleMatch[1];
  const variables = [...style.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((match) => match[1]);
  assert.ok(variables.length > 10);
  assert.ok(variables.every((name) => name.startsWith('--dsw-')), 'client CSS may only use host --dsw-* tokens');
  assert.doesNotMatch(style, /#[0-9a-fA-F]{3,8}\b/, 'client CSS contains a literal hex color');
  assert.doesNotMatch(style, /\brgba?\(/, 'client CSS contains a literal rgb color');
  assert.match(source, /confirmButtonRef\.current\.focus\(\)/);
  assert.match(source, /'aria-expanded': confirmClearId === id/);
  assert.match(source, /'aria-controls': 'dsh-jenkins-token-removal'/);
  assert.match(source, /dsh-jenkins-item is-collapsed/);
  assert.match(source, /dsh-jenkins-icon-button is-add/);
  assert.match(source, /dsh-jenkins-icon-button is-save is-solid/);
  assert.match(source, /dsh-jenkins-name-input/);
  assert.match(source, /dsh-jenkins-editor-head/);
  assert.match(source, /dsh-jenkins-select/);
  assert.match(source, /dsh-jenkins-textarea/);
  assert.match(source, /tokenConfigured && !pendingClear/);
  assert.match(source, /dirtyCount > 0/);
  assert.match(source, /function savedDocument\(view\)/);
  assert.match(source, /function connectionDraftPayload\(connection\)/);
  assert.match(source, /function targetDraftPayload\(target\)/);
  assert.match(source, /function connectionIsDirty\(connection, saved\)/);
  assert.match(source, /function targetIsDirty\(target, saved\)/);
});

test('Jenkins sidebar, header entry, and live chat cards are wired through public DSH seats', () => {
  assert.match(source, /sidebarRightTabs\.register\(/);
  assert.match(source, /name: 'sidebar\.right\.pane\.tab'/);
  assert.match(source, /name: 'conversation\.session\.header\.utilities'/);
  assert.match(source, /name: 'conversation\.chat\.node'/);
  assert.match(source, /key: JENKINS_CHAT_KIND/);
  assert.match(source, /ctx\.uiConversation\.events\.register\(JENKINS_CHAT_DEFINITION\)/);
  assert.match(source, /target: 'chat'/);
  assert.match(source, /\bvisibility: 'visible'/);
  assert.match(source, /\bgroupTree: 'turn'/);
  assert.match(source, /\bbuildViewNode\(context\)/);
  assert.match(source, /event\.type === 'tool\/ptc-dispatch-start'/);
  assert.match(source, /event\.type === 'tool\/ptc-dispatch'/);
  assert.match(source, /event\.type === 'tool\/result'/);
  assert.match(source, /\.dsh-jk-chat-card/);
  assert.match(source, /window\.__ModuleLoader__/);
  assert.ok(
    source.includes(`window.__ModuleLoader__.load({\n  id: '${packageName}',`),
    'client module id must equal the package name expected by DSH __ModuleLoader__',
  );
  assert.ok(source.includes(`const JENKINS_TAB_ID = '${packageName}/builds';`), 'sidebar tab id must use the package name');
  assert.doesNotMatch(source, /name: 'conversation\.chat\.turnTail'/);
  assert.doesNotMatch(source, /name: 'tool\.call\.toolview'/);
  assert.match(source, /ctx\.sidebarRight\.openTab\(JENKINS_TAB_KIND/);
  assert.match(source, /ctx\.sidebarRight\.tabsIn\(sessionId\)/);
  assert.match(source, /const activityStores = new Map\(\)/);
  assert.match(source, /function activityFor\(sessionId\)/);
  assert.match(source, /apiRequest\('\/session-target'/);
  assert.match(source, /className: 'dsh-jk-project-menu'/);
  assert.match(source, /dsh-jk-brand-button/);
  assert.doesNotMatch(source, /dsh-jk-unbound-cta/);
  assert.doesNotMatch(source, /unboundCta/);
  assert.match(source, /dsh-jk-quick-action/);
  assert.match(source, /dsh-jk-menu-item/);
  assert.match(source, /dsh-jk-unlink-button/);
  assert.match(source, /dsh-jk-unbind-confirm/);
  assert.match(source, /uiTargetUnbindTitle/);
  assert.match(source, /unbindTarget\(\)/);
  assert.match(source, /targetDetached/);
  assert.match(source, /targetInvalidated: false/);
  assert.match(source, /targetInvalidated: value\.targetInvalidated === true \|\| value\.reason === 'JENKINS_TARGET_INVALIDATED'/);
  assert.match(source, /snapshot\.targetInvalidated === true \? t\('uiTargetInvalidatedViewTitle'\) : t\('uiChooseTargetTitle'\)/);
  assert.match(source, /snapshot\.targetInvalidated === true \? t\('uiTargetInvalidatedViewBody'\) : t\('uiChooseTargetBody'\)/);
  assert.match(source, /className: 'dsh-jk-target-option'/);
  assert.match(source, /function savedDocument\(view\)/);
  assert.match(source, /confirmDeleteProject/);
  assert.match(source, /bindTarget\(targetId\)/);
  assert.match(source, /prefers-reduced-motion: reduce/);
  for (const key of ['uiBack', 'uiBuildInfo', 'uiLiveUpdating', 'uiToolDuration', 'uiToolTagNotWritten']) {
    const zh = objectLiteralAfter('const zh = ');
    const en = objectLiteralAfter('const en = ');
    assert.equal(typeof zh[key], 'string');
    assert.equal(typeof en[key], 'string');
  }
});

test('final coral LAP mark is embedded everywhere, including the right-panel title and Settings', () => {
  // The browser module cannot read icon.svg at runtime, so the approved artwork
  // is embedded as flat paths. Keep both the coral pair and compact cut covered.
  assert.match(source, /const LAP_MARK = \{/);
  assert.ok(source.includes("fill: '#6680A4'"));
  assert.ok(source.includes("fill: '#E95546'"));
  assert.match(source, /'data-mark': compact \? 'lap-compact' : 'lap'/);
  assert.doesNotMatch(source, /#102f54|#7cc7e8|#fde68a|#0b2242|#082039/i, 'old embedded logo colors remain');
  assert.match(source, /function JenkinsTabTitle\(props\)/);
  assert.match(source, /name: 'sidebar\.right\.pane\.tab\.title'/);
  assert.match(source, /key: JENKINS_TAB_ID/);
  assert.match(source, /name: 'settings\.section\.icon'/);
  assert.match(source, /id: 'jenkins'/);
  assert.match(source, /function JenkinsSettingsIcon\(props\)/);
  assert.match(source, /h\(JenkinsMark, \{ size: 42, className: 'dsh-jenkins-heading-mark' \}\)/);
  assert.match(source, /h\(JenkinsMark, \{ size: 24, className: 'dsh-jk-head-mark' \}\)/);
  assert.match(source, /className: 'dsh-jk-head-title'/);
});

test('settings expansion keys isolate connections from projects even when legacy ids match', () => {
  // Migrated installs can have connection and target both using id "legacy".
  // Every item toggle, save/delete cleanup and open-state lookup must be kind-qualified.
  assert.match(source, /function expansionKey\(kind, id\) \{\s+return `\$\{kind\}:\$\{id\}`;/);
  assert.match(source, /const open = expanded\.has\(expansionKey\('connection', id\)\)/);
  assert.match(source, /const open = expanded\.has\(expansionKey\('target', id\)\)/);
  assert.match(source, /toggleItem\('connection', id\)/);
  assert.match(source, /toggleItem\('target', id\)/);
  assert.match(source, /next\.delete\(expansionKey\(kind, id\)\)/);
  assert.doesNotMatch(source, /expanded\.has\(id\)/, 'settings expansion must not key by bare id');
  assert.doesNotMatch(source, /toggleItem\(id\)/, 'settings toggle must receive the entity kind');
  assert.doesNotMatch(source, /setExpanded\(\(previous\) => new Set\(previous\)\.add\(id\)\)/);
  assert.doesNotMatch(source, /setExpanded\(\(previous\) => \{ const next = new Set\(previous\); next\.delete\(id\); return next; \}\)/);
});

test('header entry is one LAP brand button: neutral unbound icon, amber invalidated notice, and one unified quick menu', () => {
  const headerStart = source.indexOf('function JenkinsHeaderEntry');
  assert.ok(headerStart > 0, 'JenkinsHeaderEntry must exist');
  const headerEnd = source.indexOf('    function BuildRow', headerStart);
  assert.ok(headerEnd > headerStart, 'JenkinsHeaderEntry boundary must resolve');
  const header = source.slice(headerStart, headerEnd);
  const triggerStart = header.indexOf('const trigger = h(');
  const menuStart = header.indexOf('let menu = null;');
  assert.ok(triggerStart > 0 && menuStart > triggerStart, 'trigger and menu boundaries must resolve');
  const triggerButton = header.slice(triggerStart, menuStart);
  const menuBlock = header.slice(menuStart);

  // One 32x32 brand button replaces the long capsule, its text button and the generic panel glyph.
  assert.match(source, /\.dsh-jk-header-entry \{ position: relative; display: inline-flex; align-items: center; flex: none;/);
  assert.match(source, /\.dsh-jk-brand-button \{ position: relative; display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px;/);
  assert.match(header, /className: `dsh-jk-brand-button\$\{target === null \? ' is-unbound' : ''\}\$\{menuOpen \? ' is-open' : ''\}`/);
  assert.doesNotMatch(source, /dsh-jk-entry-open|dsh-jk-build-button|dsh-jk-split|uiTargetBuildsShort/, 'old long-entry UI must stay removed');
  assert.doesNotMatch(triggerButton, /\bpanelButton\b|\bopenPanel\b/, 'clicking the LAP must open the unified quick menu, not the panel directly');
  assert.doesNotMatch(triggerButton, /\btriggerLabel\b/, 'the bound topbar must not render the project name as visible text');
  assert.match(triggerButton, /h\(JenkinsMark, \{ size: 20 \}\)/);
  assert.match(triggerButton, /'aria-label': triggerAria, 'aria-haspopup': 'menu', 'aria-expanded': menuOpen/);
  assert.match(triggerButton, /'aria-describedby': brandTooltipId/);
  assert.doesNotMatch(triggerButton, /\btitle:/, 'tooltip is custom, not a native title attribute');

  // Bound: count badge; unbound: neutral gray logo with no badge; only an invalidated link gets a small amber dot.
  assert.match(header, /const activeLabel = active > 99 \? '99\+' : String\(active\);/);
  assert.match(header, /const badge = active > 0 \? h\('i', \{ className: 'dsh-jk-count', 'aria-hidden': true \}, activeLabel\) : null;/);
  assert.match(header, /const targetInvalidated = target === null && snapshot\.targetInvalidated === true;/);
  assert.match(triggerButton, /target === null\s+\? \(targetInvalidated \? h\('i', \{ className: 'dsh-jk-notice-dot', 'aria-hidden': true \}\) : null\)\s+: badge,/);
  assert.doesNotMatch(triggerButton, /dsh-jk-alert|'!'/, 'the default unbound state must not render a red alert badge');
  assert.match(header, /const triggerAria = target === null\s+\? t\(targetInvalidated \? 'uiTargetInvalidatedAria' : 'uiTargetUnbound'\)\s+: t\('uiTargetQuickEntryAria'\);/);
  assert.match(triggerButton, /h\(JenkinsMark, \{ size: 20 \}\)/);
  assert.doesNotMatch(triggerButton, /chevronDown/, 'unbound state must not render a chevron beside the icon');
  assert.doesNotMatch(header, /unboundCta|dsh-jk-unbound-cta/, 'unbound state must not add a second text button or CTA');
  assert.match(header, /trigger,\s+menu\);/);
  assert.match(source, /\.dsh-jk-brand-button\.is-unbound \.dsh-jk-mark \{ filter: grayscale\(1\); opacity: 0\.58; \}/);
  assert.doesNotMatch(source, /\.dsh-jk-brand-button\.is-unbound[^{]*\{[^}]*state-error-primary/, 'normal unbound state must not use red error styling');
  assert.doesNotMatch(source, /\.dsh-jk-alert\s*\{/, 'old unbound alert badge style must stay removed');
  assert.match(source, /\.dsh-jk-notice-dot \{[^}]*top: -1px; right: -1px;[^}]*background: var\(--dsw-alias-state-warn-primary\);/);
  assert.match(source, /\.dsh-jk-binding-notice \{[^}]*background: color-mix\(in srgb, var\(--dsw-alias-state-warn-primary\) 10%, var\(--dsw-alias-bg-layer-1\)\);/);
  assert.doesNotMatch(source, /\.dsh-jk-unbound-cta/);
  assert.doesNotMatch(source, /uiTargetUnboundCta/);

  // Hover/focus tooltip is informational only; it never obeys a native title.
  assert.match(triggerButton, /h\('span', \{ id: brandTooltipId, role: 'tooltip', className: 'dsh-jk-brand-tooltip' \}/);
  assert.match(triggerButton, /h\('span', \{ className: 'dsh-jk-brand-tooltip-title' \}, triggerAria\)/);
  assert.match(triggerButton, /h\('span', \{ className: 'dsh-jk-brand-tooltip-meta' \}, t\('uiTargetTooltipProject', \{ name: target\.name \}\)\)/);
  assert.match(triggerButton, /h\('span', \{ className: 'dsh-jk-brand-tooltip-meta' \},\s+t\(targetInvalidated \? 'uiTargetTooltipInvalidated' : 'uiTargetTooltipUnbound'\)\)/);
  assert.match(header, /const bindingNotice = targetInvalidated\s+\? h\('div', \{ className: 'dsh-jk-binding-notice', role: 'status' \}, t\('uiTargetInvalidatedNotice'\)\)\s+: null;/);
  assert.match(triggerButton, /h\('span', \{ className: 'dsh-jk-brand-tooltip-status' \}/);
  assert.match(triggerButton, /t\('uiTargetBuildActiveStatus', \{ count: activeLabel \}\)/);
  assert.match(source, /\.dsh-jk-brand-tooltip \{ position: absolute; top: calc\(100% \+ 11px\); left: 50%;[^}]*opacity: 0; visibility: hidden; transform: translateX\(-50%\) translateY\(-2px\);/);
  assert.match(source, /\.dsh-jk-header-entry:not\(\.is-menu-open\) \.dsh-jk-brand-button:hover:not\(:disabled\) > \.dsh-jk-brand-tooltip, \.dsh-jk-header-entry:not\(\.is-menu-open\) \.dsh-jk-brand-button:focus-visible > \.dsh-jk-brand-tooltip \{ opacity: 1; visibility: visible; transform: translateX\(-50%\) translateY\(0\); \}/);
  assert.match(source, /\.dsh-jk-brand-button:focus-visible, \.dsh-jk-quick-action:focus-visible,/);

  // Clicking the LAP opens one menu whose first action is the panel shortcut; projects and unbind follow.
  assert.match(menuBlock, /const quickAction = target === null \? null : h\('button', \{/);
  assert.match(menuBlock, /role: 'menuitem', className: 'dsh-jk-quick-action', disabled: pending !== null,\s+onClick: openPanel,/);
  assert.match(menuBlock, /h\('span', \{ className: 'dsh-jk-quick-action-title' \}, t\('uiTargetOpenAria'\)\)/);
  assert.match(menuBlock, /h\('span', \{ className: 'dsh-jk-quick-action-meta' \},/);
  assert.match(menuBlock, /active > 0 \? `\$\{target\.name\} · \$\{t\('uiTargetBuildActiveStatus', \{ count: activeLabel \}\)\}` : target\.name/);
  assert.match(menuBlock, /h\('span', \{ className: 'dsh-jk-quick-action-key', 'aria-hidden': true \}, '↵'\)/);
  assert.match(menuBlock, /ref: menuRef, id: quickMenuId, className: 'dsh-jk-project-menu', role: 'menu', 'aria-label': triggerAria/);
  assert.match(menuBlock, /quickAction,\s+h\('div', \{ className: 'dsh-jk-menu-head' \}/);
  assert.match(menuBlock, /target === null\s+\? t\(targetInvalidated \? 'uiTargetMenuReselectTitle' : 'uiTargetMenuTitle'\)\s+: t\('uiTargetMenuSwitchTitle'\)/);
  assert.match(menuBlock, /actionError === null \? null : h\('div', \{ className: 'dsh-jk-menu-error', role: 'alert' \}, actionError\),\s+bindingNotice,/);
  assert.match(menuBlock, /className: 'dsh-jk-unlink-button'/);
  assert.match(source, /\.dsh-jk-quick-action \{ display: flex; align-items: center; gap: 9px; width: 100%;/);
  assert.match(source, /\.dsh-jk-quick-action-title \{[^}]*color: color-mix\(in srgb, var\(--dsw-alias-state-business-primary\) 72%, var\(--dsw-alias-label-primary\)\);/);
  assert.match(menuBlock, /const configuredTargetCount = targets\.filter\(\(item\) => item\.configured === true\)\.length;/);
  assert.match(menuBlock, /const selectable = item\.configured === true;/);
  assert.match(menuBlock, /disabled: pending !== null \|\| !selectable,/);
  assert.match(menuBlock, /if \(!selectable\) metaParts\.push\(t\('uiTargetMenuNoMeta'\)\);/);
  assert.match(menuBlock, /configuredTargetCount === 0\s+\? h\('div', \{ className: 'dsh-jk-menu-empty-inline' \},/);
  assert.match(menuBlock, /h\('span', null, t\('uiSetupInlineLead'\)\)/);
  assert.match(menuBlock, /className: 'dsh-jk-inline-settings'/);
  assert.match(menuBlock, /h\('span', null, t\('uiSetupInlineAction'\)\)/);
  assert.match(menuBlock, /h\('span', null, t\('uiSetupInlineAfter'\)\)\)/);
  assert.match(menuBlock, /onClick: \(\) => \{ closeMenu\(false\); openPluginSettings\?\.\(\); \}/);
  assert.doesNotMatch(menuBlock, /dsh-jk-btn|dsh-jk-menu-settings/);

  // Bound menu focuses the primary panel action first; unbound focuses the project list.
  assert.match(header, /const initial = target !== null\s+\? menu\.querySelector\('\.dsh-jk-quick-action'\)/);
  assert.match(header, /menu\.querySelector\('\.dsh-jk-menu-item:not\(:disabled\)'\) \?\? menu\.querySelector\('\.dsh-jk-inline-settings'\)/);

  // The setup entry opens Settings → Jenkins directly through the settings shell store; plugin details stay as fallback.
  assert.match(source, /const JENKINS_PACKAGE_NAME = JENKINS_TAB_ID\.slice\(0, -'\/builds'\.length\);/);
  assert.match(source, /ctx\.slots\.entries\('sidebar\.settings'\)\s+\.find\(\(entry\) => entry\?\.store !== undefined && typeof entry\.store\.create === 'function'\);/);
  assert.match(source, /settings\.actions\.openSection\('jenkins'\);/);
  assert.match(source, /const navigation = ctx\.get\('pluginNavigation'\);\s+if \(navigation !== undefined && navigation !== null\) navigation\.openBundle\(JENKINS_PACKAGE_NAME\);/);
  assert.match(source, /inject: \(sessionId\) => \(\{\s+t, activity: activityFor\(sessionId\),\s+openJenkins: \(target\) => openForSession\(sessionId, target\),\s+openPluginSettings,/);

  // Right-panel chooser: incomplete targets are disabled; empty setup uses the same inline sentence action.
  assert.match(source, /const configuredTargets = targets\.filter\(\(item\) => item\.configured === true\);\s+if \(configuredTargets\.length === 0\)/);
  assert.match(source, /disabled: busy !== null \|\| item\.configured !== true,/);
  assert.match(source, /function inlineSettingsButton\(\)/);
  assert.match(source, /function renderSetupInlineEmpty\(\)/);
  assert.match(source, /className: 'dsh-jk-inline-settings',\s+'aria-label': t\('uiConfigureJenkinsAria'\),\s+onClick: \(\) => \{ openPluginSettings\?\.\(\); \}/);
  assert.match(source, /h\('span', null, t\('uiSetupInlineLead'\)\), inlineSettingsButton\(\), h\('span', null, t\('uiSetupInlineAfter'\)\)\)/);
  assert.match(source, /return h\('div', \{ className: 'dsh-jk-empty dsh-jk-empty-setup' \},/);
  assert.match(source, /className: 'dsh-jk-empty dsh-jk-empty-setup'/);
  assert.match(source, /renderSetupInlineEmpty\(\)/);
  assert.doesNotMatch(source, /function configureAction\(\)/);
  assert.match(source, /inject: \(sessionId\) => \(\{ t, activity: activityFor\(sessionId\), focusRequests, openPluginSettings \}\),/);

  const zh = objectLiteralAfter('const zh = ');
  const en = objectLiteralAfter('const en = ');
  assert.equal(zh.uiTargetQuickEntryAria, '打开 Jenkins 快捷入口');
  assert.equal(en.uiTargetQuickEntryAria, 'Open Jenkins quick menu');
  assert.equal(zh.uiTargetUnbound, '选择项目');
  assert.equal(en.uiTargetUnbound, 'Choose project');
  assert.equal(typeof zh.uiTargetMenuSwitchTitle, 'string');
  assert.equal(typeof en.uiTargetMenuSwitchTitle, 'string');
  assert.match(zh.uiTargetTooltipProject, /\{name\}/);
  assert.match(en.uiTargetTooltipProject, /\{name\}/);
  assert.equal(zh.uiTargetTooltipUnbound, 'Jenkins 未关联 · 点击选择项目');
  assert.equal(en.uiTargetTooltipUnbound, 'Not linked to Jenkins · Choose a project');
  assert.match(zh.uiTargetTooltipInvalidated, /原绑定项目已失效/);
  assert.match(en.uiTargetTooltipInvalidated, /Linked project unavailable/);
  assert.equal(zh.uiTargetMenuReselectTitle, '重新选择项目');
  assert.equal(en.uiTargetMenuReselectTitle, 'Choose again');
  assert.match(zh.uiTargetInvalidatedNotice, /原绑定的 Jenkins 项目已失效/);
  assert.match(en.uiTargetInvalidatedNotice, /linked to this conversation is unavailable or incomplete/);
  assert.match(zh.uiTargetInvalidatedViewTitle, /已失效/);
  assert.match(en.uiTargetInvalidatedViewTitle, /unavailable/);
  assert.match(zh.errTargetInvalidated, /重新选择项目/);
  assert.match(en.errTargetInvalidated, /no longer available/);
  assert.equal(zh.uiSetupInlineLead, '尚未配置 Jenkins 项目。请先在');
  assert.equal(zh.uiSetupInlineAction, '设置 → Jenkins');
  assert.equal(zh.uiSetupInlineAfter, '中添加连接和项目。');
  assert.equal(en.uiSetupInlineLead, 'No Jenkins project yet. Add a connection and project in');
  assert.equal(en.uiSetupInlineAction, 'Settings → Jenkins');
  assert.equal(en.uiSetupInlineAfter, '.');
  assert.equal(zh.uiConfigureJenkinsAria, '打开设置中的 Jenkins 配置页');
  assert.equal(en.uiConfigureJenkinsAria, 'Open Jenkins settings');
  assert.equal(zh.errTargetNotConfigured, '选择的 Jenkins 项目尚未配置完整，请先在「设置 → Jenkins」中补充连接与 Job。');
  assert.equal(en.errTargetNotConfigured, 'The selected Jenkins project is not fully configured. Complete its connection and job in Settings → Jenkins first.');
  assert.match(zh.uiTargetBuildActiveStatus, /\{count\}/);
  assert.match(en.uiTargetBuildActiveStatus, /\{count\}/);
});
