/**
 * Loopback/trusted-origin JSON API for the Jenkins settings page.
 *
 * The route is anonymous at the web carrier and enforces its own request trust
 * fence (Host, Origin, Sec-Fetch-Site), following the same local-origin
 * contract as DSH's built-in local APIs. No CORS headers are emitted. Errors
 * and settings responses never contain the API Token.
 */

import { JenkinsError } from './jenkins-client.js';

export const API_PREFIX = '/dsh-jenkins/api';
const BODY_LIMIT = 256 * 1024;

function header(headers, name) {
  const value = headers?.[name];
  return typeof value === 'string' ? value : undefined;
}

function parseAuthority(authority) {
  try {
    const url = new URL(`http://${authority}`);
    if (url.username !== '' || url.password !== '') return undefined;
    return url;
  } catch {
    return undefined;
  }
}

function isLoopbackHostname(hostname) {
  if (hostname === 'localhost' || hostname === '[::1]') return true;
  const parts = hostname.split('.');
  return parts.length === 4 && parts[0] === '127' && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function canonicalAuthority(entry, entryUrl) {
  const port = entryUrl.port !== '' ? entryUrl.port : new URL(`https://${entry}`).port;
  return port === '' ? entryUrl.hostname : `${entryUrl.hostname}:${port}`;
}

function isTrustedAuthority(hostUrl, trustedHosts) {
  return trustedHosts.some((entry) => {
    const entryUrl = parseAuthority(entry);
    if (entryUrl === undefined) return false;
    return canonicalAuthority(entry, entryUrl) === entryUrl.hostname
      ? entryUrl.hostname === hostUrl.hostname
      : entryUrl.host === hostUrl.host;
  });
}

function isBindAddressAuthority(hostUrl, bindHost) {
  if (typeof bindHost !== 'string' || bindHost === '') return false;
  const zoneAt = bindHost.indexOf('%');
  const address = zoneAt === -1 ? bindHost : bindHost.slice(0, zoneAt);
  const bindUrl = parseAuthority(address.includes(':') ? `[${address}]` : address);
  return bindUrl !== undefined && bindUrl.hostname === hostUrl.hostname;
}

function serviceOf(ctx, name) {
  if (typeof ctx?.get !== 'function') return undefined;
  try {
    return ctx.get(name, false) ?? undefined;
  } catch {
    return undefined;
  }
}

function trustedHostsOf(ctx) {
  const out = [];
  for (const source of [serviceOf(ctx, 'webStartup'), serviceOf(ctx, 'webRuntime')]) {
    const list = source?.trustedHosts;
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (typeof entry === 'string' && entry !== '' && !out.includes(entry)) out.push(entry);
    }
  }
  return out;
}

function bindHostOf(ctx) {
  const direct = serviceOf(ctx, 'webServer')?.host;
  if (typeof direct === 'string' && direct !== '') return direct;
  try {
    const value = ctx?.webServer?.host;
    return typeof value === 'string' && value !== '' ? value : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Whether a request came from a loopback page, a configured trusted authority,
 * or the bound web-server address, and is not cross-site.
 */
export function isTrustedRequest(request, ctx) {
  const headers = request?.headers ?? {};
  const host = header(headers, 'host');
  if (host === undefined) return false;
  const hostUrl = parseAuthority(host);
  if (hostUrl === undefined) return false;
  if (!isLoopbackHostname(hostUrl.hostname)
    && !isTrustedAuthority(hostUrl, trustedHostsOf(ctx))
    && !isBindAddressAuthority(hostUrl, bindHostOf(ctx))) return false;
  if (header(headers, 'sec-fetch-site') === 'cross-site') return false;
  const origin = header(headers, 'origin');
  if (origin === undefined) return true;
  try {
    return new URL(origin).host === hostUrl.host;
  } catch {
    return false;
  }
}

class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

function writeJson(response, status, payload) {
  if (response.headersSent || response.writableEnded) return;
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Pragma': 'no-cache',
  });
  response.end(body);
}

