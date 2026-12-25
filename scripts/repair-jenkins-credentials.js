#!/usr/bin/env node
/**
 * Offline repair for Jenkins API Token records written by v0.8.0–v0.11.7.
 *
 * Those releases used `dsh-jenkins/connections/<id>/api-token` for non-legacy
 * connections. DSH rejects that key at boot before plugins can mount, so this
 * tool works directly on the credential file while DSH is stopped.
 *
 * It only moves Jenkins-owned api-key records to their valid two-segment key.
 * It never prints record values and never edits unrelated records or refs.
 */

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import {
  chmodSync, closeSync, constants, copyFileSync, fsyncSync, openSync, readFileSync,
  renameSync, rmSync, statSync, writeSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDocument } from 'yaml';
import {
  TOKEN_RECORD_KEY, isValidCredentialKey, previousTokenRecordKey, tokenRecordKey,
} from '../lib/credential-key.js';

const DOCUMENT_KEYS = new Set(['version', 'refs', 'records']);
const PREVIOUS_JENKINS_KEY = /^dsh-jenkins\/connections\/([A-Za-z][A-Za-z0-9_-]{0,63})\/api-token$/u;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseCredentialDocument(text, label) {
  const doc = parseDocument(text, { strict: true, uniqueKeys: true, prettyErrors: false });
  if (doc.errors.length > 0) {
    // Do not include parser messages here: they may quote a credential line.
    throw new Error(`${label}: invalid YAML (${doc.errors[0].code ?? 'parse error'}); no changes made`);
  }
  const data = doc.toJS();
  if (!isPlainObject(data)) throw new Error(`${label}: root must be a credential document mapping`);
  const unknown = Object.keys(data).filter((key) => !DOCUMENT_KEYS.has(key));
  if (unknown.length > 0) throw new Error(`${label}: unsupported top-level keys (${unknown.join(', ')}); no changes made`);
  if (data.version !== 1) throw new Error(`${label}: unsupported credential document version; no changes made`);
  if (data.refs !== undefined && !isPlainObject(data.refs)) throw new Error(`${label}: refs must be a mapping`);
  if (data.records !== undefined && !isPlainObject(data.records)) throw new Error(`${label}: records must be a mapping`);
  return { doc, data };
}

function previousConnectionId(key) {
  const match = PREVIOUS_JENKINS_KEY.exec(key);
  if (match === null || key !== previousTokenRecordKey(match[1])) return null;
  return match[1];
}

function assertApiKeyRecord(record, key, label) {
  if (!isPlainObject(record) || record.kind !== 'api-key' || typeof record.key !== 'string' || record.key.length === 0) {
    throw new Error(`${label}: Jenkins record is not a non-empty api-key record; no changes made`);
  }
  if (!isValidCredentialKey(key)) throw new Error(`${label}: destination is not a valid DSH record key`);
}

/**
 * Pure document transform used by the CLI and unit tests.
 * `sourceText`, when supplied, is only read: its old Jenkins records can seed
 * a sanitized target without overwriting any newer record already in target.
 */
export function repairCredentialDocuments({ targetText, sourceText = null }) {
  const target = parseCredentialDocument(targetText, 'target');
  const targetRecords = { ...(target.data.records ?? {}) };
  const intended = { ...targetRecords };
  const actions = [];
  const additions = [];
  const deletions = [];

  for (const [key, record] of Object.entries(targetRecords)) {
    if (isValidCredentialKey(key)) continue;
    const connectionId = previousConnectionId(key);
    if (connectionId === null) {
      throw new Error(`target: unsupported credential record key; refusing to edit unknown records`);
    }
    const destination = tokenRecordKey(connectionId);
    assertApiKeyRecord(record, destination, 'target');
    deletions.push(key);
    delete intended[key];
    if (Object.hasOwn(intended, destination)) {
      actions.push({ action: 'remove-duplicate-invalid', destination });
    } else {
      intended[destination] = record;
      additions.push({ key: destination, record });
      actions.push({ action: 'migrate', destination });
    }
  }

  if (sourceText !== null) {
    const source = parseCredentialDocument(sourceText, 'source');
    for (const [key, record] of Object.entries(source.data.records ?? {})) {
      let destination = null;
      if (isValidCredentialKey(key)) {
        // Only import Jenkins-scoped records: legacy, or an already-repaired key.
        if (key.startsWith('dsh-jenkins/')) destination = key;
      } else {
        const connectionId = previousConnectionId(key);
        if (connectionId !== null) destination = tokenRecordKey(connectionId);
      }
      if (destination === null || !destination.startsWith('dsh-jenkins/')) continue;
      assertApiKeyRecord(record, destination, 'source');
      if (Object.hasOwn(intended, destination)) continue;
      intended[destination] = record;
      additions.push({ key: destination, record });
      actions.push({ action: 'import-from-source', destination });
    }
  }

  if (actions.length === 0) {
    return { changed: false, text: targetText, actions };
  }

  for (const key of deletions) target.doc.deleteIn(['records', key]);
  for (const { key, record } of additions) target.doc.setIn(['records', key], record);
  const text = target.doc.toString({ lineWidth: 0 });

  // Prove the written document preserves everything except the intended moves.
  const checked = parseCredentialDocument(text, 'result').data;
  assert.deepEqual(checked.refs, target.data.refs);
  for (const [key, record] of Object.entries(checked.records ?? {})) {
    if (!isValidCredentialKey(key)) throw new Error('result: produced an invalid credential record key');
  }
  for (const [key, record] of Object.entries(checked.records ?? {})) {
    if (key === TOKEN_RECORD_KEY || actions.some((item) => item.destination === key)) continue;
    assert.deepEqual(record, targetRecords[key], 'unrelated credential record changed');
  }
  for (const [key, record] of Object.entries(intended)) assert.deepEqual(checked.records?.[key], record);
  for (const deleted of deletions) assert.equal(Object.hasOwn(checked.records ?? {}, deleted), false);
  return { changed: true, text, actions };
}

