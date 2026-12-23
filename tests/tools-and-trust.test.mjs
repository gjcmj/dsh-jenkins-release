import assert from 'node:assert/strict';
import test from 'node:test';

import { createToolDefinitions } from '../lib/tools.js';
import { isTrustedRequest } from '../lib/http-api.js';

function makeRuntime() {
  const limits = { waitTimeoutMs: 1_800_000, maxWaitSeconds: 1800, pollIntervalMs: 3000, requestTimeoutMs: 20_000 };
  const calls = [];
  const runtime = {
    limits: () => ({ ...limits }),
    async runOverview(args) { calls.push(['overview', args]); return { configured: false, echo: 'overview' }; },
    async runBuild(args) { calls.push(['build', args]); return { ok: true, status: 'QUEUED', task: 'build' }; },
    async runRelease(args) { calls.push(['release', args]); return { ok: true, stage: 'done', task: 'release' }; },
    async runLogs(args) { calls.push(['logs', args]); return { job: 'app', text: 'log tail' }; },
  };
  return { runtime, calls, limits };
}

test('exposes four tools with bounded timeout and parameter schemas', () => {
  const { runtime } = makeRuntime();
  const definitions = createToolDefinitions(runtime);
  assert.deepEqual(definitions.map((definition) => definition.name), [
    'jenkins_overview', 'jenkins_build', 'jenkins_release', 'jenkins_logs',
  ]);
  const [overview, build, release, logs] = definitions;
  assert.equal(overview.parameters.type, 'object');
  assert.equal(build.parameters.properties.timeoutSeconds.maximum, 1800);
  assert.equal(build.parameters.properties.wait.default, true);
  assert.equal(build.parameters.properties.parameters.additionalProperties.oneOf.length, 3);
  assert.equal(build.parameters.properties.parameters.additionalProperties.oneOf[0].type, 'string');
  assert.equal(release.parameters.properties.timeoutSeconds.maximum, 1800);
  assert.match(release.description, /mode=single/u);
  assert.match(release.description, /deployIncluded=true/u);
  assert.match(release.description, /DSH 自动发布/u);
  assert.match(release.description, /automationTag/u);
  assert.match(release.parameters.properties.deployParameters.description, /Ignored in single-job mode/u);
  assert.match(build.description, /DSH 自动构建/u);
  assert.match(build.description, /native live card/u);
  assert.match(release.description, /native live card/u);
  assert.match(build.description, /Do not summarize, restate, or mention/u);
  assert.match(release.description, /Do not summarize, restate, or mention/u);
  assert.match(build.parameters.properties.wait.description, /does not wait for the automatic marker/u);
  assert.match(overview.description, /target-required/u);
  assert.match(logs.description, /sensitive information/u);
  assert.equal(logs.parameters.properties.tailChars.default, 8000);
  assert.equal(logs.parameters.properties.tailChars.maximum, 32_000);
  assert.equal(build.timeoutMs, 1_800_000 + 120_000);
  assert.equal(release.timeoutMs, 3_600_000 + 120_000);
  assert.equal(overview.output.schema.type, 'object');
  assert.deepEqual(overview.output.render({}, { configured: false }), [
    { type: 'text', text: JSON.stringify({ configured: false }, null, 2) },
  ]);
  for (const definition of definitions) {
    assert.equal(definition.parameters.additionalProperties, false, `${definition.name} rejects unknown fields`);
    assert.equal(typeof definition.execute, 'function');
  }
});

test('tool calls delegate to one runtime method with defaults and the caller signal', async () => {
  const { runtime, calls } = makeRuntime();
  const definitions = Object.fromEntries(createToolDefinitions(runtime).map((definition) => [definition.name, definition]));
  const controller = new AbortController();
  let lastSignal = null;
  for (const definition of Object.values(definitions)) {
    const original = definition.execute;
    definition.execute = async (args, exec) => {
      lastSignal = exec.signal;
      return original(args, exec);
    };
  }

  const overview = await definitions.jenkins_overview.execute({ includeJobs: true }, { signal: controller.signal });
  assert.deepEqual(overview, { configured: false, echo: 'overview' });
  assert.equal(lastSignal, controller.signal);
  assert.deepEqual(calls.at(-1), ['overview', { includeJobs: true, signal: controller.signal }]);

  await definitions.jenkins_build.execute(
    { job: 'team/app', parameters: { branch: 'main', count: 2 }, wait: false, timeoutSeconds: 15 },
    { signal: controller.signal },
  );
  assert.equal(calls.at(-1)[0], 'build');
  assert.equal(calls.at(-1)[1].job, 'team/app');
  assert.deepEqual(calls.at(-1)[1].parameters, { branch: 'main', count: 2 });
  assert.equal(calls.at(-1)[1].wait, false);
  assert.equal(calls.at(-1)[1].timeoutSeconds, 15);

  await definitions.jenkins_build.execute({}, { signal: controller.signal });
  assert.equal(calls.at(-1)[1].job, undefined);
  assert.deepEqual(calls.at(-1)[1].parameters, {});
  assert.equal(calls.at(-1)[1].wait, true);
  assert.equal(calls.at(-1)[1].timeoutSeconds, undefined);

  await definitions.jenkins_release.execute({}, { signal: controller.signal });
  assert.deepEqual(calls.at(-1)[1], {
    buildParameters: {}, deployParameters: {}, timeoutSeconds: undefined, signal: controller.signal,
  });

  await definitions.jenkins_logs.execute({}, { signal: controller.signal });
  assert.equal(calls.at(-1)[0], 'logs');
  assert.equal(calls.at(-1)[1].tailChars, 8000);
  assert.equal(calls.at(-1)[1].job, undefined);
  assert.equal(calls.at(-1)[1].buildNumber, undefined);

  const definitions2 = createToolDefinitions(makeRuntime().runtime);
  assert.equal(definitions2[1].parameters.properties.timeoutSeconds.maximum, 1800);
});

