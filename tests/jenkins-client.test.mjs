import assert from 'node:assert/strict';
import test from 'node:test';

import {
  JenkinsClient,
  JenkinsError,
  normalizeBaseUrl,
  normalizeJobName,
  normalizeParameters,
  parseJobName,
} from '../lib/jenkins-client.js';
import { MockJenkins } from './helpers/mock-jenkins.mjs';

function assertJenkinsError(code, fn) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof JenkinsError, `expected JenkinsError, got ${error}`);
    assert.equal(error.code, code);
    return true;
  });
}

test('validates and canonicalizes Jenkins addresses, job names, and parameters', () => {
  assert.equal(normalizeBaseUrl('  https://ci.example.com/jenkins///  '), 'https://ci.example.com/jenkins');
  assert.equal(normalizeBaseUrl('http://127.0.0.1:8080/'), 'http://127.0.0.1:8080');
  assert.equal(normalizeBaseUrl('   '), '');
  assertJenkinsError('JENKINS_INVALID_URL', () => normalizeBaseUrl('ftp://ci.example.com'));
  assertJenkinsError('JENKINS_INVALID_URL', () => normalizeBaseUrl('https://alice:token@ci.example.com'));
  assertJenkinsError('JENKINS_INVALID_URL', () => normalizeBaseUrl('https://ci.example.com/jenkins?x=1'));
  assertJenkinsError('JENKINS_INVALID_URL', () => normalizeBaseUrl('https://ci.example.com/#fragment'));
  assertJenkinsError(
    'JENKINS_INVALID_URL',
    () => normalizeBaseUrl('http://jenkins.uc.le.com/view/漫剧工作流/job/AI漫剧工作流-Canvas/job/main/'),
  );
  assertJenkinsError('JENKINS_INVALID_URL', () => normalizeBaseUrl('https://ci.example.com/job/app/'));

  assert.deepEqual(parseJobName('folder/app'), ['folder', 'app']);
  assert.equal(normalizeJobName(' folder/app '), 'folder/app');
  assert.equal(normalizeJobName(' /job/foo/ '), 'job/foo', 'URL paths are names, never guessed into another target');
  assertJenkinsError('JENKINS_INVALID_JOB', () => normalizeJobName('folder//app'));
  assertJenkinsError('JENKINS_INVALID_JOB', () => normalizeJobName('../app'));
  assertJenkinsError('JENKINS_INVALID_JOB', () => normalizeJobName('folder/../app'));
  assertJenkinsError('JENKINS_JOB_REQUIRED', () => parseJobName('  '));

  assert.deepEqual(
    normalizeParameters({ branch: 'main', count: 2, dryRun: false, ratio: 1.5 }),
    { branch: 'main', count: '2', dryRun: 'false', ratio: '1.5' },
  );
  assert.deepEqual(normalizeParameters(undefined), {});
  assert.deepEqual(normalizeParameters({ blank: '' }), { blank: '' });
  assertJenkinsError('JENKINS_INVALID_PARAMETER', () => normalizeParameters(['a']));
  assertJenkinsError('JENKINS_INVALID_PARAMETER', () => normalizeParameters({ nested: { a: 1 } }));
  assertJenkinsError('JENKINS_INVALID_PARAMETER', () => normalizeParameters({ bad: Number.NaN }));
  assertJenkinsError('JENKINS_INVALID_PARAMETER', () => normalizeParameters({ ' bad\nname': 'x' }));
});

async function withServer(options, fn) {
  const server = new MockJenkins(options);
  await server.start();
  try {
    await fn(server);
  } finally {
    await server.close();
  }
}

function makeClient(server, overrides = {}) {
  return new JenkinsClient({
    baseUrl: server.origin,
    username: server.username,
    apiToken: server.apiToken,
    pollIntervalMs: 50,
    requestTimeoutMs: 3000,
    ...overrides,
  });
}

