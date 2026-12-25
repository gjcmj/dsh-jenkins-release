import assert from 'node:assert/strict';
import test from 'node:test';

import { JenkinsError } from '../lib/jenkins-client.js';
import { AUTOMATION_MARKERS, JenkinsRuntime, TOKEN_RECORD_KEY, tokenRecordKey } from '../lib/runtime.js';
import { isValidCredentialKey } from '../lib/credential-key.js';
import { MockJenkins } from './helpers/mock-jenkins.mjs';

const INITIAL = {
  schemaVersion: 1, connections: [], targets: [],
  baseUrl: '', username: '', buildJob: '', deployJob: '', deployBuildParam: 'BUILD_NUMBER',
  waitTimeoutMs: 1_800_000, pollIntervalMs: 3_000, requestTimeoutMs: 20_000,
};

function makeHarness(overrides = {}) {
  const values = { ...INITIAL, ...(overrides.values ?? {}) };
  const config = {};
  for (const key of Object.keys(INITIAL)) config[key] = { get: () => values[key] };
  const records = new Map(overrides.records ?? []);
  const calls = { edits: [], tokenReads: 0, tokenModifies: [], tokenDeletes: 0, describe: 0 };
  const credentials = {
    async readRecord(key) {
      assert.equal(isValidCredentialKey(key), true, `DSH rejects credential key ${key}`);
      calls.tokenReads += 1;
      return records.get(key);
    },
    async describeRecord(key) {
      assert.equal(isValidCredentialKey(key), true, `DSH rejects credential key ${key}`);
      calls.describe += 1;
      const record = records.get(key);
      return { configured: record !== undefined, kind: record?.kind, writable: true };
    },
    async modifyRecord(key, mutate) {
      assert.equal(isValidCredentialKey(key), true, `DSH rejects credential key ${key}`);
      const current = records.get(key);
      const next = await mutate(current);
      if (next !== undefined) records.set(key, next);
      calls.tokenModifies.push({ key, record: next });
      return next ?? current;
    },
    async deleteRecord(key) {
      assert.equal(isValidCredentialKey(key), true, `DSH rejects credential key ${key}`);
      calls.tokenDeletes += 1;
      records.delete(key);
    },
  };
  const entry = { id: 'dsh-jenkins' };
  const configEditor = overrides.configEditor ?? {
    async edit(target, change) {
      assert.equal(target, entry);
      const candidate = change({ ...values });
      calls.edits.push(candidate);
      Object.assign(values, candidate);
    },
  };
  const ctx = { fiber: { entry }, configEditor, credentials };
  return { runtime: new JenkinsRuntime(ctx, config), values, records, calls, ctx, credentials, configEditor };
}

function sampleSettings({ connection = {}, target = {} } = {}) {
  return {
    connections: [{
      id: 'conn_main', name: '生产 Jenkins', baseUrl: ' https://ci.example.com/jenkins/ ',
      username: ' alice ', ...connection,
    }],
    targets: [{
      id: 'target_main', name: '主站', connectionId: 'conn_main',
      buildJob: ' folder/backend ', deployJob: 'folder/backend-deploy', deployBuildParam: ' BUILD_NUMBER ',
      workspacePaths: [], ...target,
    }],
  };
}

