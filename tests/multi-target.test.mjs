import assert from 'node:assert/strict';
import test from 'node:test';

import { JenkinsActivityStore } from '../lib/activity-store.js';
import { JenkinsBindingStore } from '../lib/binding-store.js';
import { JenkinsError } from '../lib/jenkins-client.js';
import { JenkinsRuntime, tokenRecordKey } from '../lib/runtime.js';
import { MockJenkins } from './helpers/mock-jenkins.mjs';

function memoryDomain() {
  const tables = new Map();
  return {
    tables,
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

function makeHarness(server, { connections, targets } = {}) {
  const values = {
    schemaVersion: 2,
    connections: connections ?? [
      { id: 'conn_web', name: 'Web Jenkins', baseUrl: server.origin, username: 'alice' },
      { id: 'conn_admin', name: 'Admin Jenkins', baseUrl: server.origin, username: 'alice' },
    ],
    targets: targets ?? [
      { id: 'target_web', name: 'Web 主站', connectionId: 'conn_web', buildJob: 'web-build', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: ['/work/web'] },
      { id: 'target_admin', name: 'Admin 后台', connectionId: 'conn_admin', buildJob: 'admin-build', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: ['/work/admin'] },
    ],
    waitTimeoutMs: 30_000, pollIntervalMs: 50, requestTimeoutMs: 5_000,
  };
  const config = {};
  for (const key of Object.keys(values)) config[key] = { get: () => values[key] };
  const records = new Map([
    [tokenRecordKey('conn_web'), { kind: 'api-key', key: 'test-api-token' }],
    [tokenRecordKey('conn_admin'), { kind: 'api-key', key: 'test-api-token' }],
  ]);
  const credentials = {
    async readRecord(key) { return records.get(key); },
    async describeRecord(key) { return { configured: records.has(key), kind: records.get(key)?.kind, writable: true }; },
  };
  const activityDomain = memoryDomain();
  const bindingDomain = memoryDomain();
  const activity = new JenkinsActivityStore(activityDomain);
  const bindings = new JenkinsBindingStore(bindingDomain);
  const runtime = new JenkinsRuntime({ fiber: { entry: { id: 'dsh-jenkins' } }, credentials, configEditor: {} }, config, { activity, bindings });
  return { runtime, values, records, activity, bindings, activityDomain, bindingDomain };
}

test('multiple projects remain unbound until the user selects one; workspace matching is exact and persisted', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    const h = makeHarness(server);
    const view = await h.runtime.getSettingsView();
    assert.equal(view.connections.length, 2);
    assert.equal(view.targets.length, 2);
    assert.equal(view.configured, true);
    assert.equal(view.targets[0].configured, true);
    assert.equal(view.targets[1].configured, true);

    const unbound = await h.runtime.getActivitySnapshot({ sessionId: 'session-unbound' });
    assert.equal(unbound.target, null);
    assert.equal(unbound.targetRequired, true);
    assert.equal(unbound.reason, 'JENKINS_TARGET_REQUIRED');
    assert.deepEqual(unbound.targets.map((item) => item.name), ['Web 主站', 'Admin 后台']);
    const overviewUnbound = await h.runtime.runOverview({ sessionId: 'session-unbound' });
    assert.equal(overviewUnbound.configured, false);
    assert.equal(overviewUnbound.reason, 'JENKINS_TARGET_REQUIRED');
    assert.equal(overviewUnbound.targets.length, 2);
    await assert.rejects(h.runtime.runRelease({ sessionId: 'session-unbound' }), (error) => {
      assert.ok(error instanceof JenkinsError);
      assert.equal(error.code, 'JENKINS_TARGET_REQUIRED');
      return true;
    });

    await h.runtime.setSessionTarget({ sessionId: 'session-a', targetId: 'target_web' });
    await h.runtime.setSessionTarget({ sessionId: 'session-a', targetId: 'target_web' });
    await h.runtime.setSessionTarget({ sessionId: 'session-b', targetId: 'target_admin' });
    assert.equal(h.bindings.targetFor('session-a'), 'target_web');
    assert.equal(h.bindings.targetFor('session-b'), 'target_admin');
    assert.equal((await h.runtime.getActivitySnapshot({ sessionId: 'session-a' })).target.id, 'target_web');
    assert.equal((await h.runtime.getActivitySnapshot({ sessionId: 'session-b' })).target.id, 'target_admin');

    // No explicit binding: one exact workspace match wins and records the conversation binding.
    const byWorkspace = await h.runtime.getActivitySnapshot({ sessionId: 'session-c', cwd: '/work/admin/' });
    assert.equal(byWorkspace.target.id, 'target_admin');
    assert.equal(byWorkspace.targetSource, 'workspace');
    assert.equal(h.bindings.targetFor('session-c'), 'target_admin');

    // A workspace matching no project does not fall through to a global default.
    const unmatched = await h.runtime.getActivitySnapshot({ sessionId: 'session-d', cwd: '/work/unrelated' });
    assert.equal(unmatched.target, null);
    assert.equal(unmatched.targetRequired, true);

    // An explicit user selection overrides the workspace hint afterwards.
    await h.runtime.setSessionTarget({ sessionId: 'session-c', targetId: 'target_web' });
    assert.equal((await h.runtime.getActivitySnapshot({ sessionId: 'session-c', cwd: '/work/admin' })).target.id, 'target_web');
    assert.equal(h.bindings.targetFor('session-c'), 'target_web');

    await assert.rejects(h.runtime.setSessionTarget({ sessionId: 'session-x', targetId: 'missing' }), (error) => error.code === 'JENKINS_TARGET_NOT_FOUND');
  } finally {
    await server.close();
  }
});