test('connection test authenticates with Basic auth and returns Jenkins info', async () => {
  await withServer({}, async (server) => {
    const client = makeClient(server);
    const info = await client.testConnection();
    assert.equal(info.ok, true);
    assert.equal(info.authenticated, true);
    assert.equal(info.user, 'alice');
    assert.equal(info.version, '2.492.1');
    assert.equal(info.url, server.origin);
    assert.equal(server.requests.length, 1);
    assert.equal(server.requests[0].path, '/whoAmI/api/json');
    assert.equal(server.requests[0].authorized, true);
    assert.ok(!JSON.stringify(info).includes(server.apiToken));

    const bad = makeClient(server, { apiToken: 'wrong-token' });
    await assert.rejects(bad.testConnection(), (error) => {
      assert.ok(error instanceof JenkinsError);
      assert.equal(error.code, 'JENKINS_AUTH_FAILED');
      assert.equal(error.httpStatus, 401);
      return true;
    });
  });
});

test('lists top-level jobs and reads nested job full names and parameter declarations', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'backend', color: 'blue' });
    server.addJob({ fullName: 'team/frontend', parameters: ['branch', 'dryRun'] });
    const client = makeClient(server);
    const listed = await client.listJobs();
    assert.deepEqual(listed.jobs.map((job) => job.name), ['backend']);
    assert.equal(listed.jobs[0].fullName, 'backend');
    assert.equal(listed.jobs[0].url, `${server.origin}/job/backend/`);
    assert.equal(listed.truncated, false);

    const nested = await client.getJob('team/frontend');
    assert.equal(nested.fullName, 'team/frontend');
    assert.equal(nested.name, 'frontend');
    assert.equal(nested.buildable, true);
    assert.deepEqual(nested.parameters, ['branch', 'dryRun']);
    assert.ok(server.requests.some((request) => request.path.startsWith('/job/team/job/frontend/api/json')));

    await assert.rejects(client.getJob('missing'), (error) => {
      assert.equal(error.code, 'JENKINS_JOB_NOT_FOUND');
      assert.equal(error.httpStatus, 404);
      return true;
    });
  });
});

test('build sends a CSRF crumb and cookie, follows queue and build, and reports SUCCESS', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'backend', queuePolls: 1, buildPolls: 2 });
    const client = makeClient(server);
    const marker = '[DSH 自动构建] 由 DeepSeek Harness 自动触发，非人工操作';
    const result = await client.build('backend', {}, {
      wait: true, timeoutMs: 3000, buildDescription: marker,
    });
    assert.equal(result.ok, true);
    assert.equal(result.status, 'SUCCESS');
    assert.equal(result.job, 'backend');
    assert.equal(result.queueId, 1);
    assert.equal(result.build.number, 1);
    assert.equal(result.build.result, 'SUCCESS');
    assert.equal(result.build.building, false);
    assert.equal(result.build.description, marker);
    assert.deepEqual(result.automationTag, { applied: true, description: marker });
    assert.match(result.jobUrl, /\/job\/backend\/$/u);
    assert.ok(!JSON.stringify(result).includes(server.apiToken));

    const post = server.requests.find((request) => request.method === 'POST');
    assert.ok(post);
    assert.equal(post.path, '/job/backend/build');
    assert.equal(post.authorized, true);
    assert.equal(post.crumb, 'mock-crumb');
    assert.match(post.cookie, /JSESSIONID=mock-session/u);
    assert.equal(post.body, '');
    const descriptionPost = server.requests.find((request) => request.method === 'POST'
      && request.path === '/job/backend/1/submitDescription');
    assert.ok(descriptionPost, 'the automatic marker is written through submitDescription');
    assert.equal(descriptionPost.authorized, true);
    assert.equal(descriptionPost.crumb, 'mock-crumb');
    assert.match(descriptionPost.cookie, /JSESSIONID=mock-session/u);
    assert.match(descriptionPost.contentType, /^application\/x-www-form-urlencoded/u);
    assert.equal(new URLSearchParams(descriptionPost.body).get('description'), marker);
    assert.equal(server.jobs.get('backend').builds.get(1).description, marker);
    assert.ok(server.requests.some((request) => request.path.startsWith('/queue/item/1/api/json')));
    assert.ok(server.requests.some((request) => request.path.startsWith('/job/backend/1/api/json')));
  });
});

