/**
 * Conversation → Jenkins project bindings, owned by the user's explicit
 * selection (never by an agent tool argument). The store is separate from
 * activity so history keys stay stable when a conversation switches targets.
 */

import { z } from 'zod';

export const BINDINGS_DOMAIN = {
  name: 'dsh_jenkins_bindings',
  version: 1,
  layout: 'per-record',
  tables: {
    sessions: {
      valueSchema: z.object({
        sessionId: z.string().min(1),
        targetId: z.string().min(1).nullable(),
        unbound: z.boolean().optional(),
        invalidated: z.boolean().optional(),
        updatedAt: z.number().finite(),
      }),
    },
  },
};

function sessionKey(sessionId) {
  return `s_${Buffer.from(sessionId, 'utf8').toString('base64url')}`;
}

export class JenkinsBindingStore {
  #sessions;
  #tail = Promise.resolve();

  constructor(domain) {
    this.#sessions = domain.table('sessions');
  }

  #serialize(task) {
    const run = this.#tail.then(task);
    this.#tail = run.then(() => undefined, () => undefined);
    return run;
  }

  targetFor(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return null;
    const targetId = this.#sessions.get(sessionKey(sessionId))?.targetId;
    return typeof targetId === 'string' ? targetId : null;
  }

  /** An explicit opt-out is kept as a tombstone so workspace matching cannot silently re-bind it. */
  isExplicitlyUnbound(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return false;
    const record = this.#sessions.get(sessionKey(sessionId));
    return record?.unbound === true || record?.targetId === null;
  }

  /** A previously linked project disappeared or became unusable; the notice stays until a new choice. */
  isInvalidated(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return false;
    const record = this.#sessions.get(sessionKey(sessionId));
    return record?.invalidated === true && record?.targetId === null;
  }

  async set(sessionId, targetId) {
    if (typeof sessionId !== 'string' || sessionId === '' || typeof targetId !== 'string' || targetId === '') return false;
    const key = sessionKey(sessionId);
    const existing = this.#sessions.get(key);
    if (existing?.targetId === targetId) return false;
    await this.#serialize(() => this.#sessions.put(key, { sessionId, targetId, updatedAt: Date.now() }));
    return true;
  }

  async delete(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return false;
    const key = sessionKey(sessionId);
    if (this.#sessions.get(key) === undefined) return false;
    await this.#serialize(() => this.#sessions.delete(key));
    return true;
  }

  async setUnbound(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return false;
    const key = sessionKey(sessionId);
    const existing = this.#sessions.get(key);
    if (existing?.unbound === true && existing.targetId === null) return false;
    await this.#serialize(() => this.#sessions.put(key, { sessionId, targetId: null, unbound: true, updatedAt: Date.now() }));
    return true;
  }

  async markInvalidated(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return false;
    const key = sessionKey(sessionId);
    const existing = this.#sessions.get(key);
    if (existing?.invalidated === true && existing.targetId === null) return false;
    await this.#serialize(() => this.#sessions.put(key, {
      sessionId, targetId: null, unbound: true, invalidated: true, updatedAt: Date.now(),
    }));
    return true;
  }

  entries() {
    return [...this.#sessions.entries()].map(([, record]) => record);
  }

  /** Turn bindings whose project was deleted into invalidated tombstones, never a hidden bound state. */
  async retainTargets(validTargetIds) {
    const valid = validTargetIds instanceof Set ? validTargetIds : new Set(validTargetIds);
    let removed = 0;
    for (const record of this.entries()) {
      if (record.unbound === true || typeof record.targetId !== 'string') continue;
      if (valid.has(record.targetId)) continue;
      await this.markInvalidated(record.sessionId);
      removed += 1;
    }
    return removed;
  }
}