test('a conversation with only one configured project stays unbound until explicitly selected', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    const h = makeHarness(server, {
      targets: [
        { id: 'target_solo', name: 'Solo 发布', connectionId: 'conn_web', buildJob: 'web-build', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: [] },
      ],
    });
    const args = { sessionId: 'session-new', cwd: '/work/not-mapped' };
    const snapshot = await h.runtime.getActivitySnapshot(args);
    assert.equal(snapshot.target, null, 'single project must not be shown as a conversation binding');
    assert.equal(snapshot.targetRequired, true);
    assert.equal(snapshot.reason, 'JENKINS_TARGET_REQUIRED');
    assert.equal(snapshot.targetDetached, false);
    assert.equal(snapshot.activeCount, 0);
    assert.deepEqual(snapshot.targets.map((item) => item.name), ['Solo 发布']);
    assert.equal(h.bindings.targetFor('session-new'), null, 'single-project fallback must not persist a binding');

    const view = await h.runtime.getSessionTargetView(args);
    assert.equal(view.target, null);
    assert.equal(view.source, null);
    assert.equal(view.reason, 'JENKINS_TARGET_REQUIRED');
    assert.equal(view.targetDetached, false);

    const requestsBefore = server.requests.length;
    const overview = await h.runtime.runOverview(args);
    assert.equal(overview.configured, false);
    assert.equal(overview.reason, 'JENKINS_TARGET_REQUIRED');
    assert.match(overview.message, /即使只配置了一个项目/u);
    await assert.rejects(h.runtime.runBuild({ ...args, timeoutSeconds: 5 }), (error) => {
      assert.equal(error.code, 'JENKINS_TARGET_REQUIRED');
      assert.match(error.message, /Solo 发布/u);
      return true;
    });
    await assert.rejects(h.runtime.runRelease({ ...args, timeoutSeconds: 5 }), (error) => error.code === 'JENKINS_TARGET_REQUIRED');
    await assert.rejects(h.runtime.runLogs(args), (error) => error.code === 'JENKINS_TARGET_REQUIRED');
    assert.equal(server.requests.length, requestsBefore, 'an unbound conversation never contacts Jenkins, even with one project');

    // Only an explicit user choice makes the sole project available to this conversation.
    await h.runtime.setSessionTarget({ sessionId: 'session-new', targetId: 'target_solo' });
    assert.equal(h.bindings.targetFor('session-new'), 'target_solo');
    const bound = await h.runtime.getActivitySnapshot(args);
    assert.equal(bound.target.id, 'target_solo');
    assert.equal(bound.targetSource, 'binding');
    assert.equal(bound.targetRequired, undefined);

    // Context-free direct runtime calls (no conversation id) keep the old
    // convenience fallback for internal/unit usage; a conversation never sees it.
    const contextFree = await h.runtime.getActivitySnapshot({ cwd: '/work/not-mapped' });
    assert.equal(contextFree.target.id, 'target_solo');
    assert.equal(contextFree.targetSource, 'single');
  } finally {
    await server.close();
  }
});