test('a build-description permission failure warns without retrying the build or changing its result', async () => {
  await withServer({ descriptionFailureStatus: 403 }, async (server) => {
    server.addJob({ name: 'tag-denied', outcome: 'SUCCESS' });
    const client = makeClient(server);
    const marker = '[DSH 自动构建] 无权限时仍应正常报告构建结果';
    const result = await client.build('tag-denied', {}, {
      wait: true, timeoutMs: 3000, buildDescription: marker,
    });
    assert.equal(result.ok, true);
    assert.equal(result.status, 'SUCCESS');
    assert.equal(result.build.result, 'SUCCESS');
    assert.equal(result.build.description, null);
    assert.equal(result.automationTag.applied, false);
    assert.equal(result.automationTag.description, marker);
    assert.equal(result.automationTag.code, 'JENKINS_FORBIDDEN');
    assert.match(result.automationTag.warning, /403/u);

    // One trigger POST and one failed description POST. Failure must never
    // cause another trigger POST, because that could deploy twice.
    assert.equal(server.triggers.length, 1);
    assert.equal(server.requests.filter((request) => request.method === 'POST'
      && request.path.endsWith('/build')).length, 1);
    assert.equal(server.requests.filter((request) => request.method === 'POST'
      && request.path.endsWith('/submitDescription')).length, 1);
    assert.equal(server.jobs.get('tag-denied').builds.get(1).description, undefined);
  });
});

test('parameterized builds post form fields and wait=false returns only a queue receipt', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'release', parameters: ['branch', 'count', 'dryRun'] });
    const client = makeClient(server);
    const receipt = await client.build('release', { branch: 'main', count: 2, dryRun: false }, {
      wait: false, buildDescription: '[DSH 自动构建] must not be written without waiting',
    });
    assert.equal(receipt.ok, true);
    assert.equal(receipt.status, 'QUEUED');
    assert.equal(receipt.queueId, 1);
    assert.equal('build' in receipt, false);
    assert.equal(receipt.automationTag.applied, false);
    assert.equal(receipt.automationTag.code, 'JENKINS_TAG_NOT_ATTEMPTED');
    assert.equal(server.requests.filter((request) => request.path.endsWith('/submitDescription')).length, 0);
    assert.equal(server.jobs.get('release').builds.get(1).description, undefined);

    const post = server.requests.find((request) => request.method === 'POST');
    assert.equal(post.path, '/job/release/buildWithParameters');
    assert.match(post.contentType, /^application\/x-www-form-urlencoded/u);
    const form = new URLSearchParams(post.body);
    assert.equal(form.get('branch'), 'main');
    assert.equal(form.get('count'), '2');
    assert.equal(form.get('dryRun'), 'false');
    assert.deepEqual(server.triggers[0].parameters, { branch: 'main', count: '2', dryRun: 'false' });

    server.resetLog();
    const defaults = await client.build('release', {}, { wait: false });
    assert.equal(defaults.status, 'QUEUED');
    const secondPost = server.requests.find((request) => request.method === 'POST');
    assert.equal(secondPost.path, '/job/release/buildWithParameters');
    assert.equal(secondPost.body, '');
  });
});

test('a FAILURE build is a structured non-ok result and console logs are tail-bounded', async () => {
  const rawLog = `prefix-${'x'.repeat(1200)}-中文结束标记`;
  await withServer({}, async (server) => {
    server.addJob({ name: 'logs', outcome: 'FAILURE', consoleText: rawLog });
    const client = makeClient(server);
    const result = await client.build('logs', {}, { wait: true, timeoutMs: 3000 });
    assert.equal(result.ok, false);
    assert.equal(result.status, 'FAILURE');
    assert.equal(result.build.number, 1);
    assert.equal(result.build.result, 'FAILURE');

    const logs = await client.getLogs('logs', 1, { tailChars: 200 });
    assert.equal(logs.status, 'FAILURE');
    assert.equal(logs.buildNumber, 1);
    assert.equal(logs.totalChars, rawLog.length);
    assert.equal(logs.truncated, true);
    assert.ok(logs.text.length <= 200);
    assert.ok(logs.shownChars <= 200);
    assert.ok(logs.text.endsWith('中文结束标记'));
    assert.ok(!logs.text.startsWith('prefix-'));
    assert.match(logs.url, /\/job\/logs\/1\/console$/u);
    assert.equal(logs.title, 'logs #1');
  });
});

