/**
 * Jenkins REST client used by the DSH plugin.
 *
 * This module deliberately has no DSH imports so its behaviour can be tested
 * against a local HTTP server without loading the Harness runtime.
 */

const JSON_LIMIT = 2 * 1024 * 1024;
const ERROR_SNIPPET_LIMIT = 4096;
const DEFAULT_REQUEST_TIMEOUT_MS = 20_000;
const DEFAULT_POLL_INTERVAL_MS = 3_000;

const JOB_TREE = 'name,fullName,displayName,url,color,buildable,inQueue,nextBuildNumber,'
  + 'lastBuild[number,url,building,result,timestamp,duration,displayName,description],'
  + 'property[parameterDefinitions[name,type,defaultParameterValue[value]]]';
const BUILD_TREE = 'number,url,building,result,timestamp,duration,displayName,fullDisplayName,description';
const HISTORY_BUILD_FIELDS = `${BUILD_TREE},actions[causes[shortDescription,_class]]`;
const JOBS_TREE = 'jobs[name,fullName,url,color,_class]';
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const TERMINAL_RESULTS = new Set(['SUCCESS', 'FAILURE', 'UNSTABLE', 'ABORTED', 'NOT_BUILT']);

/** A failure with a stable code that tools and the settings API can present. */
export class JenkinsError extends Error {
  constructor(code, message, options = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'JenkinsError';
    this.code = code;
    if (options.httpStatus !== undefined) this.httpStatus = options.httpStatus;
    if (options.details !== undefined) this.details = options.details;
  }
}

function fail(code, message, options) {
  throw new JenkinsError(code, message, options);
}

function abortedError(cause) {
  return new JenkinsError('JENKINS_ABORTED', 'Jenkins 操作已取消。', { cause });
}

function asTrimmedString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertControlFree(value, label, code = 'JENKINS_INVALID_ARGUMENT') {
  if (/[\u0000-\u001f\u007f]/.test(value)) {
    fail(code, `${label}不能包含换行或控制字符。`);
  }
}

/**
 * Validate and canonicalize a Jenkins address. A blank value means "not
 * configured yet". Credentials, query strings, and fragments are rejected so
 * that a saved address cannot smuggle a token or be ambiguous to callers.
 */
export function normalizeBaseUrl(raw) {
  if (typeof raw !== 'string') fail('JENKINS_INVALID_URL', 'Jenkins 地址必须是文本。');
  const value = raw.trim();
  if (value === '') return '';
  let url;
  try {
    url = new URL(value);
  } catch {
    fail('JENKINS_INVALID_URL', 'Jenkins 地址不是有效的 URL，请填写例如 https://ci.example.com 的完整地址。');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    fail('JENKINS_INVALID_URL', 'Jenkins 地址必须以 http:// 或 https:// 开头。');
  }
  if (url.username !== '' || url.password !== '') {
    fail('JENKINS_INVALID_URL', '请不要把用户名或 Token 写在 Jenkins 地址里；请分别填写用户名和 API Token。');
  }
  if (url.search !== '' || url.hash !== '') {
    fail('JENKINS_INVALID_URL', 'Jenkins 地址不能包含查询参数或 # 片段，请只填写 Jenkins 的访问根地址（可带子路径）。');
  }
  const pathname = url.pathname.replace(/\/+$/, '');
  if (/(?:^|\/)(?:view|job)(?:\/|$)/i.test(pathname)) {
    fail(
      'JENKINS_INVALID_URL',
      'Jenkins 服务器地址应填根地址（可带反向代理子路径），不要粘贴带 /view/… 或 /job/… 的页面地址；例如 https://ci.example.com。',
    );
  }
  return `${url.origin}${pathname === '/' ? '' : pathname}`;
}

/**
 * Parse a Jenkins job full name, such as `app` or `folder/app`. URL paths are
 * intentionally not accepted: `/job/foo/` and the full name `job/foo` are
 * ambiguous, and guessing between them could target the wrong Jenkins job.
 */
export function parseJobName(raw) {
  if (typeof raw !== 'string') fail('JENKINS_INVALID_JOB', 'Jenkins Job 名称必须是文本。');
  const value = raw.trim().replace(/^\/+|\/+$/g, '');
  if (value === '') fail('JENKINS_JOB_REQUIRED', '缺少 Jenkins Job 名称。');
  const parts = value.split('/');
  if (parts.some((part) => part === '' || part === '.' || part === '..')) {
    fail('JENKINS_INVALID_JOB', 'Jenkins Job 名称格式无效：请填写 Job 全名（例如 folder/app），不要包含空路径、. 或 ..。');
  }
  if (parts.length === 0 || parts.some((part) => Buffer.byteLength(part, 'utf8') > 256)) {
    fail('JENKINS_INVALID_JOB', 'Jenkins Job 名称过长或为空。');
  }
  if (value.length > 2048) fail('JENKINS_INVALID_JOB', 'Jenkins Job 名称过长。');
  return parts;
}

/** Canonical job full name (blank is allowed by config validation separately). */
export function normalizeJobName(raw) {
  return parseJobName(raw).join('/');
}

function jobPath(job, suffix = '') {
  const parts = parseJobName(job);
  return parts.map((part) => `job/${encodeURIComponent(part)}`).join('/') + suffix;
}

/** Encode a Jenkins parameter name and reject controls. */
export function normalizeParameterName(raw) {
  const name = typeof raw === 'string' ? raw.trim() : '';
  if (name === '' || name.length > 256) {
    fail('JENKINS_INVALID_PARAMETER', 'Jenkins 参数名不能为空，且不能超过 256 个字符。');
  }
  assertControlFree(name, 'Jenkins 参数名', 'JENKINS_INVALID_PARAMETER');
  return name;
}

/**
 * Jenkins form parameters are strings. The tool accepts string, finite number,
 * or boolean values and normalizes them to the strings Jenkins expects.
 */
export function normalizeParameters(input) {
  if (input === undefined || input === null) return {};
  if (!isPlainObject(input)) {
    fail('JENKINS_INVALID_PARAMETER', 'Jenkins 参数必须是以参数名为键的对象，值只能是字符串、数字或布尔值。');
  }
  const normalized = {};
  for (const [rawName, value] of Object.entries(input)) {
    const name = normalizeParameterName(rawName);
    if (Object.hasOwn(normalized, name)) {
      fail('JENKINS_INVALID_PARAMETER', `Jenkins 参数名 “${name}” 重复。`);
    }
    if (typeof value === 'string') {
      if (value.length > 32_768) {
        fail('JENKINS_INVALID_PARAMETER', `Jenkins 参数 “${name}” 的值过长（最多 32768 个字符）。`);
      }
      normalized[name] = value;
    } else if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        fail('JENKINS_INVALID_PARAMETER', `Jenkins 参数 “${name}” 的值必须是有限数字。`);
      }
      normalized[name] = String(value);
    } else if (typeof value === 'boolean') {
      normalized[name] = value ? 'true' : 'false';
    } else {
      fail('JENKINS_INVALID_PARAMETER', `Jenkins 参数 “${name}” 的值只能是字符串、数字或布尔值。`);
    }
  }
  return normalized;
}

