import assert from 'node:assert/strict';
import test from 'node:test';

import { JenkinsActivityStore, presentRecord } from '../lib/activity-store.js';
import { JenkinsRuntime, TOKEN_RECORD_KEY } from '../lib/runtime.js';
import { MockJenkins } from './helpers/mock-jenkins.mjs';

function memoryDomain() {
  const tables = new Map();
  return {
    table(name) {
      if (!tables.has(name)) tables.set(name, new Map());
      const map = tables.get(name);
      return {
        get(key) { return map.get(key); },
        entries() { return map.entries(); },
        keys() { return map.keys(); },
        get size() { return map.size; },
        async put(key, value) { map.set(key, structuredClone(value)); },
        async delete(key) { return map.delete(key); },
        async deleteMany(keys) {
          let count = 0;
          for (const key of keys) if (map.delete(key)) count += 1;
          return count;
        },
      };
    },
  };
}

function makeHarness(server, overrides = {}) {
  const initial = {
    baseUrl: server.origin,
    username: 'alice',
    buildJob: 'app-build',
    deployJob: '',
    deployBuildParam: 'BUILD_NUMBER',
    waitTimeoutMs: 30_000,
    pollIntervalMs: 50,
    requestTimeoutMs: 5_000,
  };
  const values = { ...initial, ...overrides };
  const config = {};
  for (const key of Object.keys(initial)) config[key] = { get: () => values[key] };
  const records = new Map([[TOKEN_RECORD_KEY, { kind: 'api-key', key: 'test-api-token' }]]);
  const credentials = {
    async readRecord(key) { return records.get(key); },
    async describeRecord(key) {
      return { configured: records.has(key), kind: records.get(key)?.kind, writable: true };
    },
  };
  const activity = new JenkinsActivityStore(memoryDomain());
  const runtime = new JenkinsRuntime({
    fiber: { entry: { id: 'dsh-jenkins' } }, configEditor: {}, credentials,
  }, config, { activity });
  return { runtime, activity, values };
}

async function waitFor(predicate, timeoutMs = 3_000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await predicate();
    if (value) return value;
    if (Date.now() > deadline) throw new Error('timed out waiting for activity state');
    await new Promise((resolve) => setTimeout(resolve, 12));
  }
}

test('a running build is visible in durable activity before the tool finishes', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    server.addJob({ name: 'app-build', queuePolls: 1, buildPolls: 7, outcome: 'SUCCESS' });
    const { runtime } = makeHarness(server);
    let settled = false;
    const pending = runtime.runBuild({ job: 'app-build', timeoutSeconds: 5, callId: 'call-build-1' });
    void pending.then(() => { settled = true; }, () => { settled = true; });

    const mid = await waitFor(async () => {
      const snapshot = await runtime.getActivitySnapshot({ job: 'app-build' });
      return snapshot.active[0]?.status === 'RUNNING' ? snapshot : undefined;
    });
    assert.equal(settled, false, 'the tool is still waiting while the sidebar sees the running build');
    assert.equal(mid.activeCount, 1);
    assert.equal(mid.active.length, 1);
    assert.equal(mid.active[0].number, 1);
    assert.equal(mid.active[0].status, 'RUNNING');
    assert.equal(mid.active[0].source.code, 'build');
    assert.equal(mid.active[0].source.local, true);
    assert.equal(mid.active[0].source.callId, 'call-build-1');
    assert.equal(mid.history.length, 0);

    const result = await pending;
    assert.equal(result.status, 'SUCCESS');
    const finished = await runtime.getActivitySnapshot({ job: 'app-build' });
    assert.equal(finished.activeCount, 0);
    assert.equal(finished.history.length, 1);
    assert.equal(finished.history[0].status, 'SUCCESS');
    assert.equal(finished.history[0].number, 1);
    assert.deepEqual(finished.history[0].source, {
      code: 'build', local: true, automationTag: 'written', callId: 'call-build-1',
    });
    assert.equal(finished.history[0].description, '[DSH 自动构建] 由 DeepSeek Harness 自动触发，非人工操作');
  } finally {
    await server.close();
  }
});

test('two-stage releases record both jobs with distinct source codes and tags', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    server.addJob({ name: 'app-build', buildPolls: 1, outcome: 'SUCCESS' });
    server.addJob({
      name: 'app-deploy', parameters: ['BUILD_NUMBER'], queuePolls: 1, buildPolls: 1, outcome: 'SUCCESS',
    });
    const { runtime, activity } = makeHarness(server, { deployJob: 'app-deploy' });
    const result = await runtime.runRelease({ timeoutSeconds: 5, callId: 'call-release-1' });
    assert.equal(result.ok, true);
    assert.equal(result.mode, 'two-stage');
    assert.deepEqual(activity.trackedJobs().sort(), ['app-build', 'app-deploy']);

    const build = await runtime.getActivitySnapshot({ job: 'app-build' });
    assert.equal(build.history.length, 1);
    assert.equal(build.history[0].number, 1);
    assert.deepEqual(build.history[0].source, {
      code: 'releaseBuild', local: true, automationTag: 'written', callId: 'call-release-1',
    });
    assert.match(build.history[0].description, /^\[DSH 自动打包\]/u);

    const deploy = await runtime.getActivitySnapshot({ job: 'app-deploy' });
    assert.equal(deploy.history.length, 1);
    assert.equal(deploy.history[0].number, 1);
    assert.deepEqual(deploy.history[0].source, {
      code: 'releaseDeploy', local: true, automationTag: 'written', callId: 'call-release-1',
    });
    assert.match(deploy.history[0].description, /^\[DSH 自动部署\].*#1/u);
    assert.equal(build.activeCount, 0, 'the global active count is zero once both stages settle');
  } finally {
    await server.close();
  }
});