test('release triggers deploy only after a successful build and passes the successful build number', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'app-build', parameters: ['branch'], outcome: 'SUCCESS' });
    server.addJob({ name: 'app-deploy', parameters: ['BUILD_NUMBER', 'env'], outcome: 'SUCCESS' });
    const client = makeClient(server);
    const buildMarker = '[DSH 自动打包] 由 DeepSeek Harness 自动触发；成功后将自动部署';
    const deployMarker = (number) => `[DSH 自动部署] 由 DeepSeek Harness 自动触发；对应打包构建 #${number}`;
    const result = await client.runRelease({
      buildJob: 'app-build',
      deployJob: 'app-deploy',
      deployBuildParam: 'BUILD_NUMBER',
      buildParameters: { branch: 'main' },
      deployParameters: { env: 'staging' },
      timeoutMs: 3000,
      requestTimeoutMs: 3000,
      buildDescription: buildMarker,
      deployDescription: deployMarker,
    });
    assert.equal(result.ok, true);
    assert.equal(result.stage, 'done');
    assert.equal(result.mode, 'two-stage');
    assert.equal(result.deployIncluded, false);
    assert.equal(result.build.ok, true);
    assert.equal(result.deploy.ok, true);
    assert.equal(result.build.build.number, 1);
    assert.equal(result.deploy.build.number, 1);
    assert.equal(result.build.build.description, buildMarker);
    assert.equal(result.build.automationTag.applied, true);
    assert.equal(result.deploy.build.description, deployMarker(1));
    assert.equal(result.deploy.automationTag.applied, true);
    assert.equal(server.jobs.get('app-build').builds.get(1).description, buildMarker);
    assert.equal(server.jobs.get('app-deploy').builds.get(1).description, deployMarker(1));
    assert.deepEqual(server.triggers.map((trigger) => trigger.job), ['app-build', 'app-deploy']);
    assert.equal(server.triggers[0].action, 'buildWithParameters');
    assert.equal(server.triggers[1].action, 'buildWithParameters');
    assert.deepEqual(server.triggers[0].parameters, { branch: 'main' });
    assert.deepEqual(server.triggers[1].parameters, { env: 'staging', BUILD_NUMBER: '1' });
    const triggerPosts = server.requests.filter((request) => request.method === 'POST'
      && (request.path.endsWith('/build') || request.path.endsWith('/buildWithParameters')));
    assert.equal(triggerPosts.length, 2);
    const descriptionPosts = server.requests.filter((request) => request.method === 'POST'
      && request.path.endsWith('/submitDescription'));
    assert.equal(descriptionPosts.length, 2);
  });
});

test('release stops before deploy when the build fails', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'app-build', outcome: 'FAILURE' });
    server.addJob({ name: 'app-deploy', parameters: ['BUILD_NUMBER'], outcome: 'SUCCESS' });
    const client = makeClient(server);
    const result = await client.runRelease({
      buildJob: 'app-build', deployJob: 'app-deploy', deployBuildParam: 'BUILD_NUMBER',
      timeoutMs: 3000, requestTimeoutMs: 3000,
    });
    assert.equal(result.ok, false);
    assert.equal(result.stage, 'build');
    assert.equal(result.mode, 'two-stage');
    assert.equal(result.deployIncluded, false);
    assert.equal(result.deploy, null);
    assert.equal(result.build.status, 'FAILURE');
    assert.deepEqual(server.triggers.map((trigger) => trigger.job), ['app-build']);
    assert.equal(server.requests.filter((request) => request.method === 'POST').length, 1);
  });
});