/** Validate the Jenkins user id half of HTTP Basic authentication. */
export function normalizeUsername(raw) {
  if (typeof raw !== 'string') fail('JENKINS_INVALID_USERNAME', 'Jenkins 用户名必须是文本。');
  const value = raw.trim();
  if (value.length > 256) fail('JENKINS_INVALID_USERNAME', 'Jenkins 用户名过长（最多 256 个字符）。');
  assertControlFree(value, 'Jenkins 用户名', 'JENKINS_INVALID_USERNAME');
  if (value.includes(':')) fail('JENKINS_INVALID_USERNAME', 'Jenkins 用户名不能包含英文冒号 :。');
  return value;
}

/** Validate an API Token without logging or reflecting its value. */
export function validateApiToken(raw) {
  if (typeof raw !== 'string') fail('JENKINS_INVALID_TOKEN', 'Jenkins API Token 必须是文本。');
  const value = raw.trim();
  if (value.length > 4096) fail('JENKINS_INVALID_TOKEN', 'Jenkins API Token 过长（最多 4096 个字符）。');
  assertControlFree(value, 'Jenkins API Token', 'JENKINS_INVALID_TOKEN');
  return value;
}

function safeExternalUrl(value, fallback = null) {
  if (typeof value !== 'string' || value.trim() === '') return fallback;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return fallback;
    // Jenkins responses should not carry userinfo; remove it if a proxy adds it.
    url.username = '';
    url.password = '';
    return url.href;
  } catch {
    return fallback;
  }
}

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortedError(signal.reason));
      return;
    }
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, Math.max(0, ms));
    const onAbort = () => {
      clearTimeout(timer);
      cleanup();
      reject(abortedError(signal.reason));
    };
    const cleanup = () => signal?.removeEventListener('abort', onAbort);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function discardResponse(response) {
  try {
    await response.body?.cancel();
  } catch {
    // A body that cannot be cancelled has already failed; there is nothing to do.
  }
}

/** Read at most maxBytes of a response as UTF-8 text. */
async function readTextLimited(response, maxBytes) {
  if (response.body === null) {
    return { text: '', truncated: false };
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  let truncated = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      if (bytes + value.byteLength > maxBytes) {
        const remaining = Math.max(0, maxBytes - bytes);
        if (remaining > 0) text += decoder.decode(value.subarray(0, remaining), { stream: true });
        bytes += value.byteLength;
        truncated = true;
        await reader.cancel().catch(() => {});
        break;
      }
      bytes += value.byteLength;
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  text += decoder.decode();
  return { text, truncated };
}

function statusError(response, method, relative, snippet) {
  const status = response.status;
  const compact = snippet.replace(/\s+/g, ' ').trim().slice(0, 300);
  const reason = (() => {
    if (status === 400) return 'Jenkins 无法接受这个请求（HTTP 400）';
    if (status === 401) return 'Jenkins 认证失败（HTTP 401）：请检查用户名和 API Token，并确认 Token 尚未过期';
    if (status === 403) return 'Jenkins 拒绝了这个请求（HTTP 403）：请检查该用户的 Job 读取/构建权限以及 CSRF 配置';
    if (status === 404) return 'Jenkins 找不到请求的资源（HTTP 404）';
    if (status === 405) return 'Jenkins 不接受这个 HTTP 方法（HTTP 405）';
    if (status === 409) return 'Jenkins 报告资源状态冲突（HTTP 409）';
    if (status >= 500) return `Jenkins 服务器内部出错（HTTP ${status}）`;
    return `Jenkins 返回了 HTTP ${status}`;
  })();
  const code = ({
    400: 'JENKINS_BAD_REQUEST',
    401: 'JENKINS_AUTH_FAILED',
    403: 'JENKINS_FORBIDDEN',
    404: 'JENKINS_NOT_FOUND',
    405: 'JENKINS_METHOD_NOT_ALLOWED',
    409: 'JENKINS_CONFLICT',
  })[status] ?? (status >= 500 ? 'JENKINS_SERVER_ERROR' : 'JENKINS_HTTP_ERROR');
  const withDetail = compact === '' ? '' : `。Jenkins 返回：${compact}`;
  return new JenkinsError(code, `${reason}${withDetail}`, {
    httpStatus: status,
    details: { httpStatus: status, method, endpoint: relative },
  });
}

function timeoutError(timeoutMs, method, relative) {
  return new JenkinsError(
    'JENKINS_REQUEST_TIMEOUT',
    `Jenkins 请求超时（${Math.max(1, Math.round(timeoutMs / 1000))} 秒，${method} ${relative}）。`,
    { details: { method, endpoint: relative, timeoutMs } },
  );
}

function paramsToForm(params) {
  const form = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) form.append(name, value);
  return form.toString();
}

function statusOfBuild(build) {
  if (typeof build?.result !== 'string' || build.result === '') return build?.building === true ? 'BUILDING' : 'UNKNOWN';
  return build.result;
}

/** Collect the short cause descriptions Jenkins exposes in build actions. */
function causesOf(actions) {
  if (!Array.isArray(actions)) return [];
  const causes = [];
  for (const action of actions) {
    if (!isPlainObject(action) || !Array.isArray(action.causes)) continue;
    for (const cause of action.causes) {
      if (!isPlainObject(cause)) continue;
      const text = typeof cause.shortDescription === 'string' ? cause.shortDescription.trim() : '';
      const className = typeof cause._class === 'string' ? cause._class : '';
      if (text !== '' || className !== '') causes.push({ className, text });
    }
  }
  return causes;
}

async function notifyEvent(onEvent, event) {
  if (typeof onEvent !== 'function') return;
  try {
    await onEvent(event);
  } catch {
    // Observation is best-effort metadata; it must never change a build's lifecycle.
  }
}

function normalizeBuildReference(data) {
  if (!isPlainObject(data) || !Number.isSafeInteger(data.number) || data.number <= 0) return null;
  return {
    number: data.number,
    url: safeExternalUrl(data.url),
    building: data.building === true,
    result: typeof data.result === 'string' && data.result !== '' ? data.result : null,
    timestamp: finiteNumber(data.timestamp),
    duration: finiteNumber(data.duration),
    displayName: typeof data.displayName === 'string' ? data.displayName : null,
    description: typeof data.description === 'string' ? data.description : null,
  };
}

