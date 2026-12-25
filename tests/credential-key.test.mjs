import assert from 'node:assert/strict';
import test from 'node:test';

import {
  TOKEN_RECORD_KEY, TOKEN_RECORD_SCOPE, isValidCredentialKey, previousTokenRecordKey, tokenRecordKey,
} from '../lib/credential-key.js';

// The grammar published by @deepseek-ai/dsh-credentials (`parseCredentialKey`).
const SEGMENT = /^[a-z][a-z0-9-]*$/u;
const DSH_KEY = /^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/u;

test('every Jenkins connection key satisfies the real DSH two-segment grammar', () => {
  const ids = [
    'conn_main', 'conn_web', 'conn-admin', 'conn_A_B', 'Conn-a_b', 'CONN_UPPER',
    'a', 'connection-legacy', 'legacy2', 'x'.repeat(64),
  ];
  const keys = ids.map((id) => tokenRecordKey(id));
  for (const [index, key] of keys.entries()) {
    const segments = key.split('/');
    assert.equal(segments.length, 2, `${ids[index]} must produce exactly two segments`);
    assert.equal(segments[0], TOKEN_RECORD_SCOPE);
    assert.ok(segments.every((segment) => SEGMENT.test(segment)), `invalid segment in ${key}`);
    assert.equal(isValidCredentialKey(key), true);
    assert.equal(DSH_KEY.test(key), true);
    assert.equal(key.includes('conn_'), false, 'raw connection ids with underscores must never enter the key');
  }
  assert.equal(new Set(keys).size, ids.length, 'encoded ids must not collide');
  assert.equal(keys.includes(TOKEN_RECORD_KEY), false, 'new connections must not share the legacy token');
});

test('legacy key stays valid and malformed access is confined to the offline migration helper', () => {
  assert.equal(TOKEN_RECORD_KEY, 'dsh-jenkins/api-token');
  assert.equal(tokenRecordKey('legacy'), TOKEN_RECORD_KEY);
  assert.equal(isValidCredentialKey(TOKEN_RECORD_KEY), true);
  assert.equal(tokenRecordKey('conn_main'), 'dsh-jenkins/connection-636f6e6e5f6d61696e-token');
  assert.equal(tokenRecordKey('conn_A_b'), 'dsh-jenkins/connection-636f6e6e5f415f62-token');
  assert.equal(tokenRecordKey('conn-a-b'), 'dsh-jenkins/connection-636f6e6e2d612d62-token');
  assert.notEqual(tokenRecordKey('conn_A_b'), tokenRecordKey('conn_a_b'));
  assert.notEqual(tokenRecordKey('conn-a-b'), tokenRecordKey('conn_a_b'));

  // Regression fixture: the address written by v0.8.0–v0.11.7. Never valid.
  for (const id of ['conn_web', 'conn_A_B']) {
    const old = previousTokenRecordKey(id);
    assert.equal(isValidCredentialKey(old), false);
    assert.notEqual(tokenRecordKey(id), old);
  }
  assert.equal(previousTokenRecordKey('legacy'), TOKEN_RECORD_KEY);
  assert.equal(previousTokenRecordKey('conn_main'), 'dsh-jenkins/connections/conn_main/api-token');
});

test('credential key grammar rejects extra separators, invalid characters and missing ids', () => {
  for (const key of [
    '', 'dsh-jenkins', 'dsh-jenkins/', '/api-token', 'dsh-jenkins//api-token',
    'dsh-jenkins/connections/conn/main/api-token', 'dsh-jenkins/connections/conn_web', 'dsh-jenkins/conn_web',
    'Dsh-jenkins/api-token', 'dsh-jenkins/API-token', 'dsh-jenkins/conn_web', 'dsh-jenkins/-api-token',
    'dsh-jenkins/1-token', 'dsh-jenkins/api-token/extra', null, undefined, 1,
  ]) assert.equal(isValidCredentialKey(key), false, `unexpectedly accepted ${String(key)}`);
  assert.throws(() => tokenRecordKey(''), TypeError);
  assert.throws(() => previousTokenRecordKey(''), TypeError);
});