test('wait=false stays queued and a refresh promotes it to a running build', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    const job = server.addJob({ name: 'app-build', buildPolls: 4, outcome: 'SUCCESS' });
    const { runtime } = makeHarness(server);
    const receipt = await runtime.runBuild({ job: 'app-build', wait: false });
    assert.equal(receipt.status, 'QUEUED');
    let snapshot = await runtime.getActivitySnapshot({ job: 'app-build' });
    assert.equal(snapshot.active.length, 1);
    assert.equal(snapshot.active[0].status, 'QUEUED');
    assert.equal(snapshot.active[0].number, null);

    snapshot = await runtime.refreshActivity({ job: 'app-build' });
    assert.equal(snapshot.active.length, 1);
    assert.equal(snapshot.active[0].status, 'RUNNING');
    assert.equal(Number.isSafeInteger(snapshot.active[0].number), true);
    assert.equal(snapshot.active[0].number, 1);
    assert.equal(snapshot.active[0].queueId, receipt.queueId);
    assert.equal(snapshot.active[0].source.code, 'build');
    assert.equal(job.builds.get(1).building, true);
  } finally {
    await server.close();
  }
});

test('refresh merges manual Jenkins history and keeps cached rows when Jenkins fails', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    server.addJob({ name: 'app-build' });
    const before = Date.now();
    server.seedBuild('app-build', {
      number: 1, outcome: 'SUCCESS', timestamp: before - 30_000, duration: 2_000,
      causeText: 'Started by user alice',
    });
    server.seedBuild('app-build', {
      number: 2, outcome: 'FAILURE', timestamp: before - 20_000, duration: 3_000,
      description: '[DSH 自动打包] 由 DeepSeek Harness 自动触发；成功后将自动部署',
      causeText: 'Started by user alice',
    });
    server.seedBuild('app-build', {
      number: 3, outcome: 'UNSTABLE', timestamp: before - 10_000, duration: 4_000,
      causeClass: 'hudson.model.Cause$SCMTriggerCause', causeText: 'Started by an SCM change',
    });
    server.seedBuild('app-build', {
      number: 4, building: true, outcome: 'SUCCESS', timestamp: Date.now() - 1_000, duration: null,
      causeText: 'Started by user alice',
    });
    const { runtime } = makeHarness(server);
    let snapshot = await runtime.refreshActivity({ job: 'app-build' });
    assert.equal(snapshot.configured, true);
    assert.equal(snapshot.jobUrl, `${server.origin}/job/app-build/`);
    assert.equal(snapshot.sync.ok, true);
    assert.equal(typeof snapshot.sync.lastSuccessAt, 'number');
    assert.equal(snapshot.active.length, 1);
    assert.equal(snapshot.active[0].number, 4);
    assert.equal(snapshot.active[0].status, 'RUNNING');
    assert.equal(snapshot.activeCount, 1);
    assert.deepEqual(snapshot.history.map((row) => row.number), [3, 2, 1]);
    assert.deepEqual(snapshot.history.map((row) => row.source.code), ['other', 'releaseBuild', 'manual']);
    assert.equal(snapshot.hasMore, false);

    await runtime.refreshActivity({ job: 'app-build' });
    snapshot = await runtime.getActivitySnapshot({ job: 'app-build' });
    assert.equal(snapshot.history.length, 3, 'polling history does not duplicate builds');

    assert.equal(snapshot.limits.default, 20);
    await assert.rejects(runtime.refreshActivity({ job: 'app-build', limit: 19 }), (error) => {
      assert.equal(error.code, 'JENKINS_INVALID_ARGUMENT');
      return true;
    });

    const lastSuccessAt = snapshot.sync.lastSuccessAt;
    server.apiToken = 'a-new-token-the-plugin-does-not-have';
    const failed = await runtime.refreshActivity({ job: 'app-build' });
    assert.equal(failed.sync.ok, false);
    assert.equal(failed.sync.error.code, 'JENKINS_AUTH_FAILED');
    assert.equal(failed.sync.lastSuccessAt, lastSuccessAt);
    assert.equal(failed.history.length, 3, 'a failed refresh leaves the cached history visible');
    assert.equal(failed.activeCount, 1, 'the last known active state remains visible during an error');
    assert.equal(presentRecord(failed.history[0]).source.code, 'other');
  } finally {
    await server.close();
  }
});
