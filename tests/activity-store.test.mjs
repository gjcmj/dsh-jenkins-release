import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ACTIVITY_DOMAIN, JenkinsActivityStore, buildRecordKey, describeRecordSource, presentRecord,
} from '../lib/activity-store.js';

function memoryTable() {
  const map = new Map();
  const counts = { puts: 0, deletes: 0 };
  return {
    counts,
    get(key) { return map.get(key); },
    entries() { return map.entries(); },
    keys() { return map.keys(); },
    get size() { return map.size; },
    async put(key, value) { counts.puts += 1; map.set(key, structuredClone(value)); },
    async delete(key) { counts.deletes += 1; return map.delete(key); },
    async deleteMany(keys) {
      let count = 0;
      for (const key of keys) if (map.delete(key)) count += 1;
      return count;
    },
  };
}

function memoryHarness() {
  const tables = { builds: memoryTable(), jobs: memoryTable() };
  const domain = { table(name) { assert.ok(name in tables); return tables[name]; } };
  return { store: new JenkinsActivityStore(domain), tables, domain };
}

test('the persisted domain schema round-trips records and remains per-record', () => {
  assert.equal(ACTIVITY_DOMAIN.layout, 'per-record');
  assert.deepEqual(Object.keys(ACTIVITY_DOMAIN.tables).sort(), ['builds', 'jobs']);
  const buildSchema = ACTIVITY_DOMAIN.tables.builds.valueSchema;
  assert.equal(buildSchema.safeParse({ unexpected: true }).success, false);
  assert.equal(ACTIVITY_DOMAIN.tables.jobs.valueSchema.safeParse({ name: 'app', addedAt: 1 }).success, true);
});

test('a queued DSH release is promoted to one numbered build without losing its source', async () => {
  const h = memoryHarness();
  await h.store.trackJob('folder/app');
  await h.store.trackJob('folder/app');
  assert.deepEqual(h.store.trackedJobs(), ['folder/app']);
  assert.equal(h.tables.jobs.counts.puts, 1);
  for (const key of h.tables.jobs.keys()) assert.match(key, /^[a-zA-Z0-9_-]+$/u);

  await h.store.recordQueued({ tool: 'jenkins_release' }, {
    job: 'folder/app', queueId: 7, queueUrl: 'https://ci.example/job/folder/job/app/queue/item/7/',
    mode: 'single', role: 'single',
  });
  let active = h.store.activeRecords('folder/app');
  assert.equal(active.length, 1);
  assert.equal(active[0].status, 'QUEUED');
  assert.equal(active[0].number, null);
  assert.deepEqual(presentRecord(active[0]).source, {
    code: 'releaseSingle', local: true, automationTag: null,
  });

  await h.store.recordBuild(null, {
    job: 'folder/app', queueId: 7, queueUrl: active[0].queueUrl,
    build: {
      job: 'folder/app', number: 4, building: true, result: null,
      url: 'https://ci.example/job/folder/job/app/4/', timestamp: 1_000, duration: 0,
      displayName: '#4', fullDisplayName: 'folder/app #4', description: null,
    },
  });
  active = h.store.activeRecords('folder/app');
  assert.equal(active.length, 1);
  assert.equal(active[0].number, 4);
  assert.equal(active[0].status, 'RUNNING');
  assert.equal(active[0].trigger.mode, 'single');
  assert.equal(h.store.allRecords().length, 1, 'the temporary queue record is folded into the build record');
  for (const key of h.tables.builds.keys()) assert.match(key, /^[a-zA-Z0-9_-]+$/u);

  await h.store.setAutomationTag('folder/app', 4, 'written');
  const finished = {
    job: 'folder/app', number: 4, building: false, result: 'SUCCESS',
    url: 'https://ci.example/job/folder/job/app/4/', timestamp: 1_000, duration: 1_200,
    displayName: '#4', fullDisplayName: 'folder/app #4', description: '[DSH 自动发布] 由 DeepSeek Harness 自动触发',
  };
  await h.store.recordBuild(null, { job: 'folder/app', queueId: 7, build: finished });
  assert.equal(h.store.activeCount(), 0);
  assert.equal(h.store.activeRecords('folder/app').length, 0);
  const history = h.store.historyFor('folder/app');
  assert.equal(history.records.length, 1);
  assert.equal(history.records[0].status, 'SUCCESS');
  assert.equal(history.records[0].trigger.automationTag, 'written');
  assert.deepEqual(presentRecord(history.records[0]).source, {
    code: 'releaseSingle', local: true, automationTag: 'written',
  });

  const putsBefore = h.tables.builds.counts.puts;
  const revisionBefore = h.store.revision;
  await h.store.recordBuild(null, { job: 'folder/app', queueId: 7, build: finished });
  assert.equal(h.tables.builds.counts.puts, putsBefore, 'an unchanged poll does not rewrite durable state');
  assert.equal(h.store.revision, revisionBefore);
  assert.equal(await h.store.historyFor('folder/app').hasMore, false);
});