function parseArgs(argv) {
  const options = { apply: false, help: false, file: null, from: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--apply') options.apply = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--file' || arg === '--from') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) throw new Error(`${arg} requires a path`);
      options[arg.slice(2)] = value;
      i += 1;
    } else if (arg.startsWith('--file=') || arg.startsWith('--from=')) {
      const [flag, ...rest] = arg.split('=');
      options[flag.slice(2)] = rest.join('=');
    } else throw new Error(`unknown argument: ${arg}`);
  }
  return options;
}

const USAGE = [
  'Usage: dsh-jenkins-repair-credentials [--file <credentials.yaml>] [--from <old-backup.yaml>] [--apply]',
  '',
  'Default target: $DSH_HOME/.credentials.yaml or ~/.dsh/.credentials.yaml',
  'With --from, recover missing Jenkins API-key records from a clean/repaired backup.',
  'Only Jenkins-owned api-key records are touched. The command is a dry-run unless --apply is given.',
  'Stop DSH before applying. The original target is backed up with mode 0600.',
].join('\n');

function checkPrivateFile(file, label) {
  const stat = statSync(file);
  if (!stat.isFile()) throw new Error(`${label} is not a regular file`);
  if ((stat.mode & 0o077) !== 0) throw new Error(`${label} is readable by other users; run chmod 600 first`);
}

function timestamp(date = new Date()) {
  return date.toISOString().replace(/[-:.]/gu, '');
}

function writeRepaired(targetPath, text) {
  const dir = path.dirname(targetPath);
  const backup = `${targetPath}.bak-jenkins-repair-${timestamp()}-${randomBytes(3).toString('hex')}`;
  copyFileSync(targetPath, backup, constants.COPYFILE_EXCL);
  chmodSync(backup, 0o600);
  const temp = path.join(dir, `.${path.basename(targetPath)}.tmp-${process.pid}-${randomBytes(6).toString('hex')}`);
  let fd;
  try {
    fd = openSync(temp, 'wx', 0o600);
    writeSync(fd, text, null, 'utf8');
    fsyncSync(fd);
    closeSync(fd);
    fd = undefined;
    renameSync(temp, targetPath);
  } catch (error) {
    if (fd !== undefined) closeSync(fd);
    rmSync(temp, { force: true });
    throw error;
  }
  return backup;
}

export function main(argv = process.argv.slice(2), { stdout = process.stdout } = {}) {
  const options = parseArgs(argv);
  if (options.help) {
    stdout.write(`${USAGE}\n`);
    return 0;
  }
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  const targetPath = path.resolve(options.file ?? path.join(home, '.credentials.yaml'));
  const sourcePath = options.from === null ? null : path.resolve(options.from);
  checkPrivateFile(targetPath, 'target');
  if (sourcePath !== null) checkPrivateFile(sourcePath, 'source');
  const targetText = readFileSync(targetPath, 'utf8');
  const sourceText = sourcePath === null ? null : readFileSync(sourcePath, 'utf8');
  const result = repairCredentialDocuments({ targetText, sourceText });
  for (const item of result.actions) stdout.write(`${item.action}: ${item.destination}\n`);
  if (!result.changed) {
    stdout.write('No Jenkins credential key changes needed; nothing written.\n');
    return 0;
  }
  if (!options.apply) {
    stdout.write(`Dry-run: ${result.actions.length} change(s) planned; nothing written. Re-run with --apply while DSH is stopped.\n`);
    return 0;
  }
  const backup = writeRepaired(targetPath, result.text);
  stdout.write(`Applied ${result.actions.length} change(s). Original target backup: ${backup}\n`);
  return 0;
}

const invokedPath = process.argv[1] === undefined ? null : path.resolve(process.argv[1]);
if (invokedPath === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    // Errors from this tool are written to avoid quoting credential values.
    process.stderr.write(`repair failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