function writeFailure(response, error) {
  if (error instanceof HttpError) {
    writeJson(response, error.status, { ok: false, error: { code: error.code, message: error.message } });
    return;
  }
  if (error instanceof JenkinsError) {
    let status = 502;
    if (error.code.startsWith('JENKINS_INVALID_') || error.code === 'JENKINS_JOB_REQUIRED'
      || error.code === 'JENKINS_NOT_CONFIGURED' || error.code === 'JENKINS_TARGET_REQUIRED'
      || error.code === 'JENKINS_NO_TARGETS' || error.code === 'JENKINS_TARGET_NOT_FOUND'
      || error.code === 'JENKINS_CONNECTION_NOT_FOUND' || error.code === 'JENKINS_JOB_TARGET_MISMATCH') status = 400;
    else if (error.code === 'JENKINS_AUTH_FAILED' || error.code === 'JENKINS_FORBIDDEN'
      || error.code === 'JENKINS_CRUMB_UNAVAILABLE') status = 422;
    else if (error.code === 'JENKINS_CONFIG_SAVE_FAILED' || error.code === 'JENKINS_CONFIG_UNAVAILABLE'
      || error.code === 'JENKINS_TOKEN_SAVE_FAILED' || error.code === 'JENKINS_TOKEN_DELETE_FAILED'
      || error.code === 'JENKINS_BINDING_STORE_FAILED') status = 500;
    else if (error.code === 'JENKINS_REQUEST_TIMEOUT') status = 504;
    else if (error.code === 'JENKINS_ABORTED') status = 499;
    const payload = { ok: false, error: { code: error.code, message: error.message } };
    if (error.details !== undefined) payload.error.details = error.details;
    writeJson(response, status, payload);
    return;
  }
  writeJson(response, 500, {
    ok: false,
    error: { code: 'JENKINS_INTERNAL_ERROR', message: 'Jenkins 插件处理请求时发生了内部错误，未修改任何配置。' },
  });
}

function readJsonBody(request) {
  const contentType = header(request.headers ?? {}, 'content-type') ?? '';
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    throw new HttpError(415, 'unsupported-media-type', '保存设置时请使用 application/json。');
  }
  const declared = Number(header(request.headers ?? {}, 'content-length'));
  if (Number.isFinite(declared) && declared > BODY_LIMIT) {
    throw new HttpError(413, 'request-too-large', '设置请求过大。');
  }
  return (async () => {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buffer.byteLength;
      if (size > BODY_LIMIT) throw new HttpError(413, 'request-too-large', '设置请求过大。');
      chunks.push(buffer);
    }
    const text = Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '');
    if (text.trim() === '') throw new HttpError(400, 'invalid-json', '请求正文不能为空。');
    try {
      return JSON.parse(text);
    } catch {
      throw new HttpError(400, 'invalid-json', '请求正文不是有效的 JSON。');
    }
  })();
}

async function readOptionalJsonBody(request) {
  const contentType = header(request.headers ?? {}, 'content-type') ?? '';
  if (contentType === '') return {};
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    throw new HttpError(415, 'unsupported-media-type', '请求请使用 application/json。');
  }
  return readJsonBody(request);
}

/**
 * Create the Node request handler to register with ctx.webServer at
 * API_PREFIX. It exposes GET/PUT settings and POST connection test only.
 */