test('Jenkins history is classified from the local trigger, description marker, or cause', async () => {
  const h = memoryHarness();
  const base = {
    job: 'app', building: false, result: 'SUCCESS', url: 'https://ci.example/job/app/1/',
    timestamp: 10, duration: 5, displayName: '#1', fullDisplayName: 'app #1',
  };
  await h.store.syncBuilds('app', [
    {
      ...base, number: 3, result: 'FAILURE', description: null,
      causes: [{ className: 'hudson.model.Cause$UserIdCause', text: 'Started by user alice' }],
    },
    {
      ...base, number: 2, description: '[DSH 自动打包] 由 DeepSeek Harness 自动触发；成功后将自动部署',
      causes: [{ className: 'hudson.model.Cause$UserIdCause', text: 'Started by user alice' }],
    },
    {
      ...base, number: 1, result: 'UNSTABLE', description: null,
      causes: [{ className: 'hudson.model.Cause$SCMTriggerCause', text: 'Started by an SCM change' }],
    },
  ]);

  const rows = h.store.historyFor('app').records.map(presentRecord);
  assert.deepEqual(rows.map((row) => row.number), [3, 2, 1]);
  assert.deepEqual(rows.map((row) => row.source.code), ['manual', 'releaseBuild', 'other']);
  assert.equal(rows[1].source.local, false);
  assert.equal(rows[0].source.automationTag, null);
  assert.equal(rows[1].source.automationTag, 'written');
  assert.equal(describeRecordSource(rows[0]).code, 'manual');

  // A local trigger is authoritative even if Jenkins has a different marker.
  await h.store.trackJob('app');
  await h.store.recordQueued({ tool: 'jenkins_build' }, { job: 'app', queueId: 9, queueUrl: 'queue-url' });
  await h.store.recordBuild({ tool: 'jenkins_build' }, {
    job: 'app', queueId: 9,
    build: { ...base, number: 4, description: '[DSH 自动发布] this is only the persisted description' },
  });
  assert.deepEqual(presentRecord(h.store.historyFor('app').records[0]).source, {
    code: 'build', local: true, automationTag: null,
  });

  const putsBefore = h.tables.builds.counts.puts;
  const revisionBefore = h.store.revision;
  await h.store.syncBuilds('app', [
    { ...base, number: 4, description: '[DSH 自动发布] this is only the persisted description', causes: [] },
  ]);
  assert.equal(h.tables.builds.counts.puts, putsBefore);
  assert.equal(h.store.revision, revisionBefore);
});

test('history pages expose hasMore and queue cleanup never invents build rows', async () => {
  const h = memoryHarness();
  const builds = [];
  for (let number = 1; number <= 23; number += 1) {
    builds.push({
      number, job: 'app', building: false, result: number % 2 === 0 ? 'SUCCESS' : 'FAILURE',
      url: `https://ci.example/job/app/${number}/`, timestamp: number, duration: 1,
      displayName: `#${number}`, fullDisplayName: `app #${number}`, description: null, causes: [],
    });
  }
  await h.store.syncBuilds('app', builds);
  const page = h.store.historyFor('app', 20);
  assert.equal(page.records.length, 20);
  assert.equal(page.records[0].number, 23);
  assert.equal(page.records.at(-1).number, 4);
  assert.equal(page.hasMore, true);
  assert.equal(page.total, 23);

  await h.store.recordQueued({ tool: 'jenkins_build' }, { job: 'app', queueId: 5 });
  assert.equal(h.store.activeCount(), 1);
  await h.store.forgetQueue('app', 5);
  assert.equal(h.store.activeCount(), 0);
  assert.equal(h.store.historyFor('app', 20).records.length, 20);
  await h.store.setAutomationTag('app', 999, 'written');
});

