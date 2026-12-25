/**
 * DSH credential record addressing for Jenkins API Tokens.
 *
 * A DSH record key is exactly `<scope>/<id>`: one slash, and each segment
 * matches /^[a-z][a-z0-9-]*$/. DSH validates stored record keys again when it
 * boots, so an invalid key written at runtime can prevent the whole app from
 * starting. Keep every generated key inside that grammar.
 */

import { Buffer } from 'node:buffer';

export const TOKEN_RECORD_SCOPE = 'dsh-jenkins';
/** Valid legacy single-connection record. Migrated default connections keep using it. */
export const TOKEN_RECORD_KEY = `${TOKEN_RECORD_SCOPE}/api-token`;
const LEGACY_CONNECTION_ID = 'legacy';
const CREDENTIAL_KEY_SEGMENT = /^[a-z][a-z0-9-]*$/u;

/** Whether a string is a legal DSH credential record key (`<scope>/<id>`). */
export function isValidCredentialKey(key) {
  if (typeof key !== 'string') return false;
  const segments = key.split('/');
  return segments.length === 2 && segments.every((segment) => CREDENTIAL_KEY_SEGMENT.test(segment));
}

/**
 * Stable DSH record key for one Jenkins connection.
 *
 * The migrated default connection keeps the original valid two-segment key.
 * Other connection ids may contain uppercase letters or underscores, which
 * DSH's lowercase-hyphen segment grammar rejects. Hex encoding preserves the
 * full id, is reversible and cannot collide the way lowercasing would.
 */
export function tokenRecordKey(connectionId) {
  if (typeof connectionId !== 'string' || connectionId === '') {
    throw new TypeError('tokenRecordKey requires a non-empty connection id');
  }
  if (connectionId === LEGACY_CONNECTION_ID) return TOKEN_RECORD_KEY;
  const encoded = Buffer.from(connectionId, 'utf8').toString('hex');
  const key = `${TOKEN_RECORD_SCOPE}/connection-${encoded}-token`;
  if (!isValidCredentialKey(key)) throw new Error(`invalid Jenkins credential key: ${key}`);
  return key;
}

/**
 * The malformed address shipped by v0.8.0–v0.11.7 for non-legacy connections.
 * Only the offline repair tool may use it; normal runtime code must never
 * read, write or delete credentials under it.
 */
export function previousTokenRecordKey(connectionId) {
  if (typeof connectionId !== 'string' || connectionId === '') {
    throw new TypeError('previousTokenRecordKey requires a non-empty connection id');
  }
  return connectionId === LEGACY_CONNECTION_ID
    ? TOKEN_RECORD_KEY
    : `${TOKEN_RECORD_SCOPE}/connections/${connectionId}/api-token`;
}