test('structured settings save connections and projects and store each token only in its credential record', async () => {
  const h = makeHarness();
  const initial = await h.runtime.getSettingsView();
  assert.equal(initial.configured, false);
  assert.deepEqual(initial.connections, [], 'an empty legacy-shaped config must not project a fake default connection');
  assert.deepEqual(initial.targets, [], 'an empty legacy-shaped config must not project a fake default project');

  const token = 'test-token-DO-NOT-LEAK-123';
  const saved = await h.runtime.saveSettings(sampleSettings({
    connection: { apiToken: ` ${token} ` },
    target: { workspacePaths: ['/Users/ky/Projects/Main/'] },
  }));
  assert.equal(saved.connections[0].baseUrl, 'https://ci.example.com/jenkins');
  assert.equal(saved.connections[0].username, 'alice');
  assert.equal(saved.connections[0].apiTokenConfigured, true);
  assert.equal(saved.connections[0].configured, true);
  assert.equal(saved.targets[0].buildJob, 'folder/backend');
  assert.equal(saved.targets[0].deployJob, 'folder/backend-deploy');
  assert.equal(saved.targets[0].deployBuildParam, 'BUILD_NUMBER');
  assert.deepEqual(saved.targets[0].workspacePaths, ['/Users/ky/Projects/Main']);
  assert.equal(saved.targets[0].configured, true);
  assert.equal(saved.configured, true);
  assert.ok(!JSON.stringify(saved).includes(token), 'settings view must never contain the token');
  assert.equal(h.values.schemaVersion, 2);
  assert.equal(h.values.connections[0].baseUrl, 'https://ci.example.com/jenkins');
  assert.equal(h.values.targets[0].buildJob, 'folder/backend');
  assert.equal(h.values.baseUrl, '');
  const key = tokenRecordKey('conn_main');
  assert.equal(key, 'dsh-jenkins/connection-636f6e6e5f6d61696e-token');
  assert.equal(isValidCredentialKey(key), true);
  assert.deepEqual(h.records.get(key), { kind: 'api-key', key: token });
  assert.equal(h.records.has(TOKEN_RECORD_KEY), false);

  // A blank token draft keeps the stored token and does not rewrite credentials.
  const kept = await h.runtime.saveSettings(sampleSettings());
  assert.equal(kept.connections[0].configured, true);
  assert.equal(h.calls.tokenModifies.length, 1);
  assert.deepEqual(h.records.get(key), { kind: 'api-key', key: token });

  // A new draft rotates only that connection's record without returning either value.
  const rotated = 'rotated-token-456';
  const changed = await h.runtime.saveSettings(sampleSettings({ connection: { apiToken: rotated } }));
  assert.equal(changed.connections[0].configured, true);
  assert.equal(h.calls.tokenModifies.length, 2);
  assert.deepEqual(h.records.get(key), { kind: 'api-key', key: rotated });
  assert.ok(!JSON.stringify(changed).includes(rotated));
  assert.ok(!JSON.stringify(changed).includes(token));

  // Clearing removes only the token; fields remain and can still be read without a token.
  const cleared = await h.runtime.saveSettings(sampleSettings({ connection: { clearApiToken: true } }));
  assert.equal(cleared.connections[0].apiTokenConfigured, false);
  assert.equal(cleared.connections[0].configured, false);
  assert.equal(cleared.connections[0].baseUrl, 'https://ci.example.com/jenkins');
  assert.equal(cleared.connections[0].username, 'alice');
  assert.equal(cleared.configured, false);
  assert.equal(h.records.has(key), false);
});

test('invalid structured settings are rejected before any config or token write', async () => {
  const h = makeHarness();
  const base = sampleSettings({ connection: { apiToken: 'valid-token' } });
  await h.runtime.saveSettings(base);
  const beforeEdits = h.calls.edits.length;
  const beforeModifies = h.calls.tokenModifies.length;
  const beforeRecords = new Map(h.records);

  const expectCode = async (input, code) => {
    await assert.rejects(h.runtime.saveSettings(input), (error) => {
      assert.ok(error instanceof JenkinsError);
      assert.equal(error.code, code);
      return true;
    });
  };
  const withConnection = (connection) => ({ ...structuredClone(base), connections: [{ ...structuredClone(base.connections[0]), ...connection }] });
  const withTarget = (target) => ({ ...structuredClone(base), targets: [{ ...structuredClone(base.targets[0]), ...target }] });
  await expectCode(withConnection({ baseUrl: 'ftp://ci.example.com' }), 'JENKINS_INVALID_URL');
  await expectCode(withConnection({ baseUrl: 'https://alice:secret@ci.example.com' }), 'JENKINS_INVALID_URL');
  await expectCode(withConnection({ username: 'bad:name' }), 'JENKINS_INVALID_USERNAME');
  await expectCode(withConnection({ apiToken: 'bad\nsecret' }), 'JENKINS_INVALID_TOKEN');
  await expectCode(withConnection({ apiToken: 'new-token', clearApiToken: true }), 'JENKINS_INVALID_ARGUMENT');
  await expectCode(withConnection({ clearApiToken: 'yes' }), 'JENKINS_INVALID_ARGUMENT');
  await expectCode(withConnection({ surprise: true }), 'JENKINS_INVALID_ARGUMENT');
  await expectCode(withConnection({ name: '' }), 'JENKINS_INVALID_ARGUMENT');
  const duplicateName = structuredClone(base);
  duplicateName.connections.push({ ...structuredClone(base.connections[0]), id: 'conn_other' });
  await expectCode(duplicateName, 'JENKINS_INVALID_ARGUMENT');
  await expectCode(withConnection({ id: '../bad' }), 'JENKINS_INVALID_ARGUMENT');
  await expectCode(withTarget({ buildJob: 'folder//app' }), 'JENKINS_INVALID_JOB');
  await expectCode(withTarget({ deployJob: 'folder/../app' }), 'JENKINS_INVALID_JOB');
  await expectCode(withTarget({ deployBuildParam: 'bad\nparam' }), 'JENKINS_INVALID_PARAMETER');
  await expectCode(withTarget({ connectionId: 'conn_missing' }), 'JENKINS_INVALID_ARGUMENT');
  await expectCode(withTarget({ workspacePaths: ['relative/path'] }), 'JENKINS_INVALID_ARGUMENT');
  await expectCode(withTarget({ name: '' }), 'JENKINS_INVALID_ARGUMENT');
  await expectCode({ ...structuredClone(base), surprise: true }, 'JENKINS_INVALID_ARGUMENT');
  await expectCode({ connections: base.connections }, 'JENKINS_INVALID_ARGUMENT');

  assert.equal(h.calls.edits.length, beforeEdits);
  assert.equal(h.calls.tokenModifies.length, beforeModifies);
  assert.deepEqual(h.records, beforeRecords);
});