test('tools forward the conversation id and workspace for project binding, never a target argument', async () => {
  const { runtime, calls } = makeRuntime();
  const definitions = Object.fromEntries(createToolDefinitions(runtime).map((definition) => [definition.name, definition]));
  const agent = { id: 'session-42', session: { header: { cwd: '/work/canvas' } } };
  const exec = { signal: new AbortController().signal, callId: 'call-1', agent };
  await definitions.jenkins_overview.execute({}, exec);
  assert.equal(calls.at(-1)[1].sessionId, 'session-42');
  assert.equal(calls.at(-1)[1].cwd, '/work/canvas');
  await definitions.jenkins_build.execute({}, exec);
  assert.equal(calls.at(-1)[1].sessionId, 'session-42');
  assert.equal(calls.at(-1)[1].cwd, '/work/canvas');
  await definitions.jenkins_release.execute({}, exec);
  assert.equal(calls.at(-1)[1].sessionId, 'session-42');
  assert.equal(calls.at(-1)[1].cwd, '/work/canvas');
  for (const name of ['jenkins_overview', 'jenkins_build', 'jenkins_release', 'jenkins_logs']) {
    assert.equal('targetId' in definitions[name].parameters.properties, false, `${name} exposes no agent-controlled target switch`);
  }
});

test('build and release forward their DSH call id for live-card association', async () => {
  const { runtime, calls } = makeRuntime();
  const definitions = Object.fromEntries(createToolDefinitions(runtime).map((definition) => [definition.name, definition]));
  const exec = { signal: new AbortController().signal, callId: 'call-123:ptc:1' };
  await definitions.jenkins_build.execute({}, exec);
  assert.equal(calls.at(-1)[1].callId, exec.callId);
  await definitions.jenkins_release.execute({}, exec);
  assert.equal(calls.at(-1)[1].callId, exec.callId);
  await definitions.jenkins_build.execute({}, { signal: exec.signal });
  assert.equal('callId' in calls.at(-1)[1], false);
});

function ctxWithServices(services, host = '127.0.0.1') {
  return {
    webServer: { host },
    get(name) { return services[name]; },
  };
}

test('request trust accepts loopback and configured trusted authorities only', () => {
  const ctx = ctxWithServices({});
  const req = (headers) => ({ headers });
  assert.equal(isTrustedRequest(req({ host: '127.0.0.1:53208' }), ctx), true);
  assert.equal(isTrustedRequest(req({ host: 'localhost:53208', 'sec-fetch-site': 'same-origin' }), ctx), true);
  assert.equal(isTrustedRequest(req({ host: '[::1]:53208' }), ctx), true);
  assert.equal(isTrustedRequest(req({ host: '127.0.0.1:53208', origin: 'http://127.0.0.1:53208' }), ctx), true);
  assert.equal(isTrustedRequest(req({ host: '127.0.0.1:53208', origin: 'http://evil.example' }), ctx), false);
  assert.equal(isTrustedRequest(req({ host: '127.0.0.1:53208', 'sec-fetch-site': 'cross-site' }), ctx), false);
  assert.equal(isTrustedRequest(req({ host: 'evil.example' }), ctx), false);
  assert.equal(isTrustedRequest(req({ host: '127.0.0.1.evil.example:53208' }), ctx), false);
  assert.equal(isTrustedRequest(req({}), ctx), false);
  assert.equal(isTrustedRequest(req({ host: '127.0.0.1:53208', origin: 'null' }), ctx), false);

  const trusted = ctxWithServices({ webStartup: { trustedHosts: ['dsh.example.com', 'proxy.example.com:8443'] } });
  assert.equal(isTrustedRequest(req({ host: 'dsh.example.com', origin: 'https://dsh.example.com' }), trusted), true);
  assert.equal(isTrustedRequest(req({ host: 'proxy.example.com:8443' }), trusted), true);
  assert.equal(isTrustedRequest(req({ host: 'proxy.example.com:9999' }), trusted), false);
  assert.equal(isTrustedRequest(req({ host: 'dsh.example.com.evil.example' }), trusted), false);

  const bound = ctxWithServices({}, '192.168.1.20');
  assert.equal(isTrustedRequest(req({ host: '192.168.1.20:53208' }), bound), true);
  assert.equal(isTrustedRequest(req({ host: '192.168.1.21:53208' }), bound), false);
});
