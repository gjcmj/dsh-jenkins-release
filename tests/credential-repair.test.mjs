import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { parse as parseYaml, stringify } from 'yaml';

import {
  TOKEN_RECORD_KEY, isValidCredentialKey, previousTokenRecordKey, tokenRecordKey,
} from '../lib/credential-key.js';
import { main, repairCredentialDocuments } from '../scripts/repair-jenkins-credentials.js';

const OTHER_GRANT = {
  kind: 'grant', payload: { secret: 'unrelated-grant-secret', version: 1 },
};
const OTHER_REF = 'stored-reference-value';

function documentText({ records, refs = { DEEPSEEK_API_KEY: OTHER_REF } }) {
  return stringify({ version: 1, records, refs }, { lineWidth: 0 });
}

function parseRecords(text) {
  return parseYaml(text).records;
}

const unrelated = {
  'deepseek-account-platform/default': OTHER_GRANT,
  'client-connection/browser-session': { kind: 'grant', payload: { version: 1, secret: 'other-secret' } },
};

test('repair migrates a poisoned target in place, preserves values and unrelated entries', () => {
  const oldKey = previousTokenRecordKey('conn_web');
  assert.equal(isValidCredentialKey(oldKey), false);
  const newKey = tokenRecordKey('conn_web');
  const token = 'synthetic-jenkins-token-do-not-leak';
  const input = documentText({ records: { ...unrelated, [oldKey]: { kind: 'api-key', key: token } } });
  const result = repairCredentialDocuments({ targetText: input });
  assert.equal(result.changed, true);
  assert.deepEqual(result.actions, [{ action: 'migrate', destination: newKey }]);
  const records = parseRecords(result.text);
  assert.deepEqual(Object.keys(records).filter((key) => key.startsWith('dsh-jenkins/')), [newKey]);
  assert.deepEqual(records[newKey], { kind: 'api-key', key: token });
  for (const key of Object.keys(records)) assert.equal(isValidCredentialKey(key), true);
  for (const [key, record] of Object.entries(unrelated)) assert.deepEqual(records[key], record);
  assert.deepEqual(parseYaml(result.text).refs, { DEEPSEEK_API_KEY: OTHER_REF });
  assert.equal(result.text.includes(oldKey), false);
  assert.equal(result.actions.length, 1);
  // The value survives only in the returned document, never in action/summary strings.
  assert.equal(JSON.stringify(result.actions).includes(token), false);

  const second = repairCredentialDocuments({ targetText: result.text });
  assert.equal(second.changed, false);
  assert.equal(second.text, result.text);
});

test('repair is collision-free for ids that differ by case, underscore or hyphen', () => {
  const ids = ['conn_A_b', 'conn_a_b', 'conn-a-b', 'conn_a-b', 'CONN_A_B'];
  const old = Object.fromEntries(ids.map((id, index) => [
    previousTokenRecordKey(id), { kind: 'api-key', key: `token-${index}` },
  ]));
  const result = repairCredentialDocuments({ targetText: documentText({ records: old }) });
  const records = parseRecords(result.text);
  assert.equal(Object.keys(records).length, ids.length);
  for (const [index, id] of ids.entries()) {
    assert.deepEqual(records[tokenRecordKey(id)], { kind: 'api-key', key: `token-${index}` });
    assert.equal(Object.hasOwn(records, previousTokenRecordKey(id)), false);
  }
  assert.equal(new Set(ids.map(tokenRecordKey)).size, ids.length);
});

test('a newer valid key wins over an invalid duplicate and legacy records stay intact', () => {
  const id = 'conn_web';
  const oldKey = previousTokenRecordKey(id);
  const newKey = tokenRecordKey(id);
  const input = documentText({ records: {
    ...unrelated,
    [oldKey]: { kind: 'api-key', key: 'older-invalid-token' },
    [newKey]: { kind: 'api-key', key: 'newer-valid-token' },
    [TOKEN_RECORD_KEY]: { kind: 'api-key', key: 'legacy-token' },
  } });
  const result = repairCredentialDocuments({ targetText: input });
  assert.equal(result.changed, true);
  assert.deepEqual(result.actions, [{ action: 'remove-duplicate-invalid', destination: newKey }]);
  const records = parseRecords(result.text);
  assert.deepEqual(records[newKey], { kind: 'api-key', key: 'newer-valid-token' });
  assert.deepEqual(records[TOKEN_RECORD_KEY], { kind: 'api-key', key: 'legacy-token' });
  assert.equal(Object.hasOwn(records, oldKey), false);
});