test('a config-editor failure prevents token writes and reports the save failure', async () => {
  const h = makeHarness({
    configEditor: {
      async edit() { throw new Error('profile layer is read-only'); },
    },
  });
  await assert.rejects(
    h.runtime.saveSettings(sampleSettings({ connection: { apiToken: 'never-stored' } })),
    (error) => {
      assert.ok(error instanceof JenkinsError);
      assert.equal(error.code, 'JENKINS_CONFIG_SAVE_FAILED');
      assert.match(error.message, /read-only/u);
      assert.ok(!error.message.includes('never-stored'));
      return true;
    },
  );
  assert.equal(h.records.size, 0);
  assert.equal(h.calls.tokenModifies.length, 0);
});

test('a persisted invalid legacy manual edit is visible safely and can be replaced by structured settings', async () => {
  const h = makeHarness({
    values: {
      baseUrl: 'not a URL', username: 'bad:name',
      buildJob: 'folder//app', deployJob: 'folder/../deploy',
    },
  });
  const broken = await h.runtime.getSettingsView();
  assert.equal(broken.configured, false);
  assert.equal(broken.connections[0].baseUrlValid, false);
  assert.equal(broken.connections[0].usernameValid, false);
  assert.equal(broken.connections[0].baseUrl, 'not a URL');
  assert.equal(broken.connections[0].username, 'bad:name');
  assert.equal(broken.targets[0].buildJobValid, false);
  assert.equal(broken.targets[0].deployJobValid, false);

  const saved = await h.runtime.saveSettings(sampleSettings({ connection: { apiToken: 'repair-token' } }));
  assert.equal(saved.configured, true);
  assert.equal(saved.connections[0].baseUrlValid, true);
  assert.equal(saved.connections[0].usernameValid, true);
  assert.equal(saved.connections[0].baseUrl, 'https://ci.example.com/jenkins');
  assert.equal(saved.connections[0].username, 'alice');
  assert.equal(saved.targets[0].buildJob, 'folder/backend');
  assert.equal(saved.targets[0].deployJob, 'folder/backend-deploy');
  assert.equal(h.records.get(tokenRecordKey('conn_main'))?.key, 'repair-token');
});

test('empty legacy fields do not create placeholder entries, and a conversation sees no projects', async () => {
  const h = makeHarness({ values: { deployBuildParam: 'CUSTOM_NUMBER' } });
  const view = await h.runtime.getSettingsView();
  assert.deepEqual(view.connections, []);
  assert.deepEqual(view.targets, []);
  assert.equal(view.configured, false);
  const targetView = await h.runtime.getSessionTargetView({ sessionId: 'session-empty' });
  assert.equal(targetView.target, null);
  assert.equal(targetView.reason, 'JENKINS_NO_TARGETS');
  assert.deepEqual(targetView.targets, []);
});

