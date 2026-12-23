import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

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
  assert.doesNotMatch(source, /name: 'conversation\.chat\.turnTail'/);
  assert.doesNotMatch(source, /name: 'tool\.call\.toolview'/);
  assert.match(source, /ctx\.sidebarRight\.openTab\(JENKINS_TAB_KIND/);
  assert.match(source, /ctx\.sidebarRight\.tabsIn\(sessionId\)/);
  assert.match(source, /const activityStores = new Map\(\)/);
  assert.match(source, /function activityFor\(sessionId\)/);
  assert.match(source, /apiRequest\('\/session-target'/);
  assert.match(source, /className: 'dsh-jk-project-menu'/);
  assert.match(source, /dsh-jk-entry-label/);
  assert.match(source, /dsh-jk-entry-open/);
  assert.match(source, /dsh-jk-menu-item/);
  assert.match(source, /dsh-jk-unlink-button/);
  assert.match(source, /dsh-jk-unbind-confirm/);
  assert.match(source, /uiTargetUnbindTitle/);
  assert.match(source, /unbindTarget\(\)/);
  assert.match(source, /targetDetached/);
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