test('recovery from a backup imports only missing Jenkins api-key records into a newer clean file', () => {
  const oldKey = previousTokenRecordKey('conn_web');
  const restoredKey = tokenRecordKey('conn_web');
  const source = documentText({ records: {
    ...unrelated,
    [oldKey]: { kind: 'api-key', key: 'backup-jenkins-token' },
    [TOKEN_RECORD_KEY]: { kind: 'api-key', key: 'backup-legacy-token' },
  }, refs: { OLD_REF_ONLY: 'must-not-be-imported' } });
  const current = documentText({
    records: { ...unrelated },
    refs: { LE_API_KEY: 'current-ref-must-stay', NEWER_REF: 'newer-current-ref' },
  });
  const result = repairCredentialDocuments({ targetText: current, sourceText: source });
  assert.equal(result.changed, true);
  const records = parseRecords(result.text);
  assert.deepEqual(records[restoredKey], { kind: 'api-key', key: 'backup-jenkins-token' });
  assert.deepEqual(records[TOKEN_RECORD_KEY], { kind: 'api-key', key: 'backup-legacy-token' });
  assert.deepEqual(parseYaml(result.text).refs, {
    LE_API_KEY: 'current-ref-must-stay', NEWER_REF: 'newer-current-ref',
  });
  for (const [key, record] of Object.entries(unrelated)) assert.deepEqual(records[key], record);
  for (const key of Object.keys(records)) assert.equal(isValidCredentialKey(key), true);

  // An existing valid destination is never overwritten by older backup data.
  const targetWithNewer = documentText({ records: { [restoredKey]: { kind: 'api-key', key: 'newer-current-token' } } });
  const merged = repairCredentialDocuments({ targetText: targetWithNewer, sourceText: source });
  const mergedRecords = parseRecords(merged.text);
  assert.deepEqual(mergedRecords[restoredKey], { kind: 'api-key', key: 'newer-current-token' });
  assert.deepEqual(mergedRecords[TOKEN_RECORD_KEY], { kind: 'api-key', key: 'backup-legacy-token' });
});

test('repair refuses unknown malformed keys and malformed Jenkins record contents', () => {
  assert.throws(
    () => repairCredentialDocuments({ targetText: documentText({ records: { 'foreign/too/many/segments': { kind: 'api-key', key: 'x' } } }) }),
    /unsupported credential record key/,
  );
  assert.throws(
    () => repairCredentialDocuments({ targetText: documentText({ records: { [previousTokenRecordKey('conn_web')]: { kind: 'api-key', key: '' } } }) }),
    /not a non-empty api-key record/,
  );
  assert.throws(
    () => repairCredentialDocuments({ targetText: 'version: 1\nrecords:\n  bad-key: [\n' }),
    /invalid YAML/,
  );
});

test('CLI defaults to dry-run, then applies atomically with a private backup and secret-free output', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'dsh-jk-credential-repair-'));
  try {
    const target = path.join(dir, '.credentials.yaml');
    const source = path.join(dir, '.credentials.yaml.bak-source');
    const original = documentText({ records: { ...unrelated } });
    const backupSource = documentText({ records: {
      ...unrelated,
      [previousTokenRecordKey('conn_web')]: { kind: 'api-key', key: 'cli-test-jenkins-token' },
    }, refs: { BACKUP_ONLY: 'backup-secret' } });
    writeFileSync(target, original, { mode: 0o600 });
    chmodSync(target, 0o600);
    writeFileSync(source, backupSource, { mode: 0o600 });
    chmodSync(source, 0o600);
    function run(argv) {
      let output = '';
      const code = main(argv, { stdout: { write(chunk) { output += chunk; } } });
      return { code, output };
    }
    const dry = run(['--file', target, '--from', source]);
    assert.equal(dry.code, 0);
    assert.match(dry.output, /Dry-run: 1 change/);
    assert.equal(readFileSync(target, 'utf8'), original);
    assert.deepEqual(readdirSync(dir).sort(), ['.credentials.yaml', '.credentials.yaml.bak-source']);

    const applied = run(['--file', target, '--from', source, '--apply']);
    assert.equal(applied.code, 0);
    assert.match(applied.output, /Applied 1 change/);
    assert.equal(applied.output.includes('cli-test-jenkins-token'), false);
    assert.equal(applied.output.includes('backup-secret'), false);
    const repaired = parseRecords(readFileSync(target, 'utf8'));
    assert.deepEqual(repaired[tokenRecordKey('conn_web')], { kind: 'api-key', key: 'cli-test-jenkins-token' });
    for (const key of Object.keys(repaired)) assert.equal(isValidCredentialKey(key), true);
    assert.equal((statSync(target).mode & 0o777).toString(8), '600');
    assert.equal(readFileSync(source, 'utf8'), backupSource, 'source backup must be read-only');
    const backups = readdirSync(dir).filter((name) => name.startsWith('.credentials.yaml.bak-jenkins-repair-'));
    assert.equal(backups.length, 1);
    assert.equal((statSync(path.join(dir, backups[0])).mode & 0o777).toString(8), '600');
    assert.equal(readFileSync(path.join(dir, backups[0]), 'utf8'), original);
    const again = run(['--file', target, '--from', source, '--apply']);
    assert.match(again.output, /No Jenkins credential key changes needed; nothing written/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