export function createApiHandler({ runtime, ctx }) {
  return async (request, response) => {
    if (!isTrustedRequest(request, ctx)) {
      writeJson(response, 403, {
        ok: false,
        error: { code: 'forbidden', message: '请求来源不受信任，已拒绝。' },
      });
      return;
    }
    try {
      const url = new URL(request.url ?? '/', 'http://dsh.internal');
      const path = url.pathname.replace(/\/+$/, '');
      const method = (request.method ?? 'GET').toUpperCase();
      if (path === `${API_PREFIX}/settings`) {
        if (method === 'GET') {
          writeJson(response, 200, { ok: true, value: await runtime.getSettingsView() });
          return;
        }
        if (method === 'PUT') {
          const input = await readJsonBody(request);
          writeJson(response, 200, { ok: true, value: await runtime.saveSettings(input) });
          return;
        }
        writeJson(response, 405, { ok: false, error: { code: 'method-not-allowed', message: '设置接口只接受 GET 和 PUT。' } });
        return;
      }
      if (path === `${API_PREFIX}/test`) {
        if (method !== 'POST') {
          writeJson(response, 405, { ok: false, error: { code: 'method-not-allowed', message: '连接测试接口只接受 POST。' } });
          return;
        }
        const input = await readOptionalJsonBody(request);
        if (input === null || typeof input !== 'object' || Array.isArray(input)) {
          throw new HttpError(400, 'invalid-request', '连接测试请求格式无效。');
        }
        if (input.connectionId !== undefined && (typeof input.connectionId !== 'string' || input.connectionId === '')) {
          throw new HttpError(400, 'invalid-connection', 'connectionId 必须是非空字符串。');
        }
        writeJson(response, 200, { ok: true, value: await runtime.testConnection({ connectionId: input.connectionId }) });
        return;
      }
      if (path === `${API_PREFIX}/session-target`) {
        if (method === 'GET') {
          writeJson(response, 200, {
            ok: true,
            value: await runtime.getSessionTargetView({
              sessionId: url.searchParams.get('sessionId') ?? undefined,
              cwd: url.searchParams.get('cwd') ?? undefined,
            }),
          });
          return;
        }
        if (method === 'POST') {
          const input = await readJsonBody(request);
          if (input === null || typeof input !== 'object' || Array.isArray(input)
            || typeof input.sessionId !== 'string' || input.sessionId === ''
            || !(input.targetId === null || (typeof input.targetId === 'string' && input.targetId !== ''))) {
            throw new HttpError(400, 'invalid-request', '选择或解除项目需要 sessionId 和 targetId（项目 ID 或 null）。');
          }
          writeJson(response, 200, { ok: true, value: await runtime.setSessionTarget(input) });
          return;
        }
        writeJson(response, 405, { ok: false, error: { code: 'method-not-allowed', message: '项目选择接口只接受 GET 和 POST。' } });
        return;
      }
      if (path === `${API_PREFIX}/activity`) {
        if (method !== 'GET') {
          writeJson(response, 405, { ok: false, error: { code: 'method-not-allowed', message: '构建记录接口只接受 GET。' } });
          return;
        }
        const job = url.searchParams.get('job') ?? undefined;
        const limitText = url.searchParams.get('limit');
        let limit;
        if (limitText !== null) {
          if (!/^\d+$/.test(limitText)) {
            throw new HttpError(400, 'invalid-limit', 'limit 必须是正整数。');
          }
          limit = Number(limitText);
        }
        writeJson(response, 200, {
          ok: true,
          value: await runtime.getActivitySnapshot({
            job, limit,
            sessionId: url.searchParams.get('sessionId') ?? undefined,
            cwd: url.searchParams.get('cwd') ?? undefined,
          }),
        });
        return;
      }
      if (path === `${API_PREFIX}/activity/refresh`) {
        if (method !== 'POST') {
          writeJson(response, 405, { ok: false, error: { code: 'method-not-allowed', message: '刷新构建记录接口只接受 POST。' } });
          return;
        }
        const input = await readJsonBody(request);
        if (input === null || typeof input !== 'object' || Array.isArray(input)) {
          throw new HttpError(400, 'invalid-request', '刷新构建记录的请求格式无效。');
        }
        const controller = new AbortController();
        const onClosed = () => { if (!response.writableEnded) controller.abort(); };
        request.once('aborted', onClosed);
        response.once('close', onClosed);
        try {
          writeJson(response, 200, {
            ok: true,
            value: await runtime.refreshActivity({
              job: input.job, limit: input.limit,
              sessionId: input.sessionId, cwd: input.cwd,
              signal: controller.signal,
            }),
          });
        } finally {
          request.off?.('aborted', onClosed);
          response.off?.('close', onClosed);
        }
        return;
      }
      writeJson(response, 404, { ok: false, error: { code: 'not-found', message: '未知的 Jenkins 插件设置接口。' } });
    } catch (error) {
      writeFailure(response, error);
    }
  };
}
