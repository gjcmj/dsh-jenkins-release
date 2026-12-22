import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';

import { API_PREFIX, createApiHandler } from '../lib/http-api.js';

async function withHandler(runtime, run) {
  const ctx = { webServer: { host: '127.0.0.1' }, get() { return undefined; } };
  const server = http.createServer(createApiHandler({ runtime, ctx }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}`;
  try {
    await run(async (path, init) => {
      const response = await fetch(`${origin}${path}`, init);
      let body = null;
      try { body = await response.json(); } catch { /* non-JSON is still a valid failure to assert */ }
      return { status: response.status, body };
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('activity GET is local-only and validates job and limit query parameters', async () => {
  const calls = [];
  const runtime = {
    async getActivitySnapshot(args) {
      calls.push(args);
      return { configured: true, job: args.job ?? 'app', history: [], active: [], sync: null };
    },
  };
  await withHandler(runtime, async (request) => {
    const ok = await request(`${API_PREFIX}/activity?job=app&limit=40&sessionId=session-1&cwd=%2Fwork%2Fcanvas`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.ok, true);
    assert.deepEqual(calls.at(-1), { job: 'app', limit: 40, sessionId: 'session-1', cwd: '/work/canvas' });

    const defaults = await request(`${API_PREFIX}/activity`);
    assert.equal(defaults.status, 200);
    assert.deepEqual(calls.at(-1), { job: undefined, limit: undefined, sessionId: undefined, cwd: undefined });

    const invalid = await request(`${API_PREFIX}/activity?limit=abc`);
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.error.code, 'invalid-limit');

    const wrongMethod = await request(`${API_PREFIX}/activity`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(wrongMethod.status, 405);

    const crossSite = await request(`${API_PREFIX}/activity`, { headers: { 'Sec-Fetch-Site': 'cross-site' } });
    assert.equal(crossSite.status, 403);
    assert.equal(crossSite.body.error.code, 'forbidden');
  });
});

test('activity refresh POST forwards job, limit, and a cancellable signal', async () => {
  const calls = [];
  const runtime = {
    async refreshActivity(args) {
      calls.push(args);
      return { configured: true, job: args.job, history: [], active: [], sync: { ok: true } };
    },
  };
  await withHandler(runtime, async (request) => {
    const badMethod = await request(`${API_PREFIX}/activity/refresh`);
    assert.equal(badMethod.status, 405);

    const wrongType = await request(`${API_PREFIX}/activity/refresh`, { method: 'POST', body: '{}' });
    assert.equal(wrongType.status, 415);

    const badShape = await request(`${API_PREFIX}/activity/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[]',
    });
    assert.equal(badShape.status, 400);
    assert.equal(badShape.body.error.code, 'invalid-request');

    const ok = await request(`${API_PREFIX}/activity/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job: 'app', limit: 40, sessionId: 'session-1', cwd: '/work/canvas' }),
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.ok, true);
    assert.equal(calls.at(-1).job, 'app');
    assert.equal(calls.at(-1).limit, 40);
    assert.equal(calls.at(-1).sessionId, 'session-1');
    assert.equal(calls.at(-1).cwd, '/work/canvas');
    assert.equal(calls.at(-1).signal instanceof AbortSignal, true);
    assert.equal(calls.at(-1).signal.aborted, false);
  });
});

test('session target selection is explicit and connection tests can name their connection', async () => {
  const calls = [];
  const runtime = {
    async getSessionTargetView(args) { calls.push(['sessionView', args]); return { target: null, targets: [] }; },
    async setSessionTarget(args) { calls.push(['bind', args]); return { sessionId: args.sessionId, targetId: args.targetId }; },
    async testConnection(args) { calls.push(['test', args]); return { version: '2.593' }; },
  };
  await withHandler(runtime, async (request) => {
    const view = await request(`${API_PREFIX}/session-target?sessionId=session-1&cwd=%2Fwork%2Fcanvas`);
    assert.equal(view.status, 200);
    assert.deepEqual(calls.at(-1), ['sessionView', { sessionId: 'session-1', cwd: '/work/canvas' }]);

    const wrongMethod = await request(`${API_PREFIX}/session-target`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(wrongMethod.status, 405);
    const badShape = await request(`${API_PREFIX}/session-target`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: 'session-1' }),
    });
    assert.equal(badShape.status, 400);

    const bound = await request(`${API_PREFIX}/session-target`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: 'session-1', targetId: 'target_canvas' }),
    });
    assert.equal(bound.status, 200);
    assert.deepEqual(calls.at(-1), ['bind', { sessionId: 'session-1', targetId: 'target_canvas' }]);

    const unlinked = await request(`${API_PREFIX}/session-target`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: 'session-1', targetId: null }),
    });
    assert.equal(unlinked.status, 200);
    assert.deepEqual(calls.at(-1), ['bind', { sessionId: 'session-1', targetId: null }]);

    const legacyTest = await request(`${API_PREFIX}/test`, { method: 'POST' });
    assert.equal(legacyTest.status, 200);
    assert.deepEqual(calls.at(-1), ['test', { connectionId: undefined }]);
    const namedTest = await request(`${API_PREFIX}/test`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ connectionId: 'conn_canvas' }),
    });
    assert.equal(namedTest.status, 200);
    assert.deepEqual(calls.at(-1), ['test', { connectionId: 'conn_canvas' }]);
    const badTest = await request(`${API_PREFIX}/test`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ connectionId: '' }),
    });
    assert.equal(badTest.status, 400);
  });
});