test('explicit unlink stays unbound even with workspace matching or a single project, and can be rebound', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    const h = makeHarness(server);
    await h.runtime.setSessionTarget({ sessionId: 'session-keep', targetId: 'target_web' });
    await h.runtime.setSessionTarget({ sessionId: 'session-unlink', targetId: 'target_admin' });

    const unlink = await h.runtime.setSessionTarget({ sessionId: 'session-unlink', targetId: null });
    assert.deepEqual(unlink, { sessionId: 'session-unlink', targetId: null, targetName: null, unbound: true });
    assert.equal(h.bindings.targetFor('session-unlink'), null);
    assert.equal(h.bindings.isExplicitlyUnbound('session-unlink'), true);
    assert.equal(h.bindings.targetFor('session-keep'), 'target_web', 'other conversations keep their binding');

    const snapshot = await h.runtime.getActivitySnapshot({ sessionId: 'session-unlink', cwd: '/work/admin' });
    assert.equal(snapshot.target, null);
    assert.equal(snapshot.targetRequired, true);
    assert.equal(snapshot.reason, 'JENKINS_TARGET_DETACHED');
    assert.equal(snapshot.targetDetached, true);
    assert.equal(snapshot.targetInvalidated, false);
    assert.equal(snapshot.configured, false);
    assert.equal(snapshot.activeCount, 0);
    assert.deepEqual(snapshot.targets.map((item) => item.name), ['Web 主站', 'Admin 后台']);
    assert.ok(snapshot.targets.every((item) => typeof item.connectionName === 'string' && item.connectionName.length > 0));
    assert.equal(h.bindings.targetFor('session-unlink'), null, 'workspace matching must not silently re-bind an explicit unlink');

    const view = await h.runtime.getSessionTargetView({ sessionId: 'session-unlink', cwd: '/work/admin' });
    assert.equal(view.target, null);
    assert.equal(view.reason, 'JENKINS_TARGET_DETACHED');
    assert.equal(view.targetDetached, true);
    assert.equal(view.targetInvalidated, false);
    assert.equal(view.targets.length, 2);

    const requestsBefore = server.requests.length;
    const overview = await h.runtime.runOverview({ sessionId: 'session-unlink', cwd: '/work/admin' });
    assert.equal(overview.configured, false);
    assert.equal(overview.reason, 'JENKINS_TARGET_DETACHED');
    assert.equal(overview.targets.length, 2);
    await assert.rejects(h.runtime.runBuild({ sessionId: 'session-unlink', cwd: '/work/admin', timeoutSeconds: 5 }), (error) => {
      assert.ok(error instanceof JenkinsError);
      assert.equal(error.code, 'JENKINS_TARGET_DETACHED');
      assert.match(error.message, /顶栏/u);
      return true;
    });
    await assert.rejects(h.runtime.runRelease({ sessionId: 'session-unlink', cwd: '/work/admin' }), (error) => error.code === 'JENKINS_TARGET_DETACHED');
    assert.equal(server.requests.length, requestsBefore, 'an unlinked conversation never contacts Jenkins');
    assert.equal((await h.runtime.getActivitySnapshot({ sessionId: 'session-keep' })).target.id, 'target_web');

    // A single-project conversation with an explicit tombstone stays detached.
    const single = makeHarness(server, {
      targets: [
        { id: 'target_solo', name: 'Solo 发布', connectionId: 'conn_web', buildJob: 'web-build', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: ['/work/solo'] },
      ],
    });
    await single.runtime.setSessionTarget({ sessionId: 'session-solo', targetId: null });
    const solo = await single.runtime.getActivitySnapshot({ sessionId: 'session-solo', cwd: '/work/solo' });
    assert.equal(solo.target, null);
    assert.equal(solo.reason, 'JENKINS_TARGET_DETACHED');
    assert.equal(single.bindings.isExplicitlyUnbound('session-solo'), true);

    await single.runtime.setSessionTarget({ sessionId: 'session-solo', targetId: 'target_solo' });
    const rebound = await single.runtime.getActivitySnapshot({ sessionId: 'session-solo', cwd: '/work/admin' });
    assert.equal(rebound.target.id, 'target_solo');
    assert.equal(rebound.targetSource, 'binding');
    assert.equal(single.bindings.isExplicitlyUnbound('session-solo'), false);
  } finally {
    await server.close();
  }
});