test('migrating legacy settings keeps the old token key and makes the legacy project usable without a rewrite', async () => {
  const h = makeHarness({
    values: { baseUrl: 'https://ci.example.com', username: 'alice', buildJob: 'app-build', deployJob: '' },
    records: [[TOKEN_RECORD_KEY, { kind: 'api-key', key: 'legacy-token' }]],
  });
  const before = await h.runtime.getSettingsView();
  assert.equal(before.configured, true);
  assert.equal(before.connections[0].id, 'legacy');
  assert.equal(before.connections[0].configured, true);
  assert.deepEqual(h.runtime.limits(), {
    waitTimeoutMs: 1_800_000, maxWaitSeconds: 1800, pollIntervalMs: 3_000, requestTimeoutMs: 20_000,
  });

  const saved = await h.runtime.saveSettings({
    connections: [{ id: 'legacy', name: '旧连接', baseUrl: before.connections[0].baseUrl, username: before.connections[0].username }],
    targets: [{
      id: 'legacy', name: '旧项目', connectionId: 'legacy', buildJob: before.targets[0].buildJob,
      deployJob: before.targets[0].deployJob, deployBuildParam: 'BUILD_NUMBER', workspacePaths: [],
    }],
  });
  assert.equal(saved.configured, true);
  assert.equal(saved.connections[0].id, 'legacy');
  assert.equal(h.values.schemaVersion, 2);
  assert.equal(h.values.targets[0].buildJob, 'app-build');
  assert.deepEqual(h.records.get(TOKEN_RECORD_KEY), { kind: 'api-key', key: 'legacy-token' });
  assert.equal(h.calls.tokenModifies.length, 0);
});

test('overview explains how to configure an incomplete installation instead of making a request', async () => {
  const h = makeHarness({ values: { baseUrl: 'https://ci.example.invalid', username: 'alice' } });
  const result = await h.runtime.runOverview({});
  assert.equal(result.configured, false);
  assert.match(result.message, /设置 → Jenkins/u);
  assert.equal(h.calls.tokenReads, 1);
  // Missing build/deploy defaults are not required for a connection-only configuration.
  await assert.rejects(h.runtime.runBuild({ job: '' }), (error) => {
    assert.ok(error instanceof JenkinsError);
    assert.equal(error.code, 'JENKINS_JOB_REQUIRED');
    return true;
  });
});

test('release requires a default build job but accepts a blank or same-name deploy job', async () => {
  const h = makeHarness({ values: { baseUrl: 'https://ci.example.invalid', username: 'alice' } });
  await assert.rejects(h.runtime.runRelease({}), (error) => {
    assert.ok(error instanceof JenkinsError);
    assert.equal(error.code, 'JENKINS_JOB_REQUIRED');
    assert.match(error.message, /打包 Job/u);
    assert.doesNotMatch(error.message, /同时配置/u);
    return true;
  });

  // A blank deploy job reaches the connection check instead of complaining
  // about a missing second job. A same-name deploy job and its ignored build
  // number parameter behave the same way.
  const connectionOnly = makeHarness({
    values: { baseUrl: 'https://ci.example.invalid', username: 'alice', buildJob: 'app-build' },
  });
  await assert.rejects(connectionOnly.runtime.runRelease({}), (error) => {
    assert.ok(error instanceof JenkinsError);
    assert.equal(error.code, 'JENKINS_NOT_CONFIGURED');
    return true;
  });
  const sameJob = makeHarness({
    values: {
      baseUrl: 'https://ci.example.invalid', username: 'alice',
      buildJob: 'folder/app-build', deployJob: 'folder/app-build', deployBuildParam: 'bad\nparam',
    },
  });
  await assert.rejects(sameJob.runtime.runRelease({}), (error) => {
    assert.ok(error instanceof JenkinsError);
    assert.equal(error.code, 'JENKINS_NOT_CONFIGURED');
    return true;
  });
});