test('release preflight rejects a deploy job without the configured build-number parameter and sends no POST', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'app-build', outcome: 'SUCCESS' });
    server.addJob({ name: 'app-deploy', parameters: ['env'], outcome: 'SUCCESS' });
    const client = makeClient(server);
    const result = await client.runRelease({
      buildJob: 'app-build', deployJob: 'app-deploy', deployBuildParam: 'BUILD_NUMBER',
      timeoutMs: 3000, requestTimeoutMs: 3000,
    });
    assert.equal(result.ok, false);
    assert.equal(result.stage, 'preflight');
    assert.equal(result.mode, 'two-stage');
    assert.equal(result.code, 'JENKINS_DEPLOY_PARAM_MISSING');
    assert.match(result.message, /BUILD_NUMBER/u);
    assert.equal(result.build, null);
    assert.equal(result.deploy, null);
    assert.equal(server.triggers.length, 0);
    assert.equal(server.requests.filter((request) => request.method === 'POST').length, 0);
  });
});

test('single-job release triggers a self-deploying multibranch branch job exactly once', async () => {
  await withServer({}, async (server) => {
    const jobName = 'AI漫剧工作流-Canvas/main';
    server.addJob({ name: jobName, outcome: 'SUCCESS' });
    const client = makeClient(server);
    const marker = '[DSH 自动发布] 由 DeepSeek Harness 自动触发（打包 + 部署，非人工操作）';
    const result = await client.runRelease({
      buildJob: jobName,
      deployJob: '   ',
      // Neither the default build-number parameter nor deployParameters may
      // cause a second job or a parameter-injection failure in single mode.
      deployBuildParam: 'BUILD_NUMBER',
      deployParameters: { env: 'ignored-in-single-mode' },
      timeoutMs: 3000,
      requestTimeoutMs: 3000,
      buildDescription: marker,
    });
    assert.equal(result.ok, true);
    assert.equal(result.stage, 'done');
    assert.equal(result.mode, 'single');
    assert.equal(result.deployIncluded, true);
    assert.equal(result.deploy, null);
    assert.equal(result.build.ok, true);
    assert.equal(result.build.status, 'SUCCESS');
    assert.equal(result.build.job, jobName);
    assert.equal(result.build.build.number, 1);
    assert.equal(result.build.build.description, marker);
    assert.equal(result.build.automationTag.applied, true);
    assert.equal(server.jobs.get(jobName).builds.get(1).description, marker);
    assert.match(result.message, /只触发了一次/u);
    assert.equal(server.triggers.length, 1);
    assert.equal(server.triggers[0].job, jobName);
    assert.equal(server.triggers[0].action, 'build');
    assert.equal(server.requests.filter((request) => request.method === 'POST'
      && request.path.endsWith('/build')).length, 1);
    assert.equal(server.requests.filter((request) => request.method === 'POST'
      && request.path.endsWith('/submitDescription')).length, 1);
  });
});

test('a deploy job with the same name as the build job is treated as single-job, never triggered twice', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'self-pipeline', outcome: 'SUCCESS' });
    const client = makeClient(server);
    const result = await client.runRelease({
      buildJob: 'self-pipeline', deployJob: 'self-pipeline', deployBuildParam: 'BUILD_NUMBER',
      timeoutMs: 3000, requestTimeoutMs: 3000,
    });
    assert.equal(result.ok, true);
    assert.equal(result.stage, 'done');
    assert.equal(result.mode, 'single');
    assert.equal(result.deployIncluded, true);
    assert.equal(result.deploy, null);
    assert.deepEqual(server.triggers.map((trigger) => trigger.job), ['self-pipeline']);
    assert.equal(server.requests.filter((request) => request.method === 'POST').length, 1);
  });
});

test('a failed single-job pipeline is non-ok and triggers no second job', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'self-fail', outcome: 'FAILURE' });
    const client = makeClient(server);
    const result = await client.runRelease({
      buildJob: 'self-fail', deployJob: '', timeoutMs: 3000, requestTimeoutMs: 3000,
    });
    assert.equal(result.ok, false);
    assert.equal(result.stage, 'build');
    assert.equal(result.mode, 'single');
    assert.equal(result.deployIncluded, true);
    assert.equal(result.deploy, null);
    assert.equal(result.build.status, 'FAILURE');
    assert.match(result.message, /没有触发第二个 Job/u);
    assert.deepEqual(server.triggers.map((trigger) => trigger.job), ['self-fail']);
    assert.equal(server.requests.filter((request) => request.method === 'POST').length, 1);
  });
});