test('bound conversations use only their project connection and cross-project Job overrides fail before network work', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    server.addJob({ name: 'web-build', outcome: 'SUCCESS' });
    server.addJob({ name: 'admin-build', outcome: 'SUCCESS' });
    server.addJob({ name: 'scratch', outcome: 'SUCCESS' });
    const h = makeHarness(server);
    await h.runtime.setSessionTarget({ sessionId: 'session-web', targetId: 'target_web' });
    await h.runtime.setSessionTarget({ sessionId: 'session-admin', targetId: 'target_admin' });

    const overview = await h.runtime.runOverview({ sessionId: 'session-web' });
    assert.equal(overview.target.id, 'target_web');
    assert.equal(overview.buildJob.fullName, 'web-build');

    const web = await h.runtime.runBuild({ sessionId: 'session-web', timeoutSeconds: 5 });
    assert.equal(web.ok, true);
    assert.equal(web.target.id, 'target_web');
    assert.equal(web.job, 'web-build');

    const admin = await h.runtime.runBuild({ sessionId: 'session-admin', timeoutSeconds: 5 });
    assert.equal(admin.ok, true);
    assert.equal(admin.target.id, 'target_admin');
    assert.equal(admin.job, 'admin-build');

    await assert.rejects(h.runtime.runBuild({ sessionId: 'session-web', job: 'admin-build' }), (error) => {
      assert.ok(error instanceof JenkinsError);
      assert.equal(error.code, 'JENKINS_JOB_TARGET_MISMATCH');
      assert.match(error.message, /Admin 后台/u);
      return true;
    });
    assert.equal(server.jobs.get('admin-build').builds.size, 1, 'the rejected override never triggered another build');

    // An arbitrary job on the bound connection is still allowed when it is not owned by another configured project.
    const scratch = await h.runtime.runBuild({ sessionId: 'session-web', job: 'scratch', timeoutSeconds: 5 });
    assert.equal(scratch.job, 'scratch');
    assert.equal(scratch.target.id, 'target_web');

    const webSnapshot = await h.runtime.getActivitySnapshot({ sessionId: 'session-web' });
    const adminSnapshot = await h.runtime.getActivitySnapshot({ sessionId: 'session-admin' });
    assert.equal(webSnapshot.target.id, 'target_web');
    assert.equal(adminSnapshot.target.id, 'target_admin');
    assert.ok(webSnapshot.connectionId !== adminSnapshot.connectionId);
    assert.deepEqual(webSnapshot.history.map((record) => record.job), ['web-build']);
    assert.deepEqual(adminSnapshot.history.map((record) => record.job), ['admin-build']);
    assert.ok(webSnapshot.history.every((record) => record.targetId === 'target_web'));
    assert.ok(adminSnapshot.history.every((record) => record.targetId === 'target_admin'));
    assert.equal(webSnapshot.activeCount, 0);
    assert.equal(adminSnapshot.activeCount, 0);
    assert.equal(webSnapshot.targets.length, 2);

  } finally {
    await server.close();
  }
});