test('runtime writes distinct DSH automatic markers for direct builds, single-job releases, and both two-stage jobs', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    server.addJob({ name: 'app-build', outcome: 'SUCCESS' });
    server.addJob({ name: 'app-deploy', parameters: ['BUILD_NUMBER'], outcome: 'SUCCESS' });
    const h = makeHarness({
      values: {
        baseUrl: server.origin,
        username: 'alice',
        buildJob: 'app-build',
        deployJob: '',
        deployBuildParam: '',
      },
      records: [[TOKEN_RECORD_KEY, { kind: 'api-key', key: 'test-api-token' }]],
    });

    const direct = await h.runtime.runBuild({ job: 'app-build', wait: true, timeoutSeconds: 10 });
    assert.equal(direct.ok, true);
    assert.equal(direct.build.description, AUTOMATION_MARKERS.build);
    assert.equal(direct.automationTag.applied, true);
    assert.equal(server.jobs.get('app-build').builds.get(1).description, AUTOMATION_MARKERS.build);

    const single = await h.runtime.runRelease({ timeoutSeconds: 10 });
    assert.equal(single.ok, true);
    assert.equal(single.mode, 'single');
    assert.equal(single.build.build.number, 2);
    assert.equal(single.build.build.description, AUTOMATION_MARKERS.releaseSingle);
    assert.equal(single.build.automationTag.applied, true);
    assert.equal(server.jobs.get('app-build').builds.get(2).description, AUTOMATION_MARKERS.releaseSingle);

    // Reconfigure only the in-memory fake's values to represent a separate
    // deploy job; config edit persistence is covered by earlier tests.
    h.values.deployJob = 'app-deploy';
    h.values.deployBuildParam = 'BUILD_NUMBER';
    const twoStage = await h.runtime.runRelease({ timeoutSeconds: 10 });
    assert.equal(twoStage.ok, true);
    assert.equal(twoStage.mode, 'two-stage');
    assert.equal(twoStage.build.build.number, 3);
    assert.equal(twoStage.build.build.description, AUTOMATION_MARKERS.releaseBuild);
    assert.equal(twoStage.build.automationTag.applied, true);
    assert.equal(twoStage.deploy.build.description, AUTOMATION_MARKERS.releaseDeploy(3));
    assert.equal(twoStage.deploy.automationTag.applied, true);
    assert.equal(server.jobs.get('app-build').builds.get(3).description, AUTOMATION_MARKERS.releaseBuild);
    assert.equal(server.jobs.get('app-deploy').builds.get(1).description, AUTOMATION_MARKERS.releaseDeploy(3));
  } finally {
    await server.close();
  }
});

test('configuration-only defaults expose safe time limits', () => {
  const h = makeHarness({ values: { waitTimeoutMs: 123_000, pollIntervalMs: 250, requestTimeoutMs: 5_000 } });
  assert.deepEqual(h.runtime.limits(), {
    waitTimeoutMs: 123_000,
    maxWaitSeconds: 123,
    pollIntervalMs: 250,
    requestTimeoutMs: 5_000,
  });
});

test('multiple connections keep independent tokens and removing a connection removes only its own token', async () => {
  const h = makeHarness();
  const document = {
    connections: [
      { id: 'conn_a', name: 'Alpha', baseUrl: 'https://alpha.example.com', username: 'alice', apiToken: 'token-alpha' },
      { id: 'conn_b', name: 'Beta', baseUrl: 'https://beta.example.com', username: 'bob', apiToken: 'token-beta' },
    ],
    targets: [
      { id: 'target_a', name: 'Alpha Web', connectionId: 'conn_a', buildJob: 'app-a', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: ['/work/a'] },
      { id: 'target_b', name: 'Beta Web', connectionId: 'conn_b', buildJob: 'app-b', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: ['/work/b'] },
    ],
  };
  const saved = await h.runtime.saveSettings(document);
  assert.equal(saved.connections.length, 2);
  assert.equal(saved.targets.length, 2);
  assert.equal(saved.connections[0].configured, true);
  assert.equal(saved.connections[1].configured, true);
  assert.deepEqual(h.records.get(tokenRecordKey('conn_a')), { kind: 'api-key', key: 'token-alpha' });
  assert.deepEqual(h.records.get(tokenRecordKey('conn_b')), { kind: 'api-key', key: 'token-beta' });
  assert.equal(h.records.has(TOKEN_RECORD_KEY), false);
  assert.ok(!JSON.stringify(saved).includes('token-alpha'));
  assert.ok(!JSON.stringify(saved).includes('token-beta'));

  // Rotating only Alpha leaves Beta's credential untouched.
  const rotated = structuredClone(document);
  rotated.connections[0].apiToken = 'token-alpha-2';
  await h.runtime.saveSettings(rotated);
  assert.deepEqual(h.records.get(tokenRecordKey('conn_a')), { kind: 'api-key', key: 'token-alpha-2' });
  assert.deepEqual(h.records.get(tokenRecordKey('conn_b')), { kind: 'api-key', key: 'token-beta' });

  // Removing Beta and its project deletes only Beta's token; Alpha remains configured.
  const withoutBeta = structuredClone(rotated);
  withoutBeta.connections = withoutBeta.connections.filter((item) => item.id === 'conn_a');
  withoutBeta.targets = withoutBeta.targets.filter((item) => item.id === 'target_a');
  const remaining = await h.runtime.saveSettings(withoutBeta);
  assert.equal(remaining.connections.length, 1);
  assert.equal(remaining.targets.length, 1);
  assert.equal(remaining.connections[0].configured, true);
  assert.deepEqual(h.records.get(tokenRecordKey('conn_a')), { kind: 'api-key', key: 'token-alpha-2' });
  assert.equal(h.records.has(tokenRecordKey('conn_b')), false);
});