test('a single-job timeout explains the pipeline may continue and still triggers only once', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'self-slow', neverFinish: true });
    const client = makeClient(server);
    const result = await client.runRelease({
      buildJob: 'self-slow', deployJob: '', timeoutMs: 120, requestTimeoutMs: 3000,
    });
    assert.equal(result.ok, false);
    assert.equal(result.stage, 'build');
    assert.equal(result.mode, 'single');
    assert.equal(result.deployIncluded, true);
    assert.equal(result.code, 'JENKINS_WAIT_TIMEOUT');
    assert.equal(result.deploy, null);
    assert.match(result.message, /可能继续完成部署/u);
    assert.equal(server.triggers.length, 1);
    assert.equal(server.requests.filter((request) => request.method === 'POST').length, 1);
  });
});

test('waiting times out without cancelling a Jenkins build that is still running', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'slow', queuePolls: 0, buildPolls: 1, neverFinish: true });
    const client = makeClient(server);
    const started = Date.now();
    const result = await client.build('slow', {}, { wait: true, timeoutMs: 140 });
    const elapsed = Date.now() - started;
    assert.equal(result.ok, false);
    assert.equal(result.status, 'TIMEOUT');
    assert.equal(result.phase, 'build');
    assert.equal(result.build.number, 1);
    assert.match(result.message, /仍在运行/u);
    assert.ok(elapsed < 2500, `structured timeout should return promptly, took ${elapsed}ms`);
    assert.equal(server.requests.filter((request) => request.method === 'POST').length, 1);
    assert.equal(result.build.result, null);
    assert.equal(result.build.building, true);
  });
});

test('queue timeout is also structured and does not cancel the queued item', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'waiting', neverStart: true });
    const client = makeClient(server);
    const result = await client.build('waiting', {}, { wait: true, timeoutMs: 90 });
    assert.equal(result.ok, false);
    assert.equal(result.status, 'TIMEOUT');
    assert.equal(result.phase, 'queue');
    assert.equal(result.build, null);
    assert.equal(result.queueId, 1);
    assert.equal(server.requests.filter((request) => request.method === 'POST').length, 1);
  });
});

test('queued cancellation is reported as CANCELLED', async () => {
  await withServer({}, async (server) => {
    server.addJob({ name: 'cancelled', neverStart: true, cancelQueued: true });
    const client = makeClient(server);
    const result = await client.build('cancelled', {}, { wait: true, timeoutMs: 2000 });
    assert.equal(result.ok, false);
    assert.equal(result.status, 'CANCELLED');
    assert.equal(result.build, null);
    assert.match(result.message, /Cancelled by a user/u);
  });
});

test('redirects are rejected instead of forwarding credentials', async () => {
  await withServer({ redirectWhoAmI: true }, async (server) => {
    const client = makeClient(server);
    await assert.rejects(client.testConnection(), (error) => {
      assert.ok(error instanceof JenkinsError);
      assert.equal(error.code, 'JENKINS_REDIRECT');
      assert.equal(error.httpStatus, 302);
      return true;
    });
    assert.equal(server.requests.length, 1, 'the redirect target must not be requested');
  });
});

test('a Jenkins without a crumb issuer still accepts a build POST', async () => {
  await withServer({ csrfEnabled: false }, async (server) => {
    server.addJob({ name: 'legacy' });
    const client = makeClient(server);
    const result = await client.build('legacy', {}, { wait: true, timeoutMs: 3000 });
    assert.equal(result.ok, true);
    assert.equal(result.status, 'SUCCESS');
    const post = server.requests.find((request) => request.method === 'POST');
    assert.equal(post.path, '/job/legacy/build');
    assert.equal(post.crumb, null);
    assert.equal(post.cookie, null);
    assert.ok(server.requests.some((request) => request.path === '/crumbIssuer/api/json'));
  });
});