test('local invocation identity follows a queued build to history without entering storage keys', async () => {
  const h = memoryHarness();
  const context = { tool: 'jenkins_release', callId: 'call_42:ptc:1' };
  await h.store.recordQueued(context, { job: 'app', queueId: 8, mode: 'single', role: 'single' });
  assert.equal(presentRecord(h.store.activeRecords('app')[0]).source.callId, context.callId);

  const running = {
    job: 'app', number: 2, building: true, result: null, url: 'https://ci.example/job/app/2/',
    timestamp: 10, duration: 0, displayName: '#2', fullDisplayName: 'app #2', description: null,
  };
  await h.store.recordBuild(context, { job: 'app', queueId: 8, build: running });
  assert.equal(presentRecord(h.store.activeRecords('app')[0]).source.callId, context.callId);

  await h.store.recordBuild({ tool: 'jenkins_release' }, {
    job: 'app', queueId: 8, build: { ...running, building: false, result: 'SUCCESS', duration: 800 },
  });
  const finished = presentRecord(h.store.historyFor('app').records[0]);
  assert.equal(finished.source.callId, context.callId, 'a later observation without a context keeps the local call id');
  for (const key of h.tables.builds.keys()) assert.match(key, /^[a-zA-Z0-9_-]+$/u);
});

test('identical Job names on different connections remain isolated while legacy rows stay readable', async () => {
  const h = memoryHarness();
  const build = (number) => ({
    job: 'app', number, building: false, result: 'SUCCESS', url: `https://ci.example/job/app/${number}/`,
    timestamp: 10, duration: 5, displayName: `#${number}`, fullDisplayName: `app #${number}`,
  });
  await h.store.syncBuilds('app', [build(1)], 'conn_alpha');
  await h.store.syncBuilds('app', [build(2)], 'conn_beta');
  assert.deepEqual(h.store.historyFor('app', 20, 'conn_alpha').records.map((record) => record.number), [1]);
  assert.deepEqual(h.store.historyFor('app', 20, 'conn_beta').records.map((record) => record.number), [2]);
  assert.deepEqual(h.store.historyFor('app').records, []);

  await h.store.recordQueued({ tool: 'jenkins_build', connectionId: 'conn_alpha' }, { job: 'app', queueId: 9 });
  assert.equal(h.store.activeRecords('app', 'conn_alpha').length, 1);
  assert.equal(h.store.activeRecords('app', 'conn_beta').length, 0);
  assert.equal(presentRecord(h.store.activeRecords('app', 'conn_alpha')[0]).connectionId, 'conn_alpha');
  assert.equal(h.store.activeCount(), 1);
  assert.equal(h.store.activeCount('conn_beta'), 0);
  await h.store.forgetQueue('app', 9, 'conn_alpha');
  assert.equal(h.store.activeCount(), 0);

  // Records written by the previous single-connection version have no connectionId
  // and no scoped key; they belong to the migrated legacy connection.
  h.tables.builds.put(buildRecordKey('legacy-app', 7), {
    job: 'legacy-app', number: 7, queueId: null, queueUrl: null, status: 'SUCCESS', building: false,
    result: 'SUCCESS', url: null, timestamp: null, queuedAt: null, duration: null, displayName: null,
    fullDisplayName: null, description: null, causes: [], trigger: null, updatedAt: 1,
  });
  const legacy = h.store.historyFor('legacy-app');
  assert.equal(legacy.records.length, 1);
  assert.equal(presentRecord(legacy.records[0]).connectionId, 'legacy');
  const legacyKey = buildRecordKey('legacy-app', 7);
  assert.equal(legacyKey.startsWith('b_7_'), true);
  assert.match(legacyKey, /^b_7_[A-Za-z0-9_-]+$/u);
  assert.ok(h.tables.builds.get(legacyKey) !== undefined);
});