test('binding store keeps per-conversation choices and marks removed projects invalidated', async () => {
  const domain = memoryDomain();
  const store = new JenkinsBindingStore(domain);
  await store.set('session-a', 'target_web');
  await store.set('session-b', 'target_admin');
  assert.equal(store.targetFor('session-a'), 'target_web');
  assert.equal(store.targetFor('session-b'), 'target_admin');
  assert.equal(await store.set('session-a', 'target_web'), false, 'the same selection is not rewritten');
  assert.equal(await store.retainTargets(new Set(['target_web'])), 1);
  assert.equal(store.targetFor('session-a'), 'target_web');
  assert.equal(store.targetFor('session-b'), null);
  assert.equal(store.isInvalidated('session-a'), false);
  assert.equal(store.isInvalidated('session-b'), true);
  assert.equal(store.isExplicitlyUnbound('session-b'), true, 'an invalidated binding cannot fall back to workspace matching');
  assert.equal(domain.tables.get('sessions').size, 2, 'the invalidated notice stays until the user chooses again');
  assert.equal(store.entries().length, 2);
  for (const key of domain.tables.get('sessions').keys()) assert.match(key, /^s_[A-Za-z0-9_-]+$/u);
  await store.set('session-b', 'target_admin');
  assert.equal(store.targetFor('session-b'), 'target_admin');
  assert.equal(store.isInvalidated('session-b'), false);
  assert.equal(store.isExplicitlyUnbound('session-b'), false);
});

test('binding store keeps explicit unlink tombstones when cleaning other removed projects', async () => {
  const domain = memoryDomain();
  const store = new JenkinsBindingStore(domain);
  await store.set('session-keep', 'target_web');
  await store.set('session-stale', 'target_admin');
  assert.equal(await store.setUnbound('session-unlinked'), true);
  assert.equal(await store.setUnbound('session-unlinked'), false, 'the same tombstones state is not rewritten');
  assert.equal(store.targetFor('session-unlinked'), null);
  assert.equal(store.isExplicitlyUnbound('session-unlinked'), true);
  assert.equal(await store.retainTargets(new Set(['target_web'])), 1);
  assert.equal(store.targetFor('session-keep'), 'target_web');
  assert.equal(store.targetFor('session-stale'), null);
  assert.equal(store.isExplicitlyUnbound('session-unlinked'), true, 'removing a project must not erase an explicit unlink');
  assert.equal(store.isInvalidated('session-unlinked'), false, 'an explicit unlink is neutral, not an invalidated binding');
  assert.equal(store.isInvalidated('session-stale'), true);
  assert.equal(store.entries().length, 3);
  await store.set('session-unlinked', 'target_web');
  assert.equal(store.targetFor('session-unlinked'), 'target_web');
  assert.equal(store.isExplicitlyUnbound('session-unlinked'), false);
});

test('incomplete projects cannot be bound or win workspace matching', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    const h = makeHarness(server, {
      targets: [
        { id: 'target_web', name: 'Web 主站', connectionId: 'conn_web', buildJob: 'web-build', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: ['/work/web'] },
        { id: 'target_draft', name: '草稿项目', connectionId: 'conn_web', buildJob: '', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: ['/work/draft'] },
        { id: 'target_admin', name: 'Admin 后台', connectionId: 'conn_admin', buildJob: 'admin-build', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: ['/work/admin'] },
      ],
    });
    const view = await h.runtime.getSettingsView();
    assert.equal(view.targets.find((item) => item.id === 'target_draft').configured, false);
    await assert.rejects(
      h.runtime.setSessionTarget({ sessionId: 'session-draft', targetId: 'target_draft' }),
      (error) => error.code === 'JENKINS_TARGET_NOT_CONFIGURED',
    );
    assert.equal(h.bindings.targetFor('session-draft'), null);
    const byWorkspace = await h.runtime.getSessionTargetView({ sessionId: 'session-draft-ws', cwd: '/work/draft' });
    assert.equal(byWorkspace.target, null);
    assert.equal(byWorkspace.reason, 'JENKINS_TARGET_REQUIRED');
    assert.equal(h.bindings.targetFor('session-draft-ws'), null);

    // A project whose connection lacks an API token is incomplete as well.
    h.records.delete(tokenRecordKey('conn_admin'));
    await assert.rejects(
      h.runtime.setSessionTarget({ sessionId: 'session-admin', targetId: 'target_admin' }),
      (error) => error.code === 'JENKINS_TARGET_NOT_CONFIGURED',
    );
    await h.runtime.setSessionTarget({ sessionId: 'session-ok', targetId: 'target_web' });
    assert.equal(h.bindings.targetFor('session-ok'), 'target_web');
  } finally {
    await server.close();
  }
});