/**
 * Jenkins REST client. It handles Basic authentication, Jenkins CSRF crumbs and
 * session cookies, queue polling, build polling, and bounded console-log tailing.
 */
export class JenkinsClient {
  #authHeader;
  #fetchImpl;
  #requestTimeoutMs;
  #pollIntervalMs;
  #origin;
  #basePath;

  constructor(options = {}) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl ?? '');
    if (this.baseUrl === '') fail('JENKINS_NOT_CONFIGURED', '尚未配置 Jenkins 服务器地址。');
    this.username = normalizeUsername(options.username ?? '');
    if (this.username === '') fail('JENKINS_NOT_CONFIGURED', '尚未配置 Jenkins 用户名。');
    const apiToken = validateApiToken(options.apiToken ?? '');
    if (apiToken === '') fail('JENKINS_NOT_CONFIGURED', '尚未配置 Jenkins API Token。');
    const fetchImpl = options.fetchImpl ?? globalThis.fetch;
    if (typeof fetchImpl !== 'function') fail('JENKINS_FETCH_UNAVAILABLE', '当前运行环境不支持 fetch，无法访问 Jenkins。');
    const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
    const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
    if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs < 1000 || requestTimeoutMs > 3_600_000) {
      fail('JENKINS_INVALID_CONFIG', 'requestTimeoutMs 必须是 1000–3600000 之间的整数。');
    }
    if (!Number.isSafeInteger(pollIntervalMs) || pollIntervalMs < 50 || pollIntervalMs > 600_000) {
      fail('JENKINS_INVALID_CONFIG', 'pollIntervalMs 必须是 50–600000 之间的整数。');
    }
    this.#fetchImpl = fetchImpl;
    this.#requestTimeoutMs = requestTimeoutMs;
    this.#pollIntervalMs = pollIntervalMs;
    this.#authHeader = `Basic ${Buffer.from(`${this.username}:${apiToken}`, 'utf8').toString('base64')}`;
    const base = new URL(this.baseUrl);
    this.#origin = base.origin;
    this.#basePath = `${base.pathname.replace(/\/+$/, '')}/`;
  }

  #url(relative) {
    const path = relative.replace(/^\/+/, '');
    const url = new URL(path, `${this.baseUrl}/`);
    if (url.origin !== this.#origin || !url.pathname.startsWith(this.#basePath)) {
      fail('JENKINS_INVALID_URL', '拒绝访问配置的 Jenkins 地址之外的资源。');
    }
    return url;
  }

  async #withResponse(relative, options, consume) {
    const {
      method = 'GET',
      headers = {},
      body,
      signal,
      timeoutMs = this.#requestTimeoutMs,
      acceptStatuses = [],
      acceptRedirectStatuses = [],
    } = options;
    const url = this.#url(relative);
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const onAbort = () => controller.abort(signal.reason);
    if (signal?.aborted) controller.abort(signal.reason);
    else signal?.addEventListener('abort', onAbort, { once: true });
    try {
      let response;
      try {
        response = await this.#fetchImpl(url, {
          method,
          headers: {
            Authorization: this.#authHeader,
            Accept: 'application/json, text/plain, */*',
            ...headers,
          },
          body,
          signal: controller.signal,
          // Do not follow a redirect with Authorization: Jenkins addresses must be the final URL.
          redirect: 'manual',
        });
      } catch (cause) {
        if (signal?.aborted) throw abortedError(cause);
        if (timedOut) throw timeoutError(timeoutMs, method, relative);
        const causeCode = cause?.cause?.code ?? cause?.code;
        const suffix = typeof causeCode === 'string' && causeCode !== '' ? `（${causeCode}）` : '';
        throw new JenkinsError(
          'JENKINS_NETWORK_ERROR',
          `无法连接 Jenkins${suffix}。请检查服务器地址、网络，以及 HTTPS 证书是否被当前系统信任。`,
          { cause, details: { method, endpoint: relative, causeCode: typeof causeCode === 'string' ? causeCode : undefined } },
        );
      }

      const redirectAccepted = acceptRedirectStatuses.includes(response.status);
      if (REDIRECT_STATUSES.has(response.status) && !redirectAccepted) {
        const location = safeExternalUrl(response.headers.get('location'), '未提供 Location');
        await discardResponse(response);
        throw new JenkinsError(
          'JENKINS_REDIRECT',
          `Jenkins 返回了重定向（HTTP ${response.status}），已停止请求以避免把凭据转发到其他地址。请把服务器地址设为重定向后的最终地址。`,
          { httpStatus: response.status, details: { status: response.status, location } },
        );
      }

      if (!response.ok && !redirectAccepted && !acceptStatuses.includes(response.status)) {
        let snippet = '';
        try {
          snippet = (await readTextLimited(response, ERROR_SNIPPET_LIMIT)).text;
        } catch {
          await discardResponse(response);
        }
        throw statusError(response, method, relative, snippet);
      }

      try {
        return await consume(response);
      } catch (error) {
        if (error instanceof JenkinsError) throw error;
        if (signal?.aborted) throw abortedError(error);
        if (timedOut) throw timeoutError(timeoutMs, method, relative);
        throw new JenkinsError('JENKINS_RESPONSE_READ_FAILED', '读取 Jenkins 响应时失败，请稍后重试。', {
          cause: error,
          details: { method, endpoint: relative },
        });
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  async #readJson(response, relative) {
    const { text, truncated } = await readTextLimited(response, JSON_LIMIT);
    if (truncated) {
      fail('JENKINS_RESPONSE_TOO_LARGE', 'Jenkins 返回的数据过大，已停止读取。', { details: { endpoint: relative } });
    }
    try {
      return JSON.parse(text);
    } catch (cause) {
      fail(
        'JENKINS_INVALID_RESPONSE',
        'Jenkins 返回了无法解析的响应。请确认服务器地址是 Jenkins 根地址（可带子路径），且反向代理没有改写 /api/json 响应。',
        { cause, details: { endpoint: relative, status: response.status } },
      );
    }
  }

  async #json(relative, { signal, timeoutMs = this.#requestTimeoutMs } = {}) {
    return this.#withResponse(relative, { signal, timeoutMs }, async (response) => ({
      data: await this.#readJson(response, relative),
      response,
    }));
  }

  /**
   * Read a CSRF crumb and the session cookie Jenkins binds it to. A 404 is a
   * Jenkins installation without the crumb issuer; other statuses are errors.
   */
  async #getCrumb(signal, timeoutMs) {
    const relative = 'crumbIssuer/api/json';
    try {
      return await this.#withResponse(relative, { signal, timeoutMs, acceptStatuses: [404] }, async (response) => {
        if (response.status === 404) {
          await discardResponse(response);
          return null;
        }
        const data = await this.#readJson(response, relative);
        if (!isPlainObject(data) || typeof data.crumb !== 'string' || typeof data.crumbRequestField !== 'string'
          || data.crumb === '' || !/^[A-Za-z0-9-]+$/.test(data.crumbRequestField)) {
          fail('JENKINS_INVALID_RESPONSE', 'Jenkins 返回的 CSRF Crumb 格式无效，无法安全地提交构建请求。');
        }
        const setCookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
        const cookie = setCookies.map((value) => String(value).split(';', 1)[0]).filter(Boolean).join('; ');
        return { field: data.crumbRequestField, value: data.crumb, cookie };
      });
    } catch (error) {
      if (error instanceof JenkinsError && error.httpStatus === 403) {
        throw new JenkinsError(
          'JENKINS_CRUMB_UNAVAILABLE',
          '无法读取 Jenkins 的 CSRF Crumb（HTTP 403）。请检查账号权限，或联系 Jenkins 管理员。',
          { httpStatus: 403, cause: error },
        );
      }
      throw error;
    }
  }

  async #postWithCrumb(relative, params, {
    signal, timeoutMs = this.#requestTimeoutMs, acceptRedirects = false,
  } = {}) {
    const crumb = await this.#getCrumb(signal, timeoutMs);
    const headers = {};
    if (crumb !== null) {
      headers[crumb.field] = crumb.value;
      if (crumb.cookie !== '') headers.Cookie = crumb.cookie;
    }
    let body;
    if (params !== undefined) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      body = paramsToForm(params);
    }
    return this.#withResponse(relative, {
      method: 'POST', headers, body, signal, timeoutMs,
      ...(acceptRedirects ? { acceptRedirectStatuses: [302, 303] } : {}),
    }, async (response) => {
      const status = response.status;
      const location = response.headers.get('location');
      await discardResponse(response);
      return { status, location };
    });
  }

  /**
   * Set the human-readable build description through the standard Jenkins
   * endpoint `.../<build>/submitDescription`. Jenkins answers with a 302 back
   * to the build page, which is accepted only after checking that its Location
   * is that build page on this same Jenkins origin. Redirects are never followed.
   */
  async setBuildDescription(job, buildNumber, description, { signal, timeoutMs = this.#requestTimeoutMs } = {}) {
    const canonical = parseJobName(job).join('/');
    if (!Number.isSafeInteger(buildNumber) || buildNumber <= 0) {
      fail('JENKINS_INVALID_BUILD_NUMBER', 'Jenkins 构建号必须是正整数。');
    }
    if (typeof description !== 'string') fail('JENKINS_INVALID_ARGUMENT', '构建描述必须是文本。');
    const text = description.replace(/[\r\n]+/g, ' ').trim();
    if (text === '' || text.length > 1000) {
      fail('JENKINS_INVALID_ARGUMENT', '构建描述不能为空，且不能超过 1000 个字符。');
    }
    assertControlFree(text, '构建描述');
    const relative = jobPath(canonical, `/${buildNumber}/submitDescription`);
    const response = await this.#postWithCrumb(relative, { description: text }, {
      signal, timeoutMs, acceptRedirects: true,
    });
    if (response.status === 302 || response.status === 303) {
      const location = typeof response.location === 'string' ? response.location : '';
      let resolved = null;
      try {
        resolved = new URL(location, this.#url(relative));
      } catch {
        // Rejected below.
      }
      const expected = this.#url(jobPath(canonical, `/${buildNumber}/`));
      if (resolved === null || resolved.origin !== expected.origin
        || resolved.pathname.replace(/\/+$/, '') !== expected.pathname.replace(/\/+$/, '')) {
        throw new JenkinsError(
          'JENKINS_DESCRIPTION_NOT_ACCEPTED',
          'Jenkins 没有确认构建描述已写入（提交后返回了非预期的重定向）。',
          { httpStatus: response.status },
        );
      }
    }
    return { applied: true, description: text };
  }

  /** Verify credentials and return the Jenkins version and authenticated user. */
  async testConnection({ signal, timeoutMs = this.#requestTimeoutMs } = {}) {
    const relative = 'whoAmI/api/json';
    const { data, response } = await this.#json(relative, { signal, timeoutMs });
    if (!isPlainObject(data) || data.authenticated !== true) {
      fail(
        'JENKINS_AUTH_FAILED',
        'Jenkins 没有把请求识别为已认证用户（HTTP 401）：请检查用户名和 API Token，并确认账号可以登录 Jenkins。',
        { httpStatus: 401 },
      );
    }
    const headerVersion = response.headers.get('x-jenkins');
    const version = typeof headerVersion === 'string' && headerVersion.trim() !== '' ? headerVersion.trim() : null;
    const user = typeof data.name === 'string' && data.name !== '' ? data.name : this.username;
    return {
      ok: true,
      url: this.baseUrl,
      user,
      version,
      authenticated: true,
    };
  }

  /** List top-level Jenkins jobs. Folder contents are addressed by full job name directly. */
  async listJobs({ signal, limit = 200 } = {}) {
    const relative = `api/json?tree=${encodeURIComponent(JOBS_TREE)}`;
    const { data } = await this.#json(relative, { signal });
    if (!isPlainObject(data) || !Array.isArray(data.jobs)) {
      fail('JENKINS_INVALID_RESPONSE', 'Jenkins 的 Job 列表响应格式不符合预期。');
    }
    const jobs = [];
    let truncated = false;
    for (const raw of data.jobs) {
      if (jobs.length >= limit) {
        truncated = true;
        break;
      }
      if (!isPlainObject(raw) || typeof raw.name !== 'string' || raw.name === '') continue;
      jobs.push({
        name: raw.name,
        fullName: typeof raw.fullName === 'string' && raw.fullName !== '' ? raw.fullName : raw.name,
        url: safeExternalUrl(raw.url),
        color: typeof raw.color === 'string' ? raw.color : null,
        className: typeof raw._class === 'string' ? raw._class : null,
      });
    }
    return { jobs, truncated, total: data.jobs.length };
  }

  async getJob(job, { signal, timeoutMs = this.#requestTimeoutMs } = {}) {
    const parts = parseJobName(job);
    const fullName = parts.join('/');
    const relative = `${jobPath(fullName, '/api/json')}?tree=${encodeURIComponent(JOB_TREE)}`;
    let data;
    try {
      ({ data } = await this.#json(relative, { signal, timeoutMs }));
    } catch (error) {
      if (error instanceof JenkinsError && error.httpStatus === 404) {
        throw new JenkinsError(
          'JENKINS_JOB_NOT_FOUND',
          `找不到 Jenkins Job “${fullName}”（HTTP 404）。请检查 Job 全名；文件夹里的 Job 用 folder/job 的形式。`,
          { httpStatus: 404, cause: error },
        );
      }
      throw error;
    }
    if (!isPlainObject(data)) fail('JENKINS_INVALID_RESPONSE', `Jenkins Job “${fullName}” 的响应格式不符合预期。`);
    const fallbackUrl = this.#url(jobPath(fullName, '/')).href;
    const parameters = [];
    if (Array.isArray(data.property)) {
      for (const property of data.property) {
        if (!isPlainObject(property) || !Array.isArray(property.parameterDefinitions)) continue;
        for (const definition of property.parameterDefinitions) {
          if (isPlainObject(definition) && typeof definition.name === 'string' && definition.name !== ''
            && !parameters.includes(definition.name)) parameters.push(definition.name);
        }
      }
    }
    return {
      name: typeof data.name === 'string' && data.name !== '' ? data.name : parts.at(-1),
      fullName: typeof data.fullName === 'string' && data.fullName !== '' ? data.fullName : fullName,
      displayName: typeof data.displayName === 'string' ? data.displayName : null,
      url: safeExternalUrl(data.url, fallbackUrl),
      color: typeof data.color === 'string' ? data.color : null,
      buildable: data.buildable !== false,
      inQueue: data.inQueue === true,
      nextBuildNumber: Number.isSafeInteger(data.nextBuildNumber) ? data.nextBuildNumber : null,
      parameters,
      lastBuild: normalizeBuildReference(data.lastBuild),
    };
  }

  async getBuild(job, buildNumber, { signal, timeoutMs = this.#requestTimeoutMs } = {}) {
    const canonical = parseJobName(job).join('/');
    if (!Number.isSafeInteger(buildNumber) || buildNumber <= 0) {
      fail('JENKINS_INVALID_BUILD_NUMBER', 'Jenkins 构建号必须是正整数。');
    }
    const relative = `${jobPath(canonical, `/${buildNumber}/api/json`)}?tree=${encodeURIComponent(BUILD_TREE)}`;
    let data;
    try {
      ({ data } = await this.#json(relative, { signal, timeoutMs }));
    } catch (error) {
      if (error instanceof JenkinsError && error.httpStatus === 404) {
        throw new JenkinsError(
          'JENKINS_BUILD_NOT_FOUND',
          `找不到 Jenkins Job “${canonical}” 的第 ${buildNumber} 次构建（HTTP 404）。`,
          { httpStatus: 404, cause: error },
        );
      }
      throw error;
    }
    return this.#normalizeBuild(data, canonical, buildNumber);
  }

  /**
   * Read the newest builds of a Job, including their Jenkins causes, as one
   * bounded tree query for the right-sidebar history.
   */
  async getJobBuilds(job, { limit = 20, signal, timeoutMs = this.#requestTimeoutMs } = {}) {
    const canonical = parseJobName(job).join('/');
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      fail('JENKINS_INVALID_ARGUMENT', 'Jenkins 历史条数必须是 1–100 之间的整数。');
    }
    const tree = `builds[${HISTORY_BUILD_FIELDS}]{0,${limit}}`;
    const relative = `${jobPath(canonical, '/api/json')}?tree=${encodeURIComponent(tree)}`;
    let data;
    try {
      ({ data } = await this.#json(relative, { signal, timeoutMs }));
    } catch (error) {
      if (error instanceof JenkinsError && error.httpStatus === 404) {
        throw new JenkinsError(
          'JENKINS_JOB_NOT_FOUND',
          `找不到 Jenkins Job “${canonical}”（HTTP 404）。请检查 Job 全名；文件夹里的 Job 用 folder/job 的形式。`,
          { httpStatus: 404, cause: error },
        );
      }
      throw error;
    }
    if (!isPlainObject(data) || !Array.isArray(data.builds)) {
      fail('JENKINS_INVALID_RESPONSE', `Jenkins Job “${canonical}” 的构建历史响应格式不符合预期。`);
    }
    return data.builds
      .filter((build) => isPlainObject(build) && Number.isSafeInteger(build.number) && build.number > 0)
      .slice(0, limit)
      .map((build) => ({
        ...this.#normalizeBuild(build, canonical, build.number),
        causes: causesOf(build.actions),
      }));
  }

  #normalizeBuild(data, job, fallbackNumber) {
    if (!isPlainObject(data)) fail('JENKINS_INVALID_RESPONSE', 'Jenkins 构建响应的格式不符合预期。');
    const number = Number.isSafeInteger(data.number) && data.number > 0 ? data.number : fallbackNumber;
    const fallbackUrl = this.#url(jobPath(job, `/${number}/`)).href;
    return {
      job,
      number,
      url: safeExternalUrl(data.url, fallbackUrl),
      building: data.building === true,
      result: typeof data.result === 'string' && data.result !== '' ? data.result : null,
      timestamp: finiteNumber(data.timestamp),
      duration: finiteNumber(data.duration),
      displayName: typeof data.displayName === 'string' ? data.displayName : null,
      fullDisplayName: typeof data.fullDisplayName === 'string' ? data.fullDisplayName : null,
      description: typeof data.description === 'string' ? data.description : null,
    };
  }

  async getQueueItem(queueId, { signal, timeoutMs = this.#requestTimeoutMs } = {}) {
    if (!Number.isSafeInteger(queueId) || queueId <= 0) {
      fail('JENKINS_INVALID_QUEUE_ID', 'Jenkins 队列项编号无效。');
    }
    let data;
    try {
      ({ data } = await this.#json(`queue/item/${queueId}/api/json`, { signal, timeoutMs }));
    } catch (error) {
      if (error instanceof JenkinsError && error.httpStatus === 404) {
        throw new JenkinsError(
          'JENKINS_QUEUE_NOT_FOUND',
          `Jenkins 队列项 ${queueId} 已不存在（可能已开始或已取消）；请刷新任务状态后再判断。`,
          { httpStatus: 404, cause: error },
        );
      }
      throw error;
    }
    if (!isPlainObject(data)) fail('JENKINS_INVALID_RESPONSE', 'Jenkins 队列项响应格式不符合预期。');
    const executable = isPlainObject(data.executable) && Number.isSafeInteger(data.executable.number) && data.executable.number > 0
      ? { number: data.executable.number, url: safeExternalUrl(data.executable.url) }
      : null;
    return {
      id: queueId,
      cancelled: data.cancelled === true,
      why: typeof data.why === 'string' ? data.why : null,
      executable,
    };
  }

  /**
   * Trigger a job build. Parameters are form encoded; Jenkins requires a CSRF
   * crumb for the POST, and the Location header names the queue item.
   */
  async triggerBuild(job, parameters = {}, { signal, timeoutMs = this.#requestTimeoutMs } = {}) {
    const normalized = normalizeParameters(parameters);
    const info = await this.getJob(job, { signal, timeoutMs });
    if (!info.buildable) {
      throw new JenkinsError(
        'JENKINS_JOB_NOT_BUILDABLE',
        `Jenkins Job “${info.fullName}” 当前不可构建（可能已禁用）。`,
      );
    }
    const hasParameters = info.parameters.length > 0 || Object.keys(normalized).length > 0;
    const relative = jobPath(info.fullName, hasParameters ? '/buildWithParameters' : '/build');
    let response;
    try {
      response = await this.#postWithCrumb(relative, hasParameters ? normalized : undefined, { signal, timeoutMs });
    } catch (error) {
      if (error instanceof JenkinsError && error.code === 'JENKINS_BAD_REQUEST') {
        throw new JenkinsError('JENKINS_BUILD_REJECTED', `Jenkins 拒绝了构建请求。${error.message}`, {
          httpStatus: error.httpStatus,
          cause: error,
          details: error.details,
        });
      }
      throw error;
    }
    const location = typeof response.location === 'string' ? response.location : '';
    const queueMatch = /(?:^|\/)queue\/item\/(\d+)(?:\/|$)/.exec(location);
    const queueId = queueMatch === null ? null : Number(queueMatch[1]);
    const queueUrl = queueId !== null ? this.#url(`queue/item/${queueId}/`).href : null;
    return {
      status: 'QUEUED',
      job: info.fullName,
      jobUrl: info.url,
      queueId: Number.isSafeInteger(queueId) && queueId > 0 ? queueId : null,
      queueUrl,
    };
  }

  /**
   * Follow a queue item until Jenkins starts it, then follow that build until
   * a terminal result or the caller's overall wait limit. The returned status
   * is SUCCESS, a Jenkins terminal result, CANCELLED, or TIMEOUT.
   */
  async waitForBuild(queueId, job, {
    signal, timeoutMs, pollIntervalMs = this.#pollIntervalMs,
    requestTimeoutMs = this.#requestTimeoutMs, onBuildStarted, onBuildSnapshot,
  } = {}) {
    const canonical = parseJobName(job).join('/');
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
      fail('JENKINS_INVALID_TIMEOUT', '等待 Jenkins 构建的超时时间必须是正整数。');
    }
    const queueUrl = this.#url(`queue/item/${queueId}/`).href;
    const deadline = Date.now() + timeoutMs;
    const remainingRequestTimeout = () => Math.max(1000, Math.min(requestTimeoutMs, deadline - Date.now() + 2000));

    for (;;) {
      const item = await this.getQueueItem(queueId, { signal, timeoutMs: remainingRequestTimeout() });
      if (item.cancelled) {
        return {
          status: 'CANCELLED', job: canonical, queueId, queueUrl, build: null,
          message: `排队中的 Jenkins 构建已取消${item.why ? `：${item.why}` : '。'}`,
        };
      }
      if (item.executable !== null) {
        const buildNumber = item.executable.number;
        if (typeof onBuildStarted === 'function') {
          await onBuildStarted(buildNumber, { job: canonical, queueId, queueUrl });
        }
        for (;;) {
          const build = await this.getBuild(canonical, buildNumber, { signal, timeoutMs: remainingRequestTimeout() });
          await notifyEvent(onBuildSnapshot, build);
          if (typeof build.result === 'string' && TERMINAL_RESULTS.has(build.result)) {
            return {
              status: build.result, job: canonical, queueId, queueUrl,
              build: {
                job: canonical,
                number: build.number,
                url: build.url,
                building: build.building,
                result: build.result,
                timestamp: build.timestamp,
                duration: build.duration,
                displayName: build.displayName,
                fullDisplayName: build.fullDisplayName,
                description: build.description,
              },
            };
          }
          const remaining = deadline - Date.now();
          if (remaining <= 0) {
            return {
              status: 'TIMEOUT', phase: 'build', job: canonical, queueId, queueUrl,
              build: {
                job: canonical, number: build.number, url: build.url, building: build.building,
                result: build.result, timestamp: build.timestamp, duration: build.duration,
                displayName: build.displayName, fullDisplayName: build.fullDisplayName,
                description: build.description,
              },
              message: `构建 #${build.number} 仍在运行，已到达等待上限。构建可能继续执行；请稍后用 jenkins_overview 或 jenkins_logs 查看结果。`,
            };
          }
          await delay(Math.min(pollIntervalMs, remaining), signal);
        }
      }
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        return {
          status: 'TIMEOUT', phase: 'queue', job: canonical, queueId, queueUrl, build: null,
          message: `构建队列项 ${queueId} 仍在排队，已到达等待上限。请稍后查看 Jenkins 队列；本次没有取消构建。`,
        };
      }
      await delay(Math.min(pollIntervalMs, remaining), signal);
    }
  }

  /**
   * Trigger a build and optionally wait for it. With wait=false this returns a
   * queued receipt; with wait=true the final Jenkins result is returned.
   */
  async build(job, parameters = {}, {
    wait = true, timeoutMs, signal, requestTimeoutMs = this.#requestTimeoutMs, buildDescription, onEvent,
  } = {}) {
    const trigger = await this.triggerBuild(job, parameters, { signal, timeoutMs: requestTimeoutMs });
    await notifyEvent(onEvent, { type: 'queued', ...trigger });
    const wantsTag = typeof buildDescription === 'string' && buildDescription.trim() !== '';
    if (!wait) {
      const result = { ok: true, ...trigger };
      if (wantsTag) {
        result.automationTag = {
          applied: false,
          description: buildDescription,
          code: 'JENKINS_TAG_NOT_ATTEMPTED',
          warning: 'wait=false 不等待构建开始，未写入 Jenkins 构建描述。',
        };
      }
      return result;
    }
    if (trigger.queueId === null) {
      throw new JenkinsError('JENKINS_UNEXPECTED_RESPONSE', 'Jenkins 接受了构建请求，但响应中没有 queue/item 编号，无法跟踪结果。');
    }
    let automationTag;
    const waited = await this.waitForBuild(trigger.queueId, trigger.job, {
      signal, timeoutMs, requestTimeoutMs,
      onBuildSnapshot: async (build) => {
        await notifyEvent(onEvent, {
          type: 'build', job: trigger.job, queueId: trigger.queueId, queueUrl: trigger.queueUrl, build,
        });
      },
      onBuildStarted: wantsTag
        ? async (buildNumber) => {
            try {
              automationTag = await this.setBuildDescription(trigger.job, buildNumber, buildDescription, {
                signal, timeoutMs: requestTimeoutMs,
              });
            } catch (error) {
              if (error instanceof JenkinsError && error.code === 'JENKINS_ABORTED') throw error;
              automationTag = {
                applied: false,
                description: buildDescription,
                code: error instanceof JenkinsError ? error.code : 'JENKINS_DESCRIPTION_FAILED',
                warning: error instanceof Error ? error.message : String(error),
              };
            }
          }
        : undefined,
    });
    const result = { ...trigger, ...waited, ok: waited.status === 'SUCCESS' };
    if (automationTag !== undefined) result.automationTag = automationTag;
    return result;
  }

  /**
   * Run the configured release flow.
   *
   * With no separate deploy job (deployJob blank or equal to buildJob) the
   * configured job is a self-deploying pipeline: trigger it exactly once and
   * wait for SUCCESS. With a distinct deploy job, trigger that job only after
   * the build succeeds, pass it the successful build number, then wait for it.
   */
  async runRelease(options) {
    const {
      buildJob, deployJob, deployBuildParam = '', buildParameters = {}, deployParameters = {},
      timeoutMs, signal, requestTimeoutMs = this.#requestTimeoutMs,
      buildDescription = '', deployDescription = '', onEvent,
    } = options;
    const canonicalBuild = parseJobName(buildJob).join('/');
    const deployJobText = typeof deployJob === 'string' ? deployJob.trim() : deployJob;
    let explicitDeploy = null;
    if (deployJobText !== undefined && deployJobText !== null && deployJobText !== '') {
      if (typeof deployJobText !== 'string') {
        fail('JENKINS_INVALID_JOB', 'Jenkins 部署 Job 名称必须是文本。');
      }
      explicitDeploy = parseJobName(deployJobText).join('/');
    }
    // A self-deploying pipeline is one job. Never trigger the same job twice
    // merely because a user put its name in both settings fields.
    const singleJob = explicitDeploy === null || explicitDeploy === canonicalBuild;
    const canonicalDeploy = singleJob ? null : explicitDeploy;
    const mode = singleJob ? 'single' : 'two-stage';
    const buildParams = normalizeParameters(buildParameters);
    const deployParams = singleJob ? {} : normalizeParameters(deployParameters);
    let buildNumberParam = '';
    if (!singleJob) {
      if (typeof deployBuildParam !== 'string') {
        fail('JENKINS_INVALID_PARAMETER', 'deployBuildParam 必须是文本。');
      }
      if (deployBuildParam.trim() !== '') buildNumberParam = normalizeParameterName(deployBuildParam);
    }
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
      fail('JENKINS_INVALID_TIMEOUT', '等待 Jenkins 构建的超时时间必须是正整数。');
    }

    const failure = (stage, error, extra = {}) => {
      if (error instanceof JenkinsError) {
        return {
          ok: false, stage, mode, deployIncluded: singleJob, code: error.code, message: error.message,
          error: { code: error.code, message: error.message },
          build: null, deploy: null, ...extra,
        };
      }
      return {
        ok: false, stage, mode, deployIncluded: singleJob, code: 'JENKINS_INTERNAL_ERROR',
        message: error instanceof Error ? error.message : String(error),
        error: { code: 'JENKINS_INTERNAL_ERROR', message: error instanceof Error ? error.message : String(error) },
        build: null, deploy: null, ...extra,
      };
    };

    let buildInfo;
    let deployInfo = null;
    try {
      buildInfo = await this.getJob(canonicalBuild, { signal, timeoutMs: requestTimeoutMs });
      if (!singleJob) deployInfo = await this.getJob(canonicalDeploy, { signal, timeoutMs: requestTimeoutMs });
    } catch (error) {
      if (error instanceof JenkinsError && error.code === 'JENKINS_ABORTED') throw error;
      return failure('preflight', error);
    }
    if (!singleJob) {
      if (!deployInfo.buildable) {
        return {
          ok: false, stage: 'preflight', mode, deployIncluded: false, code: 'JENKINS_JOB_NOT_BUILDABLE',
          message: `部署 Job “${deployInfo.fullName}” 当前不可构建，因此没有触发打包构建。`,
          error: { code: 'JENKINS_JOB_NOT_BUILDABLE', message: `部署 Job “${deployInfo.fullName}” 当前不可构建。` },
          build: null, deploy: null,
        };
      }
      if (buildNumberParam !== '' && !deployInfo.parameters.includes(buildNumberParam)) {
        const message = `部署 Job “${deployInfo.fullName}” 没有声明参数 “${buildNumberParam}”，无法接收打包构建号。请修改设置中的部署参数名（留空表示不传），本次尚未触发任何构建。`;
        return {
          ok: false, stage: 'preflight', mode, deployIncluded: false, code: 'JENKINS_DEPLOY_PARAM_MISSING', message,
          error: { code: 'JENKINS_DEPLOY_PARAM_MISSING', message },
          build: null, deploy: null, buildJob: buildInfo.fullName, deployJob: deployInfo.fullName,
          deployBuildParam: buildNumberParam, deployParameters: deployInfo.parameters,
        };
      }
    }

    let buildResult;
    try {
      buildResult = await this.build(canonicalBuild, buildParams, {
        wait: true, timeoutMs, signal, requestTimeoutMs,
        buildDescription,
        onEvent: typeof onEvent === 'function'
          ? async (event) => { await onEvent({ ...event, mode, role: singleJob ? 'single' : 'build' }) }
          : undefined,
      });
    } catch (error) {
      if (error instanceof JenkinsError && error.code === 'JENKINS_ABORTED') throw error;
      return failure('build', error);
    }
    if (buildResult.ok !== true || buildResult.status !== 'SUCCESS') {
      const status = buildResult.status ?? 'UNKNOWN';
      const message = singleJob
        ? status === 'TIMEOUT'
          ? `单 Job 流水线在等待上限内没有完成；它可能仍在运行，并可能继续完成部署。已停止等待，没有触发第二个 Job。`
          : `单 Job 流水线未成功（${status}）。该 Job 同时承担打包和部署；没有触发第二个 Job。`
        : status === 'TIMEOUT'
          ? `打包构建在等待上限内没有完成（${buildResult.message ?? '仍可能在运行'}）；已停止，未触发部署。`
          : `打包构建未成功（${status}），已停止，未触发部署。`;
      return {
        ok: false, stage: 'build', mode, deployIncluded: singleJob,
        code: status === 'TIMEOUT' ? 'JENKINS_WAIT_TIMEOUT' : `JENKINS_BUILD_${status}`,
        message, error: { code: status === 'TIMEOUT' ? 'JENKINS_WAIT_TIMEOUT' : `JENKINS_BUILD_${status}`, message },
        build: buildResult, deploy: null,
      };
    }
    if (singleJob) {
      return {
        ok: true, stage: 'done', mode, deployIncluded: true,
        message: `单 Job 流水线 “${canonicalBuild}” 已等待到 SUCCESS；部署由该 Job 自身完成，只触发了一次。`,
        build: buildResult, deploy: null,
      };
    }
    const buildNumber = buildResult.build?.number;
    if (!Number.isSafeInteger(buildNumber) || buildNumber <= 0) {
      const message = 'Jenkins 报告构建成功，但没有返回有效的构建号，因此无法安全触发部署。';
      return {
        ok: false, stage: 'build', mode, deployIncluded: false, code: 'JENKINS_BUILD_NUMBER_MISSING', message,
        error: { code: 'JENKINS_BUILD_NUMBER_MISSING', message }, build: buildResult, deploy: null,
      };
    }
    if (buildNumberParam !== '') deployParams[buildNumberParam] = String(buildNumber);

    let deployResult;
    const deployTag = typeof deployDescription === 'function'
      ? deployDescription(buildNumber)
      : typeof deployDescription === 'string'
        ? deployDescription.replaceAll('{buildNumber}', String(buildNumber))
        : '';
    try {
      deployResult = await this.build(canonicalDeploy, deployParams, {
        wait: true, timeoutMs, signal, requestTimeoutMs, buildDescription: deployTag,
        onEvent: typeof onEvent === 'function'
          ? async (event) => { await onEvent({ ...event, mode: 'two-stage', role: 'deploy' }) }
          : undefined,
      });
    } catch (error) {
      if (error instanceof JenkinsError && error.code === 'JENKINS_ABORTED') throw error;
      const errorView = failure('deploy', error, { build: buildResult });
      return {
        ...errorView,
        message: `打包构建 #${buildNumber} 已成功，但部署请求失败：${errorView.message}`,
      };
    }
    if (deployResult.ok !== true || deployResult.status !== 'SUCCESS') {
      const status = deployResult.status ?? 'UNKNOWN';
      const message = status === 'TIMEOUT'
        ? `打包构建 #${buildNumber} 已成功，但部署在等待上限内没有完成；部署可能仍在运行，请查看部署 Job。`
        : `打包构建 #${buildNumber} 已成功，但部署未成功（${status}）。`;
      return {
        ok: false, stage: 'deploy', mode, deployIncluded: false,
        code: status === 'TIMEOUT' ? 'JENKINS_WAIT_TIMEOUT' : `JENKINS_DEPLOY_${status}`,
        message, error: { code: status === 'TIMEOUT' ? 'JENKINS_WAIT_TIMEOUT' : `JENKINS_DEPLOY_${status}`, message },
        build: buildResult, deploy: deployResult,
      };
    }
    return { ok: true, stage: 'done', mode, deployIncluded: false, build: buildResult, deploy: deployResult };
  }

  /**
   * Read the tail of a build's console log. The response is streamed and only
   * the requested tail is retained in memory; scanning is bounded by
   * maxScanBytes so a huge log cannot exhaust the Host.
   */
  async getLogs(job, buildNumber, { tailChars = 8000, signal, timeoutMs = Math.max(60_000, this.#requestTimeoutMs), maxScanBytes = 16 * 1024 * 1024 } = {}) {
    const canonical = parseJobName(job).join('/');
    let number = buildNumber;
    if (number === undefined || number === null) {
      const info = await this.getJob(canonical, { signal, timeoutMs: this.#requestTimeoutMs });
      if (!info.lastBuild?.number) {
        throw new JenkinsError('JENKINS_NO_BUILDS', `Jenkins Job “${canonical}” 还没有任何构建记录。`);
      }
      number = info.lastBuild.number;
    } else if (!Number.isSafeInteger(number) || number <= 0) {
      fail('JENKINS_INVALID_BUILD_NUMBER', 'Jenkins 构建号必须是正整数。');
    }
    if (!Number.isSafeInteger(tailChars) || tailChars < 200 || tailChars > 32_000) {
      fail('JENKINS_INVALID_ARGUMENT', 'tailChars 必须是 200–32000 之间的整数。');
    }
    if (!Number.isSafeInteger(maxScanBytes) || maxScanBytes < 1024) {
      fail('JENKINS_INVALID_ARGUMENT', 'maxScanBytes 必须是至少 1024 的整数。');
    }
    const build = await this.getBuild(canonical, number, { signal, timeoutMs: this.#requestTimeoutMs });
    const relative = jobPath(canonical, `/${number}/consoleText`);
    const result = await this.#withResponse(relative, { signal, timeoutMs }, async (response) => {
      if (response.body === null) {
        return { text: '', totalChars: 0, truncated: false };
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let tail = '';
      let totalChars = 0;
      let scannedBytes = 0;
      const append = (piece) => {
        if (piece === '') return;
        totalChars += piece.length;
        tail += piece;
        if (tail.length > tailChars) {
          tail = tail.slice(tail.length - tailChars);
          // Do not leave a low surrogate without its high surrogate at the tail edge.
          if (tail.length > 0 && /^[\uDC00-\uDFFF]/.test(tail[0])) tail = tail.slice(1);
        }
      };
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value || value.byteLength === 0) continue;
          scannedBytes += value.byteLength;
          if (scannedBytes > maxScanBytes) {
            await reader.cancel().catch(() => {});
            throw new JenkinsError(
              'JENKINS_LOG_TOO_LARGE',
              `Jenkins 控制台日志超过 ${Math.floor(maxScanBytes / (1024 * 1024))} MiB 的安全读取上限；请直接在 Jenkins 中查看 ${build.url}console。`,
            );
          }
          append(decoder.decode(value, { stream: true }));
        }
      } finally {
        reader.releaseLock();
      }
      append(decoder.decode());
      return { text: tail, totalChars, truncated: totalChars > tail.length };
    });
    const consoleUrl = build.url.endsWith('/') ? `${build.url}console` : `${build.url}/console`;
    return {
      job: canonical,
      buildNumber: number,
      status: statusOfBuild(build),
      title: build.fullDisplayName ?? build.displayName ?? `#${number}`,
      url: consoleUrl,
      text: result.text,
      totalChars: result.totalChars,
      truncated: result.truncated,
      shownChars: result.text.length,
    };
  }
}
