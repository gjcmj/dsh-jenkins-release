/**
 * Durable Jenkins build activity, shared by the agent-tool observers and the
 * right-sidebar API. Jenkins stays the source of truth for build facts; this
 * store keeps the recent projection and the local metadata Jenkins cannot know
 * (which DSH tool triggered a build, which release stage it belongs to, and
 * whether the automatic description was written).
 */

import { z } from 'zod';

export const HISTORY_PAGE_SIZE = 20;
export const MAX_HISTORY_LIMIT = 100;
export const MAX_STORED_BUILDS_PER_JOB = 200;

const ACTIVE_STATUSES = new Set(['QUEUED', 'RUNNING']);
const BUILD_STATUSES = [
  'QUEUED', 'RUNNING', 'SUCCESS', 'FAILURE', 'UNSTABLE', 'ABORTED', 'NOT_BUILT', 'CANCELLED', 'UNKNOWN',
];
const BUILD_STATUS_SET = new Set(BUILD_STATUSES);
const TAGS = [null, 'written', 'failed', 'not_attempted'];

const TriggerSchema = z.object({
  tool: z.enum(['jenkins_build', 'jenkins_release']),
  mode: z.enum(['single', 'two-stage']).nullable(),
  role: z.enum(['build', 'deploy', 'single']).nullable(),
  automationTag: z.enum(['written', 'failed', 'not_attempted']).nullable(),
  callId: z.string().nullable().optional(),
});

const CauseSchema = z.object({
  kind: z.enum(['manual', 'other', 'unknown']),
  text: z.string(),
});

const nullableString = z.string().nullable();
const nullableNumber = z.number().finite().nullable();
const nullablePositiveInteger = z.number().int().positive().nullable();

const BuildRecordSchema = z.object({
  connectionId: z.string().optional(),
  job: z.string(),
  number: nullablePositiveInteger,
  queueId: nullablePositiveInteger,
  queueUrl: nullableString,
  status: z.enum(BUILD_STATUSES),
  building: z.boolean(),
  result: nullableString,
  url: nullableString,
  timestamp: nullableNumber,
  queuedAt: nullableNumber,
  duration: z.number().nonnegative().nullable(),
  displayName: nullableString,
  fullDisplayName: nullableString,
  description: nullableString,
  causes: z.array(CauseSchema),
  trigger: TriggerSchema.nullable(),
  updatedAt: z.number(),
});

const JobRecordSchema = z.object({
  connectionId: z.string().optional(),
  name: z.string(),
  addedAt: z.number(),
});

/** Domain declaration consumed by the DSH storage-domain facility. */
export const ACTIVITY_DOMAIN = {
  name: 'dsh_jenkins_activity',
  version: 1,
  layout: 'per-record',
  tables: {
    builds: { valueSchema: BuildRecordSchema },
    jobs: { valueSchema: JobRecordSchema },
  },
};

export function isActiveStatus(status) {
  return ACTIVE_STATUSES.has(status);
}

function validNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function nonNegativeNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function nullableText(value) {
  return typeof value === 'string' ? value : null;
}

function encodeJob(job) {
  return Buffer.from(job, 'utf8').toString('base64url');
}

function connectionScope(connectionId) {
  return typeof connectionId === 'string' && connectionId !== '' && connectionId !== 'legacy'
    ? `c_${Buffer.from(connectionId, 'utf8').toString('base64url')}_`
    : '';
}

function connectionOf(record) {
  return typeof record.connectionId === 'string' && record.connectionId !== '' ? record.connectionId : 'legacy';
}

/** Stable storage key for one numbered build. */
export function buildRecordKey(job, number, connectionId = 'legacy') {
  return `b_${connectionScope(connectionId)}${number}_${encodeJob(job)}`;
}

function queueRecordKey(job, queueId, connectionId = 'legacy') {
  return `q_${connectionScope(connectionId)}${queueId}_${encodeJob(job)}`;
}

function jobRecordKey(job, connectionId = 'legacy') {
  return `j_${connectionScope(connectionId)}${encodeJob(job)}`;
}

function statusForBuild(build) {
  if (build.building === true) return 'RUNNING';
  return typeof build.result === 'string' && BUILD_STATUS_SET.has(build.result) ? build.result : 'UNKNOWN';
}