test('a bound project that becomes incomplete or is removed ends in an invalidated unbound state', async () => {
  const server = new MockJenkins();
  await server.start();
  try {
    const h = makeHarness(server);
    await h.runtime.setSessionTarget({ sessionId: 'session-incomplete', targetId: 'target_web' });
    h.values.targets.find((item) => item.id === 'target_web').buildJob = '';
    const activity = await h.runtime.getActivitySnapshot({ sessionId: 'session-incomplete' });
    assert.equal(activity.target, null);
    assert.equal(activity.configured, false);
    assert.equal(activity.targetRequired, true);
    assert.equal(activity.targetInvalidated, true);
    assert.equal(activity.targetDetached, false);
    assert.equal(activity.reason, 'JENKINS_TARGET_NOT_CONFIGURED');
    assert.equal(h.bindings.targetFor('session-incomplete'), null, 'an invalid binding must not survive as a hidden bound state');
    assert.equal(h.bindings.isInvalidated('session-incomplete'), true);
    const view = await h.runtime.getSessionTargetView({ sessionId: 'session-incomplete' });
    assert.equal(view.target, null);
    assert.equal(view.targetInvalidated, true);
    await assert.rejects(h.runtime.runRelease({ sessionId: 'session-incomplete' }), (error) => error.code === 'JENKINS_TARGET_INVALIDATED');
    const invalidOverview = await h.runtime.runOverview({ sessionId: 'session-incomplete' });
    assert.equal(invalidOverview.configured, false);
    assert.equal(invalidOverview.reason, 'JENKINS_TARGET_INVALIDATED');
    assert.equal(invalidOverview.targetInvalidated, true);
    h.values.targets.find((item) => item.id === 'target_web').buildJob = 'web-build';
    await h.runtime.setSessionTarget({ sessionId: 'session-incomplete', targetId: 'target_web' });
    assert.equal(h.bindings.isInvalidated('session-incomplete'), false, 'an explicit new choice clears the invalidated notice');
    const recovered = await h.runtime.getActivitySnapshot({ sessionId: 'session-incomplete' });
    assert.equal(recovered.target.id, 'target_web');
    assert.notEqual(recovered.targetInvalidated, true);

    await h.runtime.setSessionTarget({ sessionId: 'session-view-incomplete', targetId: 'target_admin' });
    h.values.targets.find((item) => item.id === 'target_admin').buildJob = '';
    const invalidView = await h.runtime.getSessionTargetView({ sessionId: 'session-view-incomplete' });
    assert.equal(invalidView.target, null);
    assert.equal(invalidView.reason, 'JENKINS_TARGET_NOT_CONFIGURED');
    assert.equal(invalidView.targetInvalidated, true);
    assert.equal(h.bindings.targetFor('session-view-incomplete'), null);
    assert.equal(h.bindings.isInvalidated('session-view-incomplete'), true);
    h.values.targets.find((item) => item.id === 'target_admin').buildJob = 'admin-build';

    await h.runtime.setSessionTarget({ sessionId: 'session-removed', targetId: 'target_web' });
    h.values.targets = h.values.targets.filter((item) => item.id !== 'target_web');
    const removed = await h.runtime.getActivitySnapshot({ sessionId: 'session-removed' });
    assert.equal(removed.target, null);
    assert.equal(removed.targetRequired, true);
    assert.equal(removed.targetInvalidated, true);
    assert.equal(removed.reason, 'JENKINS_TARGET_INVALIDATED');
    assert.equal(h.bindings.targetFor('session-removed'), null);
    assert.equal(h.bindings.isInvalidated('session-removed'), true);
    assert.deepEqual(removed.targets.map((item) => item.id), ['target_admin']);
  } finally {
    await server.close();
  }
});