function normalizeCause(item) {
  const className = nullableText(item?.className) ?? '';
  const text = nullableText(item?.text) ?? '';
  if (text === '' && className === '') return null;
  const kind = /UserIdCause/i.test(className) ? 'manual' : 'other';
  return { kind, text };
}

function normalizeCauses(causes) {
  if (!Array.isArray(causes)) return [];
  const seen = new Set();
  const out = [];
  for (const item of causes) {
    const cause = normalizeCause(item);
    if (cause === null) continue;
    const key = `${cause.kind}\u0000${cause.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cause);
  }
  return out;
}

function normalizeFacts(job, build) {
  const number = positiveInteger(build?.number);
  return {
    job,
    number,
    status: statusForBuild(build ?? {}),
    result: nullableText(build?.result),
    url: nullableText(build?.url),
    timestamp: validNumber(build?.timestamp),
    duration: nonNegativeNumber(build?.duration),
    displayName: nullableText(build?.displayName),
    fullDisplayName: nullableText(build?.fullDisplayName),
    description: nullableText(build?.description),
    causes: normalizeCauses(build?.causes),
  };
}

function sameRecord(previous, next) {
  const { updatedAt: _previousUpdatedAt, ...a } = previous;
  const { updatedAt: _nextUpdatedAt, ...b } = next;
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Read/write view of Jenkins activity. Writes are serialized so a polling
 * tool, a queue promotion and a sidebar refresh can never interleave a
 * read-modify-write. Durable writes are awaited before in-memory visibility,
 * as required by the storage-domain contract.
 */
export class JenkinsActivityStore {
  #builds;
  #jobs;
  #tail = Promise.resolve();
  #revision = 0;

  constructor(domain) {
    this.#builds = domain.table('builds');
    this.#jobs = domain.table('jobs');
  }

  get revision() {
    return this.#revision;
  }

  #serialize(task) {
    const run = this.#tail.then(task);
    this.#tail = run.then(() => undefined, () => undefined);
    return run;
  }

  /** @returns the tracked job full names in first-seen order, optionally for one connection. */
  trackedJobs(connectionId) {
    return [...this.#jobs.entries()].map(([, job]) => job)
      .filter((job) => connectionId === undefined || connectionOf(job) === connectionId)
      .sort((a, b) => a.addedAt - b.addedAt).map((job) => job.name);
  }

  async trackJob(job, connectionId = 'legacy') {
    const key = jobRecordKey(job, connectionId);
    if (this.#jobs.get(key) !== undefined) return;
    const record = { name: job, addedAt: Date.now(), connectionId };
    await this.#serialize(async () => {
      if (this.#jobs.get(key) !== undefined) return;
      await this.#jobs.put(key, record);
      this.#revision += 1;
    });
  }

  allRecords() {
    return [...this.#builds.entries()].map(([, record]) => record);
  }

  recordsFor(job, connectionId = 'legacy') {
    return this.allRecords().filter((record) => record.job === job && connectionOf(record) === connectionId);
  }

  activeRecords(job, connectionId = 'legacy') {
    return this.recordsFor(job, connectionId)
      .filter((record) => isActiveStatus(record.status))
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'RUNNING' ? -1 : 1;
        return (b.number ?? 0) - (a.number ?? 0) || (b.queuedAt ?? 0) - (a.queuedAt ?? 0);
      });
  }

  historyRecords() {
    return this.allRecords()
      .filter((record) => !isActiveStatus(record.status) && record.number !== null)
      .sort((a, b) => (b.number ?? 0) - (a.number ?? 0));
  }

  historyFor(job, limit = HISTORY_PAGE_SIZE, connectionId = 'legacy') {
    const all = this.recordsFor(job, connectionId)
      .filter((record) => !isActiveStatus(record.status) && record.number !== null)
      .sort((a, b) => (b.number ?? 0) - (a.number ?? 0));
    const records = all.slice(0, limit);
    return {
      records,
      hasMore: all.length > records.length,
      total: all.length,
    };
  }

  activeCount(connectionId) {
    let count = 0;
    for (const [, record] of this.#builds.entries()) {
      if (isActiveStatus(record.status) && (connectionId === undefined || connectionOf(record) === connectionId)) count += 1;
    }
    return count;
  }

  triggerFor(context, event, existing) {
    if (context?.tool !== 'jenkins_build' && context?.tool !== 'jenkins_release') return existing ?? null;
    const callId = typeof context.callId === 'string' && context.callId !== ''
      ? context.callId : existing?.callId;
    return {
      tool: context.tool,
      mode: event?.mode ?? existing?.mode ?? null,
      role: event?.role ?? existing?.role ?? (context.tool === 'jenkins_build' ? 'build' : null),
      automationTag: existing?.automationTag ?? null,
      ...(typeof callId === 'string' && callId !== '' ? { callId } : {}),
    };
  }

  async recordQueued(context, trigger) {
    const job = trigger.job;
    const queueId = positiveInteger(trigger.queueId);
    if (typeof job !== 'string' || queueId === null) return;
    const connectionId = typeof context?.connectionId === 'string' && context.connectionId !== ''
      ? context.connectionId : 'legacy';
    await this.#serialize(async () => {
      const key = queueRecordKey(job, queueId, connectionId);
      const existing = this.#builds.get(key);
      if (existing !== undefined && existing.status !== 'QUEUED') return;
      const triggerMeta = this.triggerFor(context, trigger, existing?.trigger);
      const record = {
        connectionId,
        job,
        number: null,
        queueId,
        queueUrl: nullableText(trigger.queueUrl),
        status: 'QUEUED',
        building: false,
        result: null,
        url: null,
        timestamp: null,
        queuedAt: existing?.queuedAt ?? Date.now(),
        duration: null,
        displayName: null,
        fullDisplayName: null,
        description: null,
        causes: [],
        trigger: triggerMeta,
        updatedAt: existing?.updatedAt ?? Date.now(),
      };
      if (existing !== undefined && sameRecord(existing, record)) return;
      record.updatedAt = Date.now();
      await this.#builds.put(key, record);
      this.#revision += 1;
    });
  }

  /** Merge one Jenkins build snapshot, preserving local trigger metadata. */
  async recordBuild(context, event) {
    if (typeof event?.job !== 'string' || event.job === '') return;
    const connectionId = typeof context?.connectionId === 'string' && context.connectionId !== ''
      ? context.connectionId : 'legacy';
    return this.#serialize(() => this.#recordBuildLocked(context, event, connectionId));
  }

  async #recordBuildLocked(context, event, connectionId) {
    const job = event.job;
    const facts = normalizeFacts(job, event.build);
    if (facts.number === null) return false;
    const key = buildRecordKey(job, facts.number, connectionId);
    const existing = this.#builds.get(key);
    const queueId = positiveInteger(event.queueId) ?? positiveInteger(existing?.queueId);
    const oldQueueKey = queueId === null ? null : queueRecordKey(job, queueId, connectionId);
    const oldQueue = oldQueueKey === null ? undefined : this.#builds.get(oldQueueKey);
    const base = existing ?? oldQueue;
    const triggerMeta = this.triggerFor(context, event, base?.trigger);
    const record = {
      connectionId,
      job,
      number: facts.number,
      queueId,
      queueUrl: nullableText(event.queueUrl) ?? base?.queueUrl ?? null,
      status: facts.status,
      building: facts.status === 'RUNNING',
      result: facts.result,
      url: facts.url ?? base?.url ?? null,
      timestamp: facts.timestamp ?? base?.timestamp ?? null,
      queuedAt: base?.queuedAt ?? null,
      duration: facts.duration ?? base?.duration ?? null,
      displayName: facts.displayName ?? base?.displayName ?? null,
      fullDisplayName: facts.fullDisplayName ?? base?.fullDisplayName ?? null,
      description: facts.description ?? base?.description ?? null,
      causes: event.build?.causes !== undefined ? normalizeCauses(event.build.causes) : base?.causes ?? [],
      trigger: triggerMeta,
      updatedAt: existing?.updatedAt ?? Date.now(),
    };
    if (existing !== undefined && sameRecord(existing, record)) {
      if (oldQueue !== undefined && oldQueueKey !== null && oldQueueKey !== key) {
        await this.#builds.delete(oldQueueKey);
        this.#revision += 1;
      }
      return false;
    }
    record.updatedAt = Date.now();
    await this.#builds.put(key, record);
    if (oldQueue !== undefined && oldQueueKey !== null && oldQueueKey !== key) await this.#builds.delete(oldQueueKey);
    this.#revision += 1;
    return true;
  }

  /** Merge the recent build list fetched from Jenkins in one serialized batch. */
  async syncBuilds(job, builds, connectionId = 'legacy') {
    if (!Array.isArray(builds) || builds.length === 0) return;
    await this.#serialize(async () => {
      let changed = false;
      for (const build of builds) {
        if (await this.#recordBuildLocked(null, { job, build }, connectionId)) changed = true;
      }
      if (changed) await this.#pruneLocked(job, connectionId);
    });
  }

  /** Remove a queue item that Jenkins no longer lists; no build was produced. */
  async forgetQueue(job, queueId, connectionId = 'legacy') {
    const id = positiveInteger(queueId);
    if (typeof job !== 'string' || id === null) return;
    await this.#serialize(async () => {
      const key = queueRecordKey(job, id, connectionId);
      const existing = this.#builds.get(key);
      if (existing === undefined) return;
      await this.#builds.delete(key);
      this.#revision += 1;
    });
  }

  /** Record whether the automatic Jenkins description was written. */
  async setAutomationTag(job, number, state, connectionId = 'legacy') {
    if (!TAGS.includes(state)) return;
    const id = positiveInteger(number);
    if (typeof job !== 'string' || id === null) return;
    await this.#serialize(async () => {
      const key = buildRecordKey(job, id, connectionId);
      const existing = this.#builds.get(key);
      if (existing === undefined) return;
      if (existing.trigger?.automationTag === state) return;
      const trigger = existing.trigger ?? {
        tool: 'jenkins_release', mode: null, role: null, automationTag: null,
      };
      const next = { ...existing, trigger: { ...trigger, automationTag: state }, updatedAt: Date.now() };
      await this.#builds.put(key, next);
      this.#revision += 1;
    });
  }

  async #pruneLocked(job, connectionId) {
    const terminal = this.recordsFor(job, connectionId)
      .filter((record) => !isActiveStatus(record.status) && record.number !== null)
      .sort((a, b) => (b.number ?? 0) - (a.number ?? 0));
    const stale = terminal.slice(MAX_STORED_BUILDS_PER_JOB);
    if (stale.length === 0) return;
    const removed = await this.#builds.deleteMany(stale.map((record) => buildRecordKey(job, record.number, connectionId)));
    if (removed > 0) this.#revision += 1;
  }
}

/**
 * Project one stored record to its display source. Local trigger metadata is
 * authoritative; otherwise the Jenkins description marker, then the cause.
 */
export function describeRecordSource(record) {
  const trigger = record.trigger;
  const localSource = (code) => ({
    code, local: true, automationTag: trigger?.automationTag,
    ...(typeof trigger?.callId === 'string' && trigger.callId !== '' ? { callId: trigger.callId } : {}),
  });
  if (trigger?.tool === 'jenkins_build') return localSource('build');
  if (trigger?.tool === 'jenkins_release') {
    let code = 'releaseBuild';
    if (trigger.mode === 'single' || trigger.role === 'single') code = 'releaseSingle';
    else if (trigger.role === 'deploy') code = 'releaseDeploy';
    return localSource(code);
  }
  const marker = /^\s*\[(DSH 自动(?:构建|发布|打包|部署))\]/u.exec(record.description ?? '');
  if (marker !== null) {
    const code = {
      'DSH 自动构建': 'build',
      'DSH 自动发布': 'releaseSingle',
      'DSH 自动打包': 'releaseBuild',
      'DSH 自动部署': 'releaseDeploy',
    }[marker[1]];
    return { code, local: false, automationTag: 'written' };
  }
  const manual = record.causes.find((cause) => cause.kind === 'manual');
  if (manual !== undefined) return { code: 'manual', local: false, automationTag: null };
  if (record.causes.length > 0) return { code: 'other', local: false, automationTag: null };
  return { code: 'unknown', local: false, automationTag: null };
}

/** Serialize a stored record for the client without exposing storage details. */
export function presentRecord(record) {
  return {
    connectionId: connectionOf(record),
    job: record.job,
    number: record.number,
    queueId: record.queueId,
    queueUrl: record.queueUrl,
    status: record.status,
    building: record.building,
    result: record.result,
    url: record.url,
    timestamp: record.timestamp,
    queuedAt: record.queuedAt,
    duration: record.duration,
    displayName: record.displayName,
    fullDisplayName: record.fullDisplayName,
    description: record.description,
    causes: record.causes,
    source: describeRecordSource(record),
    updatedAt: record.updatedAt,
  };
}
